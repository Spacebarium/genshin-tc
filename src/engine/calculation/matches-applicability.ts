import type {
  Applicability,
  AttackDamageInstance,
  EvaluationContext,
  Reaction,
  SpecialReactionProcDamageInstance,
  TransformativeReactionDamageInstance,
} from "@/engine/types/core";

type DamagePayload =
  AttackDamageInstance | TransformativeReactionDamageInstance | SpecialReactionProcDamageInstance;

function getDamageReaction(damage: DamagePayload): Reaction | undefined {
  switch (damage.type) {
    case "attack":
      if (damage.definition.damageFormula.type === "direct-special") {
        return damage.definition.damageFormula.reaction;
      }
      return damage.reaction;

    case "transformative-reaction":
    case "special-reaction-proc":
      return damage.reaction;
  }
}

export function matchesApplicability(
  applicability: Applicability | undefined,
  context: EvaluationContext,
): boolean {
  if (!applicability) return true;
  const instance = "damage" in context.instance ? context.instance.damage : context.instance;

  if (applicability.attack) {
    if (instance.type !== "attack") {
      return false;
    }

    const restriction = applicability.attack;
    const attack = instance.definition;

    if (restriction.attackIds && !restriction.attackIds.includes(attack.id)) {
      return false;
    }

    if (restriction.elements && !restriction.elements.includes(instance.element)) {
      return false;
    }

    if (
      restriction.categories &&
      (attack.category === null || !restriction.categories.includes(attack.category))
    ) {
      return false;
    }

    if (restriction.formulas && !restriction.formulas.includes(attack.damageFormula.type)) {
      return false;
    }
  }

  if (applicability.reactions) {
    const reaction = getDamageReaction(instance);

    if (!reaction || !applicability.reactions.includes(reaction)) {
      return false;
    }
  }

  return true;
}
