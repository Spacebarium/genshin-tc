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

export type DamageElement = (typeof DAMAGE_ELEMENTS)[number];
