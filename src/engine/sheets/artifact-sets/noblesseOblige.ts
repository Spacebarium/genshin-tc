import { makeArtifactSetParams } from "@/engine/sheets/artifact-set-params";
import {
  artifactSets,
  artifactSetParams,
  artifactSetText,
  type ArtifactSetKey,
} from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import type { ArtifactSetSheet } from "@/engine/sheets/types";

const key = "noblesseOblige" satisfies ArtifactSetKey;
const id = makeId(key);
const data = artifactSets[key];
const text = artifactSetText[key];
const p = makeArtifactSetParams(artifactSetParams[key], text);

// EquipAffix 215007: 2pc [Burst DMG]; 4pc [ATK bonus, duration].
const dm = { burstDmgBonus: p.param(2, 0), atkBonus: p.param(4, 0), duration: p.param(4, 1) };

export const noblesseObligeSheet = {
  key,
  data,
  text,
  bonuses: [
    {
      pieces: 2,
      attacks: [],
      effects: [
        {
          id: id("2pc"),
          name: `${text.name} (2pc)`,
          recipient: "owner",
          contributions: [
            {
              target: "damageBonus",
              value: dm.burstDmgBonus,
              appliesTo: { attack: { categories: ["burst"] } },
            },
          ],
        },
      ],
    },
    {
      pieces: 4,
      attacks: [],
      effects: [
        {
          id: id("4pc"),
          name: `${text.name} (4pc)`,
          recipient: "party",
          duration: dm.duration,
          contributions: [{ target: "atkPercent", value: dm.atkBonus }],
        },
      ],
    },
  ],
} as const satisfies ArtifactSetSheet;
