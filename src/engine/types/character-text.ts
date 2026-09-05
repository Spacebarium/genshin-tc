export type GeneratedNamedText = {
  name: string;
};

export type GeneratedTalentText = GeneratedNamedText & {
  /**
   * Indexed like the corresponding numeric generated talent parameters.
   *
   * Null means the game provides no display label for that numeric position.
   */
  params: (string | null)[];
};

export type GeneratedCharacterText = {
  name: string;

  normal: GeneratedTalentText;
  skill: GeneratedTalentText;
  burst: GeneratedTalentText;
  sprint?: GeneratedTalentText;

  passive1?: GeneratedNamedText;
  passive2?: GeneratedNamedText;
  passive3?: GeneratedNamedText;
  specialPassive?: GeneratedNamedText;

  c1: GeneratedNamedText;
  c2: GeneratedNamedText;
  c3: GeneratedNamedText;
  c4: GeneratedNamedText;
  c5: GeneratedNamedText;
  c6: GeneratedNamedText;
};

export type GeneratedCharacterTextDatabase = Record<string, GeneratedCharacterText>;
