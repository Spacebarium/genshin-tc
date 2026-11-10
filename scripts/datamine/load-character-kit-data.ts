import { transposeLevelledParams, trimParams } from "./params";
import { readJson } from "./utils";

// ordinary passive talents: ascension/utility passives available at A0
const INHERENT_PROUD_SKILL_OPENS_KEY = "inherentProudSkillOpens";
// extra passive talents with special unlock conditions, typically quests (Traveler, Witch's Eve Rite, Witch's Revelation)
const SPECIAL_PROUD_SKILL_OPENS_KEY = "LHFOOPMJHBN";

export type RawSkillDepot = {
  id: number;

  skills: number[]; // [normal, skill, optional extra/sprint, ...]
  energySkill: number; // burst skill id
  talents: number[]; // constellation ids

  [INHERENT_PROUD_SKILL_OPENS_KEY]?: {
    proudSkillGroupId?: number;
    [key: string]: unknown;
  }[];

  [SPECIAL_PROUD_SKILL_OPENS_KEY]?: {
    proudSkillGroupId?: number;
    [key: string]: unknown;
  }[];

  [key: string]: unknown;
};

export type RawSkill = {
  id: number;
  nameTextMapHash: number;
  proudSkillGroupId?: number;
  costElemType?: string;
};

export type RawProudSkill = {
  proudSkillId: number;
  proudSkillGroupId: number;
  level: number;
  nameTextMapHash: number;
  paramDescList: number[];
  paramList: number[];
};

export type RawTalent = {
  talentId: number;
  nameTextMapHash: number;
  paramList: number[];
};

export type CharacterKitDatamine = {
  skillDepots: Map<number, RawSkillDepot>;
  skills: Map<number, RawSkill>;
  proudSkillsByGroup: Map<number, RawProudSkill[]>;
  talents: Map<number, RawTalent>;
};

export async function loadCharacterKitDatamine(): Promise<CharacterKitDatamine> {
  const [rawSkillDepots, rawSkills, rawProudSkills, rawTalents] = await Promise.all([
    readJson<RawSkillDepot[]>("AvatarSkillDepotExcelConfigData.json"),
    readJson<RawSkill[]>("AvatarSkillExcelConfigData.json"),
    readJson<RawProudSkill[]>("ProudSkillExcelConfigData.json"),
    readJson<RawTalent[]>("AvatarTalentExcelConfigData.json"),
  ]);

  for (const depot of rawSkillDepots) {
    // thanks raiden
    if (depot.id !== 5201) continue;
    const [passive1, passive2, , , passive3] = depot[INHERENT_PROUD_SKILL_OPENS_KEY] ?? [];
    depot[INHERENT_PROUD_SKILL_OPENS_KEY] = [passive1, passive2, passive3, {}, {}];
  }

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
    throw new Error(`Missing AvatarSkillExcelConfigData.json[id=${skillId}]`);
  }

  if (!skill.proudSkillGroupId) {
    throw new Error(
      `AvatarSkillExcelConfigData.json[id=${skillId}] has no proudSkillGroupId; ` +
        "cannot read its parameter rows from ProudSkillExcelConfigData.json",
    );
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

export function getSpecialProudSkillGroupIds(depot: RawSkillDepot): number[] {
  const entries = depot[SPECIAL_PROUD_SKILL_OPENS_KEY] ?? [];
  return entries.flatMap((entry) => (entry.proudSkillGroupId ? [entry.proudSkillGroupId] : []));
}
