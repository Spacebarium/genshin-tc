import type {
  ActiveEffect,
  CharacterState,
  CharacterPropertyKey,
  CharacterStatKey,
  EvaluationContext,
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
  evaluation: EvaluationContext,
  damageOwner: CharacterState,
): StatResolver {
  function createValueContext(
    effect: ActiveEffect,
    effectOwner?: CharacterState,
  ): ValueResolutionContext {
    return {
      effectOwner,
      damageOwner,
      party: evaluation.party,
      inputs: effect.inputs,
      stats,
    };
  }

  function resolveEffectTarget(
    effect: ActiveEffect,
    effectOwner: CharacterState | undefined,
    recipient: CharacterState,
    target: CharacterPropertyKey,
    mode: ReadMode,
  ): number {
    if (!matchesRecipientScope(effect.definition.recipientScope, effectOwner, recipient)) return 0;

    let total = 0;
    for (const contribution of effect.definition.contributions ?? []) {
      const kind = getContributionResolutionKind(contribution);
      if (kind !== "property" || contribution.target !== target) continue;
      if (mode === "non-extra" && contribution.extra) continue;
      if (!matchesCondition(contribution.condition, effect.inputs)) continue;

      total += resolveValue(contribution.value, createValueContext(effect, effectOwner));
    }
    return total;
  }

  function resolveTarget(
    character: CharacterState,
    target: CharacterPropertyKey,
    mode: ReadMode,
  ): number {
    let total = character.properties[target];

    for (const owner of evaluation.party) {
      for (const effect of owner.activeEffects) {
        total += resolveEffectTarget(effect, owner, character, target, mode);
      }
    }

    for (const effect of evaluation.teamEffects) {
      total += resolveEffectTarget(effect, undefined, character, target, mode);
    }

    return total;
  }

  function resolveStat(character: CharacterState, stat: CharacterStatKey, mode: ReadMode): number {
    switch (stat) {
      case "hp":
        return (
          resolveTarget(character, "baseHp", mode) *
            (1 + resolveTarget(character, "hpPercent", mode)) +
          resolveTarget(character, "flatHp", mode)
        );

      case "atk":
        return (
          resolveTarget(character, "baseAtk", mode) *
            (1 + resolveTarget(character, "atkPercent", mode)) +
          resolveTarget(character, "flatAtk", mode)
        );

      case "def":
        return (
          resolveTarget(character, "baseDef", mode) *
            (1 + resolveTarget(character, "defPercent", mode)) +
          resolveTarget(character, "flatDef", mode)
        );

      default:
        return resolveTarget(character, stat, mode);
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
