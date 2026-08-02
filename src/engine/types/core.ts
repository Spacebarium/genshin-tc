/**
 * Core type model for the genshin-tc damage engine.
 * Ordered to build up the combat system as you read down:
 * vocabulary -> abilities -> a character's numbers -> modifiers
 * (values, conditions, shapes) -> effects -> runtime state.
 */

// ============================================================================
// 1. Combat vocabulary — the atoms of any damage event
// ============================================================================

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

// ============================================================================
// 2. Abilities — how an attack is defined
// ============================================================================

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

// ============================================================================
// 3. A character's numbers — raw and resolved stats
// ============================================================================

// Raw and resolved stats
export type CharacterStats = Record<CharacterStatKey, number>;

export type DamageBonuses = {
  all: number;
  byElement: Partial<Record<DamageElement, number>>;
  byCategory: Partial<Record<AttackCategory, number>>;
};

export type ElevationDamageType =
  "lunar-charged" | "lunar-bloom" | "lunar-crystallize" | "stellar-conduct";

export type Elevation = {
  all: number;
  byDamageType: Partial<Record<ElevationDamageType, number>>;
};

export type ResolvedCharacter = {
  stats: CharacterStats;
  damageBonuses: DamageBonuses;
  elevation: Elevation;
};

// ============================================================================
// 4. Modifiers — how those numbers change
//    4a. Modifier values: what a buff amount can be
// ============================================================================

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

/**
 * e.g. Xilonen Skill RES shred
 */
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

/**
 * e.g. Furina C2: each Fanfare point above the normal limit increases Furina's Max HP by 0.35%, up to 140%
 */
export type InputScalingValue = {
  type: "input-scaling";
  key: string;
  multiplier: number;
  maxValue?: number;
};

/**
 * e.g. Furina Fanfare: Fanfare × talent-level DMG Bonus per point
 */
export type InputTalentScalingValue = {
  type: "input-talent-scaling";
  key: string;
  talentId: string;
  multipliers: readonly number[];
  maxValue?: number;
};

/**
 * e.g. 4pc Long Night's Oath: each stack grants 15% Plunging Attack DMG, max 5 stacks; Clorinde A1; Staff of Scarlet Sands
 */
export type StackedValue = {
  type: "stacked";
  key: string;
  maxStacks: number;
  valuePerStack: ModifierValue;
  maxValue?: number;
};

export type ModifierValue =
  | ConstantValue
  | StatScalingValue
  | TalentScalingValue
  | StatTalentScalingValue
  | InputScalingValue
  | InputTalentScalingValue
  | StackedValue;

// ============================================================================
//    4b. Modifier conditions — when a buff applies
// ============================================================================

export type ComparisonOperator = "<" | "<=" | "==" | ">=" | ">";

/**
 * e.g. Hu Tao A4: ≤50% HP
 */
export type StatThresholdCondition = {
  type: "stat-threshold";
  stat: CharacterStatKey;
  operator: ComparisonOperator;
  value: number;
};

/**
 * e.g. "Inside Bennett's Inspiration Field"
 */
export type InputToggleCondition = {
  type: "input-toggle";
  key: string;
};

/**
 * e.g. Fanfare > 0, stacks ≥ a chosen amount
 */
export type InputComparisonCondition = {
  type: "input-comparison";
  key: string;
  operator: ComparisonOperator;
  value: number;
};

export type ModifierCondition =
  StatThresholdCondition | InputToggleCondition | InputComparisonCondition;

// ============================================================================
//    4c. Modifier shapes — the buff types themselves
// ============================================================================

// Modifier base
export type ModifierBase = {
  value: ModifierValue;
  condition?: ModifierCondition;
};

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
 * e.g. 4 Viridescent Venerer, Zhongli shield
 */
export type ResistanceReductionModifier = {
  type: "resistance-reduction";
  element?: DamageElement;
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
 * e.g. Shenhe, Xianyun, Yun Jin; Spread and Aggravate reactions; Hunter's Path; Song of Days Past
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

// ============================================================================
// 5. Effects — bundling buffs with player-controlled inputs
// ============================================================================

/**
 * e.g. Enable Bennett's Burst field
 */
export type ToggleInputDefinition = {
  type: "toggle";
  key: string;
  label: string;
  defaultValue?: boolean;
};

/**
 * e.g. Enter Furina's current Fanfare
 */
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

export type CharacterEffect = {
  id: string;
  name: string;
  inputs?: readonly EffectInputDefinition[];
  modifiers: readonly Modifier[];
};

// ============================================================================
// 6. Runtime input state — the current values of each effect's inputs
// ============================================================================

export type EffectInputValue = boolean | number;
export type EffectInputState = Record<string, EffectInputValue>;
export type CharacterEffectState = Record<string, EffectInputState>;
