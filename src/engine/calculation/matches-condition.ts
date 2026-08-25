import type { Condition, EffectInputState } from "@/engine/types/core";
import { assertNever, compare } from "@/engine/calculation/util/resolver-helpers";

export function matchesCondition(
  condition: Condition | undefined,
  inputs: EffectInputState,
): boolean {
  if (!condition) return true;

  switch (condition.type) {
    case "input-toggle": {
      const input = inputs[condition.key];
      if (typeof input !== "boolean") {
        throw new Error(`Boolean input not found: ${condition.key}`);
      }
      return input;
    }

    case "input-comparison": {
      const input = inputs[condition.key];

      if (typeof input !== "number") {
        throw new Error(`Numeric input not found: ${condition.key}`);
      }

      return compare(input, condition.operator, condition.value);
    }
  }

  return assertNever(condition);
}
