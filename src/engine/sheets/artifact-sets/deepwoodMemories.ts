import { makeArtifactSetParams } from "@/engine/sheets/artifact-set-params";
import {
  artifactSets,
  artifactSetParams,
  artifactSetText,
  type ArtifactSetKey,
} from "@/engine/sheets/generated-data";
import { makeId } from "@/engine/sheets/id";
import type { ArtifactSetSheet } from "@/engine/sheets/types";

const key = "deepwoodMemories" satisfies ArtifactSetKey;
const id = makeId(key);
const data = artifactSets[key];
const text = artifactSetText[key];
const p = makeArtifactSetParams(artifactSetParams[key], text);

// EquipAffix 215025: 2pc addProps duplicates param 0; use the property only once.
const dm = {
  dendroDmgBonus: p.property(2, "dendroDamageBonus"),
  resReduction: p.param(4, 0),
  duration: p.param(4, 1),
};

export const deepwoodMemoriesSheet = {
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
          contributions: [{ target: "dendroDamageBonus", value: dm.dendroDmgBonus }],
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
          // Represents the debuff on the scenario's target; not only the triggering hit.
          contributions: [
            {
              target: "resistanceReduction",
              value: dm.resReduction,
              appliesTo: { elements: ["dendro"] },
            },
          ],
        },
      ],
    },
  ],
} as const satisfies ArtifactSetSheet;
