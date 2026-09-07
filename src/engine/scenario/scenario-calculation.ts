import { calculateAttackDamage, calculateDamage } from "@/engine/calculation/calculate-damage";
import { isInfusibleAttack } from "@/engine/calculation/attack-element";
import { matchesAttackApplicability } from "@/engine/calculation/matches-applicability";
import { meetsConstellationRequirement } from "@/engine/calculation/meets-constellation-requirement";
import { createStatResolver } from "@/engine/calculation/stat-resolver";
import type { CharacterKey } from "@/engine/sheets/generated-data";
import type { DamageElement } from "@/engine/constants/elements";
import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  CharacterBuild,
  CharacterState,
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
  Scenario,
  ScenarioCharacter,
  TransformativeReactionHit,
  IndirectSpecialReactionHit,
} from "./types";

/**
 * Keyed runtime state for one scenario timestamp.
 *
 * `CharacterKey` identifies a character; containment supplies ownership.
 * Convert to the core `StatResolutionContext`/`EvaluationContext` array form
 * at the boundary with the damage engine.
 */
export type ResolvedScenarioState = {
  characters: Partial<Record<CharacterKey, CharacterState>>;
};

type ScopedEffectPeriod = {
  period: EffectPeriod;
  owner?: CharacterKey;
};

/**
 * Iterates scenario characters as `[owner, character]` entries.
 *
 * Owner-aware logic needs the owning `CharacterKey`. Value-only or key-only
 * callers should use `Object.values`/`Object.keys` on `scenario.characters`
 * directly instead of destructuring entries and discarding half of each pair.
 */
function scenarioCharacterEntries(
  scenario: Scenario,
): readonly [CharacterKey, ScenarioCharacter][] {
  return Object.entries(scenario.characters) as [CharacterKey, ScenarioCharacter][];
}

export function getScenarioCharacter(scenario: Scenario, key: CharacterKey): ScenarioCharacter {
  const character = scenario.characters[key];

  if (!character) {
    throw new Error(`Character "${key}" was not found in scenario`);
  }

  return character;
}

function getCharacterState(state: ResolvedScenarioState, key: CharacterKey): CharacterState {
  const character = state.characters[key];

  if (!character) {
    throw new Error(`Character "${key}" was not found in scenario state`);
  }

  return character;
}

function ownerBuild(scenario: Scenario, owner: CharacterKey | undefined): CharacterBuild | undefined {
  return owner === undefined ? undefined : getScenarioCharacter(scenario, owner).build;
}

function toParty(state: ResolvedScenarioState): readonly CharacterState[] {
  return Object.values(state.characters);
}

function allEffectPeriods(scenario: Scenario): readonly ScopedEffectPeriod[] {
  return [
    ...scenarioCharacterEntries(scenario).flatMap(([owner, character]) =>
      character.effects.map((period) => ({ period, owner })),
    ),
    ...scenario.globalEffects.map((period) => ({ period })),
  ];
}

function isActive(period: EffectPeriod, time: number): boolean {
  return period.startsAt <= time && time < period.endsAt;
}

export function resolveActiveEffectPeriodsAt(
  scenario: Scenario,
  time: number,
): readonly EffectPeriod[] {
  return allEffectPeriods(scenario)
    .filter(({ period }) => isActive(period, time))
    .filter(({ period, owner }) =>
      meetsConstellationRequirement(period.definition.minConstellation, ownerBuild(scenario, owner)),
    )
    .map(({ period }) => period);
}

export function resolveOnFieldCharacterAt(scenario: Scenario, time: number): CharacterKey {
  validateScenario(scenario);

  if (!(time >= 0 && time < scenario.duration)) {
    throw new Error(`On-field query time ${time} is outside scenario duration`);
  }

  return onFieldCharacterAt(scenario, time);
}

function onFieldCharacterAt(scenario: Scenario, at: number): CharacterKey {
  for (let index = scenario.onField.length - 1; index >= 0; index -= 1) {
    const entry = scenario.onField[index];
    if (entry.from <= at) return entry.character;
  }

  throw new Error(`No on-field character was found at ${at}`);
}

function toResolvedEffect(
  period: EffectPeriod,
  effectOwner: CharacterState | undefined,
): ResolvedEffect {
  return {
    definition: period.definition,
    inputs: period.inputs,
    effectOwner,
  };
}

function appliesToRecipient(
  scenario: Scenario,
  period: EffectPeriod,
  ownerKey: CharacterKey | undefined,
  recipientKey: CharacterKey,
  at: number,
): boolean {
  const effectRecipient = period.definition.recipient;

  switch (effectRecipient) {
    case "party":
      return true;
    case "onfield":
      return onFieldCharacterAt(scenario, at) === recipientKey;
    case "owner":
    case "party-except-owner": {
      if (ownerKey === undefined) {
        throw new Error(
          `${effectRecipient} effect period "${period.id}" requires a character owner`,
        );
      }
      return effectRecipient === "owner"
        ? ownerKey === recipientKey
        : ownerKey !== recipientKey;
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
  ownerKey: CharacterKey | undefined,
  recipientKey: CharacterKey,
  at: number,
): boolean {
  if (
    !meetsConstellationRequirement(period.definition.minConstellation, ownerBuild(scenario, ownerKey))
  ) {
    return false;
  }

  const timing = period.definition.timing;
  if (timing === undefined) {
    return isActive(period, at) && appliesToRecipient(scenario, period, ownerKey, recipientKey, at);
  }

  return resolveEffectApplicationTimes(period).some(
    (applicationAt) =>
      applicationAt <= at &&
      at < applicationAt + timing.grantDuration &&
      appliesToRecipient(scenario, period, ownerKey, recipientKey, applicationAt),
  );
}

export type ActiveElementOverride = {
  effectPeriodId: string;
  element: DamageElement;
  nonOverridable: boolean;
};

function isApplicableElementOverride(
  override: ElementOverride,
  hit: Hit,
  owner: CharacterState,
): boolean {
  return (
    matchesAttackApplicability(override.appliesTo, hit.attack.definition) &&
    (override.nonOverridable === true || isInfusibleAttack(owner, hit.attack.definition))
  );
}

function resolveActiveElementOverrides(
  scenario: Scenario,
  hit: Hit,
  hitOwnerKey: CharacterKey,
  owner: CharacterState,
): readonly ActiveElementOverride[] {
  const active: ActiveElementOverride[] = [];

  for (const { period, owner: effectOwnerKey } of allEffectPeriods(scenario)) {
    if (!receivesEffect(scenario, period, effectOwnerKey, hitOwnerKey, hit.at)) continue;
    const override = period.definition.elementOverride;
    if (override === undefined) continue;
    if (
      !meetsConstellationRequirement(
        override.minConstellation,
        ownerBuild(scenario, effectOwnerKey),
      )
    ) {
      continue;
    }
    if (!isApplicableElementOverride(override, hit, owner)) continue;

    active.push({
      effectPeriodId: period.id,
      element: override.element,
      nonOverridable: override.nonOverridable === true,
    });
  }

  return active;
}

export type ResolvedAttackElement = {
  element: DamageElement;
  /**
   * The element-override effect period that decided the element, when one did.
   *
   * This is populated for forced (non-overridable) conversions and for
   * auto-resolved single infusions, so callers can show where an infusion
   * came from even when the hit did not select it explicitly.
   */
  override?: ActiveElementOverride;
};

/**
 * Resolves a hit's final damage element.
 *
 * The returned `override` is populated for forced (non-overridable)
 * conversions and for auto-resolved single infusions, so callers can show
 * where an infusion came from even when the hit did not select it explicitly.
 * Element-only callers can read `.element`.
 */
export function resolveAttackElement(
  scenario: Scenario,
  hit: Hit,
  hitOwnerKey: CharacterKey,
  owner: CharacterState,
): ResolvedAttackElement {
  const overrides = resolveActiveElementOverrides(scenario, hit, hitOwnerKey, owner);
  const forced = overrides.filter(({ nonOverridable }) => nonOverridable);
  const forcedElements = [...new Set(forced.map(({ element }) => element))];
  if (forcedElements.length > 1) {
    throw new Error("Conflicting non-overridable element overrides");
  }
  if (forcedElements.length === 1) {
    return { element: forcedElements[0], override: forced[0] };
  }

  const overridable = overrides.filter(({ nonOverridable }) => !nonOverridable);
  if (overridable.length === 0) return { element: hit.attack.definition.element };
  if (overridable.length === 1) {
    return { element: overridable[0].element, override: overridable[0] };
  }
  if (hit.elementOverrideEffectId === null) return { element: hit.attack.definition.element };
  if (hit.elementOverrideEffectId !== undefined) {
    const selected = overridable.find(
      ({ effectPeriodId }) => effectPeriodId === hit.elementOverrideEffectId,
    );
    if (selected) return { element: selected.element, override: selected };
  }
  throw new Error(
    `Attack "${hit.attack.definition.id}" has multiple active element overrides; select an effect or no infusion`,
  );
}

/**
 * Resolves the full scenario state at a timestamp into a keyed party whose
 * members carry their own resolved active effects.
 */
export function resolveScenarioStateAt(
  scenario: Scenario,
  time: number,
): ResolvedScenarioState {
  const characters: Partial<Record<CharacterKey, CharacterState>> = {};

  // Build every member first so effect owners can reference the same objects.
  for (const [key, character] of scenarioCharacterEntries(scenario)) {
    characters[key] = {
      ...character.build,
      activeEffects: [],
    };
  }

  const scopedEffects = allEffectPeriods(scenario);

  for (const recipientKey of Object.keys(scenario.characters) as CharacterKey[]) {
    const recipient = characters[recipientKey]!;
    const activeEffects: ResolvedEffect[] = [];

    for (const { period, owner } of scopedEffects) {
      if (!receivesEffect(scenario, period, owner, recipientKey, time)) continue;

      activeEffects.push(
        toResolvedEffect(period, owner === undefined ? undefined : characters[owner]),
      );
    }

    recipient.activeEffects = activeEffects;
  }

  return { characters };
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

  const characterKeys = new Set(Object.keys(scenario.characters));
  for (let index = 0; index < scenario.onField.length; index += 1) {
    const entry = scenario.onField[index];
    if (!(entry.from >= 0 && entry.from < scenario.duration)) {
      throw new Error(`On-field declaration at ${entry.from} is outside scenario duration`);
    }
    if (index > 0 && entry.from <= scenario.onField[index - 1].from) {
      throw new Error("On-field declaration times must be strictly increasing");
    }
    if (!characterKeys.has(entry.character)) {
      throw new Error(`On-field character "${entry.character}" was not found in scenario`);
    }
  }
}

function validateTimelineBounds(scenario: Scenario): void {
  function assertTimeInDuration(label: string, time: number): void {
    if (!(time >= 0 && time < scenario.duration)) {
      throw new Error(`${label} time ${time} is outside scenario duration`);
    }
  }

  for (const data of Object.values(scenario.characters)) {
    for (const hit of data.hits) assertTimeInDuration(`Hit "${hit.id}"`, hit.at);
    for (const snapshot of data.snapshots) {
      assertTimeInDuration(`Snapshot "${snapshot.id}"`, snapshot.at);
    }
    for (const reaction of data.transformativeReactions) {
      assertTimeInDuration(`Reaction hit "${reaction.id}"`, reaction.at);
    }
  }
  for (const proc of scenario.specialReactionProcs) {
    assertTimeInDuration(`Special reaction proc "${proc.id}"`, proc.at);
  }
  for (const effect of allEffectPeriods(scenario)) {
    const period = effect.period;
    if (!(period.startsAt >= 0)) {
      throw new Error(`Effect period "${period.id}" starts before scenario time 0`);
    }
    if (!(period.endsAt <= scenario.duration)) {
      throw new Error(`Effect period "${period.id}" ends after scenario duration`);
    }
    if (!(period.startsAt < period.endsAt)) {
      throw new Error(`Effect period "${period.id}" must start before it ends`);
    }
  }
}

function validateScenario(scenario: Scenario): void {
  const characters = Object.values(scenario.characters);
  const allHits = characters.flatMap((character) => character.hits);
  const allTransformative = characters.flatMap((character) => character.transformativeReactions);
  const allPeriods = allEffectPeriods(scenario).map(({ period }) => period);

  if (characters.length > 4) {
    throw new Error("Scenario may contain at most 4 characters");
  }

  assertUniqueIds("Hit", allHits);
  assertUniqueIds("Effect period", allPeriods);
  assertUniqueIds("Reaction hit", allTransformative);
  assertUniqueIds("Special reaction proc", scenario.specialReactionProcs);
  for (const character of characters) {
    assertUniqueIds("Snapshot", character.snapshots);
  }
  validateOnFieldState(scenario);
  validateTimelineBounds(scenario);
}

export function calculateScenario(scenario: Scenario) {
  validateScenario(scenario);

  const stateCache = new Map<number, ResolvedScenarioState>();
  const snapshotResolverCache = new Map<string, StatResolver>();

  function cachedStateAt(time: number): ResolvedScenarioState {
    const cached = stateCache.get(time);

    if (cached) return cached;

    const state = resolveScenarioStateAt(scenario, time);

    stateCache.set(time, state);

    return state;
  }

  function calculateHit(ownerKey: CharacterKey, hit: Hit) {
    const hitState = cachedStateAt(hit.at);
    const owner = getCharacterState(hitState, ownerKey);
    const { element, override } = resolveAttackElement(scenario, hit, ownerKey, owner);

    const instance: AttackDamageInstance = {
      type: "attack",
      owner,
      ...hit.attack,
      element,
    };

    const evaluation: AttackEvaluationContext = {
      party: toParty(hitState),
      enemy: scenario.enemy,
      instance,
    };

    const damage =
      hit.snapshotId === undefined
        ? calculateAttackDamage(evaluation)
        : calculateAttackDamage(evaluation, snapshotStatResolver(ownerKey, hit));

    return {
      ...damage,
      element,
      // Provenance: which element-override effect period decided this hit's
      // element, when one did (including auto-resolved single infusions).
      overrideEffectId: override?.effectPeriodId,
    };
  }

  function snapshotStatResolver(ownerKey: CharacterKey, hit: Hit): StatResolver {
    const snapshotCacheKey = `${ownerKey}:${hit.snapshotId}`;
    let attackStatResolver = snapshotResolverCache.get(snapshotCacheKey);

    if (!attackStatResolver) {
      const snapshot = getScenarioCharacter(scenario, ownerKey).snapshots.find(
        (candidate) => candidate.id === hit.snapshotId,
      );

      if (!snapshot) {
        throw new Error(
          `Snapshot "${hit.snapshotId}" was not found for character "${ownerKey}"`,
        );
      }

      const snapshotState = cachedStateAt(snapshot.at);
      const snapshotOwner = getCharacterState(snapshotState, ownerKey);
      const snapshotContext: StatResolutionContext = { party: toParty(snapshotState) };

      attackStatResolver = createStatResolver(snapshotContext, snapshotOwner);

      snapshotResolverCache.set(snapshotCacheKey, attackStatResolver);
    }

    return attackStatResolver;
  }

  function calculateTransformativeReaction(ownerKey: CharacterKey, reaction: TransformativeReactionHit) {
    const state = cachedStateAt(reaction.at);

    const instance: TransformativeReactionDamageInstance = {
      type: "transformative-reaction",
      owner: getCharacterState(state, ownerKey),
      reaction: reaction.reaction,
      element: reaction.element,
    };

    return calculateDamage({
      party: toParty(state),
      enemy: scenario.enemy,
      instance,
    });
  }

  function calculateSpecialReactionProc(proc: IndirectSpecialReactionHit) {
    if (proc.contributors.length === 0) {
      throw new Error("Expected at least one special reaction proc contributor");
    }

    if (new Set(proc.contributors).size !== proc.contributors.length) {
      throw new Error("Special reaction proc contributors must be unique");
    }

    const state = cachedStateAt(proc.at);

    const instance: SpecialReactionProcDamageInstance = {
      type: "special-reaction-proc",
      contributors: proc.contributors.map((key) => getCharacterState(state, key)),
      reaction: proc.reaction,
      element: proc.element,
    };

    return calculateDamage({
      party: toParty(state),
      enemy: scenario.enemy,
      instance,
    });
  }

  const hits: Record<string, ReturnType<typeof calculateHit>> = {};
  const transformativeReactions: Record<
    string,
    ReturnType<typeof calculateTransformativeReaction>
  > = {};
  const specialReactionProcs: Record<
    string,
    ReturnType<typeof calculateSpecialReactionProc>
  > = {};

  for (const [ownerKey, character] of scenarioCharacterEntries(scenario)) {
    for (const hit of character.hits) {
      hits[hit.id] = calculateHit(ownerKey, hit);
    }
    for (const reaction of character.transformativeReactions) {
      transformativeReactions[reaction.id] = calculateTransformativeReaction(ownerKey, reaction);
    }
  }
  for (const proc of scenario.specialReactionProcs) {
    specialReactionProcs[proc.id] = calculateSpecialReactionProc(proc);
  }

  return {
    hits,
    transformativeReactions,
    specialReactionProcs,
  };
}
