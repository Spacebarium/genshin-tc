import type { BaseStatKey, BasicStatKey } from "@/engine/types/core";

export const BASE_STAT_KEYS = {
  hp: { base: "baseHp", percent: "hpPercent" },
  atk: { base: "baseAtk", percent: "atkPercent" },
  def: { base: "baseDef", percent: "defPercent" },
} as const satisfies Record<BaseStatKey, { base: BasicStatKey; percent: BasicStatKey }>;
