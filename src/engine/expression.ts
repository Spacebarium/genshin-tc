import type {
  AtExpression,
  BaseDamageScaling,
  BranchExpression,
  CharacterStatKey,
  CharacterSubject,
  ConstellationExpression,
  ElementBranchExpression,
  ElementExpression,
  ElementLookupExpression,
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

function branch<T>(
  left: BranchExpression<T>["left"],
  operator: BranchExpression<T>["operator"],
  right: BranchExpression<T>["right"],
  pass: T,
  fail: T,
): BranchExpression<T> {
  return { type: "branch", left, operator, right, pass, fail };
}

type DiscreteComparisonExpression =
  ToggleInputExpression | SelectedInputExpression | boolean | string;

export function eq(
  left: NumericExpression,
  right: NumericExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function eq(
  left: DiscreteComparisonExpression,
  right: DiscreteComparisonExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function eq(
  left: NumericExpression | DiscreteComparisonExpression,
  right: NumericExpression | DiscreteComparisonExpression,
  pass: ElementExpression,
  fail: ElementExpression,
): ElementBranchExpression;
export function eq(
  left: BranchExpression<NumericExpression | ElementExpression>["left"],
  right: BranchExpression<NumericExpression | ElementExpression>["right"],
  pass: NumericExpression | ElementExpression,
  fail?: NumericExpression | ElementExpression,
): BranchExpression<NumericExpression | ElementExpression> {
  return branch(left, "==", right, pass, arguments.length >= 4 ? fail : 0);
}

export function neq(
  left: NumericExpression,
  right: NumericExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function neq(
  left: DiscreteComparisonExpression,
  right: DiscreteComparisonExpression,
  pass: NumericExpression,
  fail?: NumericExpression,
): NumericBranchExpression;
export function neq(
  left: NumericExpression | DiscreteComparisonExpression,
  right: NumericExpression | DiscreteComparisonExpression,
  pass: ElementExpression,
  fail: ElementExpression,
): ElementBranchExpression;
export function neq(
  left: BranchExpression<NumericExpression | ElementExpression>["left"],
  right: BranchExpression<NumericExpression | ElementExpression>["right"],
  pass: NumericExpression | ElementExpression,
  fail?: NumericExpression | ElementExpression,
): BranchExpression<NumericExpression | ElementExpression> {
  return branch(left, "!=", right, pass, arguments.length >= 4 ? fail : 0);
}

type OrderingHelper = {
  (
    left: NumericExpression,
    right: NumericExpression,
    pass: NumericExpression,
    fail?: NumericExpression,
  ): NumericBranchExpression;
  (
    left: NumericExpression,
    right: NumericExpression,
    pass: ElementExpression,
    fail: ElementExpression,
  ): ElementBranchExpression;
};

function ordering(operator: "<" | "<=" | ">" | ">="): OrderingHelper {
  return ((
    ...args:
      | [NumericExpression, NumericExpression, NumericExpression | ElementExpression]
      | [
          NumericExpression,
          NumericExpression,
          NumericExpression | ElementExpression,
          NumericExpression | ElementExpression,
        ]
  ) => {
    const [left, right, pass] = args;
    const fail = args.length === 4 ? args[3] : 0;
    return branch(left, operator, right, pass, fail);
  }) as OrderingHelper;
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
): NumericLookupExpression;
export function lookup(
  key: LookupKeyExpression,
  values: Readonly<Record<string, ElementExpression>>,
  fallback: ElementExpression,
): ElementLookupExpression;
export function lookup(
  key: LookupKeyExpression,
  values: Readonly<Record<string, NumericExpression | ElementExpression>>,
  fallback: NumericExpression | ElementExpression,
): NumericLookupExpression | ElementLookupExpression {
  return { type: "lookup", key, values, fallback } as
    NumericLookupExpression | ElementLookupExpression;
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
