import type { DamageElement } from "../constants/elements";

/**
 * Core type model for the genshin-tc damage engine.
 *
 * Ordered to build up the combat system as you read down:
 * vocabulary -> abilities -> damage instances -> resolved numbers -> modifiers
 * (values, conditions, shapes) -> effects -> runtime state.
 */

// ============================================================================
// 1. Combat vocabulary - shared keys used throughout the engine
// ============================================================================

export type BaseStatKey = "hp" | "atk" | "def";
export type MotionValueStatKey = "hp" | "atk" | "def" | "em";
export type CharacterStatKey =
  "hp" | "atk" | "def" | "em" | "critRate" | "critDamage" | "energyRecharge";

export type TalentKey = "normal" | "skill" | "burst";

export type AttackCategory =
  "normal" | "charged" | "plunge" | "skill" | "burst";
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

export type LunarReaction =
  "lunar-charged" | "lunar-bloom" | "lunar-crystallize";
export type StellarReaction = "stellar-conduct" | "stellar-swirl";
export type SpecialReaction = LunarReaction | StellarReaction;

export type ComparisonOperator = "<" | "<=" | "==" | ">=" | ">";

// ============================================================================
// 2. Abilities - how an attack is defined
// ============================================================================

/** A resolved motion-value term at one selected talent level. */
export type MotionValueTerm = {
  stat: MotionValueStatKey;
  multiplier: number;
};

/** A motion-value table indexed by the attack's talent level. */
export type MotionValueTable = {
  stat: MotionValueStatKey;
  multipliers: readonly number[];
};

export type AttackDamageFormula =
  | {
      type: "standard";
    }
  | {
      type: "direct-lunar";
      reaction: LunarReaction;
    }
  | {
      type: "direct-stellar";
      reaction: StellarReaction;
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

export type DamageInstance =
  AttackDamageInstance | TransformativeReactionInstance;

// ============================================================================
// 4. Resolved calculation stats
// ============================================================================

export type BasicStats = {
  base: Record<BaseStatKey, number>;
  percent: Record<BaseStatKey, number>;
  additive: CharacterStats;
};

export type CharacterStats = Record<CharacterStatKey, number>;
export type TalentLevels = Record<TalentKey, number>;

export type DamageBonuses = {
  all: number;
  byElement: Partial<Record<DamageElement, number>>;
  byCategory: Partial<Record<AttackCategory, number>>;
};

export type SpecialReactionStats = {
  reactionCoefficients: Record<SpecialReaction, number>;
  baseDamageBonuses: Partial<Record<SpecialReaction, number>>;
  reactionBonuses: Partial<Record<SpecialReaction, number>>;
  additiveBaseDamage: Partial<Record<SpecialReaction, number>>;
};

export type Elevation = {
  all: number;
  byReaction: Partial<Record<LunarReaction | StellarReaction, number>>;
};

/**
 * All resolved numeric attributes of a character used by damage calculations.
 * Basic stats retain their base, percent, and additive components so their
 * final values can be derived when needed.
 */
export type ResolvedCharacterStats = {
  basic: BasicStats;
  damageBonuses: DamageBonuses;
  specialReactions: SpecialReactionStats;
  elevation: Elevation;
};

export type ResolvedEnemyStats = {
  resistanceReduction: Partial<Record<DamageElement, number>>;
  defenseReduction: number;
};

export type ResolvedAttackStats = {
  additiveBaseDamage: number;
  baseDamageMultiplier: number;
};

// ============================================================================
// 5. Modifiers - how those numbers change
//    5a. Modifier values - how a modifier's numeric amount is calculated
// ============================================================================

/**
 * A fixed value.
 * e.g. Bennett C6: 15% Pyro DMG Bonus.
 */
export type ConstantValue = {
  type: "constant";
  value: number;
};

/** A fixed factor inside a ProductValue. */
export type ConstantFactor = {
  type: "constant";
  value: number;
};

/** Reads one resolved character stat. */
export type StatFactor =
  | {
      type: "stat";
      stat: CharacterStatKey;
    }
  | {
      type: "stat-above-baseline";
      stat: CharacterStatKey;
      baseline: number;
    };

/**
 * Reads one player-controlled numeric input.
 * maxInputValue clamps the input before it participates in the product.
 */
export type InputFactor = {
  type: "input";
  key: string;
  maxInputValue?: number;
};

/** Reads one value from a talent-level table belonging to the current character. */
export type TalentFactor = {
  type: "talent";
  talent: TalentKey;
  values: readonly number[];
};

/** R1 - R5. */
export type RefinementFactor = {
  type: "refinement";
  values: readonly number[];
};

export type ValueFactor =
  ConstantFactor | StatFactor | InputFactor | TalentFactor | RefinementFactor;

/**
 * Multiplies simple factors together.
 *
 * Examples:
 * - Kazuha A4: EM x 0.0004
 * - Bennett Burst: Base ATK x Burst talent ratio
 * - Furina Fanfare: Fanfare x Burst talent ratio
 * - Arlecchino BoL: ATK x Bond of Life x Normal Attack talent ratio
 * - Iansan below 42 Nightsoul: ATK x Nightsoul points x 0.005
 * - Nahida A4: baseline 200EM for TKP buff
 */
export type ProductValue = {
  type: "product";
  factors: readonly ValueFactor[];
};

/**
 * Selects a value by a player-controlled numeric input.
 * e.g. Neuvillette A1 at 1/2/3 stacks -> 110%/125%/160%.
 */
export type InputLookupValue = {
  type: "input-lookup";
  key: string;
  values: Readonly<Record<number, ModifierValue>>;
};

/**
 * Resolves a per-stack value using a player-controlled stack count.
 * maxStacks clamps the stack count before multiplication.
 *
 * e.g. 4pc Long Night's Oath, Clorinde A1, Staff of the Scarlet Sands.
 */
export type StackedValue = {
  type: "stacked";
  key: string;
  maxStacks: number;
  valuePerStack: ModifierValue;
};

export type InputBranchCase = {
  operator: ComparisonOperator;
  value: number;
  result: ModifierValue;
};

/**
 * Selects the first matching value branch using one numeric input.
 * Cases are evaluated in declaration order.
 *
 * e.g. Iansan Burst using a different formula at 42 Nightsoul points.
 */
export type InputBranchValue = {
  type: "input-branch";
  key: string;
  cases: readonly InputBranchCase[];
};

/**
 * Resolves a value and limits its output to a separately resolved maximum.
 *
 * e.g. Iansan's Burst ATK buff capped by a talent-level value.
 */
export type CappedValue = {
  type: "capped";
  value: ModifierValue;
  maximum: ModifierValue;
};

export type ModifierValue =
  | ConstantValue
  | ProductValue
  | InputLookupValue
  | StackedValue
  | InputBranchValue
  | CappedValue;

// ============================================================================
//    5b. Modifier conditions - whether a modifier is active
// ============================================================================

/**
 * A player-declared binary state.
 * e.g. inside Bennett's Inspiration Field, Jade Shield active,
 * or a target being below an HP threshold that the engine does not track.
 */
export type InputToggleCondition = {
  type: "input-toggle";
  key: string;
};

/**
 * Compares a player-controlled numeric input with a fixed threshold.
 * e.g. Bond of Life requirement, stack requirement, Nightsoul threshold.
 */
export type InputComparisonCondition = {
  type: "input-comparison";
  key: string;
  operator: ComparisonOperator;
  value: number;
};

export type ModifierCondition = InputToggleCondition | InputComparisonCondition;

// ============================================================================
//    5c. Modifier shapes - where a resolved modifier value is applied
// ============================================================================

export type ModifierBase = {
  value: ModifierValue;
  condition?: ModifierCondition;
};

/** e.g. Mavuika C2: 200 Base ATK. */
export type BaseStatModifier = ModifierBase & {
  type: "base-stat";
  stat: BaseStatKey;
};

/** e.g. 4pc Noblesse Oblige: 20% ATK. */
export type PercentStatModifier = ModifierBase & {
  type: "percent-stat";
  stat: BaseStatKey;
};

/** e.g. Bennett Burst adding ATK based on Bennett's Base ATK. */
export type AdditiveStatModifier = ModifierBase & {
  type: "additive-stat";
  stat: CharacterStatKey;
};

/** e.g. Hu Tao A4: 33% Pyro DMG Bonus. */
export type DamageBonusModifier = ModifierBase & {
  type: "damage-bonus";
  element?: DamageElement;
  category?: AttackCategory;
};

/** e.g. 4pc Viridescent Venerer or Zhongli's Jade Shield. */
export type ResistanceReductionModifier = ModifierBase & {
  type: "resistance-reduction";
  element: DamageElement;
};

/** e.g. Nahida C2: 30% DEF reduction. */
export type DefenseReductionModifier = ModifierBase & {
  type: "defense-reduction";
};

/**
 * Additive base damage, commonly called flat damage or a quill.
 * e.g. Shenhe, Xianyun, Yun Jin, Spread/Aggravate, Hunter's Path,
 * and Song of Days Past.
 */
export type AdditiveBaseDamageModifier = ModifierBase & {
  type: "additive-base-damage";
  element?: DamageElement;
  category?: AttackCategory;
};

/**
 * Multiplies the motion-value-derived base damage of explicitly selected attacks.
 * e.g. Xingqiu C4, Yoimiya Skill, Neuvillette A1, Sandrone A1.
 */
export type BaseDamageMultiplierModifier = ModifierBase & {
  type: "base-damage-multiplier";
  attackIds: readonly string[];
};

/** e.g. Ineffa's Moonsign Benediction */
export type LunarBaseDamageBonusModifier = ModifierBase & {
  type: "lunar-base-damage-bonus";
  reaction?: LunarReaction;
};

/**
 * e.g. Polestar Field modifying the coefficient used by a Stellar reaction.  
 * Currently static values for Lunar reactions, so only allow Stellar as modifier.
 */
export type SpecialReactionCoefficientModifier = ModifierBase & {
  type: "special-reaction-coefficient";
  reaction: StellarReaction;
};

/** e.g. Ineffa's Moonsign Benediction, Sandrone A1. */
export type SpecialReactionBaseDamageBonusModifier = ModifierBase & {
  type: "special-reaction-base-damage-bonus";
  reaction: SpecialReaction;
};

/** e.g. Ineffa C1, Sandrone C1. */
export type SpecialReactionBonusModifier = ModifierBase & {
  type: "special-reaction-bonus";
  reaction: SpecialReaction;
};

/** e.g. Columbina C4. */
export type SpecialReactionAdditiveBaseDamageModifier = ModifierBase & {
  type: "special-reaction-additive-base-damage";
  reaction: SpecialReaction;
};

export type CharacterModifier =
  | BaseStatModifier
  | PercentStatModifier
  | AdditiveStatModifier
  | DamageBonusModifier
  | SpecialReactionCoefficientModifier
  | SpecialReactionBaseDamageBonusModifier
  | SpecialReactionBonusModifier
  | SpecialReactionAdditiveBaseDamageModifier;
export type EnemyModifier =
  ResistanceReductionModifier | DefenseReductionModifier;
export type AttackModifier =
  AdditiveBaseDamageModifier | BaseDamageMultiplierModifier;
export type Modifier = CharacterModifier | EnemyModifier | AttackModifier;

// ============================================================================
// 6. Effects - bundling modifiers with player-controlled inputs
// ============================================================================

export type EffectRecipientScope =
  "source" | "all-party-members" | "other-party-members";

/** e.g. enable Bennett's Burst field. */
export type ToggleInputDefinition = {
  type: "toggle";
  key: string;
  label: string;
  defaultValue?: boolean;
};

/** e.g. enter Furina's current Fanfare or Arlecchino's Bond of Life. */
export type NumericInputDefinition = {
  type: "number";
  key: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
};

export type EffectInputDefinition =
  ToggleInputDefinition | NumericInputDefinition;

export type EffectDefinition = {
  id: string;
  name: string;
  recipientScope: EffectRecipientScope;
  inputs?: readonly EffectInputDefinition[];
  modifiers: readonly Modifier[];
};

// ============================================================================
// 7. Runtime state - selected inputs and talent levels
// ============================================================================

export type EffectInputValue = boolean | number;
export type EffectInputState = Record<string, EffectInputValue>;
export type CharacterEffectState = Record<string, EffectInputState>;

/**
 * Runtime data available when resolving a ModifierValue.
 * Intentionally narrower than ResolvedCharacterStats; only includes data
 * that ModifierValue factors can currently reference.
 */
export type ModifierValueContext = {
  character: {
    basic: BasicStats;
    talentLevels: TalentLevels;
  };
  weapon: {
    refinement: number;
  };
  inputs: EffectInputState;
};

// ============================================================================
// 8. Damage sheet - rows and calculation inputs
// ============================================================================

export type EnemyDefinition = {
  level: number;
  resistances: Record<DamageElement, number>;
};

export type DamageRow = {
  damage: DamageInstance;
  effects: CharacterEffectState;
};

export type DamageSheet = {
  enemy: EnemyDefinition;
  rows: readonly DamageRow[];
};

// ============================================================================
// 9. Game data definitions
// ============================================================================

export type GrowCurve = Readonly<Record<number, number>>;

export type GrowCurveData = Readonly<Record<string, GrowCurve>>;
