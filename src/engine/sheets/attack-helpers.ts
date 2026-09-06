import { talentDamageScaling } from "@/engine/expression";
import type { DamageElement } from "@/engine/constants/elements";
import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type {
  AttackCategory,
  AttackDamageFormula,
  AttackDefinition,
  NumericExpression,
  TalentKey,
} from "@/engine/types/core";

import type { PlungeParams, TalentParam } from "./talent-params";

export type AttackOptions = {
  name?: string;
  category?: AttackCategory;
  element?: DamageElement;
  damageFormula?: AttackDamageFormula;
  baseDamageMultiplier?: NumericExpression;
  additiveBaseDamage?: NumericExpression;
  minConstellation?: number;
  hitOffsets?: readonly number[];
};

type AttackMethod = (id: string, param: TalentParam, options?: AttackOptions) => AttackDefinition;

export type AttackHelpers = {
  normal: AttackMethod;
  charged: AttackMethod;
  plunge: AttackMethod;
  skill: AttackMethod;
  burst: AttackMethod;
};

function ordinaryAttackElement(
  data: Pick<GeneratedCharacterData, "element" | "weaponType">,
): DamageElement {
  return data.weaponType === "catalyst" ? data.element : "physical";
}

export function makeAttackHelpers(
  id: (attackId: string) => string,
  data: Pick<GeneratedCharacterData, "element" | "weaponType">,
): AttackHelpers {
  function method(talent: TalentKey, defaultCategory: AttackCategory): AttackMethod {
    return (attackId, param, options = {}) => {
      const { name, category, element, damageFormula, ...optionalFields } = options;

      return {
        id: id(attackId),
        name: name ?? param.name,
        element: element ?? (talent === "normal" ? ordinaryAttackElement(data) : data.element),
        category: category ?? defaultCategory,
        damageFormula: damageFormula ?? { type: "standard" },
        baseDamageScalings: [talentDamageScaling("atk", talent, param.value)],
        ...optionalFields,
      };
    };
  }

  return {
    normal: method("normal", "normal"),
    charged: method("normal", "charged"),
    plunge: method("normal", "plunge"),
    skill: method("skill", "skill"),
    burst: method("burst", "burst"),
  };
}

export function normalAttacks(
  atk: AttackHelpers,
  params: readonly TalentParam[],
  overrides: Partial<Record<number, AttackOptions>> = {},
): readonly AttackDefinition[] {
  return params.map((param, index) => {
    const stage = index + 1;
    return atk.normal(`n${stage}`, param, overrides[stage]);
  });
}

export function plungeAttacks(
  atk: AttackHelpers,
  params: PlungeParams,
): readonly AttackDefinition[] {
  const [collision, low, high] = params;

  return [
    atk.plunge("plunge", collision),
    atk.plunge("plunge_low", low, { name: "Low Plunge DMG" }),
    atk.plunge("plunge_high", high, { name: "High Plunge DMG" }),
  ];
}

export function hits(count: number, interval: number): readonly number[] {
  return Array.from({ length: count }, (_, i) => i * interval);
}
