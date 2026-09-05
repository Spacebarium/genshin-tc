import type { DamageElement } from "@/engine/constants/elements";
import type {
  Applicability,
  AttackApplicability,
  AttackDefinition,
  CharacterGroup,
  DamageInstance,
  Reaction,
} from "@/engine/types/core";

function matchesElements(
  elements: readonly DamageElement[] | undefined,
  instance: DamageInstance,
): boolean {
  return elements === undefined || elements.includes(instance.element);
}

export function matchesAttackApplicability(
  applicability: AttackApplicability | undefined,
  definition: AttackDefinition,
): boolean {
  if (applicability === undefined) return true;
  if (applicability.attackIds !== undefined && !applicability.attackIds.includes(definition.id)) {
    return false;
  }

  if (
    applicability.categories !== undefined &&
    (definition.category === null || !applicability.categories.includes(definition.category))
  ) {
    return false;
  }

  if (
    applicability.formulas !== undefined &&
    !applicability.formulas.includes(definition.damageFormula.type)
  ) {
    return false;
  }

  return true;
}

function matchesAttack(applicability: Applicability["attack"], instance: DamageInstance): boolean {
  if (applicability === undefined) return true;
  return instance.type === "attack"
    ? matchesAttackApplicability(applicability, instance.definition)
    : false;
}

function matchesReactions(
  reactions: readonly Reaction[] | undefined,
  instance: DamageInstance,
): boolean {
  if (reactions === undefined) return true;

  const reaction = getDamageReaction(instance);
  return reaction !== undefined && reactions.includes(reaction);
}

function matchesCharacterGroups(
  groups: readonly CharacterGroup[] | undefined,
  instance: DamageInstance,
): boolean {
  if (groups === undefined) return true;

  const owners =
    instance.type === "special-reaction-proc" ? instance.contributors : [instance.owner];
  return groups.some((group) => owners.some((owner) => owner.characterGroups.includes(group)));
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
  instance: DamageInstance,
): boolean {
  if (applicability === undefined) return true;

  return (
    matchesElements(applicability.elements, instance) &&
    matchesAttack(applicability.attack, instance) &&
    matchesReactions(applicability.reactions, instance) &&
    matchesCharacterGroups(applicability.characterGroups, instance)
  );
}
