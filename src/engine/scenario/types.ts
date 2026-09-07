import type { DamageElement } from "@/engine/constants/elements";
import type { CharacterKey } from "@/engine/sheets/generated-data";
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
  at: number;
  attack: Attack;
  elementOverrideEffectId?: string | null;
  snapshotId?: string;
};

export type Snapshot = {
  id: string;
  at: number;
};

export type EffectPeriod = {
  id: string;
  definition: EffectDefinition;
  inputs: EffectInputState;
  startsAt: number;
  endsAt: number;
};

export type TransformativeReactionHit = {
  id: string;
  at: number;
  reaction: TransformativeReaction;
  element: DamageElement;
};

export type IndirectSpecialReactionHit = {
  id: string;
  at: number;
  reaction: SpecialReactionProc;
  element: DamageElement;
  contributors: readonly CharacterKey[];
};

export type OnField = {
  from: number;
  character: CharacterKey;
};

/**
 * Everything that belongs to one character inside a scenario.
 *
 * Containment expresses singular ownership:
 * `scenario.characters[key].hits` etc. are owned by `key`.
 */
export type ScenarioCharacter = {
  build: CharacterBuild;
  hits: readonly Hit[];
  snapshots: readonly Snapshot[];
  effects: readonly EffectPeriod[];
  transformativeReactions: readonly TransformativeReactionHit[];
};

export type Scenario = {
  duration: number;
  characters: Partial<Record<CharacterKey, ScenarioCharacter>>;
  globalEffects: readonly EffectPeriod[];
  specialReactionProcs: readonly IndirectSpecialReactionHit[];
  onField: readonly [OnField, ...OnField[]];
  enemy: EnemyState;
};
