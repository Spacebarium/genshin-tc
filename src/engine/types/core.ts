export type BaseStatKey = "hp" | "atk" | "def";
export type ScalingStatKey = BaseStatKey | "em";
export type CharacterStatKey = ScalingStatKey | "critRate" | "critDamage" | "energyRecharge";

export type DamageElement =
  "pyro" | "hydro" | "anemo" | "electro" | "dendro" | "cryo" | "geo" | "physical";
export type AttackCategory = "normal" | "charged" | "plunge" | "skill" | "burst";
export type CritMode = "average" | "crit" | "non-crit";

export type DirectHitReaction = "vaporize" | "melt" | "aggravate" | "spread";
export type TransformativeReaction =
  | "overloaded"
  | "superconduct"
  | "electro-charged"
  | "swirl"
  | "shatter"
  | "burning"
  | "bloom"
  | "hyperbloom"
  | "burgeon";

// Ability scaling terms
export type MotionValueTerm = {
  stat: ScalingStatKey;
  multiplier: number;
};

export type MotionValueTable = {
  stat: ScalingStatKey;
  multipliers: readonly number[];
};

export type AttackDefinition = {
  id: string;
  name: string;
  element: DamageElement;
  category: AttackCategory | null;
  motionValues: readonly MotionValueTable[];
};

// Raw and resolved stats
export type CharacterStats = Record<CharacterStatKey, number>;

export type DamageBonuses = {
  all: number;
  byElement: Partial<Record<DamageElement, number>>;
  byCategory: Partial<Record<AttackCategory, number>>;
};

export type ResolvedCharacter = {
  stats: CharacterStats;
  damageBonuses: DamageBonuses;
};

// Stat modifiers
export type BaseStatModifier = {
  type: "base-stat";
  stat: BaseStatKey;
  value: ModifierValue;
};

export type PercentStatModifier = {
  type: "percent-stat";
  stat: BaseStatKey;
  value: ModifierValue;
};

export type AdditiveStatModifier = {
  type: "additive-stat";
  stat: CharacterStatKey;
  value: ModifierValue;
};

export type DamageBonusModifier = {
  type: "damage-bonus";
  element?: DamageElement;
  value: ModifierValue;
  category?: AttackCategory;
};

export type ResistanceReductionModifier = {
  type: "resistance-reduction";
  element: DamageElement;
  value: ModifierValue;
};

export type Modifier =
  | BaseStatModifier
  | PercentStatModifier
  | AdditiveStatModifier
  | DamageBonusModifier
  | ResistanceReductionModifier;

// Dynamic modifier values
export type ConstantValue = {
  type: "constant";
  value: number;
};

export type StatScalingValue = {
  type: "stat-scaling";
  stat: CharacterStatKey;
  multiplier: number;
};

export type TalentScalingValue = {
  type: "talent-scaling";
  talentId: string;
  values: readonly number[];
};

export type StatTalentScalingValue = {
  type: "stat-talent-scaling";
  stat: CharacterStatKey;
  talentId: string;
  multipliers: readonly number[];
};

export type ModifierValue =
  | ConstantValue
  | StatScalingValue
  | TalentScalingValue
  | StatTalentScalingValue
  | InputScalingValue;

// Effect inputs
export type ToggleInputDefinition = {
  type: "toggle";
  key: string;
  label: string;
  defaultValue?: boolean;
};

export type NumericInputDefinition = {
  type: "number";
  key: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
};

export type EffectInputDefinition = ToggleInputDefinition | NumericInputDefinition;

// Conditions
export type ComparisonOperator = "<" | "<=" | "==" | ">=" | ">";

export type StatThresholdCondition = {
  type: "stat-threshold";
  stat: CharacterStatKey;
  operator: ComparisonOperator;
  value: number;
};

export type InputToggleCondition = {
  type: "input-toggle";
  key: string;
};

export type InputComparisonCondition = {
  type: "input-comparison";
  key: string;
  operator: ComparisonOperator;
  value: number;
};

export type ModifierCondition =
  StatThresholdCondition | InputToggleCondition | InputComparisonCondition;

// Input-derived modifier value
export type InputScalingValue = {
  type: "input-scaling";
  key: string;
  multiplier: number;
};

// Modifier base
export type ModifierBase = {
  value: ModifierValue;
  condition?: ModifierCondition;
};

// Character effect
export type CharacterEffect = {
  id: string;
  name: string;
  inputs?: readonly EffectInputDefinition[];
  modifiers: readonly Modifier[];
};

// Runtime input state
export type EffectInputValue = boolean | number;
export type EffectInputState = Record<string, EffectInputValue>;
export type CharacterEffectState = Record<string, EffectInputState>;
