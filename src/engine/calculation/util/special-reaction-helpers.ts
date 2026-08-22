import type {
  ResolvedContribution,
  SpecialReaction,
  SpecialReactionMode,
} from "@/engine/types/core";

type SpecialReactionCoefficientData = {
  readonly direct: number;
  readonly indirect?: number;
};

export const SPECIAL_REACTION_COEFFICIENTS = {
  "lunar-charged": { direct: 3, indirect: 3 },
  "lunar-bloom": { direct: 1 },
  "lunar-crystallize": { direct: 1.6, indirect: 1.6 },
  "stellar-conduct": { direct: 1 },
  "stellar-swirl": { direct: 1, indirect: 0.75 },
} satisfies Readonly<Record<SpecialReaction, SpecialReactionCoefficientData>>;

function getBaseSpecialReactionCoefficient(
  reaction: SpecialReaction,
  mode: SpecialReactionMode,
): number {
  const coefficients = SPECIAL_REACTION_COEFFICIENTS[reaction];

  if (mode === "direct") return coefficients.direct;

  if (!("indirect" in coefficients)) {
    throw new Error(`${reaction} does not support indirect special reaction damage`);
  }

  return coefficients.indirect;
}

export function resolveSpecialReactionCoefficient(
  reaction: SpecialReaction,
  mode: SpecialReactionMode,
  contributions: readonly ResolvedContribution[],
): number {
  const baseCoefficient = getBaseSpecialReactionCoefficient(reaction, mode);

  const overrides = contributions.filter(
    (contribution) => contribution.target === "specialReactionCoefficientOverride",
  );

  if (overrides.length === 0) return baseCoefficient;
  if (overrides.length > 1) {
    throw new Error("Expected at most one special reaction coefficient override");
  }

  return overrides[0].value;
}
