import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type { GeneratedCharacterText } from "@/engine/types/character-text";
import type { GeneratedWeaponData, GeneratedWeaponText } from "@/engine/types/weapon-data";
import type { AttackDefinition, EffectDefinition } from "@/engine/types/core";
import type {
  GeneratedArtifactSetData,
  GeneratedArtifactSetText,
} from "@/engine/types/artifact-set-data";

export type CharacterSheet = {
  key: string;
  data: GeneratedCharacterData;
  text: GeneratedCharacterText;
  attacks: readonly AttackDefinition[];
  effects: readonly EffectDefinition[];
};

export type WeaponSheet = {
  key: string;
  data: GeneratedWeaponData;
  text: GeneratedWeaponText;
  attacks: readonly AttackDefinition[];
  effects: readonly EffectDefinition[];
};

/**
 * Bonuses are cumulative: a four-piece loadout also enables its two-piece bonus.
 * Selecting eligible bonuses belongs to loadout/scenario assembly, not effect resolution.
 * Authored effects still use explicit user assumptions; triggers are not simulated.
 */
export type ArtifactSetSheet = {
  key: string;
  data: GeneratedArtifactSetData;
  text: GeneratedArtifactSetText;
  bonuses: readonly {
    pieces: number;
    attacks: readonly AttackDefinition[];
    effects: readonly EffectDefinition[];
  }[];
};
