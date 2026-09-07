export const ELEMENTAL_DAMAGE_ELEMENTS = [
  "pyro",
  "hydro",
  "anemo",
  "electro",
  "dendro",
  "cryo",
  "geo",
] as const;

export const DAMAGE_ELEMENTS = [
  "pyro",
  "hydro",
  "anemo",
  "electro",
  "dendro",
  "cryo",
  "geo",
  "physical",
] as const;

export type ElementalDamageElement = (typeof ELEMENTAL_DAMAGE_ELEMENTS)[number];
export type DamageElement = (typeof DAMAGE_ELEMENTS)[number];
