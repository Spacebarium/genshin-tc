import type {
  Applicability,
  DamageOccurrence,
  EvaluationContext,
  Reaction,
} from "@/engine/types/core";

function getDamageReaction(damage: DamageOccurrence): Reaction | undefined {
  switch (damage.type) {
    case "attack":
      if (damage.definition.damageFormula.type === "direct-special") {
        return damage.definition.damageFormula.reaction;
      }
      return damage.reaction;

    case "transformative-reaction":
    case "indirect-special-reaction":
      return damage.reaction;
  }
}

export function matchesApplicability(
  applicability: Applicability | undefined,
  context: EvaluationContext,
): boolean {
  if (!applicability) return true;

  if (applicability.attack) {
    if (context.occurrence.type !== "attack") {
      return false;
    }

    const restriction = applicability.attack;
    const attack = context.occurrence.definition;

    if (restriction.attackIds && !restriction.attackIds.includes(attack.id)) {
      return false;
    }

    if (restriction.elements && !restriction.elements.includes(context.occurrence.element)) {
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
    const reaction = getDamageReaction(context.occurrence);

    if (!reaction || !applicability.reactions.includes(reaction)) {
      return false;
    }
  }

  return true;
}
