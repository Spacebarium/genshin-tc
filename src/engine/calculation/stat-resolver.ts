import type {
  ActiveEffect,
  CharacterState,
  CharacterPropertyKey,
  CharacterStatKey,
  CharacterStats,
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

export function statsForCharacter(
  resolver: StatResolver,
  character: CharacterState,
): CharacterStats {
  return {
    read: (stat) => resolver.read(character, stat),
    readNonExtra: (stat) => resolver.readNonExtra(character, stat),
  };
}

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
      party: context.party,
      inputs: effect.inputs,
      stats,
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
    let total = character.properties[property];

    for (const owner of context.party) {
      for (const effect of owner.activeEffects) {
        total += resolveEffectProperty(effect, owner, character, property, mode);
      }
    }

    for (const effect of context.teamEffects) {
      total += resolveEffectProperty(effect, undefined, character, property, mode);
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

  const stats: StatResolver = { read, readNonExtra };
  return stats;
}
