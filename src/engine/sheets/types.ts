import type { GeneratedCharacterData } from "@/engine/types/character-data";
import type { GeneratedCharacterText } from "@/engine/types/character-text";
import type { GeneratedWeaponData, GeneratedWeaponText } from "@/engine/types/weapon-data";
import type { AttackDefinition, EffectDefinition } from "@/engine/types/core";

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
