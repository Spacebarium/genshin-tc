import fs from "node:fs/promises";
import path from "node:path";
import stringify from "json-stringify-pretty-compact";

import type {
  GeneratedCharacterData,
  GeneratedCharacterDatabase,
} from "@/engine/types/character-data";
import type { CharacterGroup, WeaponType } from "@/engine/types/core";
import type { DamageElement } from "@/engine/constants/elements";

import {
  getCharacterGenerationEntries,
  type CharacterIdentity,
} from "./datamine/character-generation";
import { FIGHT_PROP_MAP } from "./datamine/fight-prop-map";
import { loadAvatarGrowCurves, type GrowCurves } from "./datamine/load-grow-curves";
import {
  loadCharacterKitDatamine,
  type CharacterKitDatamine,
} from "./datamine/load-character-kit-data";
import { readJson } from "./datamine/utils";
import { loadTextMap } from "./load-text-map";

const INHERENT_EM_KEY = "AOBCHLDFLOD";

type RawCharacter = CharacterIdentity & {
  avatarPromoteId: number;
  weaponType: string;
  tags?: string[];
  hpBase: number;
  attackBase: number;
  defenseBase: number;
  critical: number;
  criticalHurt: number;
  chargeEfficiency: number;
  [INHERENT_EM_KEY]?: number;
  propGrowCurves: { type: string; growCurve: string }[];
};

type RawPromotion = {
  avatarPromoteId: number;
  promoteLevel?: number;
  unlockMaxLevel: number;
  addProps: { propType: string; value?: number }[];
};

const WEAPON_TYPE_MAP: Record<string, WeaponType> = {
  WEAPON_SWORD_ONE_HAND: "sword",
  WEAPON_CLAYMORE: "claymore",
  WEAPON_POLE: "polearm",
  WEAPON_BOW: "bow",
  WEAPON_CATALYST: "catalyst",
};

const CHARACTER_GROUP_TAG_MAP: Readonly<Record<string, CharacterGroup>> = {
  AVATAR_TAG_HEXENZIRKEL: "hexerei",
  AVATAR_TAG_MOONPHASE: "moonsign",
};

const ELEMENT_TYPE_MAP: Readonly<Record<string, DamageElement>> = {
  Fire: "pyro",
  Water: "hydro",
  Electric: "electro",
  Ice: "cryo",
  Wind: "anemo",
  Rock: "geo",
  Grass: "dendro",
};

const [rawCharacters, promotions, growCurves, textMap, kitDatamine] = await Promise.all([
  readJson<RawCharacter[]>("AvatarExcelConfigData.json"),
  readJson<RawPromotion[]>("AvatarPromoteExcelConfigData.json"),
  loadAvatarGrowCurves(),
  loadTextMap(),
  loadCharacterKitDatamine(),
]);

function generateCharacterData(
  character: RawCharacter,
  allPromotions: readonly RawPromotion[],
  curves: GrowCurves,
  depotId: number,
  datamine: CharacterKitDatamine,
): GeneratedCharacterData {
  const weaponType = WEAPON_TYPE_MAP[character.weaponType];
  if (weaponType === undefined) {
    throw new Error(`Unknown weapon type ${character.weaponType} for avatar ${character.id}`);
  }
  const depot = datamine.skillDepots.get(depotId);
  const elementType = depot && datamine.skills.get(depot.energySkill)?.costElemType;
  const element = elementType === undefined ? undefined : ELEMENT_TYPE_MAP[elementType];
  if (element === undefined) {
    throw new Error(`Unknown element type ${elementType} for skill depot ${depotId}`);
  }

  const characterPromotions = allPromotions
    .filter(({ avatarPromoteId }) => avatarPromoteId === character.avatarPromoteId)
    .sort((a, b) => (a.promoteLevel ?? 0) - (b.promoteLevel ?? 0));

  return {
    id: character.id,
    element,
    weaponType,
    characterGroups: (character.tags ?? []).flatMap((tag) => {
      const group = CHARACTER_GROUP_TAG_MAP[tag];
      return group === undefined ? [] : [group];
    }),
    base: { hp: character.hpBase, atk: character.attackBase, def: character.defenseBase },
    curves: {
      hp: curves[character.propGrowCurves[0].growCurve],
      atk: curves[character.propGrowCurves[1].growCurve],
      def: curves[character.propGrowCurves[2].growCurve],
    },
    inherent: {
      critRate: character.critical,
      critDamage: character.criticalHurt,
      energyRecharge: character.chargeEfficiency,
      em: character[INHERENT_EM_KEY] ?? 0,
    },
    ascensions: characterPromotions.map((promotion, index) => {
      const ascensionProp = promotion.addProps[3];
      return {
        ascension: promotion.promoteLevel ?? index,
        normalMaxLevel: promotion.unlockMaxLevel,
        base: {
          hp: promotion.addProps[0]?.value ?? 0,
          atk: promotion.addProps[2]?.value ?? 0,
          def: promotion.addProps[1]?.value ?? 0,
        },
        bonusStat: {
          property: FIGHT_PROP_MAP[ascensionProp.propType as keyof typeof FIGHT_PROP_MAP],
          value: ascensionProp.value ?? 0,
        },
      };
    }),
  };
}

const generatedCharacters: GeneratedCharacterDatabase = Object.fromEntries(
  getCharacterGenerationEntries(rawCharacters, textMap).map(({ key, character, depotId }) => [
    key,
    generateCharacterData(character, promotions, growCurves, depotId, kitDatamine),
  ]),
);

const outputPath = path.resolve("src/engine/generated/characters.json");
const previousCharacters: GeneratedCharacterDatabase = await fs
  .readFile(outputPath, "utf8")
  .then(JSON.parse)
  .catch(() => ({}));

const previousKeys = new Set(Object.keys(previousCharacters));
const currentKeys = new Set(Object.keys(generatedCharacters));
const added = Object.entries(generatedCharacters).filter(([key]) => !previousKeys.has(key));
const removed = Object.entries(previousCharacters).filter(([key]) => !currentKeys.has(key));

for (const [key, character] of added) console.log(`+ ${character.id}: ${key}`);
for (const [key, character] of removed) console.log(`- ${character.id}: ${key}`);

await fs.mkdir(path.dirname(outputPath), { recursive: true });
await fs.writeFile(outputPath, stringify(generatedCharacters), "utf8");
