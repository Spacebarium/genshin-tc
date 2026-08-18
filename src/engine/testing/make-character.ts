import type { CharacterState } from "@/engine/types/core";

export function makeCharacter(
  id?: string,
  stats: Partial<CharacterState["calculation"]["stats"]> = {},
): CharacterState {
  return {
    id: id ?? "test",

    level: 90,
    constellation: 0,

    talentLevels: {
      normal: 1,
      skill: 1,
      burst: 1,
    },

    weapon: {
      refinement: 1,
    },

    calculation: {
      stats: {
        baseHp: 0,
        flatHp: 0,
        hpPercent: 0,

        baseAtk: 0,
        flatAtk: 0,
        atkPercent: 0,

        baseDef: 0,
        flatDef: 0,
        defPercent: 0,

        em: 0,
        critRate: 0,
        critDamage: 0,
        energyRecharge: 1,
        healingBonus: 0,

        ...stats,
      },

      damageBonuses: {
        all: 0,
        byElement: {},
        byCategory: {},
      },

      reactionBonuses: {},
      reactionAdditiveBaseDamage: {},
      transformativeReactionCrit: {
        critRate: {},
        critDamage: {},
      },

      specialReactions: {
        baseDamageBonuses: {},
        elevation: {
          all: 0,
          byReaction: {},
        },
      },
    },
  };
}
