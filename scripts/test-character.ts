import rawCharacters from "@/engine/generated/characters.json";
import rawWeapons from "@/engine/generated/weapons.json";
import {
  applyArtifactStats,
  applyWeaponStats,
  resolveCharacterProgression,
} from "@/engine/resolve-character";
import type { GeneratedCharacterDatabase } from "@/engine/types/character-data";
import type { ArtifactStats } from "@/engine/types/core";
import type { GeneratedWeaponDatabase } from "@/engine/types/weapon-data";

const characters = rawCharacters as GeneratedCharacterDatabase;
const weapons = rawWeapons as GeneratedWeaponDatabase;
const character = characters.mavuika;
const weapon = weapons.aThousandBlazingSuns;
const artifact: ArtifactStats = {};

const stats = resolveCharacterProgression(character!, 90, 6);
applyArtifactStats(stats, artifact);
applyWeaponStats(stats, weapon!, 90, 6);

console.dir(stats, { depth: null });
