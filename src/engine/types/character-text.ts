export type GeneratedNamedText = {
  name: string;
};

export type GeneratedPassiveText = {
  /** Hidden internal Proud Skills do not always have localized names. */
  name: string | null;
};

export type GeneratedTalentText = GeneratedNamedText & {
  /**
   * Indexed like the corresponding numeric generated talent parameters.
   *
   * A parameter can have no game-provided label or participate in more than
   * one displayed parameter row.
   */
  params: string[][];
};

export type GeneratedCharacterText = {
  name: string;

  normal: GeneratedTalentText;
  skill: GeneratedTalentText;
  burst: GeneratedTalentText;
  sprint?: GeneratedTalentText;

  passive1?: GeneratedPassiveText;
  passive2?: GeneratedPassiveText;
  passive3?: GeneratedPassiveText;
  specialPassive?: GeneratedNamedText;

  c1: GeneratedNamedText;
  c2: GeneratedNamedText;
  c3: GeneratedNamedText;
  c4: GeneratedNamedText;
  c5: GeneratedNamedText;
  c6: GeneratedNamedText;
};

export type GeneratedCharacterTextDatabase = Record<string, GeneratedCharacterText>;
