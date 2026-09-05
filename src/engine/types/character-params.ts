export type GeneratedCharacterParams = {
  normal: number[][];
  skill: number[][];
  burst: number[][];
  sprint?: number[][];
  passive1?: number[];
  passive2?: number[];
  passive3?: number[];

  /** Quest-unlocked passives such as Witch's Eve Rite and Traveler upgrades. */
  specialPassive?: number[];

  c1: number[];
  c2: number[];
  c3: number[];
  c4: number[];
  c5: number[];
  c6: number[];
};

export type GeneratedCharacterParamsDatabase = Record<string, GeneratedCharacterParams>;
