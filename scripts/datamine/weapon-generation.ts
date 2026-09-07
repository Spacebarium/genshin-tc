import type { WeaponType } from "@/engine/types/core";

import { nameToKey } from "./utils";

export const WEAPON_ID_BLACKLIST = [
  11421, // Prized Isshin Blade
  11429, // Sword of Narzissenkreuz
  11506, // Primordial Jade Cutter
  11507, // One Side
  12304, // Quartz
  13506, // Deicide
  14306, // Amber Bead
  15504, // Kunwu's Wyrmbane
  15505, // Primordial Jade Vista
  15506, // Mirror Breaker
  12505, // Primordial Jade Greatsword
  12506, // The Other Side
  13304, // The Flagstaff
  11420, // Prized Isshin Blade
  15306, // Ebony Bow
  14503, // Lost Ballade
  11419, // Prized Isshin Blade
] as const;

const WEAPON_TYPE_MAP: Readonly<Record<string, WeaponType>> = {
  WEAPON_SWORD_ONE_HAND: "sword",
  WEAPON_CLAYMORE: "claymore",
  WEAPON_POLE: "polearm",
  WEAPON_BOW: "bow",
  WEAPON_CATALYST: "catalyst",
};

export type RawWeaponProp = {
  initValue: number;
  propType: string;
  type: string;
};

export type RawWeapon = {
  id: number;
  nameTextMapHash: number;
  weaponPromoteId: number;
  weaponType: string;
  rankLevel: number;
  skillAffix: number[];
  weaponProp: RawWeaponProp[];
};

export type RawEquipAffix = {
  id: number;
  level?: number;
  nameTextMapHash: number;
  descTextMapHash: number;
  addProps: {
    propType?: string;
    value?: number;
  }[];
  paramList: number[];
};

export type WeaponGenerationEntry = {
  key: string;
  name: string;
  weapon: RawWeapon;
  weaponType: WeaponType;
};

export function getWeaponGenerationEntries(
  weapons: readonly RawWeapon[],
  textMap: Record<number, string | undefined>,
): WeaponGenerationEntry[] {
  const entries = weapons
    .filter(({ id }) => !WEAPON_ID_BLACKLIST.includes(id as (typeof WEAPON_ID_BLACKLIST)[number]))
    .flatMap((weapon): WeaponGenerationEntry[] => {
      const name = textMap[weapon.nameTextMapHash];

      // Unlocalized rows are internal or unreleased data and have no stable authoring identity.
      if (name === undefined) return [];

      const weaponType = WEAPON_TYPE_MAP[weapon.weaponType];
      if (weaponType === undefined) {
        throw new Error(`Unknown weapon type ${weapon.weaponType} for weapon ${weapon.id}`);
      }

      return [{ key: nameToKey(name), name, weapon, weaponType }];
    });

  const ids = new Set<number>();
  const keys = new Set<string>();
  for (const { key, weapon } of entries) {
    if (ids.has(weapon.id)) throw new Error(`Duplicate generated weapon ID ${weapon.id}`);
    if (keys.has(key)) throw new Error(`Duplicate generated weapon key "${key}"`);
    ids.add(weapon.id);
    keys.add(key);
  }

  return entries;
}

export function getWeaponRefinementRows(
  affixes: readonly RawEquipAffix[],
  refinementId: number,
): RawEquipAffix[] {
  if (refinementId === 0) return [];

  const rows = affixes
    .filter((affix) => affix.id === refinementId)
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));

  if (rows.length !== 1 && rows.length !== 5) {
    throw new Error(`Weapon affix ${refinementId} has ${rows.length} refinement rows`);
  }

  rows.forEach((row, index) => {
    if ((row.level ?? 0) !== index) {
      throw new Error(`Weapon affix ${refinementId} is missing refinement level ${index + 1}`);
    }
  });

  return rows;
}

export function getWeaponMaxRefinement(rows: readonly RawEquipAffix[]): 1 | 5 {
  return rows.length === 1 ? 1 : 5;
}
