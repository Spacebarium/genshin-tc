/**
 * Public entry point for the damage engine.
 *
 * Stat/condition resolution lives in resolve-character.ts and
 * resolve-modifier.ts; applying resolved values lives in apply-modifier.ts.
 * The core calculateHit() pipeline is composed here (not yet wired).
 */
export { resolveBasicStat } from "@/engine/resolve-character";
export {
  assertNever,
  resolveModifierValue,
  resolveModifierCondition,
} from "@/engine/resolve-modifier";
export { applyModifier } from "@/engine/apply-modifier";
