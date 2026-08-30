import type {
  CharacterState,
  CharacterSubject,
  AttackFormulaContext,
  ValueExpression,
  ValueResolutionContext,
} from "@/engine/types/core";
import { assertNever, compare } from "@/engine/calculation/util/resolver-helpers";

type ExpressionContext = {
  inputs: ValueResolutionContext["inputs"];
  resolveCharacter(subject: CharacterSubject): CharacterState;
  readStat(
    subject: CharacterSubject,
    stat: import("@/engine/types/core").CharacterStatKey,
    nonExtra?: true,
  ): number;
};

function resolveNumericInput(key: string, context: ExpressionContext): number {
  const value = context.inputs[key];

  if (typeof value !== "number") {
    throw new Error(`Numeric input not found: ${key}`);
  }

  return value;
}

function resolveSubject(
  subject: CharacterSubject,
  context: ValueResolutionContext,
): CharacterState {
  switch (subject) {
    case "effect-owner":
      if (context.effectOwner === undefined) {
        throw new Error(
          `"effect-owner" cannot be resolved because this effect has no character owner`,
        );
      }
      return context.effectOwner;

    case "damage-owner":
      return context.damageOwner;
  }

  return assertNever(subject);
}

function resolveExpression(expression: ValueExpression, context: ExpressionContext): number {
  switch (expression.type) {
    case "constant":
      return expression.value;

    case "product":
      return expression.factors.reduce((result, factor) => {
        switch (factor.type) {
          case "constant":
            return result * factor.value;

          case "stat": {
            const stat = context.readStat(factor.subject, factor.stat, factor.nonExtra);

            if (factor.baseline === undefined) return result * stat;
            return result * Math.max(0, stat - factor.baseline);
          }

          case "talent": {
            const character = context.resolveCharacter(factor.subject);
            const level = character.talentLevels[factor.talent];
            return result * factor.values[level];
          }

          case "refinement": {
            const character = context.resolveCharacter(factor.subject);
            const refinement = character.weapon.refinement;
            return result * factor.values[refinement];
          }

          case "input": {
            return result * resolveNumericInput(factor.key, context);
          }
        }

        return assertNever(factor);
      }, 1);

    case "input-lookup": {
      const input = resolveNumericInput(expression.key, context);
      const value = expression.values[input];

      if (!value) {
        throw new Error(`No lookup value for input "${expression.key}": ${input}`);
      }

      return resolveExpression(value, context);
    }

    case "stacked": {
      const stacks = resolveNumericInput(expression.key, context);
      return stacks * resolveExpression(expression.valuePerStack, context);
    }

    case "input-branch": {
      const input = resolveNumericInput(expression.key, context);
      const branch = expression.cases.find((candidate) =>
        compare(input, candidate.operator, candidate.value),
      );

      if (!branch) {
        throw new Error(`No branch matched input "${expression.key}": ${input}`);
      }

      return resolveExpression(branch.result, context);
    }

    case "capped":
      return Math.min(
        resolveExpression(expression.value, context),
        resolveExpression(expression.maximum, context),
      );
  }

  return assertNever(expression);
}

export function resolveValue(expression: ValueExpression, context: ValueResolutionContext): number {
  return resolveExpression(expression, {
    inputs: context.inputs,
    resolveCharacter: (subject) => resolveSubject(subject, context),
    readStat: (subject, stat, nonExtra) => {
      const character = resolveSubject(subject, context);
      return nonExtra
        ? context.stats.readNonExtra(character, stat)
        : context.stats.read(character, stat);
    },
  });
}

export function resolveAttackFormulaValue(
  expression: ValueExpression,
  context: AttackFormulaContext,
): number {
  const resolveAttacker = (subject: CharacterSubject): CharacterState => {
    if (subject === "effect-owner") {
      throw new Error(`"effect-owner" cannot be resolved in an intrinsic attack formula`);
    }
    return context.attacker;
  };

  return resolveExpression(expression, {
    inputs: context.inputs,
    resolveCharacter: resolveAttacker,
    readStat: (subject, stat, nonExtra) => {
      resolveAttacker(subject);
      return nonExtra ? context.stats.readNonExtra(stat) : context.stats.read(stat);
    },
  });
}
