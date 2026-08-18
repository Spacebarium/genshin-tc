import type { Applicability, EvaluationContext } from "../types/core";

export function matchesApplicability(
  applicability: Applicability | undefined,
  context: EvaluationContext,
): boolean {
  if (!applicability) {
    return true;
  }

  if (applicability.attack) {
    if (!context.attack) {
      return false;
    }

    const { attackIds, elements, categories, formulas } = applicability.attack;

    const attack = context.attack.definition;

    if (attackIds && !attackIds.includes(attack.id)) {
      return false;
    }

    if (elements && !elements.includes(attack.element)) {
      return false;
    }

    if (categories && (attack.category === null || !categories.includes(attack.category))) {
      return false;
    }

    if (formulas && !formulas.includes(attack.damageFormula.type)) {
      return false;
    }
  }

  // Leave applicability.reactions unimplemented for the moment.
  // The current EvaluationContext cannot represent every Reaction type.

  return true;
}
