import type {
  CharacterPropertyKey,
  CharacterState,
  CharacterStatKey,
  ResolvedEffect,
  ResolvedContribution,
  StatResolutionContext,
  StatResolver,
  ValueResolutionContext,
} from "@/engine/types/core";

import { matchesCondition } from "./matches-condition";
import { resolveValue } from "./resolve-value";
import { meetsConstellationRequirement } from "./meets-constellation-requirement";
import {
  findEffectProvider,
  getContributionResolutionKind,
} from "./util/effect-resolution-helpers";

export type { StatResolver } from "@/engine/types/core";

type ReadMode = "total" | "non-extra";

function findCharacterInState(
  context: StatResolutionContext,
  character: CharacterState,
): CharacterState {
  return context.party.find((partyMember) => partyMember.id === character.id) ?? character;
}

function resolveStatModifiersWithResolver(
  context: StatResolutionContext,
  recipient: CharacterState,
  stat: CharacterPropertyKey,
  mode: ReadMode,
  statResolver: StatResolver,
  damageOwner: CharacterState,
): ResolvedContribution[] {
  const resolved: ResolvedContribution[] = [];

  // Resolution necessarily combines target, mode, condition, applicability, and build gates.
  // eslint-disable-next-line complexity
  function resolveEffect(effect: ResolvedEffect): void {
    const effectOwner = findEffectProvider(context, effect);
    const valueContext: ValueResolutionContext = {
      effectOwner,
      damageOwner,
      inputs: effect.inputs,
      stats: statResolver,
    };

    if (!meetsConstellationRequirement(effect.definition.minConstellation, effectOwner)) return;

    for (const contribution of effect.definition.contributions ?? []) {
      if (!meetsConstellationRequirement(contribution.minConstellation, effectOwner)) continue;
      if (getContributionResolutionKind(contribution) !== "property") continue;
      if (contribution.target !== stat) continue;
      if (mode === "non-extra" && contribution.extra) continue;
      if (!matchesCondition(contribution.condition, effect.inputs)) continue;

      resolved.push({
        target: contribution.target,
        value: resolveValue(contribution.value, valueContext),
        label: contribution.label ?? effect.definition.name,
      });
    }
  }

  for (const effect of recipient.activeEffects) {
    resolveEffect(effect);
  }

  return resolved;
}

/**
 * Resolves the active effects modifying one writable character stat.
 *
 * Examples:
 * - Bennett Inspiration Field -> Flat ATK
 * - Noblesse Oblige -> ATK%
 * - Sucrose EM share -> EM
 *
 * This uses the same resolution path as StatResolver, so the returned
 * modifier values are the exact values included in the resolved stat.
 */
export function resolveStatModifiers(
  context: StatResolutionContext,
  recipient: CharacterState,
  stat: CharacterPropertyKey,
  damageOwner: CharacterState = recipient,
): ResolvedContribution[] {
  const recipientInState = findCharacterInState(context, recipient);
  const damageOwnerInState = findCharacterInState(context, damageOwner);

  const statResolver = createStatResolver(context, damageOwnerInState);

  return resolveStatModifiersWithResolver(
    context,
    recipientInState,
    stat,
    "total",
    statResolver,
    damageOwnerInState,
  );
}

export function createStatResolver(
  context: StatResolutionContext,
  damageOwner: CharacterState,
): StatResolver {
  const damageOwnerInState = findCharacterInState(context, damageOwner);

  function resolveStatComponent(
    character: CharacterState,
    stat: CharacterPropertyKey,
    mode: ReadMode,
  ): number {
    const characterInState = findCharacterInState(context, character);

    const modifiers = resolveStatModifiersWithResolver(
      context,
      characterInState,
      stat,
      mode,
      statResolver,
      damageOwnerInState,
    );

    return (
      characterInState.properties[stat] +
      modifiers.reduce((sum, modifier) => sum + modifier.value, 0)
    );
  }

  function resolveFinalStat(
    character: CharacterState,
    stat: CharacterStatKey,
    mode: ReadMode,
  ): number {
    switch (stat) {
      case "hp":
        return (
          resolveStatComponent(character, "baseHp", mode) *
            (1 + resolveStatComponent(character, "hpPercent", mode)) +
          resolveStatComponent(character, "flatHp", mode)
        );

      case "atk":
        return (
          resolveStatComponent(character, "baseAtk", mode) *
            (1 + resolveStatComponent(character, "atkPercent", mode)) +
          resolveStatComponent(character, "flatAtk", mode)
        );

      case "def":
        return (
          resolveStatComponent(character, "baseDef", mode) *
            (1 + resolveStatComponent(character, "defPercent", mode)) +
          resolveStatComponent(character, "flatDef", mode)
        );

      default:
        return resolveStatComponent(character, stat, mode);
    }
  }

  function read(character: CharacterState, stat: CharacterStatKey): number {
    return resolveFinalStat(character, stat, "total");
  }

  function readNonExtra(character: CharacterState, stat: CharacterStatKey): number {
    return resolveFinalStat(character, stat, "non-extra");
  }

  const statResolver: StatResolver = {
    read,
    readNonExtra,
  };

  return statResolver;
}
