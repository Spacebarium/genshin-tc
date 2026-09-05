import type { GeneratedCharacterParams } from "@/engine/types/character-params";
import type { GeneratedCharacterText, GeneratedTalentText } from "@/engine/types/character-text";

export type TalentParam = {
  value: readonly number[];
  name: string;
};

export type PlungeParams = readonly TalentParam[];

export type TalentParamReader = {
  (index: number): TalentParam;
  (indices: readonly number[]): readonly TalentParam[];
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

  function reader(index: number): TalentParam;
  function reader(indices: readonly number[]): readonly TalentParam[];
  function reader(
    indexOrIndices: number | readonly number[],
  ): TalentParam | readonly TalentParam[] {
    return typeof indexOrIndices === "number"
      ? read(indexOrIndices)
      : indexOrIndices.map((index) => read(index));
  }

  return reader;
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
