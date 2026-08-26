import { buildDirectSpecialReactionDamageInputs } from "@/engine/calculation/build-direct-special-reaction-damage-inputs";
import { buildStandardDamageInputs } from "@/engine/calculation/build-standard-damage-inputs";
import { buildTransformativeReactionDamageInputs } from "@/engine/calculation/build-transformative-reaction-damage-inputs";
import { calculateDirectSpecialReactionDamage } from "@/engine/calculation/calculate-direct-special-reaction-damage";
import { calculateStandardDamage } from "@/engine/calculation/calculate-standard-damage";
import { calculateTransformativeReactionDamage } from "@/engine/calculation/calculate-transformative-reaction-damage";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import { resolveActiveContributions } from "@/engine/calculation/resolve-active-contributions";
import { assertNever } from "@/engine/calculation/util/resolver-helpers";
import type { DamageResult, EvaluationContext } from "@/engine/types/core";

export function calculateDamage(evaluation: EvaluationContext): DamageResult {
  const { instance } = evaluation;

  switch (instance.type) {
    case "attack": {
      const stats = createStatResolver(evaluation, instance.owner);
      const contributions = resolveActiveContributions(evaluation, instance.owner, stats);
      const { damageFormula } = instance.definition;

      switch (damageFormula.type) {
        case "standard":
          return calculateStandardDamage(
            buildStandardDamageInputs(
              instance,
              evaluation.party,
              evaluation.enemy,
              contributions,
              stats,
            ),
          );

        case "direct-special":
          return calculateDirectSpecialReactionDamage(
            buildDirectSpecialReactionDamageInputs(
              instance,
              evaluation.party,
              evaluation.enemy,
              contributions,
              stats,
            ),
          );

        default:
          return assertNever(damageFormula);
      }
    }

    case "transformative-reaction": {
      const stats = createStatResolver(evaluation, instance.owner);
      const contributions = resolveActiveContributions(evaluation, instance.owner, stats);
      return calculateTransformativeReactionDamage(
        buildTransformativeReactionDamageInputs(
          instance,
          evaluation.enemy,
          contributions,
          stats,
        ),
      );
    }

    case "special-reaction-proc":
      throw new Error("Indirect special reactions require contributor contexts.");

    default:
      return assertNever(instance);
  }
}
