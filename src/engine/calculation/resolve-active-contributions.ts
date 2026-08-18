import type {
  CharacterState,
  EvaluationContext,
  ResolvedContribution,
  ScenarioEffectState,
} from "@/engine/types/core";

import { resolveEffectContributions } from "./resolve-effect-contributions";

function createCharacterLookup(
  state: ScenarioEffectState,
): Readonly<Record<string, CharacterState>> {
  const characters: Record<string, CharacterState> = {};

  for (const member of state.party) {
    characters[member.character.id] = member.character;
  }

  return characters;
}

export function resolveActiveContributions(
  state: ScenarioEffectState,
  evaluation: EvaluationContext,
  recipient: CharacterState,
): ResolvedContribution[] {
  const characters = createCharacterLookup(state);
  const resolved: ResolvedContribution[] = [];

  /**
   * Character-owned effects.
   *
   * Ownership is derived from containment:
   *
   * party member
   * └── active effect
   *
   * Therefore ActiveEffect itself does not need ownerId.
   */
  for (const member of state.party) {
    for (const effect of member.activeEffects) {
      resolved.push(
        ...resolveEffectContributions(effect, {
          evaluation,
          effectOwner: member.character,
          recipient,
          characters,
        }),
      );
    }
  }

  /**
   * Environmental / ownerless effects.
   *
   * Examples:
   * - Polestar Field
   * - future user-authored arbitrary modifiers
   *
   * No effectOwner is supplied.
   */
  for (const effect of state.environmentEffects) {
    resolved.push(
      ...resolveEffectContributions(effect, {
        evaluation,
        recipient,
        characters,
      }),
    );
  }

  return resolved;
}
