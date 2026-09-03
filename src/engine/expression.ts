import type {
  BaseDamageScaling,
  CharacterStatKey,
  CharacterSubject,
  ConstantValue,
  ProductValue,
  StatFactor,
  TalentFactor,
  TalentKey,
  ValueFactor,
} from "@/engine/types/core";

export function constant(value: number): ConstantValue {
  return { type: "constant", value };
}

export function prod(...factors: readonly ValueFactor[]): ProductValue {
  return { type: "product", factors };
}

export function stat(
  subject: CharacterSubject,
  key: CharacterStatKey,
  options?: Pick<StatFactor, "nonExtra" | "baseline">,
): StatFactor {
  return { type: "stat", subject, stat: key, ...options };
}

export function talent(
  subject: CharacterSubject,
  talent: TalentKey,
  values: readonly number[],
): TalentFactor {
  return { type: "talent", subject, talent, values };
}

export function talentDamageScaling(
  stat: BaseDamageScaling["stat"],
  talentKey: TalentKey,
  values: readonly number[],
): BaseDamageScaling {
  return {
    stat,
    multiplier: prod(talent("damage-owner", talentKey, values)),
  };
}
