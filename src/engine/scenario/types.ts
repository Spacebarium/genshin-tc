import type { DamageElement } from "@/engine/constants/elements";
import type {
  Attack,
  CharacterBuild,
  Effect,
  EnemyState,
  SpecialReactionProc,
  TransformativeReaction,
} from "@/engine/types/core";

export type ScenarioAttack = Attack & {
  at: number;
  captureAt?: number;
};

export type EffectSpan = Effect & {
  startsAt: number;
  endsAt: number;
};

export type ScenarioTransformativeReaction = {
  at: number;
  reaction: TransformativeReaction;
  element: DamageElement;
};

export type ScenarioSpecialReactionProc = {
  at: number;
  reaction: SpecialReactionProc;
  element: DamageElement;
  contributorIds: readonly string[];
};

export type CharacterLane = {
  character: CharacterBuild;
  attacks: readonly ScenarioAttack[];
  transformativeReactions: readonly ScenarioTransformativeReaction[];
  effects: readonly EffectSpan[];
};

export type Scenario = {
  characters: readonly CharacterLane[];
  teamEffects: readonly EffectSpan[];
  specialReactionProcs: readonly ScenarioSpecialReactionProc[];
  enemy: EnemyState;
};
