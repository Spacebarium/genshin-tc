import type {
  GeneratedNamedText,
  GeneratedPassiveText,
  GeneratedTalentText,
} from "@/engine/types/character-text";

import type { CharacterKitDatamine } from "./load-character-kit-data";
import { getMeaningfulLevelledParamIndices } from "./params";

const PARAM_LABEL_OVERRIDES: Readonly<Record<string, string>> = {
  // Citlali's Shield Duration and Itzpapa Duration both reference param4.
  "10732:3": "Shield Duration / Itzpapa Duration",
};

export type ParsedParamDescription = {
  label: string;
  paramIndices: number[];
};

export type SkillTextResult = {
  text: GeneratedTalentText;
  skippedParamReferences: number;
};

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
  proudSkillGroupId: number,
  paramDescList: readonly number[],
  textMap: Record<number, string | undefined>,
  paramIndices: readonly number[],
  sourceParamCount: number,
): { params: (string | null)[]; skippedParamReferences: number } {
  const labels = Array.from({ length: sourceParamCount }, () => new Set<string>());
  let skippedParamReferences = 0;

  for (const hash of paramDescList) {
    const description = textMap[hash];
    if (description === undefined) continue;

    const parsed = parseParamDescription(description);
    if (!parsed.label) continue;

    for (const paramIndex of parsed.paramIndices) {
      if (paramIndex < 0 || paramIndex >= sourceParamCount) {
        skippedParamReferences++;
      } else {
        labels[paramIndex].add(parsed.label);
      }
    }
  }

  return {
    params: paramIndices.map((paramIndex) => {
      const values = labels[paramIndex];

      if (values.size === 0) return null;
      if (values.size === 1) return values.values().next().value!;

      const override = PARAM_LABEL_OVERRIDES[`${proudSkillGroupId}:${paramIndex}`];
      if (override !== undefined) return override;

      throw new Error(
        `Multiple labels for Proud Skill group ${proudSkillGroupId} param ${paramIndex + 1}: ${[
          ...values,
        ].join(", ")}`,
      );
    }),
    skippedParamReferences,
  };
}

export function getSkillText(
  datamine: CharacterKitDatamine,
  textMap: Record<number, string | undefined>,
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

  const name = textMap[skill.nameTextMapHash]!;
  const rows = datamine.proudSkillsByGroup.get(skill.proudSkillGroupId) ?? [];
  const firstRow = rows[0];

  if (!firstRow) {
    throw new Error(`Missing Proud Skill group ${skill.proudSkillGroupId}`);
  }

  const paramIndices = getMeaningfulLevelledParamIndices(rows);

  if (paramIndices.length !== paramCount) {
    throw new Error(
      `Skill ${skillId} has ${paramIndices.length} meaningful params, expected ${paramCount}`,
    );
  }

  const sourceParamCount = Math.max(0, ...rows.map((row) => row.paramList.length));

  const { params, skippedParamReferences } = buildParamLabels(
    skill.proudSkillGroupId,
    firstRow.paramDescList,
    textMap,
    paramIndices,
    sourceParamCount,
  );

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
  textMap: Record<number, string | undefined>,
  proudSkillGroupId: number,
): GeneratedNamedText {
  const row = datamine.proudSkillsByGroup.get(proudSkillGroupId)?.[0];

  if (!row) {
    throw new Error(`Missing Proud Skill group ${proudSkillGroupId}`);
  }

  return {
    name: textMap[row.nameTextMapHash]!,
  };
}

export function getOptionalProudSkillName(
  datamine: CharacterKitDatamine,
  textMap: Record<number, string | undefined>,
  proudSkillGroupId: number,
): GeneratedPassiveText {
  const row = datamine.proudSkillsByGroup.get(proudSkillGroupId)?.[0];

  if (!row) {
    throw new Error(`Missing Proud Skill group ${proudSkillGroupId}`);
  }

  return {
    name: textMap[row.nameTextMapHash] ?? null,
  };
}

export function getTalentName(
  datamine: CharacterKitDatamine,
  textMap: Record<number, string | undefined>,
  talentId: number,
): GeneratedNamedText {
  const talent = datamine.talents.get(talentId);

  if (!talent) {
    throw new Error(`Missing AvatarTalent ${talentId}`);
  }

  return {
    name: textMap[talent.nameTextMapHash]!,
  };
}
