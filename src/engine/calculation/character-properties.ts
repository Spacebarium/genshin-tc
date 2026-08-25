import type { DamageElement } from "@/engine/constants/elements";
import type { CharacterPropertyKey, ResolvedCharacter } from "@/engine/types/core";

const DAMAGE_BONUS_PROPERTY_BY_ELEMENT = {
  physical: "physicalDamageBonus",
  anemo: "anemoDamageBonus",
  cryo: "cryoDamageBonus",
  dendro: "dendroDamageBonus",
  electro: "electroDamageBonus",
  geo: "geoDamageBonus",
  hydro: "hydroDamageBonus",
  pyro: "pyroDamageBonus",
} satisfies Record<DamageElement, CharacterPropertyKey>;

export function readElementDamageBonus(character: ResolvedCharacter, element: DamageElement): number {
  return character.properties[DAMAGE_BONUS_PROPERTY_BY_ELEMENT[element]];
}
