import { calculateAttackDamage, calculateDamage } from "@/engine/calculation/calculate-damage";
import { matchesApplicability } from "@/engine/calculation/matches-applicability";
import { meetsConstellationRequirement } from "@/engine/calculation/meets-constellation-requirement";
import { isAttackAvailable } from "@/engine/calculation/attack-element";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  CharacterBuild,
  CharacterState,
  DamageResult,
  ResolvedEffect,
  SpecialReactionProcDamageInstance,
  StatResolutionContext,
  StatResolver,
  TransformativeReactionDamageInstance,
} from "@/engine/types/core";

import type {
  EffectPeriod,
  Hit,
  TransformativeReactionHit,
  Scenario,
  IndirectSpecialReactionHit,
} from "./types";

function isActive(period: EffectPeriod, time: number): boolean {
  return period.startsAt <= time && time < period.endsAt;
}

function findPeriodProvider(scenario: Scenario, period: EffectPeriod): CharacterBuild | undefined {
  if (period.providerId === undefined) return undefined;
  const provider = scenario.characters.find(({ id }) => id === period.providerId);
  if (!provider) {
    throw new Error(`Effect provider "${period.providerId}" was not found in scenario`);
  }
  return provider;
}

export function resolveAvailableEffectsAt(
  scenario: Scenario,
  time: number,
): readonly EffectPeriod[] {
  return scenario.effects.filter((period) => {
    if (!isActive(period, time)) return false;
    return meetsConstellationRequirement(
      period.definition.minConstellation,
      findPeriodProvider(scenario, period),
    );
  });
}

export function resolveOnFieldCharacterAt(scenario: Scenario, time: number): CharacterBuild {
  validateScenario(scenario);

  if (!(time >= 0 && time < scenario.duration)) {
    throw new Error(`On-field query time ${time} is outside scenario duration`);
  }

  for (let index = scenario.onField.length - 1; index >= 0; index -= 1) {
    const entry = scenario.onField[index];
    if (entry.from <= time) {
      return scenario.characters.find((character) => character.id === entry.characterId)!;
    }
  }

  throw new Error(`No on-field character was found at ${time}`);
}

export function resolveSelectableEffectsForHit(
  scenario: Scenario,
  hit: Hit,
): readonly EffectPeriod[] {
  const owner = scenario.characters.find((character) => character.id === hit.ownerId);

  if (!owner) {
    throw new Error(`Character "${hit.ownerId}" was not found in scenario`);
  }

  const ownerState = { ...owner, activeEffects: [] };
  if (!isAttackAvailable(hit.attack, ownerState)) {
    throw new Error(
      `Attack "${hit.attack.definition.id}" requires constellation ${hit.attack.definition.minConstellation}`,
    );
  }

  const instance: AttackDamageInstance = {
    type: "attack",
    owner: ownerState,
    ...hit.attack,
  };

  return resolveAvailableEffectsAt(scenario, hit.at).filter(
    (period) =>
      period.definition.application === "selected" &&
      (period.definition.contributions ?? []).some((contribution) =>
        matchesApplicability(contribution.appliesTo, instance),
      ),
  );
}

function findCharacter(state: StatResolutionContext, characterId: string): CharacterState {
  const character = state.party.find((partyMember) => partyMember.id === characterId);

  if (!character) {
    throw new Error(`Character "${characterId}" was not found in scenario state`);
  }

  return character;
}

function resolveSelectedEffectPeriods(
  scenario: Scenario,
  time: number,
  selectedEffectIds: readonly string[],
): readonly EffectPeriod[] {
  if (new Set(selectedEffectIds).size !== selectedEffectIds.length) {
    throw new Error("Selected effect period IDs must be unique");
  }

  return selectedEffectIds.map((id) => {
    const period = scenario.effects.find((candidate) => candidate.id === id);

    if (!period) {
      throw new Error(`Selected effect period "${id}" was not found`);
    }

    if (!isActive(period, time)) {
      throw new Error(`Selected effect period "${id}" is not active at ${time}`);
    }

    if (period.definition.application !== "selected") {
      throw new Error(`Effect period "${id}" is automatic and must not be selected`);
    }

    if (
      !meetsConstellationRequirement(
        period.definition.minConstellation,
        findPeriodProvider(scenario, period),
      )
    ) {
      throw new Error(
        `Effect period "${id}" requires constellation ${period.definition.minConstellation}`,
      );
    }

    return period;
  });
}

function resolveEffectPeriod(period: EffectPeriod): ResolvedEffect {
  return {
    definition: period.definition,
    inputs: period.inputs,
    providerId: period.providerId,
  };
}

export function resolveScenarioStateAt(
  scenario: Scenario,
  time: number,
  selectedForCharacterId?: string,
  selectedEffectIds: readonly string[] = [],
): StatResolutionContext {
  const activePeriods = resolveAvailableEffectsAt(scenario, time);

  const selectedPeriods = resolveSelectedEffectPeriods(scenario, time, selectedEffectIds);

  if (selectedPeriods.length > 0 && selectedForCharacterId === undefined) {
    throw new Error("Selected effects require a recipient character");
  }

  const party = scenario.characters.map<CharacterState>((character) => {
    const automaticEffects = activePeriods
      .filter((period) => {
        switch (period.definition.application) {
          case "party":
            return true;

          case "owner":
            if (period.providerId === undefined) {
              throw new Error(`Owner effect period "${period.id}" requires a provider`);
            }

            return period.providerId === character.id;

          case "selected":
            return false;
        }
      })
      .map(resolveEffectPeriod);

    const selectedEffects =
      character.id === selectedForCharacterId ? selectedPeriods.map(resolveEffectPeriod) : [];

    return {
      ...character,
      activeEffects: [...automaticEffects, ...selectedEffects],
    };
  });

  return { party };
}

function assertUniqueIds(label: string, declarations: readonly { id: string }[]): void {
  const ids = declarations.map(({ id }) => id);

  if (new Set(ids).size !== ids.length) {
    throw new Error(`${label} IDs must be unique`);
  }
}

function validateOnFieldState(scenario: Scenario): void {
  if (!(scenario.duration > 0)) {
    throw new Error("Scenario duration must be greater than 0");
  }

  if (scenario.onField.length === 0) {
    throw new Error("Scenario must have at least one on-field declaration");
  }

  if (scenario.onField[0].from !== 0) {
    throw new Error("The first on-field declaration must start at 0");
  }

  const characterIds = new Set(scenario.characters.map(({ id }) => id));
  for (let index = 0; index < scenario.onField.length; index += 1) {
    const entry = scenario.onField[index];
    if (!(entry.from >= 0 && entry.from < scenario.duration)) {
      throw new Error(`On-field declaration at ${entry.from} is outside scenario duration`);
    }
    if (index > 0 && entry.from <= scenario.onField[index - 1].from) {
      throw new Error("On-field declaration times must be strictly increasing");
    }
    if (!characterIds.has(entry.characterId)) {
      throw new Error(`On-field character "${entry.characterId}" was not found in scenario`);
    }
  }
}

function validateTimelineBounds(scenario: Scenario): void {
  function assertTimeInDuration(label: string, time: number): void {
    if (!(time >= 0 && time < scenario.duration)) {
      throw new Error(`${label} time ${time} is outside scenario duration`);
    }
  }

  for (const hit of scenario.hits) assertTimeInDuration(`Hit "${hit.id}"`, hit.at);
  for (const snapshot of scenario.snapshots) {
    assertTimeInDuration(`Snapshot "${snapshot.id}"`, snapshot.at);
  }
  for (const reaction of scenario.transformativeReactions) {
    assertTimeInDuration(`Reaction hit "${reaction.id}"`, reaction.at);
  }
  for (const proc of scenario.specialReactionProcs) {
    assertTimeInDuration(`Special reaction proc "${proc.id}"`, proc.at);
  }
  for (const effect of scenario.effects) {
    if (!(effect.startsAt >= 0)) {
      throw new Error(`Effect period "${effect.id}" starts before scenario time 0`);
    }
    if (!(effect.endsAt <= scenario.duration)) {
      throw new Error(`Effect period "${effect.id}" ends after scenario duration`);
    }
    if (!(effect.startsAt < effect.endsAt)) {
      throw new Error(`Effect period "${effect.id}" must start before it ends`);
    }
  }
}

function validateScenario(scenario: Scenario): void {
  assertUniqueIds("Character", scenario.characters);
  assertUniqueIds("Hit", scenario.hits);
  assertUniqueIds("Snapshot", scenario.snapshots);
  assertUniqueIds("Effect period", scenario.effects);
  assertUniqueIds("Reaction hit", scenario.transformativeReactions);
  assertUniqueIds("Special reaction proc", scenario.specialReactionProcs);
  validateOnFieldState(scenario);
  validateTimelineBounds(scenario);
}

export function calculateScenario(scenario: Scenario) {
  validateScenario(scenario);

  const stateCache = new Map<string, StatResolutionContext>();
  const snapshotResolverCache = new Map<string, StatResolver>();

  function stateAt(
    time: number,
    characterId?: string,
    selectedEffectIds: readonly string[] = [],
  ): StatResolutionContext {
    const key = JSON.stringify([time, characterId ?? null, [...selectedEffectIds].sort()]);

    const cached = stateCache.get(key);
    if (cached) return cached;

    const state = resolveScenarioStateAt(scenario, time, characterId, selectedEffectIds);

    stateCache.set(key, state);

    return state;
  }

  function calculateHit(hit: Hit): DamageResult {
    const hitState = stateAt(hit.at, hit.ownerId, hit.selectedEffectIds);
    const owner = findCharacter(hitState, hit.ownerId);

    const instance: AttackDamageInstance = {
      type: "attack",
      owner,
      ...hit.attack,
    };

    const evaluation: AttackEvaluationContext = {
      ...hitState,
      enemy: scenario.enemy,
      instance,
    };

    if (hit.snapshotId === undefined) {
      return calculateAttackDamage(evaluation);
    }

    let attackStatResolver = snapshotResolverCache.get(hit.snapshotId);

    if (!attackStatResolver) {
      const snapshot = scenario.snapshots.find((candidate) => candidate.id === hit.snapshotId);

      if (!snapshot) {
        throw new Error(`Snapshot "${hit.snapshotId}" was not found`);
      }

      const snapshotState = stateAt(snapshot.at, hit.ownerId, snapshot.selectedEffectIds);
      const snapshotOwner = findCharacter(snapshotState, hit.ownerId);

      attackStatResolver = createStatResolver(snapshotState, snapshotOwner);

      snapshotResolverCache.set(hit.snapshotId, attackStatResolver);
    }

    return calculateAttackDamage(evaluation, attackStatResolver);
  }

  function calculateTransformativeReaction(reaction: TransformativeReactionHit): DamageResult {
    const state = stateAt(reaction.at, reaction.ownerId, reaction.selectedEffectIds);

    const instance: TransformativeReactionDamageInstance = {
      type: "transformative-reaction",
      owner: findCharacter(state, reaction.ownerId),
      reaction: reaction.reaction,
      element: reaction.element,
    };

    return calculateDamage({
      ...state,
      enemy: scenario.enemy,
      instance,
    });
  }

  function calculateSpecialReactionProc(proc: IndirectSpecialReactionHit): DamageResult {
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

    const instance: SpecialReactionProcDamageInstance = {
      type: "special-reaction-proc",
      contributors: proc.contributorIds.map((id) => findCharacter(state, id)),
      reaction: proc.reaction,
      element: proc.element,
    };

    return calculateDamage({
      ...state,
      enemy: scenario.enemy,
      instance,
    });
  }

  return {
    hits: Object.fromEntries(scenario.hits.map((hit) => [hit.id, calculateHit(hit)])),

    transformativeReactions: Object.fromEntries(
      scenario.transformativeReactions.map((reaction) => [
        reaction.id,
        calculateTransformativeReaction(reaction),
      ]),
    ),

    specialReactionProcs: Object.fromEntries(
      scenario.specialReactionProcs.map((proc) => [proc.id, calculateSpecialReactionProc(proc)]),
    ),
  };
}
