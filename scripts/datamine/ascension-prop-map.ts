import type { DamageElement } from "@/engine/constants/elements";
import type { BasicStatKey } from "@/engine/types/core";

type AscensionPropMapping =
  | {
      type: "stat";
      stat: BasicStatKey;
    }
  | {
      type: "damage-bonus";
      element: DamageElement;
    }
  | null;

export const ASCENSION_PROP_MAP = {
  FIGHT_PROP_ATTACK_PERCENT: { type: "stat", stat: "atkPercent" },
  FIGHT_PROP_CHARGE_EFFICIENCY: { type: "stat", stat: "energyRecharge" },
  FIGHT_PROP_CRITICAL: { type: "stat", stat: "critRate" },
  FIGHT_PROP_CRITICAL_HURT: { type: "stat", stat: "critDamage" },
  FIGHT_PROP_DEFENSE_PERCENT: { type: "stat", stat: "defPercent" },
  FIGHT_PROP_ELEC_ADD_HURT: { type: "damage-bonus", element: "electro" },
  FIGHT_PROP_ELEMENT_MASTERY: { type: "stat", stat: "em" },
  FIGHT_PROP_FIRE_ADD_HURT: { type: "damage-bonus", element: "pyro" },
  FIGHT_PROP_GRASS_ADD_HURT: { type: "damage-bonus", element: "dendro" },
  FIGHT_PROP_HEAL_ADD: null, // currently not supported in engine hold on
  FIGHT_PROP_HP_PERCENT: { type: "stat", stat: "hpPercent" },
  FIGHT_PROP_ICE_ADD_HURT: { type: "damage-bonus", element: "cryo" },
  FIGHT_PROP_PHYSICAL_ADD_HURT: { type: "damage-bonus", element: "physical" },
  FIGHT_PROP_ROCK_ADD_HURT: { type: "damage-bonus", element: "geo" },
  FIGHT_PROP_WATER_ADD_HURT: { type: "damage-bonus", element: "hydro" },
  FIGHT_PROP_WIND_ADD_HURT: { type: "damage-bonus", element: "anemo" },
} as const satisfies Record<string, AscensionPropMapping>;
