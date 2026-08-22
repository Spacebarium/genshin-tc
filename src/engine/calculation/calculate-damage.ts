import { calculateDirectSpecialReactionAttack } from "@/engine/calculation/calculate-direct-special-reaction-attack";
import { calculateStandardAttack } from "@/engine/calculation/calculate-standard-attack";
import { calculateTransformativeReaction } from "@/engine/calculation/calculate-transformative-reaction";
import { assertNever } from "@/engine/calculation/util/resolver-helpers";
import type { DamageResult, EvaluationContext, ResolvedContribution } from "@/engine/types/core";

export function calculateDamage(
  evaluation: EvaluationContext,
  contributions: readonly ResolvedContribution[],
): DamageResult {
  const { instance } = evaluation;

  switch (instance.type) {
    case "attack": {
      const { damageFormula } = instance.definition;

      switch (damageFormula.type) {
        case "standard":
          return calculateStandardAttack(evaluation, contributions);

        case "direct-special":
          return calculateDirectSpecialReactionAttack(evaluation, contributions);

        default:
          return assertNever(damageFormula);
      }
    }

    case "transformative-reaction":
      return calculateTransformativeReaction(evaluation, contributions);

    case "special-reaction-proc":
      throw new Error("Indirect special reactions require contributor contexts.");

    default:
      return assertNever(instance);
  }
}
