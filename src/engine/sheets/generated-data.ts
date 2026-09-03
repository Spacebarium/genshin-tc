import characterTextJson from "@/engine/generated/character-text.json";
import charactersJson from "@/engine/generated/characters.json";

import type { GeneratedCharacterDatabase } from "@/engine/types/character-data";
import type { GeneratedCharacterTextDatabase } from "@/engine/types/character-text";

export type CharacterKey = keyof typeof charactersJson;
export const characters = charactersJson as GeneratedCharacterDatabase;
export const characterText = characterTextJson as GeneratedCharacterTextDatabase;
