import type { DamageElement } from "@/engine/constants/elements";
import type {
  Attack,
  CharacterBuild,
  EffectDefinition,
  EffectInputState,
  EnemyState,
  SpecialReactionProc as EngineSpecialReactionProc,
  TransformativeReaction,
} from "@/engine/types/core";

export type Hit = {
  id: string;
  ownerId: string;
  at: number;
  attack: Attack;
  snapshotId?: string;
  selectedEffectIds: readonly string[];
};

export type Snapshot = {
  id: string;
  at: number;
  selectedEffectIds: readonly string[];
};

export type EffectPeriod = {
  id: string;
  definition: EffectDefinition;
  inputs: EffectInputState;
  providerId?: string;
  startsAt: number;
  endsAt: number;
};

export type ReactionHit = {
  id: string;
  ownerId: string;
  at: number;
  reaction: TransformativeReaction;
  element: DamageElement;
  selectedEffectIds: readonly string[];
};

export type SpecialReactionProc = {
  id: string;
  at: number;
  reaction: EngineSpecialReactionProc;
  element: DamageElement;
  contributorIds: readonly string[];
  selectedEffectIds: readonly string[];
};

export type Scenario = {
  characters: readonly CharacterBuild[];
  hits: readonly Hit[];
  snapshots: readonly Snapshot[];
  effects: readonly EffectPeriod[];
  transformativeReactions: readonly ReactionHit[];
  specialReactionProcs: readonly SpecialReactionProc[];
  enemy: EnemyState;
};
