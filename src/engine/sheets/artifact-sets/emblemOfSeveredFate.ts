import { min, prod, stat } from "@/engine/expression";
import { makeArtifactSetParams } from "@/engine/sheets/artifact-set-params";
import {
  artifactSets,
  artifactSetParams,
  artifactSetText,
  type ArtifactSetKey,
} from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import type { ArtifactSetSheet } from "@/engine/sheets/types";

const key = "emblemOfSeveredFate" satisfies ArtifactSetKey;
const id = makeId(key);
const data = artifactSets[key];
const text = artifactSetText[key];
const p = makeArtifactSetParams(artifactSetParams[key], text);

// EquipAffix 215020: 2pc addProps; 4pc [ER conversion, maximum bonus].
const dm = { er: p.property(2, "energyRecharge"), erConversion: p.param(4, 0), cap: p.param(4, 1) };

export const emblemOfSeveredFateSheet = {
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
          contributions: [{ target: "energyRecharge", value: dm.er }],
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
          recipient: "owner",
          contributions: [
            {
              target: "damageBonus",
              value: min(prod(stat("effect-owner", "energyRecharge"), dm.erConversion), dm.cap),
              appliesTo: { attack: { categories: ["burst"] } },
            },
          ],
        },
      ],
    },
  ],
} as const satisfies ArtifactSetSheet;
