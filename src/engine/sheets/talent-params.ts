import type { GeneratedCharacterParams } from "@/engine/types/character-params";
import type { GeneratedCharacterText, GeneratedTalentText } from "@/engine/types/character-text";

export type TalentParam = {
  value: readonly number[];
  name: string;
};

export type PlungeParams = readonly [collision: TalentParam, low: TalentParam, high: TalentParam];

export type TalentParamReader = {
  next(): TalentParam;
  take(count: number): readonly TalentParam[];
  takePlunge(): PlungeParams;
};

function makeReader(values: readonly number[][], text: GeneratedTalentText): TalentParamReader {
  let index = 0;

  function next(): TalentParam {
    const value = values[index];
    const name = text.params[index];
    if (value === undefined || name == null) {
      throw new Error(`Missing generated talent parameter at index ${index} for "${text.name}"`);
    }
    index += 1;
    return { value, name };
  }

  function take(count: number): readonly TalentParam[] {
    return Array.from({ length: count }, next);
  }

  function takePlunge(): PlungeParams {
    return [next(), next(), next()];
  }

  return { next, take, takePlunge };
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
