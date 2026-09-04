import { findEffectProvider } from "@/engine/calculation/util/effect-resolution-helpers";
import type { DamageElement } from "@/engine/constants/elements";
import type {
  Attack,
  AttackDefinition,
  CharacterState,
  EffectProperty,
  StatResolutionContext,
} from "@/engine/types/core";

import { meetsConstellationRequirement } from "./meets-constellation-requirement";

export function isAttackAvailable(attack: Attack, owner: CharacterState): boolean {
  return meetsConstellationRequirement(attack.definition.minConstellation, owner);
}

export function isInfusibleAttack(definition: AttackDefinition): boolean {
  return (
    definition.element === "physical" &&
    (definition.category === "normal" ||
      definition.category === "charged" ||
      definition.category === "plunge")
  );
}

function applicablePropertyElements(
  owner: CharacterState,
  definition: AttackDefinition,
  type: EffectProperty["type"],
  context: StatResolutionContext,
): DamageElement[] {
  const elements: DamageElement[] = [];

  for (const effect of owner.activeEffects) {
    const provider = findEffectProvider(context, effect);
    if (!meetsConstellationRequirement(effect.definition.minConstellation, provider)) continue;

    for (const property of effect.definition.properties ?? []) {
      if (property.type !== type) continue;
      if (!meetsConstellationRequirement(property.minConstellation, provider)) continue;
      if (property.type === "conversion") {
        if (definition.category === null || !property.categories.includes(definition.category)) {
          continue;
        }
      }
      elements.push(property.element);
    }
  }

  return [...new Set(elements)];
}

export function resolveAttackConversion(
  owner: CharacterState,
  definition: AttackDefinition,
  context: StatResolutionContext = { party: [owner] },
): DamageElement | undefined {
  const elements = applicablePropertyElements(owner, definition, "conversion", context);
  if (elements.length <= 1) return elements[0];
  throw new Error(`Attack "${definition.id}" has conflicting active conversions`);
}

export function resolveAvailableInfusions(
  owner: CharacterState,
  definition: AttackDefinition,
  context: StatResolutionContext = { party: [owner] },
): readonly DamageElement[] {
  if (resolveAttackConversion(owner, definition, context) !== undefined) return [];
  if (!isInfusibleAttack(definition)) return [];
  return applicablePropertyElements(owner, definition, "infusion", context);
}

export function validateAttackElement(
  owner: CharacterState,
  attack: Attack,
  context: StatResolutionContext = { party: [owner] },
): void {
  const conversion = resolveAttackConversion(owner, attack.definition, context);
  if (conversion !== undefined) {
    if (attack.element !== conversion) {
      throw new Error(
        `Attack "${attack.definition.id}" must use converted element "${conversion}"`,
      );
    }
    return;
  }

  const allowed = [
    attack.definition.element,
    ...resolveAvailableInfusions(owner, attack.definition, context),
  ];
  if (!allowed.includes(attack.element)) {
    throw new Error(`Attack "${attack.definition.id}" cannot use element "${attack.element}"`);
  }
}
