import type { Condition, EffectInputState } from "@/engine/types/core";
import { assertNever, compare } from "@/engine/calculation/util/resolver-helpers";

export function matchesCondition(
  condition: Condition | undefined,
  inputs: EffectInputState,
): boolean {
  if (!condition) {
    return true;
  }

  switch (condition.type) {
    case "input-toggle":
      return inputs[condition.key] === true;

    case "input-comparison": {
      const input = inputs[condition.key];

      if (typeof input !== "number") {
        return false;
      }

      return compare(input, condition.operator, condition.value);
    }
  }

  return assertNever(condition);
}
