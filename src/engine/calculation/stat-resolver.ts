import type {
  ActiveEffect,
  CharacterState,
  CharacterPropertyKey,
  CharacterStatKey,
  StatResolutionContext,
  StatResolver,
  ValueResolutionContext,
} from "@/engine/types/core";

import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";
import {
  getContributionResolutionKind,
  matchesRecipientScope,
} from "./util/effect-resolution-helpers";

export type { StatResolver } from "@/engine/types/core";

type ReadMode = "total" | "non-extra";

export function createStatResolver(
  context: StatResolutionContext,
  damageOwner: CharacterState,
): StatResolver {
  function createValueContext(
    effect: ActiveEffect,
    effectOwner?: CharacterState,
  ): ValueResolutionContext {
    return {
      effectOwner,
      damageOwner,
      inputs: effect.inputs,
      stats: statResolver,
    };
  }

  function resolveEffectProperty(
    effect: ActiveEffect,
    effectOwner: CharacterState | undefined,
    recipient: CharacterState,
    property: CharacterPropertyKey,
    mode: ReadMode,
  ): number {
    if (!matchesRecipientScope(effect.definition.recipientScope, effectOwner, recipient)) return 0;

    let total = 0;
    for (const contribution of effect.definition.contributions ?? []) {
      const kind = getContributionResolutionKind(contribution);
      if (kind !== "property" || contribution.target !== property) continue;
      if (mode === "non-extra" && contribution.extra) continue;
      if (!matchesCondition(contribution.condition, effect.inputs)) continue;

      total += resolveValue(contribution.value, createValueContext(effect, effectOwner));
    }
    return total;
  }

  function resolveProperty(
    character: CharacterState,
    property: CharacterPropertyKey,
    mode: ReadMode,
  ): number {
    const contextualCharacter =
      context.party.find((partyMember) => partyMember.id === character.id) ?? character;
    let total = contextualCharacter.properties[property];

    for (const owner of context.party) {
      for (const effect of owner.activeEffects) {
        total += resolveEffectProperty(effect, owner, contextualCharacter, property, mode);
      }
    }

    for (const effect of context.teamEffects) {
      total += resolveEffectProperty(effect, undefined, contextualCharacter, property, mode);
    }

    return total;
  }

  function resolveStat(character: CharacterState, stat: CharacterStatKey, mode: ReadMode): number {
    switch (stat) {
      case "hp":
        return (
          resolveProperty(character, "baseHp", mode) *
            (1 + resolveProperty(character, "hpPercent", mode)) +
          resolveProperty(character, "flatHp", mode)
        );

      case "atk":
        return (
          resolveProperty(character, "baseAtk", mode) *
            (1 + resolveProperty(character, "atkPercent", mode)) +
          resolveProperty(character, "flatAtk", mode)
        );

      case "def":
        return (
          resolveProperty(character, "baseDef", mode) *
            (1 + resolveProperty(character, "defPercent", mode)) +
          resolveProperty(character, "flatDef", mode)
        );

      default:
        return resolveProperty(character, stat, mode);
    }
  }

  function read(character: CharacterState, stat: CharacterStatKey): number {
    return resolveStat(character, stat, "total");
  }

  function readNonExtra(character: CharacterState, stat: CharacterStatKey): number {
    return resolveStat(character, stat, "non-extra");
  }

  const statResolver: StatResolver = { read, readNonExtra };
  return statResolver;
}
