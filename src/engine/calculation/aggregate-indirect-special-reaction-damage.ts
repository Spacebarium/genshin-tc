import type { DamageResult, IndirectSpecialReactionContributionResult } from "@/engine/types/core";

const INDIRECT_SPECIAL_CONTRIBUTION_WEIGHTS = [0.6, 0.3, 0.05, 0.05] as const;

function aggregateRealizedContributions(damages: readonly number[]): number {
  const ranked = [...damages].sort((a, b) => b - a);

  return ranked.reduce(
    (total, damage, index) => total + damage * INDIRECT_SPECIAL_CONTRIBUTION_WEIGHTS[index],
    0,
  );
}

function calculateAverageDamage(
  contributors: readonly IndirectSpecialReactionContributionResult[],
): number {
  const stateCount = 1 << contributors.length;

  let average = 0;

  for (let mask = 0; mask < stateCount; mask++) {
    let probability = 1;

    const realizedDamages = contributors.map((contributor, index) => {
      const isCrit = (mask & (1 << index)) !== 0;

      if (isCrit) {
        probability *= contributor.critRate;
        return contributor.crit;
      }
      probability *= 1 - contributor.critRate;
      return contributor.nonCrit;
    });
    average += probability * aggregateRealizedContributions(realizedDamages);
  }

  return average;
}

export function aggregateIndirectSpecialReactionDamage(
  contributors: readonly IndirectSpecialReactionContributionResult[],
): DamageResult {
  if (contributors.length === 0) {
    throw new Error("Expected at least 1 indirect special reaction contributor");
  }
  if (contributors.length > 4) {
    throw new Error("Expected at most 4 indirect special reaction contributors");
  }

  const nonCritHit = aggregateRealizedContributions(
    contributors.map((contributor) => contributor.nonCrit),
  );
  const critHit = aggregateRealizedContributions(contributors.map((contributor) => contributor.crit));
  const averageHit = calculateAverageDamage(contributors);

  return {
    nonCritHit,
    critHit,
    averageHit,
    breakdown: [],
  };
}
