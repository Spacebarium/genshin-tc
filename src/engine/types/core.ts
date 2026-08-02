/**
 * Core type model for the genshin-tc damage engine.
 * Ordered to build up the combat system as you read down:
 * vocabulary -> abilities -> a character's numbers -> modifiers
 * (values, conditions, shapes) -> effects -> runtime state.
 */

// ============================================================================
// 1. Combat vocabulary - the atoms of any damage event
// ============================================================================

export type BaseStatKey = "hp" | "atk" | "def";
export type MotionValueStatKey = "hp" | "atk" | "def" | "em";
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
export type LunarReaction = "lunar-charged" | "lunar-bloom" | "lunar-crystallize";
export type StellarReaction = "stellar-conduct" | "stellar-swirl";

// ============================================================================
// 2. Abilities - how an attack is defined
// ============================================================================

// Ability scaling terms
export type MotionValueTerm = {
  stat: MotionValueStatKey;
  multiplier: number;
};

export type MotionValueTable = {
  stat: MotionValueStatKey;
  multipliers: readonly number[];
};

export type AttackDefinition = {
  id: string;
  name: string;
  element: DamageElement;
  category: AttackCategory | null;
  damageFormula: AttackDamageFormula;
  motionValues: readonly MotionValueTable[];
};

// ============================================================================
// 3. Damage instances - what gets calculated in a rotation
// ============================================================================

export type AttackDamageInstance = {
  type: "attack";
  attackId: string;
  reaction?: DirectHitReaction;
};

export type TransformativeReactionInstance = {
  type: "transformative-reaction";
  reaction: TransformativeReaction;
};

export type DamageInstance = AttackDamageInstance | TransformativeReactionInstance;

// ============================================================================
// 4. A character's numbers - raw and resolved stats
// ============================================================================

// Raw and resolved stats
export type CharacterStats = Record<CharacterStatKey, number>;

export type DamageBonuses = {
  all: number;
  byElement: Partial<Record<DamageElement, number>>;
  byCategory: Partial<Record<AttackCategory, number>>;
};

export type LunarStats = {
  baseDamageBonuses: {
    all: number;
    byReaction: Partial<Record<LunarReaction, number>>;
  };

  reactionBonuses: {
    all: number;
    byReaction: Partial<Record<LunarReaction, number>>;
  };

  additiveBaseDamage: Partial<Record<LunarReaction, number>>;
};

export type Elevation = {
  all: number;
  byReaction: Partial<Record<LunarReaction, number>>;
};

export type ResolvedCharacter = {
  stats: CharacterStats;
  damageBonuses: DamageBonuses;
  lunar: LunarStats;
  elevation: Elevation;
};

// ============================================================================
// 5. Modifiers - how those numbers change
//    5a. Modifier values: what a buff amount can be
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
 * e.g. Neuvillette A1 at 1/2/3 stacks output 110%/125%/160%
 */
export type InputLookupValue = {
  type: "input-lookup";
  key: string;
  values: readonly number[];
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
  | InputLookupValue
  | InputTalentScalingValue
  | StackedValue;

// ============================================================================
//    5b. Modifier conditions - when a buff applies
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
//    5c. Modifier shapes - the buff types themselves
// ============================================================================

// Modifier base
export type ModifierBase = {
  value: ModifierValue;
  condition?: ModifierCondition;
};

/**
 * e.g. Mavuika C2: 200 Base ATK
 */
export type BaseStatModifier = ModifierBase & {
  type: "base-stat";
  stat: BaseStatKey;
};

/**
 * e.g. 4p Noblesse Oblige: 20% ATK
 */
export type PercentStatModifier = ModifierBase & {
  type: "percent-stat";
  stat: BaseStatKey;
};

/**
 * e.g. Bennett Burst adding ATK based on Bennett's Base ATK
 */
export type AdditiveStatModifier = ModifierBase & {
  type: "additive-stat";
  stat: CharacterStatKey;
};

/**
 * e.g. Hu Tao A4: 33% Pyro DMG Bonus at <50% HP
 */
export type DamageBonusModifier = ModifierBase & {
  type: "damage-bonus";
  element?: DamageElement;
  category?: AttackCategory;
};

/**
 * e.g. 4 Viridescent Venerer, Zhongli shield
 */
export type ResistanceReductionModifier = ModifierBase & {
  type: "resistance-reduction";
  element?: DamageElement;
};

/**
 * e.g. Nahida C2: -30% DEF Shred
 */
export type DefenseReductionModifier = ModifierBase & {
  type: "defense-reduction";
};

/**
 * Commonly called flat damage or "quill" (bless Shenhe).  
 * e.g. Shenhe, Xianyun, Yun Jin; Spread and Aggravate reactions; Hunter's Path; Song of Days Past
 */
export type AdditiveBaseDamageModifier = ModifierBase & {
  type: "flat-damage";
  element?: DamageElement;
  category?: AttackCategory;
};

/**
 * MV multiplier
 * e.g. Xingqiu C4, Yoimiya Skill, Neuvillette A1 stacks
 */
export type BaseDamageMultiplierModifier = ModifierBase & {
  type: "base-damage-multiplier";
  attackIds?: readonly string[];
};

/**
 * Ineffa’s Moonsign Benediction: every 100 ATK increases Lunar-Charged Base DMG by 0.7%, up to 14%
 */
export type LunarBaseDamageBonusModifier = ModifierBase & {
  type: "lunar-base-damage-bonus";
  reaction?: LunarReaction;
};

/**
 * e.g. Ineffa C1: increases Lunar-Charged DMG by 2.5% per 100 ATK, up to 50%
 */
export type LunarReactionBonusModifier = ModifierBase & {
  type: "lunar-reaction-bonus";
  reaction?: LunarReaction;
};

/**
 * e.g. Columbina C4: adds extra Lunar Reaction base damage to her own Lunar attacks
 */
export type LunarAdditiveBaseDamageModifier = ModifierBase & {
  type: "lunar-additive-base-damage";
  reaction?: LunarReaction;
};

export type Modifier =
  | BaseStatModifier
  | PercentStatModifier
  | AdditiveStatModifier
  | DamageBonusModifier
  | ResistanceReductionModifier
  | DefenseReductionModifier
  | AdditiveBaseDamageModifier
  | LunarBaseDamageBonusModifier
  | LunarReactionBonusModifier
  | LunarAdditiveBaseDamageModifier;

// ============================================================================
// 6. Effects - bundling buffs with player-controlled inputs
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
// 7. Runtime input state - the current values of each effect's inputs
// ============================================================================

export type EffectInputValue = boolean | number;
export type EffectInputState = Record<string, EffectInputValue>;
export type CharacterEffectState = Record<string, EffectInputState>;

// NEW STUFF FOR LUNAR

export type AttackDamageFormula =
  | {
      type: "standard";
    }
  | {
      type: "direct-lunar";
      reaction: LunarReaction;
    };
