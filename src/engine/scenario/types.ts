import type { Attack, CharacterBuild, Effect, EnemyState } from "@/engine/types/core";

export type TimedAttack = Attack & {
  at: number;
  captureAt?: number;
};

export type TimedEffect = Effect & {
  startsAt: number;
  endsAt: number;
};

export type CharacterLane = {
  character: CharacterBuild;
  attacks: readonly TimedAttack[];
  effects: readonly TimedEffect[];
};

export type Scenario = {
  characters: readonly CharacterLane[];
  teamEffects: readonly TimedEffect[];
  enemy: EnemyState;
};
