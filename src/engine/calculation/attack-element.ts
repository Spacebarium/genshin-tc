import type { Attack, AttackDefinition, CharacterState } from "@/engine/types/core";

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
