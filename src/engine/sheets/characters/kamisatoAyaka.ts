import { constant } from "@/engine/expression";
import {
  hits,
  makeAttackHelpers,
  normalAttacks,
  plungeAttacks,
} from "@/engine/sheets/attack-helpers";
import {
  characterParams,
  characterText,
  characters,
  type CharacterKey,
} from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import { makeTalentParams } from "@/engine/sheets/talent-params";
import type { CharacterSheet } from "@/engine/sheets/types";
import type { AttackDefinition, EffectDefinition } from "@/engine/types/core";

const key = "kamisatoAyaka" satisfies CharacterKey;
const id = makeId(key);
const data = characters[key];
const params = characterParams[key];
const text = characterText[key];
const p = makeTalentParams(params, text);
const atk = makeAttackHelpers(id, data);

const dm = {
  normal: p.normal([0, 1, 2, 3, 4]),
  charged: {
    dmg: p.normal(5),
    stamina: p.normal(6).value[0],
  },
  plunge: p.normal([7, 8, 9]),
  skill: {
    dmg: p.skill(0),
    cd: p.skill(1).value[0],
  },
  burst: {
    cutting: p.burst(0),
    bloom: p.burst(1),
    duration: p.burst(2).value[0],
    cd: p.burst(3).value[0],
    cost: p.burst(4).value[0],
  },
  sprint: {
    activationStamina: params.sprint[0],
    staminaDrain: params.sprint[1],
    infusionDuration: params.sprint[2],
  },
  passive1: {
    damageBonus: params.passive1[0],
    duration: params.passive1[1],
  },
  passive2: {
    staminaRestored: params.passive2[0],
    cryoDamageBonus: params.passive2[1],
    duration: params.passive2[2],
  },
  c2: {
    damageMultiplier: params.c2[0],
  },
  c4: {
    defenseReduction: params.c4[0],
    duration: params.c4[1],
  },
  c6: {
    interval: params.c6[0],
    chargedDamageBonus: params.c6[1],
  },
} as const;

const burstCutOffsets = hits(19, 0.25);

const attacks = [
  ...normalAttacks(atk, dm.normal, {
    4: { hitOffsets: hits(3, 0.1) },
  }),

  atk.charged("charged", dm.charged.dmg, { hitOffsets: hits(3, 0.1) }),

  ...plungeAttacks(atk, dm.plunge),

  atk.skill("skill", dm.skill.dmg),

  atk.burst("burst_cutting", dm.burst.cutting, { hitOffsets: burstCutOffsets }),
  atk.burst("burst_bloom", dm.burst.bloom),

  atk.burst("c2_cutting", dm.burst.cutting, {
    name: `${text.c2.name} Cutting DMG`,
    baseDamageMultiplier: constant(dm.c2.damageMultiplier),
    minConstellation: 2,
    hitOffsets: burstCutOffsets.flatMap((offset) => [offset, offset]),
  }),
  atk.burst("c2_bloom", dm.burst.bloom, {
    name: `${text.c2.name} Bloom DMG`,
    baseDamageMultiplier: constant(dm.c2.damageMultiplier),
    minConstellation: 2,
    hitOffsets: [0, 0],
  }),
] as const satisfies readonly AttackDefinition[];

const effects = [
  {
    id: id("sprint_infusion"),
    name: text.sprint.name,
    recipient: "owner",
    duration: dm.sprint.infusionDuration,
    elementOverrides: [
      {
        element: "cryo",
        appliesTo: { categories: ["normal", "charged", "plunge"] },
      },
    ],
  },
  {
    id: id("passive1"),
    name: text.passive1.name,
    recipient: "owner",
    duration: dm.passive1.duration,
    contributions: [
      {
        target: "damageBonus",
        value: constant(dm.passive1.damageBonus),
        appliesTo: { attack: { categories: ["normal", "charged"] } },
      },
    ],
  },
  {
    id: id("passive2"),
    name: text.passive2.name,
    recipient: "owner",
    duration: dm.passive2.duration,
    contributions: [
      {
        target: "cryoDamageBonus",
        value: constant(dm.passive2.cryoDamageBonus),
      },
    ],
  },
  {
    id: id("c4_defense_reduction"),
    name: text.c4.name,
    recipient: "party",
    minConstellation: 4,
    duration: dm.c4.duration,
    contributions: [
      {
        target: "defenseReduction",
        value: constant(dm.c4.defenseReduction),
      },
    ],
  },
  {
    id: id("c6_charged_damage"),
    name: text.c6.name,
    recipient: "owner",
    minConstellation: 6,
    contributions: [
      {
        target: "damageBonus",
        value: constant(dm.c6.chargedDamageBonus),
        appliesTo: { attack: { categories: ["charged"] } },
      },
    ],
  },
] as const satisfies readonly EffectDefinition[];

export const kamisatoAyakaSheet = {
  key,
  data,
  text,
  attacks,
  effects,
} as const satisfies CharacterSheet;
