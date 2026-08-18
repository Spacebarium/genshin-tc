import type {
  CharacterSubject,
  CharacterState,
  ComparisonOperator,
  ValueExpression,
  ValueResolutionContext,
} from "@/engine/types/core";
import { readCharacterStat } from "@/engine/calculation/read-character-stat";
import { assertNever } from "@/util/assert-never";

function resolveNumericInput(key: string, context: ValueResolutionContext): number {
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
  if (subject === "effect-owner") {
    if (!context.effectOwner) {
      throw new Error("Value expression requires an effect owner");
    }

    return context.effectOwner;
  }

  if (subject === "attack-owner") return context.attackOwner;
  if (subject === "recipient") return context.recipient;

  const character = context.characters?.[subject.id];

  if (!character) {
    throw new Error(`Character not found: ${subject.id}`);
  }

  return character;
}

function compare(left: number, operator: ComparisonOperator, right: number): boolean {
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

export function resolveValue(expression: ValueExpression, context: ValueResolutionContext): number {
  switch (expression.type) {
    case "constant":
      return expression.value;

    case "product":
      return expression.factors.reduce((result, factor) => {
        switch (factor.type) {
          case "constant":
            return result * factor.value;

          case "stat": {
            const character = resolveSubject(factor.subject, context);
            return result * readCharacterStat(character.calculation, factor.stat);
          }

          case "stat-above-baseline": {
            const character = resolveSubject(factor.subject, context);
            const stat = readCharacterStat(character.calculation, factor.stat);
            return result * Math.max(0, stat - factor.baseline);
          }

          case "talent": {
            const character = resolveSubject(factor.subject, context);
            const level = character.talentLevels[factor.talent];
            return result * factor.values[level];
          }

          case "refinement": {
            const character = resolveSubject(factor.subject, context);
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

      return resolveValue(value, context);
    }

    case "stacked": {
      const stacks = resolveNumericInput(expression.key, context);
      return stacks * resolveValue(expression.valuePerStack, context);
    }

    case "input-branch": {
      const input = resolveNumericInput(expression.key, context);
      const branch = expression.cases.find((candidate) =>
        compare(input, candidate.operator, candidate.value),
      );

      if (!branch) {
        throw new Error(`No branch matched input "${expression.key}": ${input}`);
      }

      return resolveValue(branch.result, context);
    }

    case "capped":
      return Math.min(
        resolveValue(expression.value, context),
        resolveValue(expression.maximum, context),
      );
  }

  return assertNever(expression);
}
