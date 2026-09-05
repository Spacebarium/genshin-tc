import type { GeneratedCharacterParams } from "@/engine/types/character-params";
import type { GeneratedCharacterText, GeneratedTalentText } from "@/engine/types/character-text";

export type TalentParam = {
  value: readonly number[];
  name: string;
};

export type PlungeParams = readonly TalentParam[];

export type TalentParamReader = {
  (index: number): TalentParam;
  range(start: number, end: number): readonly TalentParam[];
};

function makeReader(values: readonly number[][], text: GeneratedTalentText): TalentParamReader {
  function read(index: number): TalentParam {
    const value = values[index];
    const name = text.params[index];
    if (value === undefined || name == null) {
      throw new Error(`Missing generated talent parameter at index ${index} for "${text.name}"`);
    }
    return { value, name };
  }

  function range(start: number, end: number): readonly TalentParam[] {
    return Array.from({ length: end - start }, (_, offset) => read(start + offset));
  }

  return Object.assign(read, { range });
}

export function makeTalentParams(
  params: GeneratedCharacterParams,
  text: GeneratedCharacterText,
): { normal: TalentParamReader; skill: TalentParamReader; burst: TalentParamReader } {
  return {
    normal: makeReader(params.normal, text.normal),
    skill: makeReader(params.skill, text.skill),
    burst: makeReader(params.burst, text.burst),
  };
}
