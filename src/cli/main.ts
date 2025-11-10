import * as path from 'path';
import { ConfigService } from '../config';
import { EventBus, Simulation } from '../core';
import { WorldState } from '../world';
import { UnitFactory, UnitRepository } from '../units';
import { CombatSystem } from '../combat';
import { SoldierAiSystem } from '../ai_soldier';
import { ChampionController } from '../ai_champion';

function main() {
  console.log('=== Town Defense Game - Phase 1 ===\n');

  const configRootDir = path.join(__dirname, '..', '..', 'config');
  const configService = new ConfigService(configRootDir);
  const config = configService.get();

  console.log(`Loading configuration...`);
  console.log(`  Tick rate: ${config.gameRules.tickRate} ticks/second`);
  console.log(`  Max ticks: ${config.gameRules.simulation.maxTicks}`);
  console.log(`  Town health: ${config.world.town.baseHealth}\n`);

  const eventBus = new EventBus();
  const worldState = new WorldState(config.world, config.time, config.gold);
  const unitFactory = new UnitFactory(config.units);
  const unitRepo = new UnitRepository();
  const combatSystem = new CombatSystem(
    unitRepo,
    eventBus,
    config.gameRules.combat
  );
  const soldierAi = new SoldierAiSystem(unitRepo, config.aiSoldier);
  const championController = new ChampionController(unitRepo, config.aiChampion);

  console.log('Spawning units...');

  const soldier1 = unitFactory.createSoldier('basic_melee', 1, { x: -2, y: 5 });
  const soldier2 = unitFactory.createSoldier('basic_melee', 2, { x: 2, y: 5 });
  const soldier3 = unitFactory.createSoldier('basic_melee', 1, { x: 0, y: 3 });

  const champion = unitFactory.createChampion('aria', { x: 0, y: 8 });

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

  console.log(`  Soldiers: 3 (Town Guards)`);
  console.log(`  Champions: 1 (Aria)`);
  console.log(`  Enemies: 3 (Invaders)\n`);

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

  const tickHandler = (tick: number) => {
    soldierAi.tick();
    championController.tick();

    const soldiers = unitRepo.getAliveByType('soldier');
    const champions = unitRepo.getAliveByType('champion');
    const enemies = unitRepo.getAliveByType('enemy');

    for (const soldier of soldiers) {
      const action = soldierAi.getSoldierAction(soldier.id);
      if (action?.type === 'attack' && action.targetId) {
        if (combatSystem.canAttack(soldier.id, action.targetId)) {
          combatSystem.applyAttack(soldier.id, action.targetId);
        }
      }
    }

    for (const champion of champions) {
      const action = championController.getChampionAction(champion.id);
      if (action?.type === 'attack' && action.targetId) {
        if (combatSystem.canAttack(champion.id, action.targetId)) {
          combatSystem.applyAttack(champion.id, action.targetId);
        }
      }
    }

    for (const enemy of enemies) {
      const defenders = [...unitRepo.getAliveByType('soldier'), ...unitRepo.getAliveByType('champion')];
      if (defenders.length > 0) {
        const target = defenders[0];
        if (combatSystem.canAttack(enemy.id, target.id)) {
          combatSystem.applyAttack(enemy.id, target.id);
        }
      }
    }

    if (tick % 10 === 0) {
      const aliveSoldiers = unitRepo.getAliveByType('soldier').length;
      const aliveChampions = unitRepo.getAliveByType('champion').length;
      const aliveEnemies = unitRepo.getAliveByType('enemy').length;

      console.log(`Tick ${tick}: Soldiers=${aliveSoldiers}, Champions=${aliveChampions}, Enemies=${aliveEnemies}, Deaths=${deathCount}`);
    }
  };

  const simulation = new Simulation({
    eventBus,
    maxTicks: config.gameRules.simulation.maxTicks,
    onTick: tickHandler,
  });

  console.log('Starting simulation...\n');
  simulation.run();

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
}

main();
