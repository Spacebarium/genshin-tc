import type { DamageElement } from "@/engine/constants/elements";
import type { CharacterStatComponent } from "@/engine/types/core";

export type FightPropMapping =
  | {
      type: "stat";
      stat: CharacterStatComponent;
    }
  | {
      type: "damage-bonus";
      element: DamageElement;
    };

export const FIGHT_PROP_MAP = {
  FIGHT_PROP_BASE_HP: { type: "stat", stat: "baseHp" },
  FIGHT_PROP_HP: { type: "stat", stat: "flatHp" },
  FIGHT_PROP_HP_PERCENT: { type: "stat", stat: "hpPercent" },
  FIGHT_PROP_BASE_ATTACK: { type: "stat", stat: "baseAtk" },
  FIGHT_PROP_ATTACK: { type: "stat", stat: "flatAtk" },
  FIGHT_PROP_ATTACK_PERCENT: { type: "stat", stat: "atkPercent" },
  FIGHT_PROP_BASE_DEFENSE: { type: "stat", stat: "baseDef" },
  FIGHT_PROP_DEFENSE: { type: "stat", stat: "flatDef" },
  FIGHT_PROP_DEFENSE_PERCENT: { type: "stat", stat: "defPercent" },
  FIGHT_PROP_CRITICAL: { type: "stat", stat: "critRate" },
  FIGHT_PROP_CRITICAL_HURT: { type: "stat", stat: "critDamage" },
  FIGHT_PROP_ELEMENT_MASTERY: { type: "stat", stat: "em" },
  FIGHT_PROP_CHARGE_EFFICIENCY: { type: "stat", stat: "energyRecharge" },
  FIGHT_PROP_HEAL_ADD: { type: "stat", stat: "healingBonus" },
  FIGHT_PROP_FIRE_ADD_HURT: { type: "damage-bonus", element: "pyro" },
  FIGHT_PROP_WATER_ADD_HURT: { type: "damage-bonus", element: "hydro" },
  FIGHT_PROP_ELEC_ADD_HURT: { type: "damage-bonus", element: "electro" },
  FIGHT_PROP_ICE_ADD_HURT: { type: "damage-bonus", element: "cryo" },
  FIGHT_PROP_WIND_ADD_HURT: { type: "damage-bonus", element: "anemo" },
  FIGHT_PROP_ROCK_ADD_HURT: { type: "damage-bonus", element: "geo" },
  FIGHT_PROP_GRASS_ADD_HURT: { type: "damage-bonus", element: "dendro" },
  FIGHT_PROP_PHYSICAL_ADD_HURT: { type: "damage-bonus", element: "physical" },
} as const satisfies Record<string, FightPropMapping>;
