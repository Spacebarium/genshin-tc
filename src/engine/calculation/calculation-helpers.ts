import type { DamageElement } from "@/engine/constants/elements";
import type { EnemyState, ResolvedContribution } from "@/engine/types/core";

type ContributionTargetType = ResolvedContribution["target"]["type"];

export function sumContributions(
  contributions: readonly ResolvedContribution[],
  targetType: ContributionTargetType,
): number {
  return contributions
    .filter((contribution) => contribution.target.type === targetType)
    .reduce((sum, contribution) => sum + contribution.value, 0);
}

export function multiplyContributions(
  contributions: readonly ResolvedContribution[],
  targetType: ContributionTargetType,
): number {
  return contributions
    .filter((contribution) => contribution.target.type === targetType)
    .reduce((product, contribution) => product * contribution.value, 1);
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
  const resistanceReduction = sumContributions(contributions, "resistance-reduction");
  const resistance = (enemy.resistances[element] ?? 0) - resistanceReduction;
  return calculateResistanceMultiplier(resistance);
}

export function resolveSpecialDefenseMultiplier(
  enemy: EnemyState,
  contributions: readonly ResolvedContribution[],
): number {
  const defenseReduction = sumContributions(contributions, "defense-reduction");
  const defenseIgnore = sumContributions(contributions, "defense-ignore");
  const defense = (5 * enemy.level + 500) * (1 - defenseReduction) * (1 - defenseIgnore);

  return 99999999 / (99999999 + defense);
}
