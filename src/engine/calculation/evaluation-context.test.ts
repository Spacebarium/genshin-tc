import { describe, expectTypeOf, it } from "vitest";

import type {
  AttackDamageInstance,
  AttackEvaluationContext,
  SpecialReactionProcDamageInstance,
  SpecialReactionProcEvaluationContext,
  TransformativeReactionDamageInstance,
  TransformativeReactionEvaluationContext,
} from "@/engine/types/core";

describe("EvaluationContext variants", () => {
  it("preserves each concrete damage instance type", () => {
    expectTypeOf<AttackEvaluationContext["instance"]>().toEqualTypeOf<AttackDamageInstance>();
    expectTypeOf<
      TransformativeReactionEvaluationContext["instance"]
    >().toEqualTypeOf<TransformativeReactionDamageInstance>();
    expectTypeOf<
      SpecialReactionProcEvaluationContext["instance"]
    >().toEqualTypeOf<SpecialReactionProcDamageInstance>();
  });
});
