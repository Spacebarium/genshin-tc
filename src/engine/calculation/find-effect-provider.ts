import type { CharacterState, ResolvedEffect, StatResolutionContext } from "@/engine/types/core";

export function findEffectProvider(
  context: StatResolutionContext,
  effect: ResolvedEffect,
): CharacterState | undefined {
  if (effect.providerId === undefined) return undefined;

  const provider = context.party.find((character) => character.id === effect.providerId);
  if (!provider) {
    throw new Error(`Effect provider "${effect.providerId}" was not found in calculation state`);
  }
  return provider;
}
