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

import { resolveValue } from "./resolve-value";
import { getContributionResolutionKind } from "./util/effect-resolution-helpers";

export type { StatResolver } from "@/engine/types/core";

type ReadMode = "total" | "non-extra";

function resolveCharacterInContext(
  context: StatResolutionContext,
  character: CharacterState,
): CharacterState {
  const resolved = context.party.find((partyMember) => partyMember.key === character.key);

  if (!resolved) {
    throw new Error(`Character "${character.key}" was not found in stat resolution context`);
  }

  return resolved;
}

function resolveStatModifiersWithResolver(
  recipient: CharacterState,
  stat: CharacterPropertyKey,
  mode: ReadMode,
  statResolver: StatResolver,
  damageOwner: CharacterState,
): ResolvedContribution[] {
  const resolved: ResolvedContribution[] = [];

  // Resolution combines the target/mode filters with expression evaluation.
  function resolveEffect(effect: ResolvedEffect): void {
    const effectOwner = effect.effectOwner;
    const valueContext: ValueResolutionContext = {
      effectOwner,
      damageOwner,
      inputs: effect.inputs,
      stats: statResolver,
    };

    for (const contribution of effect.definition.contributions ?? []) {
      if (getContributionResolutionKind(contribution) !== "property") continue;
      if (contribution.target !== stat) continue;
      if (mode === "non-extra" && contribution.extra) continue;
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
  const recipientInState = resolveCharacterInContext(context, recipient);
  const damageOwnerInState = resolveCharacterInContext(context, damageOwner);

  const statResolver = createStatResolver(context, damageOwnerInState);

  return resolveStatModifiersWithResolver(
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
  const damageOwnerInState = resolveCharacterInContext(context, damageOwner);

  function resolveStatComponent(
    character: CharacterState,
    stat: CharacterPropertyKey,
    mode: ReadMode,
  ): number {
    const characterInState = resolveCharacterInContext(context, character);

    const modifiers = resolveStatModifiersWithResolver(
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
