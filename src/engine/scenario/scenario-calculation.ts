import { calculateAttackDamage, calculateDamage } from "@/engine/calculation/calculate-damage";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  CharacterState,
  DamageResult,
  Effect,
  SpecialReactionProcDamageInstance,
  StatResolutionContext,
  TransformativeReactionDamageInstance,
} from "@/engine/types/core";

import type {
  CharacterLane,
  EffectSpan,
  Scenario,
  ScenarioAttack,
  ScenarioSpecialReactionProc,
  ScenarioTransformativeReaction,
} from "./types";

export function calculateScenario(scenario: Scenario) {
  return {
    characters: scenario.characters.map((lane) => ({
      attacks: lane.attacks.map((attack) => calculateScenarioAttack(scenario, lane, attack)),
      transformativeReactions: lane.transformativeReactions.map((reaction) =>
        calculateScenarioTransformativeReaction(scenario, lane, reaction),
      ),
    })),
    specialReactionProcs: scenario.specialReactionProcs.map((proc) =>
      calculateScenarioSpecialReactionProc(scenario, proc),
    ),
  };
}

function resolveEffectsAt(effects: readonly EffectSpan[], time: number): Effect[] {
  return effects
    .filter((effect) => effect.startsAt <= time && time < effect.endsAt)
    .map((effect) => ({
      definition: effect.definition,
      inputs: effect.inputs,
    }));
}

export function resolveScenarioStateAt(scenario: Scenario, time: number): StatResolutionContext {
  const party = scenario.characters.map<CharacterState>((lane) => ({
    ...lane.character,
    activeEffects: resolveEffectsAt(lane.effects, time),
  }));
  const teamEffects = resolveEffectsAt(scenario.teamEffects, time);

  return { party, teamEffects };
}

function findCharacter(state: StatResolutionContext, characterId: string): CharacterState {
  const character = state.party.find((partyMember) => partyMember.id === characterId);
  if (!character) {
    throw new Error(`Character "${characterId}" was not found in resolved scenario state`);
  }
  return character;
}

export function calculateScenarioAttack(
  scenario: Scenario,
  lane: CharacterLane,
  attack: ScenarioAttack,
): DamageResult {
  const hitState = resolveScenarioStateAt(scenario, attack.at);
  const owner = findCharacter(hitState, lane.character.id);
  const instance: AttackDamageInstance = {
    type: "attack",
    owner,
    definition: attack.definition,
    reaction: attack.reaction,
    element: attack.element,
    inputs: attack.inputs,
  };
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

export function calculateScenarioTransformativeReaction(
  scenario: Scenario,
  lane: CharacterLane,
  reaction: ScenarioTransformativeReaction,
): DamageResult {
  const state = resolveScenarioStateAt(scenario, reaction.at);
  const owner = findCharacter(state, lane.character.id);
  const instance: TransformativeReactionDamageInstance = {
    type: "transformative-reaction",
    owner,
    reaction: reaction.reaction,
    element: reaction.element,
  };

  return calculateDamage({ ...state, enemy: scenario.enemy, instance });
}

export function calculateScenarioSpecialReactionProc(
  scenario: Scenario,
  proc: ScenarioSpecialReactionProc,
): DamageResult {
  if (proc.contributorIds.length === 0) {
    throw new Error("Expected at least one special reaction proc contributor ID");
  }
  if (new Set(proc.contributorIds).size !== proc.contributorIds.length) {
    throw new Error("Special reaction proc contributor IDs must be unique");
  }

  const state = resolveScenarioStateAt(scenario, proc.at);
  const contributors = proc.contributorIds.map((id) => findCharacter(state, id));
  const instance: SpecialReactionProcDamageInstance = {
    type: "special-reaction-proc",
    contributors,
    reaction: proc.reaction,
    element: proc.element,
  };

  return calculateDamage({ ...state, enemy: scenario.enemy, instance });
}
