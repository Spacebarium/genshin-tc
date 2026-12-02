import type {
  GeneratedArtifactSetBonusParams,
  GeneratedArtifactSetData,
  GeneratedArtifactSetParams,
  GeneratedArtifactSetText,
} from "@/engine/types/artifact-set-data";

import { FIGHT_PROP_MAP } from "./fight-prop-map";
import { trimParams } from "./params";
import { nameToKey } from "./utils";
import type { RawEquipAffix } from "./weapon-generation";

export type RawArtifactSet = {
  setId: number;
  equipAffixId?: number;
  setNeedNum: number[];
  disableFilter?: number;
};

export type ArtifactSetGenerationEntry = {
  key: string;
  data: GeneratedArtifactSetData;
  params: GeneratedArtifactSetParams;
  text: GeneratedArtifactSetText;
};

// TODO MISSING: incoming healing, wearer RES, shield strength
const UNSUPPORTED_SET_FIGHT_PROPS = new Set([
  "FIGHT_PROP_HEALED_ADD",
  "FIGHT_PROP_ELEC_SUB_HURT",
  "FIGHT_PROP_FIRE_SUB_HURT",
  "FIGHT_PROP_SHIELD_COST_MINUS_RATIO",
]);

function buildBonusParams(row: RawEquipAffix): GeneratedArtifactSetBonusParams {
  const properties: GeneratedArtifactSetBonusParams["properties"] = {};
  const unsupportedProperties: Record<string, number> = {};
  for (const { propType, value } of row.addProps) {
    if (propType === undefined) continue;
    if (value === undefined) {
      throw new Error(`EquipAffixExcelConfigData: fight prop ${propType} has no value`);
    }
    const property = FIGHT_PROP_MAP[propType as keyof typeof FIGHT_PROP_MAP];
    if (property !== undefined) {
      properties[property] = (properties[property] ?? 0) + value;
    } else if (UNSUPPORTED_SET_FIGHT_PROPS.has(propType)) {
      unsupportedProperties[propType] = (unsupportedProperties[propType] ?? 0) + value;
    } else {
      throw new Error(`EquipAffixExcelConfigData: unsupported artifact set fight prop ${propType}`);
    }
  }
  return {
    properties,
    ...(Object.keys(unsupportedProperties).length === 0 ? {} : { unsupportedProperties }),
    // addProps and paramList may describe the same bonus; do not combine them.
    params: trimParams(row.paramList),
  };
}

function getBonusRows(set: RawArtifactSet, affixes: readonly RawEquipAffix[]): RawEquipAffix[] {
  if (!set.equipAffixId) throw new Error("missing equipAffixId");
  const rows = affixes
    .filter((row) => row.id === set.equipAffixId)
    .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
  if (rows.length === 0) {
    throw new Error("EquipAffixExcelConfigData has no matching rows");
  }
  if (
    rows.length !== set.setNeedNum.length ||
    rows.some((row, index) => (row.level ?? 0) !== index) ||
    set.setNeedNum.some(
      (pieces, index) =>
        !Number.isInteger(pieces) || pieces < 1 || pieces <= (set.setNeedNum[index - 1] ?? 0),
    )
  ) {
    throw new Error("affix levels do not match strictly increasing setNeedNum thresholds");
  }
  return rows;
}

export function getArtifactSetGenerationEntries(
  sets: readonly RawArtifactSet[],
  affixes: readonly RawEquipAffix[],
  textMap: Readonly<Record<number, string | undefined>>,
): ArtifactSetGenerationEntry[] {
  const entries: ArtifactSetGenerationEntry[] = [];
  const ids = new Set<number>();
  const keys = new Set<string>();
  for (const set of sets) {
    // Includes localized unused sets and an affix-less internal placeholder.
    if (set.disableFilter) continue;
    try {
      const rows = getBonusRows(set, affixes);
      const name = textMap[rows[0]!.nameTextMapHash];
      // Like weapons, unlocalized sets have no stable name-based authoring identity.
      if (name === undefined) continue;
      const bonuses: Record<number, GeneratedArtifactSetBonusParams> = {};
      const descriptions: Record<number, string> = {};
      rows.forEach((row, index) => {
        const pieces = set.setNeedNum[index]!;
        if (textMap[row.nameTextMapHash] !== name) {
          throw new Error(`inconsistent ${pieces}pc name (TextMap hash ${row.nameTextMapHash})`);
        }
        const description = textMap[row.descTextMapHash];
        if (description === undefined) {
          throw new Error(`missing ${pieces}pc description (TextMap hash ${row.descTextMapHash})`);
        }
        bonuses[pieces] = buildBonusParams(row);
        descriptions[pieces] = description;
      });
      const key = nameToKey(name);
      if (ids.has(set.setId)) throw new Error(`duplicate set ID ${set.setId}`);
      if (keys.has(key)) throw new Error(`duplicate generated key "${key}"`);
      ids.add(set.setId);
      keys.add(key);
      entries.push({
        key,
        data: { id: set.setId, bonusPieceCounts: set.setNeedNum },
        params: { bonuses },
        text: { name, bonuses: descriptions },
      });
    } catch (error) {
      throw new Error(
        `Artifact set ${set.setId} (ReliquarySetExcelConfigData, equipAffixId ${set.equipAffixId}): ${(error as Error).message}`,
        { cause: error },
      );
    }
  }
  return entries;
}
