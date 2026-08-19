import type {
  AttackDefinition,
  AttackModifier,
  CharacterModifier,
  EnemyModifier,
  Modifier,
  ResolvedAttackStats,
  ResolvedCharacterStats,
  ResolvedEnemyStats,
} from "@/engine/types/core";

import { assertNever } from "@/engine/resolve-modifier";

function applyCharacterModifier(
  modifier: CharacterModifier,
  value: number,
  stats: ResolvedCharacterStats,
): void {
  switch (modifier.type) {
    case "stat":
      stats.basic[modifier.stat] += value;
      return;

    case "damage-bonus":
      if (modifier.element !== undefined) {
        stats.damageBonuses.byElement[modifier.element] =
          (stats.damageBonuses.byElement[modifier.element] ?? 0) + value;
        return;
      }

      if (modifier.category !== undefined) {
        stats.damageBonuses.byCategory[modifier.category] =
          (stats.damageBonuses.byCategory[modifier.category] ?? 0) + value;
        return;
      }

      stats.damageBonuses.all += value;
      return;

    case "special-reaction-coefficient-override":
      stats.specialReactions.reactionCoefficients[modifier.reaction] += value;
      return;

    case "special-reaction-base-damage-bonus":
      stats.specialReactions.baseDamageBonuses[modifier.reaction] =
        (stats.specialReactions.baseDamageBonuses[modifier.reaction] ?? 0) + value;
      return;

    case "special-reaction-bonus":
      stats.specialReactions.reactionBonuses[modifier.reaction] =
        (stats.specialReactions.reactionBonuses[modifier.reaction] ?? 0) + value;
      return;

    case "special-reaction-additive-base-damage":
      stats.specialReactions.additiveBaseDamage[modifier.reaction] =
        (stats.specialReactions.additiveBaseDamage[modifier.reaction] ?? 0) + value;
      return;
  }

  return assertNever(modifier);
}

function applyEnemyModifier(
  modifier: EnemyModifier,
  value: number,
  enemy: ResolvedEnemyStats,
): void {
  switch (modifier.type) {
    case "resistance-reduction":
      enemy.resistanceReduction[modifier.element] =
        (enemy.resistanceReduction[modifier.element] ?? 0) + value;
      return;

    case "defense-reduction":
      enemy.defenseReduction += value;
      return;
  }

  return assertNever(modifier);
}

function applyAttackModifier(
  modifier: AttackModifier,
  value: number,
  stats: ResolvedAttackStats,
): void {
  switch (modifier.type) {
    case "additive-base-damage":
      stats.additiveBaseDamage += value;
      return;

    case "base-damage-multiplier":
      stats.baseDamageMultiplier += value;
      return;
  }

  return assertNever(modifier);
}

function doesAttackModifierApply(modifier: AttackModifier, attack: AttackDefinition): boolean {
  switch (modifier.type) {
    case "additive-base-damage":
      if (modifier.element !== undefined && modifier.element !== attack.element) return false;
      if (modifier.category !== undefined && modifier.category !== attack.category) return false;
      return true;

    case "base-damage-multiplier":
      return modifier.attackIds.includes(attack.id);
  }

  return assertNever(modifier);
}

export function applyModifier(
  modifier: Modifier,
  value: number,
  character: ResolvedCharacterStats,
  enemy: ResolvedEnemyStats,
  attack: ResolvedAttackStats,
): void {
  switch (modifier.type) {
    case "stat":
    case "damage-bonus":
    case "special-reaction-coefficient-override":
    case "special-reaction-base-damage-bonus":
    case "special-reaction-bonus":
    case "special-reaction-additive-base-damage":
      applyCharacterModifier(modifier, value, character);
      return;

    case "resistance-reduction":
    case "defense-reduction":
      applyEnemyModifier(modifier, value, enemy);
      return;

    case "additive-base-damage":
    case "base-damage-multiplier":
      applyAttackModifier(modifier, value, attack);
      return;
  }

  return assertNever(modifier);
}
