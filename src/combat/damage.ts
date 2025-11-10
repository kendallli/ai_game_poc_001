import { UnitStats } from '../units';

export interface CombatConfig {
  minDamage: number;
  attackDefenseFactor: number;
}

export function computeDamage(
  attacker: UnitStats,
  defender: UnitStats,
  combatConfig: CombatConfig
): number {
  const rawDamage = attacker.attack - defender.defense * combatConfig.attackDefenseFactor;
  return Math.max(combatConfig.minDamage, Math.floor(rawDamage));
}
