import { calculateDirectSpecialReactionAttack } from "@/engine/calculation/calculate-direct-special-reaction-attack";
import { calculateStandardAttack } from "@/engine/calculation/calculate-standard-attack";
import { calculateTransformativeReaction } from "@/engine/calculation/calculate-transformative-reaction";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import { resolveActiveContributions } from "@/engine/calculation/resolve-active-contributions";
import { assertNever } from "@/engine/calculation/util/resolver-helpers";
import type { DamageResult, EvaluationContext } from "@/engine/types/core";

export function calculateDamage(evaluation: EvaluationContext): DamageResult {
  const { instance } = evaluation;
  if (!("damage" in instance)) {
    throw new Error("Indirect special reactions require contributor contexts.");
  }
  if (!evaluation.party.includes(instance.owner)) {
    throw new Error(`Damage owner must be a member of the evaluation party`);
  }
  const stats = createStatResolver(evaluation);
  const contributions = resolveActiveContributions(evaluation, instance.owner, stats);
  const damage = instance.damage;

  switch (damage.type) {
    case "attack": {
      const { damageFormula } = damage.definition;

      switch (damageFormula.type) {
        case "standard":
          return calculateStandardAttack(evaluation, contributions, stats);

        case "direct-special":
          return calculateDirectSpecialReactionAttack(evaluation, contributions, stats);

        default:
          return assertNever(damageFormula);
      }
    }

    case "transformative-reaction":
      return calculateTransformativeReaction(evaluation, contributions, stats);

    default:
      return assertNever(damage);
  }
}
