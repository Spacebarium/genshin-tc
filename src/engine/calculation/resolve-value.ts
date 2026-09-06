import { DAMAGE_ELEMENTS, type DamageElement } from "@/engine/constants/elements";
import type {
  CharacterState,
  CharacterSubject,
  ComparisonExpression,
  ElementExpression,
  LookupKeyExpression,
  NumericExpression,
  ValueResolutionContext,
} from "@/engine/types/core";
import { assertNever, compare } from "@/engine/calculation/util/resolver-helpers";

export function resolveNumberInput(key: string, context: ValueResolutionContext): number {
  const value = context.inputs[key];
  if (typeof value !== "number") throw new Error(`Expected numeric input "${key}"`);
  return value;
}

export function resolveToggleInput(key: string, context: ValueResolutionContext): boolean {
  const value = context.inputs[key];
  if (typeof value !== "boolean") throw new Error(`Expected toggle input "${key}"`);
  return value;
}

export function resolveSelectedInput(key: string, context: ValueResolutionContext): string {
  const value = context.inputs[key];
  if (typeof value !== "string") throw new Error(`Expected selected input "${key}"`);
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

function resolveComparison(
  expression: ComparisonExpression,
  context: ValueResolutionContext,
): number | boolean | string {
  if (typeof expression !== "object") return expression;
  switch (expression.type) {
    case "toggle-input":
      return resolveToggleInput(expression.key, context);
    case "selected-input":
      return resolveSelectedInput(expression.key, context);
    default:
      return resolveValue(expression, context);
  }
}

function resolveLookupKey(
  expression: LookupKeyExpression,
  context: ValueResolutionContext,
): string {
  return typeof expression === "object" && expression.type === "selected-input"
    ? resolveSelectedInput(expression.key, context)
    : String(resolveValue(expression, context));
}

// The explicit switch is the complete, intentionally small numeric language.
// eslint-disable-next-line complexity
export function resolveValue(
  expression: NumericExpression,
  context: ValueResolutionContext,
): number {
  if (typeof expression === "number") return expression;

  switch (expression.type) {
    case "stat": {
      const character = resolveSubject(expression.subject, context);
      return expression.nonExtra
        ? context.stats.readNonExtra(character, expression.stat)
        : context.stats.read(character, expression.stat);
    }
    case "number-input":
      return resolveNumberInput(expression.key, context);
    case "constellation":
      return resolveSubject(expression.subject, context).constellation;
    case "talent-level":
      return resolveSubject(expression.subject, context).talentLevels[expression.talent];
    case "refinement":
      return resolveSubject(expression.subject, context).weapon.refinement;
    case "sum":
      return expression.values.reduce<number>(
        (result, value) => result + resolveValue(value, context),
        0,
      );
    case "product":
      return expression.values.reduce<number>(
        (result, value) => result * resolveValue(value, context),
        1,
      );
    case "min":
      return Math.min(...expression.values.map((value) => resolveValue(value, context)));
    case "max":
      return Math.max(...expression.values.map((value) => resolveValue(value, context)));
    case "branch": {
      const passes = compare(
        resolveComparison(expression.left, context),
        expression.operator,
        resolveComparison(expression.right, context),
      );
      return resolveValue(passes ? expression.pass : expression.fail, context);
    }
    case "lookup": {
      const key = resolveLookupKey(expression.key, context);
      return resolveValue(expression.values[key] ?? expression.fallback, context);
    }
    case "at": {
      const index = resolveValue(expression.index, context);
      const value = expression.values[index];
      if (!Number.isInteger(index) || value === undefined) {
        throw new Error(`Invalid parameter array index: ${index}`);
      }
      return value;
    }
  }
  return assertNever(expression);
}

function isDamageElement(value: string): value is DamageElement {
  return (DAMAGE_ELEMENTS as readonly string[]).includes(value);
}

export function resolveElement(
  expression: ElementExpression,
  context: ValueResolutionContext,
): DamageElement | undefined {
  if (expression === undefined) return undefined;
  if (typeof expression === "string") {
    if (!isDamageElement(expression)) throw new Error(`Invalid damage element: ${expression}`);
    return expression;
  }

  switch (expression.type) {
    case "selected-input": {
      const value = resolveSelectedInput(expression.key, context);
      if (!isDamageElement(value)) throw new Error(`Invalid damage element: ${value}`);
      return value;
    }
    case "branch": {
      const passes = compare(
        resolveComparison(expression.left, context),
        expression.operator,
        resolveComparison(expression.right, context),
      );
      return resolveElement(passes ? expression.pass : expression.fail, context);
    }
    case "lookup": {
      const key = resolveLookupKey(expression.key, context);
      return resolveElement(expression.values[key] ?? expression.fallback, context);
    }
  }
  return assertNever(expression);
}
