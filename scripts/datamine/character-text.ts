import type {
  GeneratedNamedText,
  GeneratedPassiveText,
  GeneratedTalentText,
} from "@/engine/types/character-text";

import type { CharacterKitDatamine, RawProudSkill } from "./load-character-kit-data";

export type ParsedParamDescription = {
  label: string;
  paramIndices: number[];
};

export type SkillTextResult = {
  text: GeneratedTalentText;
  skippedParamReferences: number;
};

export function resolveRequiredText(
  textMap: Readonly<Record<string, string>>,
  hash: number,
  context: string,
): string {
  const text = textMap[String(hash)];

  if (text === undefined) {
    throw new Error(`Missing TextMap entry ${hash} for ${context}`);
  }

  return text;
}

export function parseParamDescription(text: string): ParsedParamDescription {
  const separatorIndex = text.indexOf("|");
  const label = (separatorIndex === -1 ? text : text.slice(0, separatorIndex)).trim();
  const paramIndices = Array.from(
    text.matchAll(/\{param(\d+)(?::[^}]*)?\}/gi),
    (match) => Number(match[1]) - 1,
  );

  return {
    label,
    paramIndices: [...new Set(paramIndices)],
  };
}

function buildParamLabels(
  rows: readonly RawProudSkill[],
  textMap: Readonly<Record<string, string>>,
  paramCount: number,
): { params: string[][]; skippedParamReferences: number } {
  const labels = Array.from({ length: paramCount }, () => new Set<string>());
  let skippedParamReferences = 0;

  for (const row of rows) {
    for (const hash of row.paramDescList) {
      const description = textMap[String(hash)];
      if (description === undefined) continue;

      const parsed = parseParamDescription(description);
      if (!parsed.label) continue;

      for (const paramIndex of parsed.paramIndices) {
        if (paramIndex < 0 || paramIndex >= paramCount) {
          skippedParamReferences++;
        } else {
          labels[paramIndex].add(parsed.label);
        }
      }
    }
  }

  return {
    params: labels.map((values) => [...values]),
    skippedParamReferences,
  };
}

export function getSkillText(
  datamine: CharacterKitDatamine,
  textMap: Readonly<Record<string, string>>,
  skillId: number,
  paramCount: number,
): SkillTextResult {
  const skill = datamine.skills.get(skillId);

  if (!skill) {
    throw new Error(`Missing skill ${skillId}`);
  }

  if (!skill.proudSkillGroupId) {
    throw new Error(`Skill ${skillId} has no proudSkillGroupId`);
  }

  const name = resolveRequiredText(textMap, skill.nameTextMapHash, `AvatarSkill ${skillId} name`);
  const rows = datamine.proudSkillsByGroup.get(skill.proudSkillGroupId) ?? [];
  const { params, skippedParamReferences } = buildParamLabels(rows, textMap, paramCount);

  return {
    text: {
      name,
      params,
    },
    skippedParamReferences,
  };
}

export function getProudSkillName(
  datamine: CharacterKitDatamine,
  textMap: Readonly<Record<string, string>>,
  proudSkillGroupId: number,
): GeneratedNamedText {
  const row = datamine.proudSkillsByGroup.get(proudSkillGroupId)?.[0];

  if (!row) {
    throw new Error(`Missing Proud Skill group ${proudSkillGroupId}`);
  }

  return {
    name: resolveRequiredText(
      textMap,
      row.nameTextMapHash,
      `Proud Skill group ${proudSkillGroupId} name`,
    ),
  };
}

export function getOptionalProudSkillName(
  datamine: CharacterKitDatamine,
  textMap: Readonly<Record<string, string>>,
  proudSkillGroupId: number,
): GeneratedPassiveText {
  const row = datamine.proudSkillsByGroup.get(proudSkillGroupId)?.[0];

  if (!row) {
    throw new Error(`Missing Proud Skill group ${proudSkillGroupId}`);
  }

  return {
    name: textMap[String(row.nameTextMapHash)] ?? null,
  };
}

export function getTalentName(
  datamine: CharacterKitDatamine,
  textMap: Readonly<Record<string, string>>,
  talentId: number,
): GeneratedNamedText {
  const talent = datamine.talents.get(talentId);

  if (!talent) {
    throw new Error(`Missing AvatarTalent ${talentId}`);
  }

  return {
    name: resolveRequiredText(textMap, talent.nameTextMapHash, `AvatarTalent ${talentId} name`),
  };
}
