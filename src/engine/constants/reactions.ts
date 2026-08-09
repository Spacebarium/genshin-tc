import type { SpecialReaction } from "@/engine/types/core";

export const SPECIAL_REACTION_COEFFICIENTS = {
  "lunar-charged": 3,
  "lunar-bloom": 1,
  "lunar-crystallize": 1.6,
  "stellar-conduct": 1,
  "stellar-swirl": 1,
} as const satisfies Record<SpecialReaction, number>;
// all ts gonna get changed when i need UI labels
