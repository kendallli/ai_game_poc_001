import * as path from 'path';
import { ConfigService } from '../config';
import { EventBus, Simulation } from '../core';
import { WorldState } from '../world';
import { UnitFactory, UnitRepository } from '../units';
import { CombatSystem } from '../combat';
import { SoldierAiSystem } from '../ai_soldier';
import { ChampionController } from '../ai_champion';
import { SessionManager } from '../sessions';
import { GameServerNetwork } from '../networking';
import { PlayerInputHandler } from '../networking/PlayerInputHandler';
import { serializeWorldState, WorldStateTracker } from '../networking/serialization';
import { StructureFactory } from '../structures/StructureFactory';
import { StructureRepository } from '../structures/StructureRepository';
import { StructureTickProcessor } from '../structures/StructureTickProcessor';
import { ChampionRosterManager } from '../units/ChampionRosterManager';
import { SoldierNameGenerator } from '../units/SoldierNameGenerator';

function main() {
  console.log('=== Town Defense Game - Phase 2 (Networked Server) ===\n');

  const configRootDir = path.join(__dirname, '..', '..', 'config');
  const configService = new ConfigService(configRootDir);
  const config = configService.get();

  console.log('Loading configuration...');
  console.log(`  Tick rate: ${config.gameRules.tickRate} ticks/second`);
  console.log(`  Network port: ${config.networking.server.port}`);
  console.log(`  Max players: ${config.networking.players.maxPlayersPerGame}`);
  console.log(`  Town health: ${config.world.town.baseHealth}`);
  console.log(`  Max champions: ${config.units.championsGlobal.maxChampions}\n`);

  // Core game systems
  const eventBus = new EventBus();

  // Structure systems
  const structureFactory = new StructureFactory(config.structures);
  const structureRepo = new StructureRepository();
  const structureTickProcessor = new StructureTickProcessor(structureRepo);

  // Initialize WorldState with structures
  const worldState = new WorldState(config.world, structureFactory, structureRepo);

  // Unit systems
  const nameGenerator = new SoldierNameGenerator(config.units.soldiersNaming, Math.random);
  const unitFactory = new UnitFactory(config.units, nameGenerator);
  const unitRepo = new UnitRepository();

  // Champion roster manager
  const championRoster = new ChampionRosterManager(config.units.championsGlobal.maxChampions);

  const combatSystem = new CombatSystem(
    unitRepo,
    eventBus,
    config.gameRules.combat
  );
  const soldierAi = new SoldierAiSystem(unitRepo, config.aiSoldier);
  const championController = new ChampionController(unitRepo, config.aiChampion);

  // Networking systems
  const sessionManager = new SessionManager(config.networking.players);
  const gameNetwork = new GameServerNetwork(config.networking, sessionManager);
  const playerInputHandler = new PlayerInputHandler(unitRepo, sessionManager);
  const worldStateTracker = new WorldStateTracker();

  console.log('Spawning initial units...');

  // Spawn AI soldiers
  const soldier1 = unitFactory.createSoldier('basic_melee', 1, { x: -2, y: 5 });
  const soldier2 = unitFactory.createSoldier('basic_melee', 2, { x: 2, y: 5 });
  const soldier3 = unitFactory.createSoldier('basic_melee', 1, { x: 0, y: 3 });

  // Spawn AI champion (will later be controlled by players or LLM)
  const champion = unitFactory.createChampion('aria', { x: 0, y: 8 });

  // Spawn enemies
  const enemy1 = unitFactory.createEnemy('grunt', { x: -2, y: 9 });
  const enemy2 = unitFactory.createEnemy('grunt', { x: 2, y: 9 });
  const enemy3 = unitFactory.createEnemy('grunt', { x: 0, y: 10 });

  unitRepo.add(soldier1);
  unitRepo.add(soldier2);
  unitRepo.add(soldier3);
  unitRepo.add(champion);
  unitRepo.add(enemy1);
  unitRepo.add(enemy2);
  unitRepo.add(enemy3);

  // Add champion to roster
  championRoster.addChampion(champion.id);

  console.log(`  Soldiers: 3 (${soldier1.name}, ${soldier2.name}, ${soldier3.name})`);
  console.log(`  Champions: 1 (${champion.name})`);
  console.log(`  Enemies: 3 (Invaders)`);
  console.log(`  Castle: 1 center + ${worldState.getTownState().castle.wallStructureIds.length} walls\n`);

  let deathCount = 0;
  let damageDealt = 0;

  eventBus.subscribe('UnitDied', (payload) => {
    deathCount++;
    const unit = unitRepo.get(payload.unitId);
    if (unit) {
      console.log(`  [DEATH] ${unit.type} ${payload.unitId} was slain`);
    }
  });

  eventBus.subscribe('UnitDamaged', (payload) => {
    damageDealt += payload.damage;
  });

  let tickCounter = 0;
  const snapshotInterval = config.networking.protocol.snapshotIntervalTicks;
  const diffInterval = config.networking.protocol.diffIntervalTicks;

  const tickHandler = (tick: number) => {
    // 1. Read pending player inputs
    const pendingInputs = gameNetwork.getPendingInputs();

    // 2. Apply player inputs
    playerInputHandler.applyPlayerInputs(pendingInputs);

    // 3. Process structure construction
    structureTickProcessor.tick();

    // 4. Run AI systems
    soldierAi.tick();
    championController.tick();

    // 4. Execute soldier attacks
    const soldiers = unitRepo.getAliveByType('soldier');
    for (const soldier of soldiers) {
      const action = soldierAi.getSoldierAction(soldier.id);
      if (action?.type === 'attack' && action.targetId) {
        if (combatSystem.canAttack(soldier.id, action.targetId)) {
          combatSystem.applyAttack(soldier.id, action.targetId);
        }
      }
    }

    // 5. Execute champion attacks
    const champions = unitRepo.getAliveByType('champion');
    for (const champion of champions) {
      const action = championController.getChampionAction(champion.id);
      if (action?.type === 'attack' && action.targetId) {
        if (combatSystem.canAttack(champion.id, action.targetId)) {
          combatSystem.applyAttack(champion.id, action.targetId);
        }
      }
    }

    // 6. Execute enemy attacks
    const enemies = unitRepo.getAliveByType('enemy');
    for (const enemy of enemies) {
      const defenders = [
        ...unitRepo.getAliveByType('soldier'),
        ...unitRepo.getAliveByType('champion'),
      ];
      if (defenders.length > 0) {
        const target = defenders[0];
        if (combatSystem.canAttack(enemy.id, target.id)) {
          combatSystem.applyAttack(enemy.id, target.id);
        }
      }
    }

    // 7. Serialize and broadcast world state
    const currentSnapshot = serializeWorldState(worldState, unitRepo, structureRepo, tick);

    // Decide whether to send snapshot or diff
    if (tick % snapshotInterval === 0) {
      // Send full snapshot
      gameNetwork.broadcastWorldSnapshot(currentSnapshot);
      worldStateTracker.updateSnapshot(currentSnapshot);
    } else if (tick % diffInterval === 0) {
      // Send diff
      const diff = worldStateTracker.createDiff(currentSnapshot);
      if (diff) {
        gameNetwork.broadcastWorldDiff(diff);
      }
      worldStateTracker.updateSnapshot(currentSnapshot);
    }

    // 8. Log status
    if (tick % 10 === 0) {
      const aliveSoldiers = unitRepo.getAliveByType('soldier').length;
      const aliveChampions = unitRepo.getAliveByType('champion').length;
      const aliveEnemies = unitRepo.getAliveByType('enemy').length;
      const connectedPlayers = sessionManager.getAllPlayers().filter((p) => p.connected).length;
      const aliveStructures = structureRepo.getAlive().length;

      console.log(
        `Tick ${tick}: Players=${connectedPlayers}, Soldiers=${aliveSoldiers}, ` +
          `Champions=${aliveChampions}, Enemies=${aliveEnemies}, Structures=${aliveStructures}, Deaths=${deathCount}`
      );
    }
  };

  const simulation = new Simulation({
    eventBus,
    maxTicks: config.gameRules.simulation.maxTicks,
    onTick: tickHandler,
  });

  const serverInfo = gameNetwork.getServerInfo();
  console.log(`Server started at ws://${serverInfo.host}:${serverInfo.port}`);
  console.log('Waiting for players to connect...\n');
  console.log('Starting simulation loop...\n');

  // Run simulation loop with timing
  const tickRate = config.gameRules.tickRate;
  const tickInterval = 1000 / tickRate;

  const runLoop = () => {
    if (!simulation.isComplete()) {
      simulation.step();
      setTimeout(runLoop, tickInterval);
    } else {
      console.log('\n=== Simulation Complete ===');
      console.log(`Total ticks: ${simulation.getCurrentTick()}`);
      console.log(`Total deaths: ${deathCount}`);
      console.log(`Total damage dealt: ${damageDealt}`);
      console.log(`Town health: ${worldState.getTownState().health}`);

      const finalSoldiers = unitRepo.getAliveByType('soldier').length;
      const finalChampions = unitRepo.getAliveByType('champion').length;
      const finalEnemies = unitRepo.getAliveByType('enemy').length;

      console.log(`\nFinal unit counts:`);
      console.log(`  Soldiers alive: ${finalSoldiers}/3`);
      console.log(`  Champions alive: ${finalChampions}/1`);
      console.log(`  Enemies alive: ${finalEnemies}/3`);

      if (worldState.isTownDefeated()) {
        console.log(`\nResult: DEFEAT - Town has fallen!`);
      } else if (finalEnemies === 0) {
        console.log(`\nResult: VICTORY - All enemies defeated!`);
      } else {
        console.log(`\nResult: ONGOING - Battle continues...`);
      }

      gameNetwork.close();
      process.exit(0);
    }
  };

  runLoop();
}

main();
