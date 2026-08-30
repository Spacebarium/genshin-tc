import { describe, expect, it } from "vitest";

import { makeCharacter } from "@/engine/testing/make-character";

import { matchesRecipientScope } from "./util/effect-resolution-helpers";

describe("effect recipient identity", () => {
  const owner = { ...makeCharacter("owner"), activeEffects: [] };

  it("matches source across reconstructed character objects", () => {
    const reconstructedOwner = { ...owner, activeEffects: [] };

    expect(matchesRecipientScope("source", owner, reconstructedOwner)).toBe(true);
    expect(matchesRecipientScope("other-party-members", owner, reconstructedOwner)).toBe(false);
  });

  it("matches other party members by stable identity", () => {
    const other = { ...makeCharacter("other"), activeEffects: [] };

    expect(matchesRecipientScope("source", owner, other)).toBe(false);
    expect(matchesRecipientScope("other-party-members", owner, other)).toBe(true);
  });
});
