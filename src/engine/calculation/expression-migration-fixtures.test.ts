import { describe, expect, it } from "vitest";

import { resolveElement, resolveValue } from "@/engine/calculation/resolve-value";
import { bennettSheet } from "@/engine/sheets/characters/bennett";
import { makeCharacter } from "@/engine/testing/make-character";
import type { CharacterState, ValueResolutionContext } from "@/engine/types/core";

function bennettContext(constellation: number): ValueResolutionContext {
  const bennett: CharacterState = {
    ...makeCharacter("bennett", { baseAtk: 800 }),
    constellation,
    activeEffects: [],
  };
  bennett.talentLevels.burst = 10;

  return {
    effectOwner: bennett,
    damageOwner: bennett,
    inputs: {},
    stats: {
      read: (character, stat) => (stat === "baseAtk" ? character.properties.baseAtk : 0),
      readNonExtra: (character, stat) => (stat === "baseAtk" ? character.properties.baseAtk : 0),
    },
  };
}

describe("expression migration fixtures", () => {
  it("resolves Bennett Q, C1, and C6 from the authored sheet", () => {
    const field = bennettSheet.effects[0];
    const atkBonus = field.contributions[0].value;
    const pyroBonus = field.contributions[1].value;
    const infusion = field.elementOverrides[0].element;

    expect(resolveValue(atkBonus, bennettContext(0))).toBeCloseTo(800 * 1.008);
    expect(resolveValue(atkBonus, bennettContext(1))).toBeCloseTo(800 * 1.208);
    expect(resolveValue(pyroBonus, bennettContext(5))).toBe(0);
    expect(resolveValue(pyroBonus, bennettContext(6))).toBe(0.15);
    expect(resolveElement(infusion, bennettContext(5))).toBeUndefined();
    expect(resolveElement(infusion, bennettContext(6))).toBe("pyro");
  });

  // TODO(expression-migration): Add the Nahida C2 fixture when a Nahida sheet exists.
  // TODO(expression-migration): Add the Furina Q/C1/C2 fixture when a Furina sheet exists.
  // TODO(expression-migration): Add the PJWS fixture when weapon sheets exist.
  // TODO(expression-migration): Add the Widsith select-input fixture when weapon sheets exist.
});
