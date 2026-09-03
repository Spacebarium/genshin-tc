import { findEffectProvider } from "@/engine/calculation/util/effect-resolution-helpers";
import type { DamageElement } from "@/engine/constants/elements";
import type {
  Attack,
  CharacterState,
  InfusionProperty,
  ResolvedEffect,
  StatResolutionContext,
} from "@/engine/types/core";

import { meetsConstellationRequirement } from "./meets-constellation-requirement";

type ApplicableInfusion = {
  effect: ResolvedEffect;
  property: InfusionProperty;
};

export function isAttackAvailable(attack: Attack, owner: CharacterState): boolean {
  return meetsConstellationRequirement(attack.definition.minConstellation, owner);
}

function collectApplicableInfusions(
  context: StatResolutionContext,
  owner: CharacterState,
  attack: Attack,
): ApplicableInfusion[] {
  const category = attack.definition.category;
  const infusions: ApplicableInfusion[] = [];

  for (const effect of owner.activeEffects) {
    const provider = findEffectProvider(context, effect);
    if (!meetsConstellationRequirement(effect.definition.minConstellation, provider)) continue;

    for (const property of effect.definition.properties ?? []) {
      if (property.type !== "infusion") continue;
      if (!meetsConstellationRequirement(property.minConstellation, provider)) continue;
      if (category === null || !property.categories.includes(category)) continue;
      infusions.push({ effect, property });
    }
  }

  return infusions;
}

export function resolveAttackElement(
  context: StatResolutionContext,
  owner: CharacterState,
  attack: Attack,
  infusionEffectId?: string,
): DamageElement {
  if (!isAttackAvailable(attack, owner)) {
    throw new Error(
      `Attack "${attack.definition.id}" requires constellation ${attack.definition.minConstellation}`,
    );
  }

  const infusions = collectApplicableInfusions(context, owner, attack);

  if (infusionEffectId !== undefined) {
    const selected = infusions.find(({ effect }) => effect.definition.id === infusionEffectId);
    if (!selected) {
      throw new Error(`Infusion effect "${infusionEffectId}" is not applicable to this attack`);
    }
    return selected.property.element;
  }

  if (infusions.length === 0) return attack.definition.element;
  if (infusions.length === 1) return infusions[0].property.element;

  throw new Error(`Attack "${attack.definition.id}" has multiple applicable infusions`);
}
