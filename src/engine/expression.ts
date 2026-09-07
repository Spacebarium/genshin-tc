import type {
  AtExpression,
  BaseDamageScaling,
  CharacterStatKey,
  CharacterSubject,
  ComparisonExpression,
  ComparisonOperator,
  ConstellationExpression,
  LookupKeyExpression,
  MaxExpression,
  MinExpression,
  NumberInputExpression,
  NumericBranchExpression,
  NumericExpression,
  NumericLookupExpression,
  ProductExpression,
  RefinementExpression,
  SelectedInputExpression,
  StatExpression,
  SumExpression,
  TalentKey,
  TalentLevelExpression,
  ToggleInputExpression,
} from "@/engine/types/core";

export function stat(
  subject: CharacterSubject,
  key: CharacterStatKey,
  options?: Pick<StatExpression, "nonExtra">,
): StatExpression {
  return { type: "stat", subject, stat: key, ...options };
}

export function inputNumber(key: string): NumberInputExpression {
  return { type: "number-input", key };
}

export function inputToggle(key: string): ToggleInputExpression {
  return { type: "toggle-input", key };
}

export function selected(key: string): SelectedInputExpression {
  return { type: "selected-input", key };
}

export function constellation(subject: CharacterSubject): ConstellationExpression {
  return { type: "constellation", subject };
}

export function talentLevel(subject: CharacterSubject, talent: TalentKey): TalentLevelExpression {
  return { type: "talent-level", subject, talent };
}

export function refinement(subject: CharacterSubject): RefinementExpression {
  return { type: "refinement", subject };
}

export function sum(...values: readonly NumericExpression[]): SumExpression {
  return { type: "sum", values };
}

export function prod(...values: readonly NumericExpression[]): ProductExpression {
  return { type: "product", values };
}

export function min(...values: readonly NumericExpression[]): MinExpression {
  return { type: "min", values };
}

export function max(...values: readonly NumericExpression[]): MaxExpression {
  return { type: "max", values };
}

function branch(
  left: ComparisonExpression,
  operator: ComparisonOperator,
  right: ComparisonExpression,
  pass: NumericExpression,
  fail: NumericExpression,
): NumericBranchExpression {
  return { type: "branch", left, operator, right, pass, fail };
}

type BooleanComparisonExpression = ToggleInputExpression | boolean;
type StringComparisonExpression = SelectedInputExpression | string;

export function eq(
  left: NumericExpression,
  right: NumericExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function eq(
  left: BooleanComparisonExpression,
  right: BooleanComparisonExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function eq(
  left: StringComparisonExpression,
  right: StringComparisonExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function eq(
  left: ComparisonExpression,
  right: ComparisonExpression,
  pass: NumericExpression,
  fail: NumericExpression = 0,
): NumericBranchExpression {
  return branch(left, "==", right, pass, fail);
}

export function neq(
  left: NumericExpression,
  right: NumericExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function neq(
  left: BooleanComparisonExpression,
  right: BooleanComparisonExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function neq(
  left: StringComparisonExpression,
  right: StringComparisonExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function neq(
  left: ComparisonExpression,
  right: ComparisonExpression,
  pass: NumericExpression,
  fail: NumericExpression = 0,
): NumericBranchExpression {
  return branch(left, "!=", right, pass, fail);
}

type OrderingHelper = (
  left: NumericExpression,
  right: NumericExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
) => NumericBranchExpression;

function ordering(operator: "<" | "<=" | ">" | ">="): OrderingHelper {
  return (left, right, pass, fail = 0) => branch(left, operator, right, pass, fail);
}

export const lt = ordering("<");
export const lte = ordering("<=");
export const gt = ordering(">");
export const gte = ordering(">=");

export function at(values: readonly number[], index: NumericExpression): AtExpression {
  return { type: "at", values, index };
}

export function lookup(
  key: LookupKeyExpression,
  values: Readonly<Record<string, NumericExpression>>,
  fallback: NumericExpression,
): NumericLookupExpression {
  return { type: "lookup", key, values, fallback };
}

export function talentDamageScaling(
  stat: BaseDamageScaling["stat"],
  talent: TalentKey,
  values: readonly number[],
): BaseDamageScaling {
  return {
    stat,
    multiplier: at(values, talentLevel("damage-owner", talent)),
  };
}
