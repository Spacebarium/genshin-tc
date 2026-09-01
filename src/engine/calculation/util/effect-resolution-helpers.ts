import type {
  Effect,
  CharacterState,
  CharacterPropertyKey,
  Contribution,
  ContributionSource,
} from "@/engine/types/core";

const CHARACTER_PROPERTY_TARGETS = new Set<CharacterPropertyKey>([
  "baseHp",
  "flatHp",
  "hpPercent",
  "baseAtk",
  "flatAtk",
  "atkPercent",
  "baseDef",
  "flatDef",
  "defPercent",
  "em",
  "critRate",
  "critDamage",
  "energyRecharge",
  "healingBonus",
  "allDamageBonus",
  "physicalDamageBonus",
  "anemoDamageBonus",
  "cryoDamageBonus",
  "dendroDamageBonus",
  "electroDamageBonus",
  "geoDamageBonus",
  "hydroDamageBonus",
  "pyroDamageBonus",
]);

const SUPPORTED_SCOPED_PROPERTY_TARGETS = new Set<CharacterPropertyKey>(["critRate", "critDamage"]);

export function isCharacterPropertyTarget(target: string): target is CharacterPropertyKey {
  return CHARACTER_PROPERTY_TARGETS.has(target as CharacterPropertyKey);
}

export function getContributionResolutionKind(
  contribution: Contribution,
): "property" | "contextual" {
  if (!isCharacterPropertyTarget(contribution.target)) {
    if (contribution.extra) {
      throw new Error(`Contribution target "${contribution.target}" does not support extra writes`);
    }
    return "contextual";
  }

  if (contribution.appliesTo === undefined) return "property";

  if (contribution.extra) {
    throw new Error(
      `Scoped property target "${contribution.target}" does not support extra writes`,
    );
  }
  if (!SUPPORTED_SCOPED_PROPERTY_TARGETS.has(contribution.target)) {
    throw new Error(`Scoped property target "${contribution.target}" is not supported`);
  }

  return "contextual";
}

export function createContributionSource(
  effect: Effect,
  owner: CharacterState | undefined,
): ContributionSource {
  return {
    type: "effect",
    effectId: effect.definition.id,
    ownerId: owner?.id,
  };
}
