import { calculateAttackDamage } from "@/engine/calculation/calculate-damage";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  CharacterState,
  DamageResult,
  Effect,
  StatResolutionContext,
} from "@/engine/types/core";

import type { CharacterLane, Scenario, TimedAttack, TimedEffect } from "./types";

export function isEffectActiveAt(effect: TimedEffect, time: number): boolean {
  return effect.startsAt <= time && time < effect.endsAt;
}

function toEffect(effect: TimedEffect): Effect {
  return {
    definition: effect.definition,
    inputs: effect.inputs,
  };
}

export function resolveScenarioStateAt(scenario: Scenario, time: number): StatResolutionContext {
  const party = scenario.characters.map<CharacterState>((lane) => ({
    ...lane.character,
    activeEffects: lane.effects.filter((effect) => isEffectActiveAt(effect, time)).map(toEffect),
  }));
  const teamEffects = scenario.teamEffects
    .filter((effect) => isEffectActiveAt(effect, time))
    .map(toEffect);

  return { party, teamEffects };
}

function findCharacter(state: StatResolutionContext, characterId: string): CharacterState {
  const character = state.party.find((partyMember) => partyMember.id === characterId);
  if (!character) {
    throw new Error(`Character "${characterId}" was not found in resolved scenario state`);
  }
  return character;
}

function createAttackDamageInstance(
  attack: TimedAttack,
  owner: CharacterState,
): AttackDamageInstance {
  return {
    type: "attack",
    owner,
    definition: attack.definition,
    reaction: attack.reaction,
    element: attack.element,
    inputs: attack.inputs,
  };
}

export function calculateScenarioAttack(
  scenario: Scenario,
  lane: CharacterLane,
  attack: TimedAttack,
): DamageResult {
  const hitState = resolveScenarioStateAt(scenario, attack.at);
  const owner = findCharacter(hitState, lane.character.id);
  const instance = createAttackDamageInstance(attack, owner);
  const evaluation: AttackEvaluationContext = {
    ...hitState,
    enemy: scenario.enemy,
    instance,
  };

  if (attack.captureAt === undefined) {
    return calculateAttackDamage(evaluation);
  }

  const captureState = resolveScenarioStateAt(scenario, attack.captureAt);
  const attackStatResolver = createStatResolver(captureState, owner);
  return calculateAttackDamage(evaluation, attackStatResolver);
}
