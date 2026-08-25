import { calculateDirectSpecialReactionAttack } from "@/engine/calculation/calculate-direct-special-reaction-attack";
import { calculateStandardAttack } from "@/engine/calculation/calculate-standard-attack";
import { calculateTransformativeReaction } from "@/engine/calculation/calculate-transformative-reaction";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import { resolveActiveContributions } from "@/engine/calculation/resolve-active-contributions";
import { assertNever } from "@/engine/calculation/util/resolver-helpers";
import type { DamageResult, EvaluationContext } from "@/engine/types/core";

export function calculateDamage(evaluation: EvaluationContext): DamageResult {
  const { instance } = evaluation;

  switch (instance.type) {
    case "attack": {
      if (!evaluation.party.includes(instance.owner)) {
        throw new Error(`Damage owner must be a member of the evaluation party`);
      }
      const stats = createStatResolver(evaluation, instance.owner);
      const contributions = resolveActiveContributions(evaluation, instance.owner, stats);
      const { damageFormula } = instance.definition;

      switch (damageFormula.type) {
        case "standard":
          return calculateStandardAttack(instance, evaluation.enemy, contributions, stats);

        case "direct-special":
          return calculateDirectSpecialReactionAttack(
            instance,
            evaluation.enemy,
            contributions,
            stats,
          );

        default:
          return assertNever(damageFormula);
      }
    }

    case "transformative-reaction": {
      if (!evaluation.party.includes(instance.owner)) {
        throw new Error(`Damage owner must be a member of the evaluation party`);
      }
      const stats = createStatResolver(evaluation, instance.owner);
      const contributions = resolveActiveContributions(evaluation, instance.owner, stats);
      return calculateTransformativeReaction(instance, evaluation.enemy, contributions, stats);
    }

    case "special-reaction-proc":
      throw new Error("Indirect special reactions require contributor contexts.");

    default:
      return assertNever(instance);
  }
}
