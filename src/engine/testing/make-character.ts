import type { CharacterBuild, CharacterPropertyKey } from "@/engine/types/core";
import type { CharacterKey } from "@/engine/sheets/generated-data";

export function makeCharacter(
  id?: string,
  properties: Partial<Record<CharacterPropertyKey, number>> = {},
): CharacterBuild & { key: CharacterKey } {
  const resolvedId = id ?? "test";
  return {
    id: resolvedId,
    key: resolvedId as CharacterKey,
    weaponType: "sword",
    characterGroups: [],
    level: 90,
    constellation: 0,
    talentLevels: {
      normal: 1,
      skill: 1,
      burst: 1,
    },

    weapon: {
      refinement: 1,
    },

    properties: {
      baseHp: 0,
      flatHp: 0,
      hpPercent: 0,

      baseAtk: 0,
      flatAtk: 0,
      atkPercent: 0,

      baseDef: 0,
      flatDef: 0,
      defPercent: 0,

      em: 0,
      critRate: 0,
      critDamage: 0,
      energyRecharge: 1,
      healingBonus: 0,

      commonDamageBonus: 0,
      physicalDamageBonus: 0,
      anemoDamageBonus: 0,
      cryoDamageBonus: 0,
      dendroDamageBonus: 0,
      electroDamageBonus: 0,
      geoDamageBonus: 0,
      hydroDamageBonus: 0,
      pyroDamageBonus: 0,

      ...properties,
    },
  };
}
