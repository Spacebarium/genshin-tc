import { talentDamageScaling } from "@/engine/expression";
import type { DamageElement } from "@/engine/constants/elements";
import type {
  AttackCategory,
  AttackDamageFormula,
  AttackDefinition,
  TalentKey,
  ValueExpression,
  WeaponType,
} from "@/engine/types/core";

import type { PlungeParams, TalentParam } from "./talent-params";

export type AttackOptions = {
  name?: string;
  category?: AttackCategory;
  element?: DamageElement;
  damageFormula?: AttackDamageFormula;
  baseDamageMultiplier?: ValueExpression;
  additiveBaseDamage?: ValueExpression;
  minConstellation?: number;
};

type AttackMethod = (id: string, param: TalentParam, options?: AttackOptions) => AttackDefinition;

export type AttackHelpers = {
  normal: AttackMethod;
  charged: AttackMethod;
  plunge: AttackMethod;
  skill: AttackMethod;
  burst: AttackMethod;
};

type AttackHelperConfig = {
  id(id: string): string;
  element: DamageElement;
  weaponType: WeaponType;
};

function ordinaryAttackElement(
  weaponType: WeaponType,
  characterElement: DamageElement,
): DamageElement {
  return weaponType === "catalyst" ? characterElement : "physical";
}

export function makeAttackHelpers(config: AttackHelperConfig): AttackHelpers {
  function method(talent: TalentKey, defaultCategory: AttackCategory): AttackMethod {
    return (attackId, param, options = {}) => ({
      id: config.id(attackId),
      name: options.name ?? param.name,
      element:
        options.element ??
        (talent === "normal"
          ? ordinaryAttackElement(config.weaponType, config.element)
          : config.element),
      category: options.category ?? defaultCategory,
      damageFormula: options.damageFormula ?? { type: "standard" },
      baseDamageScalings: [talentDamageScaling("atk", talent, param.value)],
      ...(options.baseDamageMultiplier === undefined
        ? {}
        : { baseDamageMultiplier: options.baseDamageMultiplier }),
      ...(options.additiveBaseDamage === undefined
        ? {}
        : { additiveBaseDamage: options.additiveBaseDamage }),
      ...(options.minConstellation === undefined
        ? {}
        : { minConstellation: options.minConstellation }),
    });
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
): readonly AttackDefinition[] {
  return params.map((param, index) => atk.normal(`n${index + 1}`, param));
}

export function plungeAttacks(
  atk: AttackHelpers,
  [collision, low, high]: PlungeParams,
): readonly AttackDefinition[] {
  return [
    atk.plunge("plunge", collision),
    atk.plunge("plunge_low", low),
    atk.plunge("plunge_high", high),
  ];
}
