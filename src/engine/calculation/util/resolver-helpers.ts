import type { ComparisonOperator } from "@/engine/types/core";

export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`);
}

type Comparable = number | boolean | string;

const COMPARATORS: Record<ComparisonOperator, (left: Comparable, right: Comparable) => boolean> = {
  "<": (left, right) => typeof left === "number" && typeof right === "number" && left < right,
  "<=": (left, right) => typeof left === "number" && typeof right === "number" && left <= right,
  "==": (left, right) => left === right,
  "!=": (left, right) => left !== right,
  ">=": (left, right) => typeof left === "number" && typeof right === "number" && left >= right,
  ">": (left, right) => typeof left === "number" && typeof right === "number" && left > right,
};

export function compare(
  left: Comparable,
  operator: ComparisonOperator,
  right: Comparable,
): boolean {
  return COMPARATORS[operator](left, right);
}
