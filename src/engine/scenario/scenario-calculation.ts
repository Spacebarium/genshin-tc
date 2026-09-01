import { calculateAttackDamage, calculateDamage } from "@/engine/calculation/calculate-damage";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  CharacterState,
  DamageResult,
  ResolvedEffect,
  SpecialReactionProcDamageInstance,
  StatResolutionContext,
  StatResolver,
  TransformativeReactionDamageInstance,
} from "@/engine/types/core";

import type { EffectPeriod, Hit, ReactionHit, Scenario, SpecialReactionProc } from "./types";

function isActive(period: EffectPeriod, time: number): boolean {
  return period.startsAt <= time && time < period.endsAt;
}

export function resolveAvailableEffectsAt(
  scenario: Scenario,
  time: number,
): readonly EffectPeriod[] {
  return scenario.effects.filter((period) => isActive(period, time));
}

function findCharacter(state: StatResolutionContext, characterId: string): CharacterState {
  const character = state.party.find((partyMember) => partyMember.id === characterId);
  if (!character) throw new Error(`Character "${characterId}" was not found in scenario state`);
  return character;
}

function validateSelectedPeriods(
  scenario: Scenario,
  time: number,
  selectedEffectIds: readonly string[],
): readonly EffectPeriod[] {
  if (new Set(selectedEffectIds).size !== selectedEffectIds.length) {
    throw new Error("Selected effect period IDs must be unique");
  }

  return selectedEffectIds.map((id) => {
    const period = scenario.effects.find((candidate) => candidate.id === id);
    if (!period) throw new Error(`Selected effect period "${id}" was not found`);
    if (!isActive(period, time)) {
      throw new Error(`Selected effect period "${id}" is not active at ${time}`);
    }
    if (period.definition.application !== "selected") {
      throw new Error(`Effect period "${id}" is automatic and must not be selected`);
    }
    return period;
  });
}

export function resolveScenarioStateAt(
  scenario: Scenario,
  time: number,
  selectedForCharacterId?: string,
  selectedEffectIds: readonly string[] = [],
): StatResolutionContext {
  const selectedPeriods = validateSelectedPeriods(scenario, time, selectedEffectIds);
  if (selectedPeriods.length > 0 && selectedForCharacterId === undefined) {
    throw new Error("Selected effects require a recipient character");
  }

  const party = scenario.characters.map<CharacterState>((character) => ({
    ...character,
    activeEffects: [],
  }));
  const activePeriods = resolveAvailableEffectsAt(scenario, time);

  function resolvePeriod(period: EffectPeriod): ResolvedEffect {
    const provider =
      period.providerId === undefined
        ? undefined
        : findCharacter({ party, teamEffects: [] }, period.providerId);
    return { definition: period.definition, inputs: period.inputs, provider };
  }

  for (const character of party) {
    const automatic = activePeriods.filter((period) => {
      if (period.definition.application === "party") return true;
      if (period.definition.application !== "owner") return false;
      if (period.providerId === undefined) {
        throw new Error(`Owner effect period "${period.id}" requires a provider`);
      }
      return period.providerId === character.id;
    });
    const selected = character.id === selectedForCharacterId ? selectedPeriods : [];
    (character.activeEffects as ResolvedEffect[]).push(
      ...automatic.map(resolvePeriod),
      ...selected.map(resolvePeriod),
    );
  }

  return { party, teamEffects: [] };
}

export function resolveEffectsFor(
  scenario: Scenario,
  time: number,
  characterId: string,
  selectedEffectIds: readonly string[] = [],
): readonly ResolvedEffect[] {
  return findCharacter(
    resolveScenarioStateAt(scenario, time, characterId, selectedEffectIds),
    characterId,
  ).activeEffects;
}

function createScenarioRun(scenario: Scenario) {
  function assertUniqueIds(label: string, declarations: readonly { id: string }[]): void {
    const ids = declarations.map(({ id }) => id);
    if (new Set(ids).size !== ids.length) throw new Error(`${label} IDs must be unique`);
  }

  assertUniqueIds("Character", scenario.characters);
  assertUniqueIds("Hit", scenario.hits);
  assertUniqueIds("Snapshot", scenario.snapshots);
  assertUniqueIds("Effect period", scenario.effects);
  assertUniqueIds("Reaction hit", scenario.transformativeReactions);
  assertUniqueIds("Special reaction proc", scenario.specialReactionProcs);

  const stateCache = new Map<string, StatResolutionContext>();
  const snapshotResolverCache = new Map<string, StatResolver>();

  function stateAt(
    time: number,
    characterId?: string,
    selectedEffectIds: readonly string[] = [],
  ): StatResolutionContext {
    const key = `${time}|${characterId ?? ""}|${[...selectedEffectIds].sort().join(",")}`;
    const cached = stateCache.get(key);
    if (cached) return cached;
    const state = resolveScenarioStateAt(scenario, time, characterId, selectedEffectIds);
    stateCache.set(key, state);
    return state;
  }

  function calculateHit(hit: Hit): DamageResult {
    const hitState = stateAt(hit.at, hit.ownerId, hit.selectedEffectIds);
    const owner = findCharacter(hitState, hit.ownerId);
    const instance: AttackDamageInstance = { type: "attack", owner, ...hit.attack };
    const evaluation: AttackEvaluationContext = {
      ...hitState,
      enemy: scenario.enemy,
      instance,
    };

    if (hit.snapshotId === undefined) return calculateAttackDamage(evaluation);

    const snapshotResolverKey = `${hit.snapshotId}|${hit.ownerId}`;
    let attackStatResolver = snapshotResolverCache.get(snapshotResolverKey);
    if (!attackStatResolver) {
      const snapshot = scenario.snapshots.find((candidate) => candidate.id === hit.snapshotId);
      if (!snapshot) throw new Error(`Snapshot "${hit.snapshotId}" was not found`);
      const snapshotState = stateAt(snapshot.at, hit.ownerId, snapshot.selectedEffectIds);
      attackStatResolver = createStatResolver(snapshotState, owner);
      snapshotResolverCache.set(snapshotResolverKey, attackStatResolver);
    }
    return calculateAttackDamage(evaluation, attackStatResolver);
  }

  function calculateReactionHit(reaction: ReactionHit): DamageResult {
    const state = stateAt(reaction.at, reaction.ownerId, reaction.selectedEffectIds);
    const owner = findCharacter(state, reaction.ownerId);
    const instance: TransformativeReactionDamageInstance = {
      type: "transformative-reaction",
      owner,
      reaction: reaction.reaction,
      element: reaction.element,
    };
    return calculateDamage({ ...state, enemy: scenario.enemy, instance });
  }

  function calculateSpecialReactionProc(proc: SpecialReactionProc): DamageResult {
    if (proc.contributorIds.length === 0) {
      throw new Error("Expected at least one special reaction proc contributor ID");
    }
    if (new Set(proc.contributorIds).size !== proc.contributorIds.length) {
      throw new Error("Special reaction proc contributor IDs must be unique");
    }
    if (proc.selectedEffectIds.length > 0 && proc.contributorIds.length !== 1) {
      throw new Error("Selected special reaction proc effects require exactly one contributor");
    }
    const selectedRecipient = proc.contributorIds.length === 1 ? proc.contributorIds[0] : undefined;
    const state = stateAt(proc.at, selectedRecipient, proc.selectedEffectIds);
    const contributors = proc.contributorIds.map((id) => findCharacter(state, id));
    const instance: SpecialReactionProcDamageInstance = {
      type: "special-reaction-proc",
      contributors,
      reaction: proc.reaction,
      element: proc.element,
    };
    return calculateDamage({ ...state, enemy: scenario.enemy, instance });
  }

  return { calculateHit, calculateReactionHit, calculateSpecialReactionProc };
}

export function calculateScenarioHit(scenario: Scenario, hit: Hit): DamageResult {
  return createScenarioRun(scenario).calculateHit(hit);
}

export function calculateScenarioReactionHit(
  scenario: Scenario,
  reaction: ReactionHit,
): DamageResult {
  return createScenarioRun(scenario).calculateReactionHit(reaction);
}

export function calculateScenarioSpecialReactionProc(
  scenario: Scenario,
  proc: SpecialReactionProc,
): DamageResult {
  return createScenarioRun(scenario).calculateSpecialReactionProc(proc);
}

export function calculateScenario(scenario: Scenario) {
  const run = createScenarioRun(scenario);
  return {
    hits: Object.fromEntries(scenario.hits.map((hit) => [hit.id, run.calculateHit(hit)])),
    transformativeReactions: Object.fromEntries(
      scenario.transformativeReactions.map((reaction) => [
        reaction.id,
        run.calculateReactionHit(reaction),
      ]),
    ),
    specialReactionProcs: Object.fromEntries(
      scenario.specialReactionProcs.map((proc) => [
        proc.id,
        run.calculateSpecialReactionProc(proc),
      ]),
    ),
  };
}
