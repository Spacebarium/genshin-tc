import type { DamageElement } from "@/engine/constants/elements";
import type { BaseStatKey, CharacterStatComponent } from "@/engine/types/core";

export type CharacterAscensionBonus =
  | {
      type: "stat";
      stat: CharacterStatComponent;
      value: number;
    }
  | {
      type: "damage-bonus";
      element: DamageElement;
      value: number;
    };

/**
 * Sentinel-first:
 *
 * values[1] = talent level 1
 * values[10] = talent level 10
 */
export type TalentParamValues = number[];

/**
 * params[paramIndex][talentLevel]
 */
export type LevelledTalentParams = TalentParamValues[];

/**
 * Numeric values extracted from the character's kit data.
 *
 * Normal / Skill / Burst have a talent-level dimension.
 *
 * Passives and constellations do not independently level and therefore
 * expose only their raw positional parameter arrays.
 */
export type GeneratedCharacterParams = {
  normal: LevelledTalentParams;
  skill: LevelledTalentParams;
  burst: LevelledTalentParams;

  /**
   * e.g. alternate sprint where present in the skill depot.
   */
  sprint?: LevelledTalentParams;

  passive1?: number[];
  passive2?: number[];
  passive3?: number[];

  lockedPassive?: number[];

  constellation1: number[];
  constellation2: number[];
  constellation3: number[];
  constellation4: number[];
  constellation5: number[];
  constellation6: number[];
};

/**
 * IDs are retained mostly for debugging and tracing generated data back
 * to animegamedata2.
 *
 * Normal / Skill / Burst / Sprint are AvatarSkill ids.
 *
 * Passive ids are Proud Skill group ids.
 *
 * Constellation ids are AvatarTalent ids.
 */
export type GeneratedCharacterParamIds = {
  skillDepot: number;

  normal: number;
  skill: number;
  burst: number;

  sprint?: number;

  passive1?: number;
  passive2?: number;
  passive3?: number;

  lockedPassive?: number;

  constellation1: number;
  constellation2: number;
  constellation3: number;
  constellation4: number;
  constellation5: number;
  constellation6: number;
};

export type GeneratedCharacterData = {
  /**
   * AvatarExcelConfigData id.
   *
   * Traveler variants intentionally share an avatar id.
   */
  id: number;
  base: Record<BaseStatKey, number>;
  curves: Record<BaseStatKey, number[]>;

  inherent: {
    critRate: number;
    critDamage: number;
    energyRecharge: number;
    em: number;
  };

  ascensions: {
    ascension: number;
    normalMaxLevel: number;
    base: Record<BaseStatKey, number>;
    bonusStat: CharacterAscensionBonus;
  }[];

  paramIds: GeneratedCharacterParamIds;
  params: GeneratedCharacterParams;
};

export type GeneratedCharacterDatabase = Record<string, GeneratedCharacterData>;
