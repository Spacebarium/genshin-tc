import { describe, expect, it } from "vitest";

import {
  at,
  constellation,
  eq,
  gt,
  gte,
  inputNumber,
  inputToggle,
  lookup,
  lt,
  lte,
  max,
  min,
  neq,
  prod,
  refinement,
  selected,
  stat,
  sum,
  talentLevel,
} from "@/engine/expression";
import { makeCharacter } from "@/engine/testing/make-character";
import type {
  CharacterState,
  CharacterSubject,
  InputState,
  ValueResolutionContext,
} from "@/engine/types/core";

import { resolveElement, resolveValue } from "./resolve-value";

function makeContext(inputs: InputState = {}): ValueResolutionContext {
  const owner: CharacterState = {
    ...makeCharacter("owner", { baseAtk: 900, em: 300 }),
    activeEffects: [],
  };
  owner.constellation = 4;
  owner.talentLevels.burst = 3;
  owner.weapon.refinement = 2;

  return {
    effectOwner: owner,
    damageOwner: owner,
    inputs,
    stats: {
      read: (_character, key) => (key === "baseAtk" ? 900 : 300),
      readNonExtra: (_character, key) => (key === "baseAtk" ? 800 : 200),
    },
  };
}

describe("resolveValue", () => {
  it("keeps the character subject vocabulary narrow", () => {
    // @ts-expect-error recipient is internal effect-application state only.
    const subject: CharacterSubject = "recipient";
    expect(subject).toBe("recipient");
  });

  it("resolves primitive numbers and stat reads", () => {
    const context = makeContext();
    expect(resolveValue(12, context)).toBe(12);
    expect(resolveValue(stat("effect-owner", "baseAtk"), context)).toBe(900);
    expect(resolveValue(stat("effect-owner", "baseAtk", { nonExtra: true }), context)).toBe(800);
  });

  it("resolves build and numeric input reads", () => {
    const context = makeContext({ stacks: 5 });
    expect(resolveValue(inputNumber("stacks"), context)).toBe(5);
    expect(resolveValue(constellation("effect-owner"), context)).toBe(4);
    expect(resolveValue(talentLevel("effect-owner", "burst"), context)).toBe(3);
    expect(resolveValue(refinement("effect-owner"), context)).toBe(2);
  });

  it("composes sum, product, min, and max", () => {
    const context = makeContext();
    expect(resolveValue(sum(1, 2, 3), context)).toBe(6);
    expect(resolveValue(prod(2, 3, 4), context)).toBe(24);
    expect(resolveValue(min(8, 3, 5), context)).toBe(3);
    expect(resolveValue(max(sum(stat("effect-owner", "em"), -400), 0), context)).toBe(0);
  });

  it.each([
    [eq(2, 2, 1), 1],
    [neq(2, 2, 1), 0],
    [lt(1, 2, 1), 1],
    [lte(2, 2, 1), 1],
    [gt(3, 2, 1), 1],
    [gte(2, 2, 1), 1],
  ])("resolves every comparison helper", (expression, expected) => {
    expect(resolveValue(expression, makeContext())).toBe(expected);
  });

  it("compares toggle and selected inputs", () => {
    const context = makeContext({ active: true, debut: "aria" });
    expect(resolveValue(eq(inputToggle("active"), true, 7), context)).toBe(7);
    expect(resolveValue(eq(selected("debut"), "aria", 9), context)).toBe(9);
  });

  it("supports an explicit false branch and does not resolve the unselected branch", () => {
    const expression = gte(inputNumber("value"), 2, 10, inputNumber("missing"));
    expect(resolveValue(expression, makeContext({ value: 2 }))).toBe(10);
  });

  it("indexes parameter arrays with arbitrary numeric expressions", () => {
    const values = [-1, 10, 20, 30];
    expect(resolveValue(at(values, talentLevel("effect-owner", "burst")), makeContext())).toBe(30);
  });

  it("looks up selected and numeric state and uses the fallback", () => {
    expect(
      resolveValue(
        lookup(selected("mode"), { a: 10, b: sum(10, 10) }, 30),
        makeContext({ mode: "b" }),
      ),
    ).toBe(20);
    expect(resolveValue(lookup(inputNumber("mode"), { 1: 10 }, 30), makeContext({ mode: 2 }))).toBe(
      30,
    );
  });

  it("supports nested branches and arithmetic", () => {
    const expression = prod(5, max(eq(selected("mode"), "on", sum(1, 2), -1), 0));
    expect(resolveValue(expression, makeContext({ mode: "on" }))).toBe(15);
  });

  it("rejects missing and wrongly typed inputs", () => {
    expect(() => resolveValue(inputNumber("missing"), makeContext())).toThrow(
      'Expected numeric input "missing"',
    );
    expect(() => resolveValue(inputNumber("value"), makeContext({ value: true }))).toThrow(
      'Expected numeric input "value"',
    );
    expect(() =>
      resolveValue(eq(inputToggle("value"), true, 1), makeContext({ value: 1 })),
    ).toThrow('Expected toggle input "value"');
    expect(() => resolveValue(eq(selected("value"), "a", 1), makeContext({ value: 1 }))).toThrow(
      'Expected selected input "value"',
    );
  });

  it("rejects invalid parameter indexes", () => {
    expect(() => resolveValue(at([0, 1], 2), makeContext())).toThrow(
      "Invalid parameter array index: 2",
    );
    expect(() => resolveValue(at([0, 1], 0.5), makeContext())).toThrow(
      "Invalid parameter array index: 0.5",
    );
  });

  it("rejects a missing effect owner", () => {
    const context = makeContext();
    context.effectOwner = undefined;
    expect(() => resolveValue(stat("effect-owner", "em"), context)).toThrow(
      '"effect-owner" cannot be resolved because this effect has no character owner',
    );
  });
});

describe("resolveElement", () => {
  it("resolves literals, selected inputs, and lazy branches", () => {
    const context = makeContext({ absorbed: "hydro" });
    expect(resolveElement("pyro", context)).toBe("pyro");
    expect(resolveElement(selected("absorbed"), context)).toBe("hydro");
    expect(
      resolveElement(lookup(selected("absorbed"), { hydro: "cryo" }, undefined), context),
    ).toBe("cryo");
    expect(resolveElement(gte(constellation("effect-owner"), 6, "pyro", undefined), context)).toBe(
      undefined,
    );
  });

  it("rejects an invalid final element", () => {
    const context = makeContext({ absorbed: "invalid" });
    expect(() => resolveElement(selected("absorbed"), context)).toThrow(
      "Invalid damage element: invalid",
    );
  });
});
