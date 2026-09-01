import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";
import type { ResolvedEffect, StatResolutionContext } from "@/engine/types/core";

import { findEffectProvider } from "./effect-resolution-helpers";

function effect(providerId?: string): ResolvedEffect {
  return {
    definition: {
      id: "test-effect",
      name: "Test Effect",
      application: "selected",
    },
    inputs: {},
    providerId,
  };
}

describe("findEffectProvider", () => {
  const provider = { ...makeCharacter("provider"), activeEffects: [] };
  const context: StatResolutionContext = { party: [provider] };

  it("returns undefined when the effect has no provider ID", () => {
    expect(findEffectProvider(context, effect())).toBeUndefined();
  });

  it("returns the matching party member", () => {
    expect(findEffectProvider(context, effect(provider.id))).toBe(provider);
  });

  it("throws when the provider ID is not in the party", () => {
    expect(() => findEffectProvider(context, effect("unknown"))).toThrow(
      'Effect provider "unknown" was not found in calculation state',
    );
  });
});
