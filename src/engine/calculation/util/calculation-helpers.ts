import type { DamageElement } from "@/engine/constants/elements";
import type { ContributionTarget, EnemyState, ResolvedContribution } from "@/engine/types/core";

export function sumContributions(
  contributions: readonly ResolvedContribution[],
  target: ContributionTarget,
): number {
  return contributions.reduce(
    (sum, contribution) => (contribution.target === target ? sum + contribution.value : sum),
    0,
  );
}

export function multiplyContributions(
  contributions: readonly ResolvedContribution[],
  target: ContributionTarget,
): number {
  return contributions.reduce(
    (product, contribution) =>
      contribution.target === target ? product * contribution.value : product,
    1,
  );
}

export function calculateResistanceMultiplier(resistance: number): number {
  if (resistance < 0) return 1 - resistance / 2;
  if (resistance < 0.75) return 1 - resistance;
  return 1 / (4 * resistance + 1);
}

export function resolveResistanceMultiplier(
  enemy: EnemyState,
  element: DamageElement,
  contributions: readonly ResolvedContribution[],
): number {
  const resistanceReduction = sumContributions(contributions, "resistanceReduction");
  const resistance = (enemy.resistances[element] ?? 0) - resistanceReduction;
  return calculateResistanceMultiplier(resistance);
}

export function resolveSpecialDefenseMultiplier(
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
): number {
  const defenseReduction = sumContributions(contributions, "defenseReduction");
  const defenseIgnore = sumContributions(contributions, "defenseIgnore");
  const defense = (5 * enemy.level + 500) * (1 - defenseReduction) * (1 - defenseIgnore);

  return 99999999 / (99999999 + defense);
}
