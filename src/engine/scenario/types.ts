import type { DamageElement } from "@/engine/constants/elements";
import type {
  Attack,
  CharacterBuild,
  EffectDefinition,
  EffectInputState,
  EnemyState,
  SpecialReactionProc,
  TransformativeReaction,
} from "@/engine/types/core";

export type Hit = {
  id: string;
  ownerId: string;
  at: number;
  attack: Attack;
  infusionEffectId?: string;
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

export type TransformativeReactionHit = {
  id: string;
  ownerId: string;
  at: number;
  reaction: TransformativeReaction;
  element: DamageElement;
  selectedEffectIds: readonly string[];
};

export type IndirectSpecialReactionHit = {
  id: string;
  at: number;
  reaction: SpecialReactionProc;
  element: DamageElement;
  contributorIds: readonly string[];
  selectedEffectIds: readonly string[];
};

export type OnField = {
  from: number;
  characterId: string;
};

export type Scenario = {
  duration: number;
  characters: readonly CharacterBuild[];
  onField: readonly [OnField, ...OnField[]];
  hits: readonly Hit[];
  snapshots: readonly Snapshot[];
  effects: readonly EffectPeriod[];
  transformativeReactions: readonly TransformativeReactionHit[];
  specialReactionProcs: readonly IndirectSpecialReactionHit[];
  enemy: EnemyState;
};
