import { nameToKey } from "./utils";

export const TRAVELER_ID_MAP = {
  10000005: "aether",
  10000007: "lumine",
} as const;

export const ID_BLACKLIST = [
  10000117, // manekin
  10000118,
  10000134, // tps
  10000135,
];

const TRAVELER_DEPOT_INDEX = {
  pyro: 1,
  hydro: 2,
  anemo: 3,
  cryo: 4,
  geo: 5,
  electro: 6,
  dendro: 7,
} as const;

export type CharacterIdentity = {
  id: number;
  nameTextMapHash: number;
  skillDepotId?: number;
  candSkillDepotIds?: number[];
};

export type CharacterGenerationEntry<T extends CharacterIdentity> = {
  key: string;
  character: T;
  depotId: number;
};

export function getCharacterGenerationEntries<T extends CharacterIdentity>(
  characters: readonly T[],
  textMap: Record<number, string | undefined>,
): CharacterGenerationEntry<T>[] {
  return characters
    .filter(({ id }) => id >= 10000002 && id <= 10000899 && !ID_BLACKLIST.includes(id)) // lazy filter
    .flatMap((character) => {
      const travelerName = TRAVELER_ID_MAP[character.id as keyof typeof TRAVELER_ID_MAP];
      const baseKey = travelerName ?? nameToKey(textMap[character.nameTextMapHash]!);

      if (travelerName === undefined) {
        return [{ key: baseKey, character, depotId: character.skillDepotId ?? 0 }];
      }

      return Object.entries(TRAVELER_DEPOT_INDEX).flatMap(([element, depotIndex]) => {
        const depotId = character.candSkillDepotIds?.[depotIndex];
        return depotId ? [{ key: `${baseKey}-${element}`, character, depotId }] : [];
      });
    });
}
