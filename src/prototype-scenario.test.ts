import { describe, expect, it } from "vitest";

import { createStatResolver, resolveStatModifiers } from "@/engine/calculation/stat-resolver";
import { calculateScenario, resolveScenarioStateAt } from "@/engine/scenario/scenario-calculation";

import { prototypeScenario } from "./prototype-scenario";

describe("Bennett and Xiangling prototype scenario", () => {
  it("keeps one captured Pyronado state while Bennett expires from live hit state", () => {
    const xianglingLane = prototypeScenario.characters[1];
    const results = calculateScenario(prototypeScenario).characters[1].attacks;
    const captureState = resolveScenarioStateAt(prototypeScenario, 5);
    const xianglingAtCapture = captureState.party.find(({ id }) => id === "xiangling")!;
    const capturedStatResolver = createStatResolver(captureState, xianglingAtCapture);

    expect(xianglingLane.attacks.map(({ captureAt }) => captureAt)).toEqual([5, 5, 5]);
    expect(capturedStatResolver.read(xianglingAtCapture, "atk")).toBe(1612);
    expect(
      xianglingLane.attacks.map(({ captureAt }) => {
        const state = resolveScenarioStateAt(prototypeScenario, captureAt!);
        const xiangling = state.party.find(({ id }) => id === "xiangling")!;
        return resolveStatModifiers(state, xiangling, "flatAtk").map(({ value }) => value);
      }),
    ).toEqual([[692], [692], [692]]);
    expect(results.map(({ averageHit }) => averageHit)).toEqual([
      results[0].averageHit,
      results[0].averageHit,
      results[0].averageHit,
    ]);

    const liveEffectNames = xianglingLane.attacks.map(({ at }) =>
      resolveScenarioStateAt(prototypeScenario, at).party.flatMap((character) =>
        character.activeEffects.map((effect) => effect.definition.name),
      ),
    );
    expect(liveEffectNames).toEqual([["Inspiration Field"], [], []]);
  });
});
