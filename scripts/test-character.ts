import rawCharacters from "@/engine/generated/characters.json";
import { applyArtifactStats, resolveCharacterProgression } from "@/engine/resolve-character";
import type { GeneratedCharacterDatabase } from "@/engine/types/character-data";

const characters = rawCharacters as GeneratedCharacterDatabase;
const charData = characters["qiqi"];

const progression = resolveCharacterProgression(charData!, 100, 6);

const withArtifacts = applyArtifactStats(progression, {
  basic: {
    atkPercent: 0.466,
    critRate: 0.311,
  },
  damageBonus: {
    hydro: 0.466,
  },
});

console.dir(withArtifacts, { depth: null });
