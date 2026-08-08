import type {
  BasicStats,
  CharacterModifier,
  CharacterStatKey,
  ComparisonOperator,
  EffectInputState,
  EnemyModifier,
  ResolvedEnemyStats,
  ModifierCondition,
  ModifierValue,
  ModifierValueContext,
  ResolvedCharacterStats,
  ValueFactor,
  ResolvedAttackStats,
  AttackModifier,
  AttackDefinition,
  Modifier,
} from "./types/core";

function assertNever(value: never): never {
  throw new Error(`Unhandled value factor: ${JSON.stringify(value)}`);
}

function compareNumbers(
  left: number,
  operator: ComparisonOperator,
  right: number,
): boolean {
  switch (operator) {
    case "<":
      return left < right;
    case "<=":
      return left <= right;
    case "==":
      return left === right;
    case ">=":
      return left >= right;
    case ">":
      return left > right;
  }

  return assertNever(operator);
}

function resolveBasicStat(stats: BasicStats, stat: CharacterStatKey): number {
  switch (stat) {
    case "hp":
    case "atk":
    case "def":
      return (
        stats.base[stat] * (1 + stats.percent[stat]) + stats.additive[stat]
      );

    case "em":
    case "critRate":
    case "critDamage":
    case "energyRecharge":
      return stats.additive[stat];
  }

  return assertNever(stat);
}

function resolveValueFactor(
  factor: ValueFactor,
  context: ModifierValueContext,
): number {
  switch (factor.type) {
    case "constant":
      return factor.value;

    case "stat":
      return resolveBasicStat(context.character.basic, factor.stat);

    case "stat-above-baseline":
      return Math.max(
        0,
        resolveBasicStat(context.character.basic, factor.stat) -
          factor.baseline,
      );

    case "input": {
      const rawValue = context.inputs[factor.key];

      if (typeof rawValue !== "number") {
        throw new Error(`Expected numeric input for "${factor.key}"`);
      }

      return Math.min(rawValue, factor.maxInputValue ?? Infinity);
    }

    case "talent": {
      const level = context.character.talentLevels[factor.talent];
      const value = factor.values[level - 1];

      if (value === undefined) {
        throw new Error(`No value for ${factor.talent} talent level ${level}`);
      }

      return value;
    }

    case "refinement": {
      const resolved = factor.values[context.weapon.refinement - 1];

      if (resolved === undefined) {
        throw new Error(
          `No value for refinement rank ${context.weapon.refinement}`,
        );
      }

      return resolved;
    }
  }

  return assertNever(factor);
}

function resolveModifierValue(
  value: ModifierValue,
  context: ModifierValueContext,
): number {
  switch (value.type) {
    case "constant":
      return value.value;

    case "product":
      return value.factors.reduce(
        (result, factor) => result * resolveValueFactor(factor, context),
        1,
      );

    case "stacked": {
      const rawStacks = context.inputs[value.key];

      if (typeof rawStacks !== "number") {
        throw new Error(`Expected numeric stack input "${value.key}"`);
      }

      if (!Number.isInteger(rawStacks)) {
        throw new Error(
          `Expected integer stack input "${value.key}", received ${rawStacks}`,
        );
      }

      const stacks = Math.min(Math.max(0, rawStacks), value.maxStacks);
      const perStack = resolveModifierValue(value.valuePerStack, context);

      return stacks * perStack;
    }

    case "capped":
      return Math.min(
        resolveModifierValue(value.value, context),
        resolveModifierValue(value.maximum, context),
      );

    case "input-lookup": {
      const input = context.inputs[value.key];

      if (typeof input !== "number") {
        throw new Error(`Expected numeric input "${value.key}"`);
      }

      const selectedValue = value.values[input];

      if (selectedValue === undefined) {
        throw new Error(
          `No lookup value for "${value.key}" with input ${input}`,
        );
      }

      return resolveModifierValue(selectedValue, context);
    }

    case "input-branch": {
      const input = context.inputs[value.key];

      if (typeof input !== "number") {
        throw new Error(`Expected numeric input "${value.key}"`);
      }

      const matchingCase = value.cases.find((branch) =>
        compareNumbers(input, branch.operator, branch.value),
      );

      if (!matchingCase) {
        throw new Error(
          `No branch matched input "${value.key}" with value ${input}`,
        );
      }

      return resolveModifierValue(matchingCase.result, context);
    }
  }

  return assertNever(value);
}

function resolveModifierCondition(
  condition: ModifierCondition,
  inputs: EffectInputState,
): boolean {
  switch (condition.type) {
    case "input-toggle": {
      const value = inputs[condition.key];

      if (typeof value !== "boolean") {
        throw new Error(`Expected boolean input "${condition.key}"`);
      }

      return value;
    }

    case "input-comparison": {
      const value = inputs[condition.key];

      if (typeof value !== "number") {
        throw new Error(`Expected numeric input "${condition.key}"`);
      }

      return compareNumbers(value, condition.operator, condition.value);
    }
  }

  return assertNever(condition);
}

function applyCharacterModifier(
  modifier: CharacterModifier,
  value: number,
  stats: ResolvedCharacterStats,
): void {
  switch (modifier.type) {
    case "base-stat":
      stats.basic.base[modifier.stat] += value;
      return;

    case "percent-stat":
      stats.basic.percent[modifier.stat] += value;
      return;

    case "additive-stat":
      stats.basic.additive[modifier.stat] += value;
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

    case "special-reaction-coefficient":
      stats.specialReactions.reactionCoefficients[modifier.reaction] += value;
      return;

    case "special-reaction-base-damage-bonus":
      stats.specialReactions.baseDamageBonuses[modifier.reaction] =
        (stats.specialReactions.baseDamageBonuses[modifier.reaction] ?? 0) +
        value;
      return;

    case "special-reaction-bonus":
      stats.specialReactions.reactionBonuses[modifier.reaction] =
        (stats.specialReactions.reactionBonuses[modifier.reaction] ?? 0) +
        value;
      return;

    case "special-reaction-additive-base-damage":
      stats.specialReactions.additiveBaseDamage[modifier.reaction] =
        (stats.specialReactions.additiveBaseDamage[modifier.reaction] ?? 0) +
        value;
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

function doesAttackModifierApply(
  modifier: AttackModifier,
  attack: AttackDefinition,
): boolean {
  switch (modifier.type) {
    case "additive-base-damage":
      if (modifier.element !== undefined && modifier.element !== attack.element)
        return false;
      if (
        modifier.category !== undefined &&
        modifier.category !== attack.category
      )
        return false;
      return true;

    case "base-damage-multiplier":
      return modifier.attackIds.includes(attack.id);
  }

  return assertNever(modifier);
}

function applyModifier(
  modifier: Modifier,
  value: number,
  character: ResolvedCharacterStats,
  enemy: ResolvedEnemyStats,
  attack: ResolvedAttackStats,
): void {
  switch (modifier.type) {
    case "base-stat":
    case "percent-stat":
    case "additive-stat":
    case "damage-bonus":
    case "special-reaction-coefficient":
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
