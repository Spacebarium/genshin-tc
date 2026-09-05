import characterTextJson from "@/engine/generated/character-text.json";
import characterParamsJson from "@/engine/generated/character-params.json";
import charactersJson from "@/engine/generated/characters.json";

import type { GeneratedCharacterDatabase } from "@/engine/types/character-data";
import type { GeneratedCharacterParamsDatabase } from "@/engine/types/character-params";
import type { GeneratedCharacterTextDatabase } from "@/engine/types/character-text";

export type CharacterKey = keyof typeof charactersJson;
export const characters = charactersJson as GeneratedCharacterDatabase;
export const characterParams = characterParamsJson satisfies GeneratedCharacterParamsDatabase;
export const characterText = characterTextJson satisfies GeneratedCharacterTextDatabase;
