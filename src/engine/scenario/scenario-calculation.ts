import { calculateAttackDamage, calculateDamage } from "@/engine/calculation/calculate-damage";
import { isInfusibleAttack, matchesAttackApplicability } from "@/engine/calculation/attack-element";
import { matchesCondition } from "@/engine/calculation/matches-condition";
import type { DamageElement } from "@/engine/constants/elements";
import { meetsConstellationRequirement } from "@/engine/calculation/meets-constellation-requirement";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  CharacterBuild,
  CharacterState,
  DamageResult,
  ElementOverride,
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

export function resolveActiveEffectPeriodsAt(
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

function findCharacter(state: StatResolutionContext, characterId: string): CharacterState {
  const character = state.party.find((partyMember) => partyMember.id === characterId);

  if (!character) {
    throw new Error(`Character "${characterId}" was not found in scenario state`);
  }

  return character;
}

function resolveEffectPeriod(period: EffectPeriod): ResolvedEffect {
  return {
    definition: period.definition,
    inputs: period.inputs,
    providerId: period.providerId,
  };
}

function onFieldCharacterIdAt(scenario: Scenario, at: number): string {
  for (let index = scenario.onField.length - 1; index >= 0; index -= 1) {
    const entry = scenario.onField[index];
    if (entry.from <= at) return entry.characterId;
  }
  throw new Error(`No on-field character was found at ${at}`);
}

function receivesRecipient(
  scenario: Scenario,
  period: EffectPeriod,
  characterId: string,
  at: number,
): boolean {
  switch (period.definition.recipient) {
    case "party":
      return true;
    case "onfield":
      return onFieldCharacterIdAt(scenario, at) === characterId;
    case "owner":
    case "party-except-owner": {
      const provider = findPeriodProvider(scenario, period);
      if (provider === undefined) {
        throw new Error(
          `${period.definition.recipient} effect period "${period.id}" requires a provider`,
        );
      }
      return period.definition.recipient === "owner"
        ? provider.id === characterId
        : provider.id !== characterId;
    }
  }
}

export function resolveEffectApplicationTimes(period: EffectPeriod): readonly number[] {
  const timing = period.definition.timing;
  if (timing === undefined) return [];

  const first = period.startsAt + (timing.applicationOffset ?? 0);
  if (timing.applicationInterval === undefined) {
    return first < period.endsAt ? [first] : [];
  }
  if (!(timing.applicationInterval > 0)) {
    throw new Error(`Effect period "${period.id}" application interval must be greater than 0`);
  }

  const times: number[] = [];
  for (let at = first; at < period.endsAt; at += timing.applicationInterval) times.push(at);
  return times;
}

function receivesEffect(
  scenario: Scenario,
  period: EffectPeriod,
  characterId: string,
  at: number,
): boolean {
  const provider = findPeriodProvider(scenario, period);
  if (!meetsConstellationRequirement(period.definition.minConstellation, provider)) return false;

  const timing = period.definition.timing;
  if (timing === undefined) {
    return isActive(period, at) && receivesRecipient(scenario, period, characterId, at);
  }

  return resolveEffectApplicationTimes(period).some(
    (applicationAt) =>
      applicationAt <= at &&
      at < applicationAt + timing.grantDuration &&
      receivesRecipient(scenario, period, characterId, applicationAt),
  );
}

type ActiveElementOverride = {
  effectPeriodId: string;
  element: DamageElement;
  nonOverridable: boolean;
};

function isApplicableElementOverride(
  override: ElementOverride,
  period: EffectPeriod,
  hit: Hit,
  owner: CharacterState,
  provider: CharacterState | undefined,
): boolean {
  return (
    meetsConstellationRequirement(override.minConstellation, provider) &&
    matchesCondition(override.condition, period.inputs) &&
    matchesAttackApplicability(override.appliesTo, hit.attack.definition) &&
    (override.nonOverridable === true || isInfusibleAttack(owner, hit.attack.definition))
  );
}

function resolveActiveElementOverrides(
  scenario: Scenario,
  hit: Hit,
  owner: CharacterState,
  state: CharacterState,
  context: StatResolutionContext,
): readonly ActiveElementOverride[] {
  const active: ActiveElementOverride[] = [];

  for (const period of scenario.effects) {
    if (!receivesEffect(scenario, period, state.id, hit.at)) continue;
    const providerBuild = findPeriodProvider(scenario, period);
    const provider = providerBuild && findCharacter(context, providerBuild.id);
    const periodElements = new Set<DamageElement>();

    for (const override of period.definition.elementOverrides ?? []) {
      if (!isApplicableElementOverride(override, period, hit, owner, provider)) continue;

      periodElements.add(override.element);
      active.push({
        effectPeriodId: period.id,
        element: override.element,
        nonOverridable: override.nonOverridable === true,
      });
    }

    if (periodElements.size > 1) {
      throw new Error(
        `Effect period "${period.id}" produces multiple element overrides for attack "${hit.attack.definition.id}"`,
      );
    }
  }

  return active;
}

export function resolveAttackElement(
  scenario: Scenario,
  hit: Hit,
  owner: CharacterState,
  state: CharacterState,
  context: StatResolutionContext,
): DamageElement {
  const overrides = resolveActiveElementOverrides(scenario, hit, owner, state, context);
  const forced = overrides.filter(({ nonOverridable }) => nonOverridable);
  const forcedElements = [...new Set(forced.map(({ element }) => element))];
  if (forcedElements.length > 1) {
    throw new Error("Conflicting non-overridable element overrides");
  }
  if (forcedElements.length === 1) return forcedElements[0];

  const overridable = overrides.filter(({ nonOverridable }) => !nonOverridable);
  const elements = [...new Set(overridable.map(({ element }) => element))];
  if (elements.length === 0) return hit.attack.definition.element;
  if (elements.length === 1) return elements[0];
  if (hit.elementOverrideEffectId === null) return hit.attack.definition.element;
  if (hit.elementOverrideEffectId !== undefined) {
    const selected = overridable.find(
      ({ effectPeriodId }) => effectPeriodId === hit.elementOverrideEffectId,
    );
    if (selected) return selected.element;
  }
  throw new Error(
    `Attack "${hit.attack.definition.id}" has multiple active element overrides; select an effect or no infusion`,
  );
}

export function resolveScenarioStateAt(scenario: Scenario, time: number): StatResolutionContext {
  const party = scenario.characters.map<CharacterState>((character) => {
    const activeEffects = scenario.effects
      .filter((period) => receivesEffect(scenario, period, character.id, time))
      .map(resolveEffectPeriod);

    return {
      ...character,
      activeEffects,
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

  function stateAt(time: number): StatResolutionContext {
    const key = String(time);

    const cached = stateCache.get(key);
    if (cached) return cached;

    const state = resolveScenarioStateAt(scenario, time);

    stateCache.set(key, state);

    return state;
  }

  function calculateHit(hit: Hit): DamageResult {
    const hitState = stateAt(hit.at);
    const owner = findCharacter(hitState, hit.ownerId);
    const element = resolveAttackElement(scenario, hit, owner, owner, hitState);

    const instance: AttackDamageInstance = {
      type: "attack",
      owner,
      ...hit.attack,
      element,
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

      const snapshotState = stateAt(snapshot.at);
      const snapshotOwner = findCharacter(snapshotState, hit.ownerId);

      attackStatResolver = createStatResolver(snapshotState, snapshotOwner);

      snapshotResolverCache.set(hit.snapshotId, attackStatResolver);
    }

    return calculateAttackDamage(evaluation, attackStatResolver);
  }

  function calculateTransformativeReaction(reaction: TransformativeReactionHit): DamageResult {
    const state = stateAt(reaction.at);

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

    const state = stateAt(proc.at);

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
