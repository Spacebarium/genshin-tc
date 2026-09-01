import { describe, expect, it } from "vitest";

import { createStatResolver, resolveStatModifiers } from "@/engine/calculation/stat-resolver";
import { calculateScenario, resolveScenarioStateAt } from "@/engine/scenario/scenario-calculation";

import { prototypeScenario } from "./prototype-scenario";

describe("Bennett and Xiangling prototype scenario", () => {
  it("shares one selected snapshot while Bennett expires from live hit state", () => {
    const results = calculateScenario(prototypeScenario).hits;
    const snapshot = prototypeScenario.snapshots[0];
    const captureState = resolveScenarioStateAt(
      prototypeScenario,
      snapshot.at,
      "xiangling",
      snapshot.selectedEffectIds,
    );
    const xiangling = captureState.party.find(({ id }) => id === "xiangling")!;
    const statResolver = createStatResolver(captureState, xiangling);

    expect(prototypeScenario.hits.map(({ snapshotId }) => snapshotId)).toEqual([
      snapshot.id,
      snapshot.id,
      snapshot.id,
    ]);
    expect(statResolver.read(xiangling, "atk")).toBe(1612);
    expect(
      resolveStatModifiers(captureState, xiangling, "flatAtk").map(({ value }) => value),
    ).toEqual([692]);
    expect(prototypeScenario.hits.map(({ id }) => results[id].averageHit)).toEqual([
      results["pyronado-6"].averageHit,
      results["pyronado-6"].averageHit,
      results["pyronado-6"].averageHit,
    ]);

    const liveEffects = prototypeScenario.hits.map((hit) => {
      const state = resolveScenarioStateAt(
        prototypeScenario,
        hit.at,
        hit.ownerId,
        hit.selectedEffectIds,
      );
      return state.party
        .find(({ id }) => id === hit.ownerId)!
        .activeEffects.map((effect) => effect.definition.name);
    });
    expect(liveEffects).toEqual([["Inspiration Field"], [], []]);
  });
});
