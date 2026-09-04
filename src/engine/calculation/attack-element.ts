import type {
  Attack,
  AttackApplicability,
  AttackDefinition,
  CharacterState,
} from "@/engine/types/core";

import { meetsConstellationRequirement } from "./meets-constellation-requirement";

export function isAttackAvailable(attack: Attack, owner: CharacterState): boolean {
  return meetsConstellationRequirement(attack.definition.minConstellation, owner);
}

export function isInfusibleAttack(owner: CharacterState, definition: AttackDefinition): boolean {
  return (
    definition.element === "physical" &&
    (definition.category === "normal" ||
      definition.category === "charged" ||
      definition.category === "plunge") &&
    (owner.weaponType === "sword" ||
      owner.weaponType === "claymore" ||
      owner.weaponType === "polearm")
  );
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
  return (
    applicability.formulas === undefined ||
    applicability.formulas.includes(definition.damageFormula.type)
  );
}
