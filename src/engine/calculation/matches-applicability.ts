import type { DamageElement } from "@/engine/constants/elements";
import type {
  Applicability,
  DamageInstance,
  EvaluationContext,
  Reaction,
} from "@/engine/types/core";

function matchesElements(
  elements: readonly DamageElement[] | undefined,
  instance: DamageInstance,
): boolean {
  return elements === undefined || elements.includes(instance.element);
}

function matchesAttack(applicability: Applicability["attack"], instance: DamageInstance): boolean {
  if (applicability === undefined) return true;
  if (instance.type !== "attack") return false;

  const attack = instance.definition;

  if (applicability.attackIds !== undefined && !applicability.attackIds.includes(attack.id)) {
    return false;
  }

  if (
    applicability.categories !== undefined &&
    (attack.category === null || !applicability.categories.includes(attack.category))
  ) {
    return false;
  }

  if (
    applicability.formulas !== undefined &&
    !applicability.formulas.includes(attack.damageFormula.type)
  ) {
    return false;
  }

  return true;
}

function matchesReactions(
  reactions: readonly Reaction[] | undefined,
  instance: DamageInstance,
): boolean {
  if (reactions === undefined) return true;

  const reaction = getDamageReaction(instance);
  return reaction !== undefined && reactions.includes(reaction);
}

function getDamageReaction(damage: DamageInstance): Reaction | undefined {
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
  if (applicability === undefined) return true;

  const instance = context.instance;

  return (
    matchesElements(applicability.elements, instance) &&
    matchesAttack(applicability.attack, instance) &&
    matchesReactions(applicability.reactions, instance)
  );
}
