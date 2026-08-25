import type {
  ActiveEffect,
  CharacterStatComponent,
  Contribution,
  ContributionSource,
  EffectRecipientScope,
  PartyMemberState,
} from "@/engine/types/core";

import { assertNever } from "./resolver-helpers";

const CHARACTER_STAT_TARGETS = new Set<CharacterStatComponent>([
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
]);

const SUPPORTED_CONTEXTUAL_STAT_TARGETS = new Set<CharacterStatComponent>([
  "critRate",
  "critDamage",
]);

export function isCharacterStatTarget(target: string): target is CharacterStatComponent {
  return CHARACTER_STAT_TARGETS.has(target as CharacterStatComponent);
}

export function getContributionResolutionKind(contribution: Contribution): "stat" | "contextual" {
  if (!isCharacterStatTarget(contribution.target)) {
    if (contribution.extra) {
      throw new Error(`Contribution target "${contribution.target}" does not support extra writes`);
    }
    return "contextual";
  }

  if (contribution.appliesTo === undefined) return "stat";

  if (contribution.extra) {
    throw new Error(`Scoped stat target "${contribution.target}" does not support extra writes`);
  }
  if (!SUPPORTED_CONTEXTUAL_STAT_TARGETS.has(contribution.target)) {
    throw new Error(`Scoped stat target "${contribution.target}" is not supported`);
  }

  return "contextual";
}

export function matchesRecipientScope(
  scope: EffectRecipientScope,
  owner: PartyMemberState | undefined,
  recipient: PartyMemberState,
): boolean {
  switch (scope) {
    case "source":
      if (owner === undefined) {
        throw new Error(`"source" recipient scope requires a character-owned effect`);
      }
      return owner === recipient;

    case "other-party-members":
      if (owner === undefined) {
        throw new Error(`"other-party-members" recipient scope requires a character-owned effect`);
      }
      return owner !== recipient;

    case "all-party-members":
      return true;
  }

  return assertNever(scope);
}

export function createContributionSource(
  effect: ActiveEffect,
  owner: PartyMemberState | undefined,
): ContributionSource {
  return {
    type: "effect",
    effectId: effect.definition.id,
    ownerId: owner?.character.id,
  };
}
