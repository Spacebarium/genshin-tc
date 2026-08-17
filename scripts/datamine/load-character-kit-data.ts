import fs from "node:fs/promises";
import path from "node:path";

import { transposeLevelledParams, trimParams } from "./params";

const INHERENT_PROUD_SKILL_OPENS_KEY = "BOIOJNENKHP";
const LOCKED_PROUD_SKILL_OPENS_KEY = "EIBOFEEGGID";

export type RawSkillDepot = {
  id: number;

  /**
   * [normal, skill, optional extra/sprint, ...]
   */
  skills: number[];

  /**
   * Burst skill id.
   */
  energySkill: number;

  /**
   * C1-C6 talent ids.
   */
  talents: number[];

  /**
   * Raw obfuscated datamine fields.
   */
  [INHERENT_PROUD_SKILL_OPENS_KEY]?: {
    proudSkillGroupId?: number;
    [key: string]: unknown;
  }[];

  [LOCKED_PROUD_SKILL_OPENS_KEY]?: {
    proudSkillGroupId?: number;
    [key: string]: unknown;
  }[];

  [key: string]: unknown;
};

export type RawSkill = {
  id: number;
  proudSkillGroupId?: number;
};

export type RawProudSkill = {
  proudSkillId: number;
  proudSkillGroupId: number;
  level: number;
  paramList: number[];
};

export type RawTalent = {
  talentId: number;
  paramList: number[];
};

export type CharacterKitDatamine = {
  skillDepots: Map<number, RawSkillDepot>;
  skills: Map<number, RawSkill>;
  proudSkillsByGroup: Map<number, RawProudSkill[]>;
  talents: Map<number, RawTalent>;
};

async function readJson<T>(filename: string): Promise<T> {
  const inputPath = path.resolve(".datamine-cache", filename);
  const raw = await fs.readFile(inputPath, "utf8");

  return JSON.parse(raw) as T;
}

export async function loadCharacterKitDatamine(): Promise<CharacterKitDatamine> {
  const [rawSkillDepots, rawSkills, rawProudSkills, rawTalents] = await Promise.all([
    readJson<RawSkillDepot[]>("AvatarSkillDepotExcelConfigData.json"),
    readJson<RawSkill[]>("AvatarSkillExcelConfigData.json"),
    readJson<RawProudSkill[]>("ProudSkillExcelConfigData.json"),
    readJson<RawTalent[]>("AvatarTalentExcelConfigData.json"),
  ]);

  const skillDepots = new Map(rawSkillDepots.map((depot) => [depot.id, depot]));
  const skills = new Map(rawSkills.map((skill) => [skill.id, skill]));
  const talents = new Map(rawTalents.map((talent) => [talent.talentId, talent]));
  const proudSkillsByGroup = new Map<number, RawProudSkill[]>();

  for (const proudSkill of rawProudSkills) {
    const rows = proudSkillsByGroup.get(proudSkill.proudSkillGroupId) ?? [];
    rows.push(proudSkill);
    proudSkillsByGroup.set(proudSkill.proudSkillGroupId, rows);
  }

  for (const rows of proudSkillsByGroup.values()) {
    rows.sort((a, b) => a.level - b.level);
  }

  return {
    skillDepots,
    skills,
    proudSkillsByGroup,
    talents,
  };
}

export function getSkillParams(datamine: CharacterKitDatamine, skillId: number): number[][] {
  const skill = datamine.skills.get(skillId);

  if (!skill) {
    throw new Error(`Missing skill ${skillId}`);
  }

  if (!skill.proudSkillGroupId) {
    throw new Error(`Skill ${skillId} has no proudSkillGroupId`);
  }

  const rows = datamine.proudSkillsByGroup.get(skill.proudSkillGroupId) ?? [];

  return transposeLevelledParams(rows);
}

export function getProudSkillParams(
  datamine: CharacterKitDatamine,
  proudSkillGroupId: number,
): number[] {
  const rows = datamine.proudSkillsByGroup.get(proudSkillGroupId) ?? [];

  /**
   * Passives are not independently talent-levelled from the player's
   * perspective. For the generated artifact we only care about their
   * parameter values.
   *
   * In the ordinary released-character data this is represented by the
   * first Proud Skill row.
   */
  return trimParams(rows[0]?.paramList ?? []);
}

export function getTalentParams(datamine: CharacterKitDatamine, talentId: number): number[] {
  const talent = datamine.talents.get(talentId);

  if (!talent) {
    throw new Error(`Missing AvatarTalent ${talentId}`);
  }

  return trimParams(talent.paramList);
}

export function getInherentProudSkillGroupIds(depot: RawSkillDepot): number[] {
  const entries = depot[INHERENT_PROUD_SKILL_OPENS_KEY] ?? [];
  return entries.flatMap((entry) => (entry.proudSkillGroupId ? [entry.proudSkillGroupId] : []));
}

export function getLockedProudSkillGroupIds(depot: RawSkillDepot): number[] {
  const entries = depot[LOCKED_PROUD_SKILL_OPENS_KEY] ?? [];
  return entries.flatMap((entry) => (entry.proudSkillGroupId ? [entry.proudSkillGroupId] : []));
}
