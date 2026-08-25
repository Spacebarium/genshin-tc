import { describe, expect, it } from "vitest";

import { matchesCondition } from "./matches-condition";

describe("matchesCondition", () => {
  it("matches when there is no condition", () => {
    expect(matchesCondition(undefined, {})).toBe(true);
  });

  it("matches when a toggle input is enabled", () => {
    expect(
      matchesCondition(
        {
          type: "input-toggle",
          key: "enabled",
        },
        {
          enabled: true,
        },
      ),
    ).toBe(true);
  });

  it("rejects when a toggle input is disabled", () => {
    expect(
      matchesCondition(
        {
          type: "input-toggle",
          key: "enabled",
        },
        {
          enabled: false,
        },
      ),
    ).toBe(false);
  });

  it("throws when a toggle input is missing", () => {
    expect(
      () =>
        matchesCondition(
        {
          type: "input-toggle",
          key: "enabled",
        },
        {},
        ),
    ).toThrow("Boolean input not found: enabled");
  });

  it("matches a numeric input comparison", () => {
    expect(
      matchesCondition(
        {
          type: "input-comparison",
          key: "stacks",
          operator: ">=",
          value: 2,
        },
        {
          stacks: 3,
        },
      ),
    ).toBe(true);
  });

  it("rejects a numeric input comparison that does not match", () => {
    expect(
      matchesCondition(
        {
          type: "input-comparison",
          key: "stacks",
          operator: ">=",
          value: 2,
        },
        {
          stacks: 1,
        },
      ),
    ).toBe(false);
  });

  it("matches equality", () => {
    expect(
      matchesCondition(
        {
          type: "input-comparison",
          key: "stacks",
          operator: "==",
          value: 2,
        },
        {
          stacks: 2,
        },
      ),
    ).toBe(true);
  });

  it("throws for a missing numeric input", () => {
    expect(
      () =>
        matchesCondition(
        {
          type: "input-comparison",
          key: "stacks",
          operator: ">",
          value: 0,
        },
        {},
        ),
    ).toThrow("Numeric input not found: stacks");
  });

  it("throws for a boolean input used by a numeric comparison", () => {
    expect(
      () =>
        matchesCondition(
        {
          type: "input-comparison",
          key: "stacks",
          operator: ">",
          value: 0,
        },
        {
          stacks: true,
        },
        ),
    ).toThrow("Numeric input not found: stacks");
  });

  it("throws for a numeric input used by a toggle", () => {
    expect(() =>
      matchesCondition(
        { type: "input-toggle", key: "enabled" },
        { enabled: 1 },
      ),
    ).toThrow("Boolean input not found: enabled");
  });
});
