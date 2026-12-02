import characterTextJson from "@/engine/generated/character-text.json";
import characterParamsJson from "@/engine/generated/character-params.json";
import charactersJson from "@/engine/generated/characters.json";
import weaponParamsJson from "@/engine/generated/weapon-params.json";
import weaponTextJson from "@/engine/generated/weapon-text.json";
import weaponsJson from "@/engine/generated/weapons.json";
import artifactSetsJson from "@/engine/generated/artifact-sets.json";
import artifactSetParamsJson from "@/engine/generated/artifact-set-params.json";
import artifactSetTextJson from "@/engine/generated/artifact-set-text.json";

import type {
  GeneratedArtifactSetDatabase,
  GeneratedArtifactSetParamsDatabase,
  GeneratedArtifactSetTextDatabase,
} from "@/engine/types/artifact-set-data";

import type { GeneratedCharacterDatabase } from "@/engine/types/character-data";
import type { GeneratedCharacterParamsDatabase } from "@/engine/types/character-params";
import type { GeneratedCharacterTextDatabase } from "@/engine/types/character-text";
import type {
  GeneratedWeaponDatabase,
  GeneratedWeaponParamsDatabase,
  GeneratedWeaponTextDatabase,
} from "@/engine/types/weapon-data";

export type CharacterKey = keyof typeof charactersJson;
export const characters = charactersJson as GeneratedCharacterDatabase;
export const characterParams = characterParamsJson satisfies GeneratedCharacterParamsDatabase;
export const characterText = characterTextJson satisfies GeneratedCharacterTextDatabase;

export type WeaponKey = keyof typeof weaponsJson;
export const weapons = weaponsJson as GeneratedWeaponDatabase;
export const weaponParams = weaponParamsJson satisfies GeneratedWeaponParamsDatabase;
export const weaponText = weaponTextJson satisfies GeneratedWeaponTextDatabase;

export type ArtifactSetKey = keyof typeof artifactSetsJson;
export const artifactSets = artifactSetsJson as GeneratedArtifactSetDatabase;
export const artifactSetParams = artifactSetParamsJson satisfies GeneratedArtifactSetParamsDatabase;
export const artifactSetText = artifactSetTextJson satisfies GeneratedArtifactSetTextDatabase;
