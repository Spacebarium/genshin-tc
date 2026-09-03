import { buildDirectSpecialReactionDamageInputs } from "@/engine/calculation/build-direct-special-reaction-damage-inputs";
import { buildStandardDamageInputs } from "@/engine/calculation/build-standard-damage-inputs";
import { buildTransformativeReactionDamageInputs } from "@/engine/calculation/build-transformative-reaction-damage-inputs";
import { calculateDirectSpecialReactionDamage } from "@/engine/calculation/calculate-direct-special-reaction-damage";
import { calculateIndirectSpecialReaction } from "@/engine/calculation/calculate-indirect-special-reaction";
import { calculateStandardDamage } from "@/engine/calculation/calculate-standard-damage";
import { calculateTransformativeReactionDamage } from "@/engine/calculation/calculate-transformative-reaction-damage";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import { resolveActiveContributions } from "@/engine/calculation/resolve-active-contributions";
import { isAttackAvailable } from "@/engine/calculation/resolve-attack-element";
import { assertNever } from "@/engine/calculation/util/resolver-helpers";
import type {
  AttackEvaluationContext,
  DamageResult,
  EvaluationContext,
  StatResolver,
} from "@/engine/types/core";

export function calculateAttackDamage(
  evaluation: AttackEvaluationContext,
  attackStatResolver?: StatResolver,
): DamageResult {
  const { instance } = evaluation;
  if (!isAttackAvailable(instance, instance.owner)) {
    throw new Error(
      `Attack "${instance.definition.id}" requires constellation ${instance.definition.minConstellation}`,
    );
  }
  const liveStatResolver = createStatResolver(evaluation, instance.owner);
  const selectedAttackStatResolver = attackStatResolver ?? liveStatResolver;
  const contributions = resolveActiveContributions(evaluation, instance.owner, liveStatResolver);
  const { damageFormula } = instance.definition;

  switch (damageFormula.type) {
    case "standard":
      return calculateStandardDamage(
        buildStandardDamageInputs(
          instance,
          evaluation.enemy,
          contributions,
          liveStatResolver,
          selectedAttackStatResolver,
        ),
      );
    case "direct-special":
      return calculateDirectSpecialReactionDamage(
        buildDirectSpecialReactionDamageInputs(
          instance,
          evaluation.enemy,
          contributions,
          selectedAttackStatResolver,
        ),
      );
    default:
      return assertNever(damageFormula);
  }
}

export function calculateDamage(evaluation: EvaluationContext): DamageResult {
  const { instance } = evaluation;

  switch (instance.type) {
    case "attack": {
      return calculateAttackDamage({ ...evaluation, instance });
    }

    case "transformative-reaction": {
      const statResolver = createStatResolver(evaluation, instance.owner);
      const contributions = resolveActiveContributions(evaluation, instance.owner, statResolver);
      return calculateTransformativeReactionDamage(
        buildTransformativeReactionDamageInputs(
          instance,
          evaluation.enemy,
          contributions,
          statResolver,
        ),
      );
    }

    case "special-reaction-proc":
      return calculateIndirectSpecialReaction({ ...evaluation, instance });

    default:
      return assertNever(instance);
  }
}
