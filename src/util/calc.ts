import type { ComparisonOperator } from "@/engine/types/core";

export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`);
}

export function compare(left: number, operator: ComparisonOperator, right: number): boolean {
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
