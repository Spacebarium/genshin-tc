import type {
  ActiveEffect,
  CharacterStatComponent,
  CharacterStatKey,
  EvaluationContext,
  PartyMemberState,
  StatResolver,
  ValueResolutionContext,
} from "@/engine/types/core";

import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";
import {
  getContributionResolutionKind,
  matchesRecipientScope,
} from "./util/effect-resolution-helpers";
import { assertNever } from "./util/resolver-helpers";

export type { StatResolver } from "@/engine/types/core";

type ReadMode = "total" | "non-extra";

export function createStatResolver(
  evaluation: EvaluationContext,
  owner?: PartyMemberState,
): StatResolver {
  if (evaluation.party.length === 0 || evaluation.party.length > 4) {
    throw new Error(`Expected a party containing 1 to 4 members`);
  }
  const damageOwner =
    owner ??
    (evaluation.instance.type === "special-reaction-proc" ? undefined : evaluation.instance.owner);
  if (damageOwner === undefined) {
    throw new Error(`A damage owner is required to resolve character stats`);
  }
  const resolvedDamageOwner = damageOwner;

  function createValueContext(
    recipient: PartyMemberState,
    effect: ActiveEffect,
    effectOwner?: PartyMemberState,
  ): ValueResolutionContext {
    return {
      effectOwner,
      damageOwner: resolvedDamageOwner,
      recipient,
      inputs: effect.inputs,
      stats,
    };
  }

  function resolveEffectTarget(
    effect: ActiveEffect,
    effectOwner: PartyMemberState | undefined,
    recipient: PartyMemberState,
    target: CharacterStatComponent,
    mode: ReadMode,
  ): number {
    if (!matchesRecipientScope(effect.definition.recipientScope, effectOwner, recipient)) return 0;

    let total = 0;
    for (const contribution of effect.definition.contributions ?? []) {
      const kind = getContributionResolutionKind(contribution);
      if (kind !== "stat" || contribution.target !== target) continue;
      if (mode === "non-extra" && contribution.extra) continue;
      if (!matchesCondition(contribution.condition, effect.inputs)) continue;

      total += resolveValue(contribution.value, createValueContext(recipient, effect, effectOwner));
    }
    return total;
  }

  function resolveTarget(
    member: PartyMemberState,
    target: CharacterStatComponent,
    mode: ReadMode,
  ): number {
    let total = member.character.properties[target];

    for (const owner of evaluation.party) {
      for (const effect of owner.activeEffects) {
        total += resolveEffectTarget(effect, owner, member, target, mode);
      }
    }

    for (const effect of evaluation.teamEffects) {
      total += resolveEffectTarget(effect, undefined, member, target, mode);
    }

    return total;
  }

  function resolveStat(member: PartyMemberState, stat: CharacterStatKey, mode: ReadMode): number {
    switch (stat) {
      case "baseHp":
      case "baseAtk":
      case "baseDef":
      case "em":
      case "critRate":
      case "critDamage":
      case "energyRecharge":
      case "healingBonus":
        return resolveTarget(member, stat, mode);

      case "hp":
        return (
          resolveTarget(member, "baseHp", mode) * (1 + resolveTarget(member, "hpPercent", mode)) +
          resolveTarget(member, "flatHp", mode)
        );

      case "atk":
        return (
          resolveTarget(member, "baseAtk", mode) * (1 + resolveTarget(member, "atkPercent", mode)) +
          resolveTarget(member, "flatAtk", mode)
        );

      case "def":
        return (
          resolveTarget(member, "baseDef", mode) * (1 + resolveTarget(member, "defPercent", mode)) +
          resolveTarget(member, "flatDef", mode)
        );
    }

    return assertNever(stat);
  }

  function read(member: PartyMemberState, stat: CharacterStatKey): number {
    return resolveStat(member, stat, "total");
  }

  function readNonExtra(member: PartyMemberState, stat: CharacterStatKey): number {
    return resolveStat(member, stat, "non-extra");
  }

  const stats: StatResolver = { read, readNonExtra };
  return stats;
}
