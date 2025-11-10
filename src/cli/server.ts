import { config as loadEnv } from 'dotenv';
import * as path from 'path';
import { ConfigService } from '../config';
import { EventBus, Simulation } from '../core';
import { WorldState, advanceTime } from '../world';
import { UnitFactory, UnitRepository } from '../units';
import { CombatSystem } from '../combat';
import { SoldierAiSystem } from '../ai_soldier';
import { ChampionController } from '../ai_champion';
import { ChampionMetaStore } from '../ai_champion/ChampionMetaStore';
import { ChampionMemoryStore } from '../memory/ChampionMemoryStore';
import { ChampionChatStore, ChatMessage } from '../ai_champion/ChampionChatStore';
import { ChampionChatService, ChampionChatInput } from '../ai_champion/ChampionChatService';
import { SessionManager } from '../sessions';
import { GameServerNetwork } from '../networking';
import { PlayerInputHandler } from '../networking/PlayerInputHandler';
import { serializeWorldState, WorldStateTracker } from '../networking/serialization';
import { StructureFactory } from '../structures/StructureFactory';
import { StructureRepository } from '../structures/StructureRepository';
import { StructureTickProcessor } from '../structures/StructureTickProcessor';
import { StructureCombatProcessor } from '../structures/StructureCombatProcessor';
import { ChampionRosterManager } from '../units/ChampionRosterManager';
import { SoldierNameGenerator } from '../units/SoldierNameGenerator';
import { EnemySpawnProcessor } from '../spawns/EnemySpawnProcessor';
import { WorldEventBuffer } from '../events/WorldEventBuffer';
import { BossLifecycleProcessor } from '../boss/BossLifecycleProcessor';
import { EnemyMovementProcessor } from '../units/EnemyMovementProcessor';

loadEnv();

function main() {
  const truthyEnvValues = new Set(['true', '1', 'yes', 'on']);

  // Detect test mode from CLI args
  const isTestMode = process.argv.includes('--test');

  const envVerboseValue = (process.env.TDG_VERBOSE || process.env.SERVER_VERBOSE || process.env.VERBOSE || '').toLowerCase();
  const verboseFromEnv = truthyEnvValues.has(envVerboseValue);
  const isVerboseMode = process.argv.includes('--verbose') || verboseFromEnv;

  const verboseLog = (section: string, message: string, context?: Record<string, unknown>) => {
    if (!isVerboseMode) {
      return;
    }
    const base = `[VERBOSE][${section}] ${message}`;
    if (!context || Object.keys(context).length === 0) {
      console.log(base);
      return;
    }
    try {
      console.log(`${base} | context=${JSON.stringify(context)}`);
    } catch (error) {
      console.log(`${base} | context=[unserializable]`);
    }
  };
  
  if (isTestMode) {
    console.log('=== Town Defense Game - TEST MODE ===\n');
  } else {
    console.log('=== Town Defense Game - Phase 2 (Networked Server) ===\n');
  }
  
  if (isVerboseMode) {
    console.log('[VERBOSE] Verbose logging enabled. Significant lifecycle events will be emitted.');
    if (verboseFromEnv) {
      console.log('[VERBOSE] Verbose mode enabled via environment variables.');
    }
  }

  const configRootDir = path.join(__dirname, '..', '..', 'config');
  verboseLog('CONFIG', 'Loading configuration service', { configRootDir });
  const configService = new ConfigService(configRootDir);
  const config = configService.get();
  
  // Override time config for test mode
  if (isTestMode) {
    config.time.dayTicks = 100;
    config.time.nightTicks = 80;
    console.log('[TEST MODE] Accelerated time: day=100 ticks, night=80 ticks\n');
  }

  console.log('Loading configuration...');
  const effectiveTickRate = isTestMode ? config.gameRules.tickRate * 3 : config.gameRules.tickRate;
  console.log(`  Tick rate: ${effectiveTickRate} ticks/second${isTestMode ? ' (3x accelerated)' : ''}`);
  console.log(`  Network port: ${config.networking.server.port}`);
  console.log(`  Max players: ${config.networking.players.maxPlayersPerGame}`);
  console.log(`  Town health: ${config.world.town.baseHealth}`);
  console.log(`  Max champions: ${config.units.championsGlobal.maxChampions}\n`);

  // Core game systems
  const eventBus = new EventBus();
  const worldEventBuffer = new WorldEventBuffer();

  // Structure systems
  const structureFactory = new StructureFactory(config.structures);
  const structureRepo = new StructureRepository();
  const structureTickProcessor = new StructureTickProcessor(structureRepo);

  // Initialize WorldState with structures
  const worldState = new WorldState(config.world, config.time, config.gold, structureFactory, structureRepo);
  const goldEconomy = worldState.getEconomy();

  // Unit systems
  const nameGenerator = new SoldierNameGenerator(config.units.soldiersNaming, Math.random);
  const unitFactory = new UnitFactory(config.units, nameGenerator);
  const unitRepo = new UnitRepository();

  // Champion roster manager
  const championRoster = new ChampionRosterManager(config.units.championsGlobal.maxChampions);

  const combatSystem = new CombatSystem(
    unitRepo,
    eventBus,
    config.gameRules.combat,
    structureRepo,
    isTestMode
  );
  const structureCombatProcessor = new StructureCombatProcessor(structureRepo, unitRepo, combatSystem);
  const soldierAi = new SoldierAiSystem(unitRepo, config.aiSoldier);

  // Phase 6: AI LLM champion systems
  const championMetaStore = new ChampionMetaStore();
  const championMemoryStore = new ChampionMemoryStore();
  const championChatStore = new ChampionChatStore();
  const championChatService = new ChampionChatService(config.aiLlm);

  const championController = new ChampionController(
    unitRepo,
    config.aiChampion,
    config.aiLlm,
    championMetaStore,
    championMemoryStore,
    worldState
  );

  // Enemy movement processor
  const enemyMovement = new EnemyMovementProcessor(
    unitRepo,
    worldState,
    0, // Castle at y=0
    isTestMode
  );
  
  // Enemy spawn processor
  const enemySpawnProcessor = new EnemySpawnProcessor(
    worldState,
    unitFactory,
    unitRepo,
    config.spawns,
    worldEventBuffer,
    isTestMode
  );
  
  // Track spawned enemies
  enemySpawnProcessor.setOnSpawnCallback((count) => {
    enemiesSpawnedThisNight += count;
  });
  
  // Boss lifecycle processor
  const bossProcessor = new BossLifecycleProcessor(
    worldState,
    unitFactory,
    unitRepo,
    config.boss,
    worldEventBuffer,
    isTestMode
  );

  // Networking systems
  const sessionManager = new SessionManager(config.networking.players);
  const gameNetwork = new GameServerNetwork(config.networking, sessionManager);
  const playerInputHandler = new PlayerInputHandler(unitRepo, sessionManager);
  const worldStateTracker = new WorldStateTracker();

  console.log('Spawning initial units...');

  // Note: Soldiers are now spawned when players join (see GameServerNetwork.handleJoinGame)
  // This allows dynamic player-controlled soldiers instead of AI-controlled ones

  // Spawn AI champion (will later be controlled by players or LLM)
  const champion = unitFactory.createChampion('aria', { x: 0, y: 8 });

  unitRepo.add(champion);

  // Note: Enemies will spawn during night via EnemySpawnProcessor

  // Add champion to roster
  championRoster.addChampion(champion.id);

  // Phase 6: Initialize champion meta with personality
  const ariaArchetype = config.units.champions['aria'];
  championMetaStore.initializeChampion(champion.id, champion.name || 'Aria', ariaArchetype, 0);

  // Add a watch tower for testing
  const tower = structureFactory.createBuildableStructure('watch_tower', { x: 0, y: 7 }, 'system');
  tower.underConstruction = false;
  tower.stats.currentHealth = tower.stats.maxHealth;
  structureRepo.add(tower);

  console.log(`  Soldiers: Will spawn when players join`);
  console.log(`  Champions: 1 (${champion.name})`);
  console.log(`  Enemies: Will spawn during night (${config.spawns.wavesPerNight} waves)`);
  console.log(`  Boss: Warlord (attacks on nights ${config.boss.attackNights.join(', ')})`);
  console.log(`  Castle: 1 center + ${worldState.getTownState().castle.wallStructureIds.length} walls`);
  console.log(`  Towers: 1 (Watch Tower)\n`);

  // Set up player spawn handler - spawn soldiers from right edge
  let soldierCounter = 0;
  gameNetwork.setPlayerSpawnHandler((playerId, playerName) => {
    soldierCounter++;
    const spawnY = 5 + (soldierCounter * 2); // Spread soldiers vertically
    const soldier = unitFactory.createSoldier('basic_melee', soldierCounter, { x: 12, y: spawnY }); // Right edge
    unitRepo.add(soldier);
    console.log(`[SPAWN] Created soldier ${soldier.name} for ${playerName} at right edge (12, ${spawnY})`);
    return soldier.id;
  });

  // Phase 6: Set up champion chat handler
  gameNetwork.setChampionChatHandler(async (playerId, championUnitId, message) => {
    const championUnit = unitRepo.get(championUnitId);
    if (!championUnit || championUnit.type !== 'champion' || !championUnit.alive) {
      return null;
    }

    const championMeta = championMetaStore.get(championUnitId);
    if (!championMeta) {
      return null;
    }

    // Get recent chat history
    const recentChat = championChatStore.getRecentMessages(
      championUnitId,
      playerId,
      config.aiLlm.chat.maxRecentChatMessages
    ).map(msg => ({ speaker: msg.speaker, text: msg.text }));

    // Build chat input
    const chatInput: ChampionChatInput = {
      championState: {
        unitId: championMeta.unitId,
        name: championMeta.name,
        profileSummary: championMeta.profileSummary,
        personality: championMeta.personality,
        relationships: championMeta.relationships,
      },
      recentChat,
      playerMessage: message,
    };

    // Get LLM response
    const chatOutput = await championChatService.generateChatResponse(chatInput);

    // Apply relationship adjustments
    championChatService.applyAdjustments(championMeta, chatOutput);

    // Store messages
    const currentTick = worldState.getTime().tick;
    championChatStore.addMessage(championUnitId, playerId, {
      speaker: 'player',
      text: message,
      tick: currentTick,
    });
    championChatStore.addMessage(championUnitId, playerId, {
      speaker: 'champion',
      text: chatOutput.reply,
      tick: currentTick,
    });

    return {
      championName: championMeta.name,
      reply: chatOutput.reply,
    };
  });

  let deathCount = 0;
  let damageDealt = 0;
  let enemyDeathsThisNight = 0;
  let enemiesSpawnedThisNight = 0;

  eventBus.subscribe('UnitDied', (payload) => {
    deathCount++;
    const unit = unitRepo.get(payload.unitId);
    if (unit) {
      console.log(`  [DEATH] ${unit.type} ${payload.unitId} was slain`);
      
      // Award gold for enemy kills
      if (unit.type === 'enemy') {
        const reward = goldEconomy.onEnemyKilled(unit);
        enemyDeathsThisNight++;
        if (reward > 0) {
          console.log(`  [GOLD] +${reward} gold (enemy kill)`);
          worldEventBuffer.add({
            type: 'GoldChanged',
            gold: goldEconomy.getGold(),
            delta: reward,
            reason: 'enemy_kill',
            tick: worldState.getTime().tick,
          });
        }
      }
    }
  });

  eventBus.subscribe('UnitDamaged', (payload) => {
    damageDealt += payload.damage;
  });

  let tickCounter = 0;
  const snapshotInterval = config.networking.protocol.snapshotIntervalTicks;
  const diffInterval = config.networking.protocol.diffIntervalTicks;
  
  // Function to retreat all remaining enemies at dawn
  const retreatEnemiesAtDawn = (): number => {
    // Only retreat if castle is still standing
    if (worldState.isTownDefeated()) {
      return 0;
    }
    
    const remainingEnemies = unitRepo.getAliveByType('enemy');
    const retreatCount = remainingEnemies.length;
    
    if (retreatCount > 0) {
      // Mark all enemies as dead (retreated)
      for (const enemy of remainingEnemies) {
        enemy.alive = false;
        unitRepo.update(enemy);
      }
      
      // Emit retreat event
      const time = worldState.getTime();
      worldEventBuffer.add({
        type: 'EnemiesRetreatedAtDawn',
        count: retreatCount,
        dayIndex: time.dayIndex,
        tick: time.tick,
      });
      
      if (isTestMode) {
        console.log(`[RETREAT] ${retreatCount} enemies retreated at dawn`);
      }
    }
    
    return retreatCount;
  };

  const tickHandler = (tick: number) => {
    // 0. Advance time and check for phase transitions
    const transition = advanceTime(worldState.getTime(), config.time);
    if (transition.occurred) {
      console.log(`[TIME] Phase transition: ${transition.fromPhase} → ${transition.toPhase} (Day ${transition.dayIndex})`);
      eventBus.publish('phaseTransition', transition);
      
      if (transition.toPhase === 'night') {
        // Night started
        worldEventBuffer.add({
          type: 'NightStarted',
          dayIndex: transition.dayIndex!,
          tick,
        });
        enemyDeathsThisNight = 0;
        enemiesSpawnedThisNight = 0;
      } else if (transition.toPhase === 'day') {
        // Day started - retreat remaining enemies if castle is intact
        const enemiesRetreated = retreatEnemiesAtDawn();
        // Settle night bonuses when transitioning to day
        const wallsRemaining = worldState.getTownState().castle.wallStructureIds.filter(id => {
          const wall = structureRepo.get(id);
          return wall && wall.stats.currentHealth > 0;
        }).length;
        
        const castleCenter = structureRepo.get(worldState.getTownState().castle.centerStructureId);
        const castleHpPercent = castleCenter
          ? (castleCenter.stats.currentHealth / castleCenter.stats.maxHealth) * 100
          : 0;
        
        const nightStats = {
          enemiesSpawned: enemiesSpawnedThisNight,
          enemiesKilled: enemyDeathsThisNight,
          enemiesRetreated,
          enemiesEscaped: 0,
          wallsRemaining,
          castleHpPercent,
          goldEarned: 0, // Will be set after calculating bonus
        };
        
        // Apply retreat penalty
        const retreatPenalty = enemiesRetreated * config.gold.perEnemyRetreatedPenalty;
        
        const bonus = goldEconomy.settleNight(worldState, structureRepo, nightStats);
        const finalBonus = Math.max(0, bonus - retreatPenalty);
        
        // Update gold with final bonus
        if (retreatPenalty > 0) {
          goldEconomy.add(-retreatPenalty);
        }
        
        nightStats.goldEarned = finalBonus;
        if (isTestMode) {
          console.log(`[NIGHT] Stats: spawned=${enemiesSpawnedThisNight}, killed=${enemyDeathsThisNight}, retreated=${enemiesRetreated}`);
        }
        console.log(`[GOLD] Night clear bonus: +${bonus} gold${retreatPenalty > 0 ? ` (-${retreatPenalty} retreat penalty)` : ''}`);
        console.log(`[GOLD] Total gold: ${goldEconomy.getGold()}`);
        
        // Night ended event
        worldEventBuffer.add({
          type: 'NightEnded',
          dayIndex: transition.dayIndex!,
          tick,
          stats: nightStats,
        });
        
        if (finalBonus > 0) {
          worldEventBuffer.add({
            type: 'GoldChanged',
            gold: goldEconomy.getGold(),
            delta: finalBonus,
            reason: 'night_bonus',
            tick,
          });
        }
      }
    }

    // 0.5. Process economy tick (passive income if enabled)
    goldEconomy.tick(tick);

    // 1. Read pending player inputs
    const pendingInputs = gameNetwork.getPendingInputs();

    // 2. Apply player inputs
    playerInputHandler.applyPlayerInputs(pendingInputs);

    // 3. Process structure construction
    structureTickProcessor.tick();

    // 3.5. Process enemy spawning (night-gated)
    enemySpawnProcessor.tick();

    // 3.6. Process boss lifecycle
    bossProcessor.tick();

    // 3.65. Move enemies toward castle (night-gated)
    enemyMovement.tick();

    // 3.7. Process structure combat (towers attacking)
    structureCombatProcessor.tick();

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
      // Priority 1: Attack barriers (walls/barricades) if any exist
      const barriers = structureRepo.getByRole('barrier').filter(s => s.stats.currentHealth > 0);

      if (barriers.length > 0) {
        // Find nearest barrier
        let nearestBarrier = barriers[0];
        let minDist = Math.sqrt(
          Math.pow(enemy.position.x - nearestBarrier.position.x, 2) +
          Math.pow(enemy.position.y - nearestBarrier.position.y, 2)
        );

        for (const barrier of barriers) {
          const dist = Math.sqrt(
            Math.pow(enemy.position.x - barrier.position.x, 2) +
            Math.pow(enemy.position.y - barrier.position.y, 2)
          );
          if (dist < minDist) {
            minDist = dist;
            nearestBarrier = barrier;
          }
        }

        // Attack barrier if in range
        if (minDist <= enemy.stats.attackRange) {
          worldState.applyDamageToStructure(nearestBarrier.id, enemy.stats.attack);
        }
      } else {
        // Priority 2: Attack castle center
        const castleCenter = structureRepo.get(worldState.getTownState().castle.centerStructureId);
        if (castleCenter && castleCenter.stats.currentHealth > 0) {
          const dist = Math.sqrt(
            Math.pow(enemy.position.x - castleCenter.position.x, 2) +
            Math.pow(enemy.position.y - castleCenter.position.y, 2)
          );

          if (dist <= enemy.stats.attackRange) {
            worldState.applyDamageToStructure(castleCenter.id, enemy.stats.attack);
          }
        } else {
          // Priority 3: Attack defenders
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
      }
    }

    // 6.5. Check for game over
    if (worldState.isTownDefeated()) {
      const time = worldState.getTime();
      worldEventBuffer.add({
        type: 'CastleFallen',
        dayIndex: time.dayIndex,
        tick,
      });
      console.log('[GAME OVER] Castle has fallen!');
    }
    
    // 7. Serialize and broadcast world state
    const events = worldEventBuffer.getAndClear();
    const currentSnapshot = serializeWorldState(worldState, unitRepo, structureRepo, tick, events);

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
    const logInterval = isTestMode ? 50 : 10;
    if (tick % logInterval === 0) {
      const aliveSoldiers = unitRepo.getAliveByType('soldier').length;
      const aliveChampions = unitRepo.getAliveByType('champion').length;
      const aliveEnemies = unitRepo.getAliveByType('enemy').length;
      const connectedPlayers = sessionManager.getAllPlayers().filter((p) => p.connected).length;
      const aliveStructures = structureRepo.getAlive().length;
      const time = worldState.getTime();

      if (isTestMode) {
        console.log(
          `[T${tick}] ${time.phase.toUpperCase()} day=${time.dayIndex} phaseTick=${time.phaseTick} | ` +
          `S=${aliveSoldiers} C=${aliveChampions} E=${aliveEnemies} Gold=${goldEconomy.getGold()}`
        );
      } else {
        console.log(
          `Tick ${tick}: Players=${connectedPlayers}, Soldiers=${aliveSoldiers}, ` +
          `Champions=${aliveChampions}, Enemies=${aliveEnemies}, Structures=${aliveStructures}, Deaths=${deathCount}`
        );
      }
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
  const tickRate = effectiveTickRate;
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

      // Count total enemies that ever existed (including dead/retreated)
      const totalEnemiesEverSpawned = unitRepo.getByType('enemy').length;

      console.log(`\nFinal unit counts:`);
      console.log(`  Soldiers alive: ${finalSoldiers}/3`);
      console.log(`  Champions alive: ${finalChampions}/1`);
      console.log(`  Enemies alive: ${finalEnemies}/${totalEnemiesEverSpawned}`);

      if (worldState.isTownDefeated()) {
        console.log(`\nResult: DEFEAT - Town has fallen!`);
      } else if (deathCount > 0 && finalEnemies === 0) {
        console.log(`\nResult: VICTORY - ${deathCount} enemies slain!`);
      } else if (finalEnemies === 0 && deathCount === 0) {
        console.log(`\nResult: Enemies driven off at dawn (no kills)`);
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
