import { describe, expect, it } from "vitest";

import { isInfusibleAttack } from "./attack-element";
import { matchesAttackApplicability } from "./matches-applicability";
import { makeCharacter } from "@/engine/testing/make-character";
import type { AttackDefinition, WeaponType } from "@/engine/types/core";

const normal: AttackDefinition = {
  id: "normal",
  name: "Normal Attack",
  element: "physical",
  category: "normal",
  damageFormula: { type: "standard" },
  baseDamageScalings: [],
};

describe("attack element helpers", () => {
  it.each(["sword", "claymore", "polearm"] satisfies WeaponType[])(
    "allows Physical %s Normal/Charged/Plunge attacks",
    (weaponType) => {
      const owner = { ...makeCharacter(), weaponType, activeEffects: [] };
      for (const category of ["normal", "charged", "plunge"] as const) {
        expect(isInfusibleAttack(owner, { ...normal, category })).toBe(true);
      }
    },
  );

  it.each(["bow", "catalyst"] satisfies WeaponType[])(
    "rejects ordinary %s weapon infusion",
    (weaponType) => {
      const owner = { ...makeCharacter(), weaponType, activeEffects: [] };
      expect(isInfusibleAttack(owner, normal)).toBe(false);
    },
  );

  it("rejects skills, bursts, and already-elemental attacks", () => {
    const owner = { ...makeCharacter(), activeEffects: [] };
    expect(isInfusibleAttack(owner, { ...normal, category: "skill" })).toBe(false);
    expect(isInfusibleAttack(owner, { ...normal, category: "burst" })).toBe(false);
    expect(isInfusibleAttack(owner, { ...normal, element: "cryo" })).toBe(false);
  });

  it("matches attack IDs, categories, and formulas", () => {
    expect(
      matchesAttackApplicability(
        { attackIds: ["normal"], categories: ["normal"], formulas: ["standard"] },
        normal,
      ),
    ).toBe(true);
    expect(matchesAttackApplicability({ attackIds: ["other"] }, normal)).toBe(false);
    expect(matchesAttackApplicability({ categories: ["charged"] }, normal)).toBe(false);
    expect(matchesAttackApplicability({ formulas: ["direct-special"] }, normal)).toBe(false);
  });
});
