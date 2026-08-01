export type DamageElement =
  "pyro" | "hydro" | "anemo" | "electro" | "dendro" | "cryo" | "geo" | "physical";
export type AttackCategory = "normal" | "charged" | "plunge" | "skill" | "burst";
export type DamageFormulaType = "direct" | "transformative";
export type StatKey = "hp" | "atk" | "def" | "em";
export type CritMode = "average" | "crit" | "non-crit";

// export type DamageSourceType =
//   "talent" | "passive" | "constellation" | "weapon" | "artifact" | "reaction";

export type AmplifyingReaction = "vaporize" | "melt";
export type AdditiveReaction = "aggravate" | "spread";
export type TransformativeReaction =
  | "overloaded"
  | "superconduct"
  | "electro-charged"
  | "swirl"
  | "shatter"
  | "burning"
  | "bloom"
  | "hyperbloom"
  | "burgeon";
export type ReactionType = AmplifyingReaction | AdditiveReaction | TransformativeReaction;
