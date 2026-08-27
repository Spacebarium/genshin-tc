import type { DamageElement } from "@/engine/constants/elements";
import type { CharacterDamageBonusKey } from "@/engine/types/core";

const DAMAGE_BONUS_PROPERTY_BY_ELEMENT = {
  physical: "physicalDamageBonus",
  anemo: "anemoDamageBonus",
  cryo: "cryoDamageBonus",
  dendro: "dendroDamageBonus",
  electro: "electroDamageBonus",
  geo: "geoDamageBonus",
  hydro: "hydroDamageBonus",
  pyro: "pyroDamageBonus",
} satisfies Record<DamageElement, CharacterDamageBonusKey>;

export function getElementDamageBonusProperty(element: DamageElement): CharacterDamageBonusKey {
  return DAMAGE_BONUS_PROPERTY_BY_ELEMENT[element];
}
