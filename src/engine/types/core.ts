export type BaseStatKey = "hp" | "atk" | "def";
export type ScalingStatKey = "hp" | "atk" | "def" | "em";
export type CharacterStatKey =
  "hp" | "atk" | "def" | "em" | "critRate" | "critDamage" | "energyRecharge";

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

/** Damage types that can receive their own Elevation multiplier (2026-era). */
export type ElevationDamageType =
  "lunar-charged" | "lunar-bloom" | "lunar-crystallize" | "stellar-conduct";

/**
 * Elevation is a separate multiplicative slot in the damage formula:
 * (1 + Elevation), distinct from DMG Bonus. Additive only with other
 * Elevation instances. Currently from certain 5-star constellations only.
 * byDamageType is reserved until Lunar/Stellar damage is modeled (step 17).
 */
export type Elevation = {
  all: number;
  byDamageType: Partial<Record<ElevationDamageType, number>>;
};

export type ResolvedCharacter = {
  stats: CharacterStats;
  damageBonuses: DamageBonuses;
  elevation: Elevation;
};

// Stat modifiers
/**
 * e.g. Mavuika C2: 200 Base ATK
 */
export type BaseStatModifier = {
  type: "base-stat";
  stat: BaseStatKey;
  value: ModifierValue;
};

/**
 * e.g. 4p Noblesse Oblige: 20% ATK 
 */
export type PercentStatModifier = {
  type: "percent-stat";
  stat: BaseStatKey;
  value: ModifierValue;
};

/**
 * e.g. Bennett Burst adding ATK based on Bennett's Base ATK
 */
export type AdditiveStatModifier = {
  type: "additive-stat";
  stat: CharacterStatKey;
  value: ModifierValue;
};

/**
 * e.g. Hu Tao A4: 33% Pyro DMG Bonus at <50% HP
 */
export type DamageBonusModifier = {
  type: "damage-bonus";
  element?: DamageElement;
  value: ModifierValue;
  category?: AttackCategory;
};

/**
 * e.g. 4 Viridescent Venerer
 */
export type ResistanceReductionModifier = {
  type: "resistance-reduction";
  element: DamageElement;
  value: ModifierValue;
};

/**
 * e.g. Nahida C2: -30% DEF Shred
 */
export type DefenseReductionModifier = {
  type: "defense-reduction";
  value: ModifierValue;
};

/**
 * e.g. Shenhe, Xianyun, Yun Jin, Spread and Aggravate reactions, Hunter's Path, Song of Days Past
 */
export type FlatDamageModifier = {
  type: "flat-damage";
  element?: DamageElement;
  value: ModifierValue;
  category?: AttackCategory;
};

export type Modifier =
  | BaseStatModifier
  | PercentStatModifier
  | AdditiveStatModifier
  | DamageBonusModifier
  | ResistanceReductionModifier
  | DefenseReductionModifier
  | FlatDamageModifier;

// Dynamic modifier values
/**
 * e.g. Bennett C6: 15% Pyro DMG Bonus
 */
export type ConstantValue = {
  type: "constant";
  value: number;
};

/**
 * e.g. Kazuha A4: 0.04% Elemental DMG Bonus per EM
 */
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

/**
 * e.g. Bennett Burst ATK buff
 */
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
/**
 * e.g. Furina Fanfare, Raiden Resolve
 */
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
