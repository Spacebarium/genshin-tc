import type { DamageElement } from "@/engine/constants/elements";

/**
 * Core type model for the genshin-tc calculation engine.
 *
 * Core owns:
 * - combat/calculation vocabulary
 * - attack definitions
 * - value expressions
 * - contributions
 * - effects
 * - calculation state
 *
 * Core does NOT own:
 * - timeline scheduling
 * - durations
 * - automatic combat simulation
 * - buff activation/deactivation timing
 */

// ============================================================================
// 1. Combat vocabulary
// ============================================================================

/**
 * Writable components of character stats.
 *
 * Important:
 * `flatAtk` means the additive ATK component.
 * `atk` means the final derived ATK value.
 */
export type CharacterStatComponent =
  | "baseHp"
  | "flatHp"
  | "hpPercent"
  | "baseAtk"
  | "flatAtk"
  | "atkPercent"
  | "baseDef"
  | "flatDef"
  | "defPercent"
  | "em"
  | "critRate"
  | "critDamage"
  | "energyRecharge"
  | "healingBonus";

export type CharacterDamageBonusKey =
  | "allDamageBonus"
  | "physicalDamageBonus"
  | "anemoDamageBonus"
  | "cryoDamageBonus"
  | "dendroDamageBonus"
  | "electroDamageBonus"
  | "geoDamageBonus"
  | "hydroDamageBonus"
  | "pyroDamageBonus";

export type CharacterPropertyKey = CharacterStatComponent | CharacterDamageBonusKey;

/**
 * Values that formulas and expressions may read.
 *
 * Base stats are readable because mechanics such as Bennett Burst
 * explicitly scale from Base ATK.
 */
export type CharacterStatKey =
  | "baseHp"
  | "hp"
  | "baseAtk"
  | "atk"
  | "baseDef"
  | "def"
  | "em"
  | "critRate"
  | "critDamage"
  | "energyRecharge"
  | "healingBonus"
  | CharacterDamageBonusKey;

export type BaseStatKey = "hp" | "atk" | "def";
export type MotionValueStatKey = "hp" | "atk" | "def" | "em";
export type TalentKey = "normal" | "skill" | "burst";
export type AttackCategory = "normal" | "charged" | "plunge" | "skill" | "burst";

export type AmplifyingReaction = "vaporize" | "melt";
export type CatalyzeReaction = "aggravate" | "spread";
export type HitReaction = AmplifyingReaction | CatalyzeReaction;
export type SpecialReactionProc = "lunar-charged" | "lunar-crystallize" | "stellar-swirl";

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
export type SpecialReaction = LunarReaction | StellarReaction;
export type Reaction = HitReaction | TransformativeReaction | SpecialReaction;

export type SpecialReactionMode = "direct" | "indirect";

export type ComparisonOperator = "<" | "<=" | "==" | ">=" | ">";

// ============================================================================
// 2. Value expressions
// ============================================================================

/**
 * A value expression may need to read a character other than the character
 * whose attack is currently being calculated.
 *
 * Examples:
 *
 * Bennett Burst:
 *   stat("effect-owner", "baseAtk")
 *
 * Shenhe Quill:
 *   stat("effect-owner", "atk")
 *
 * Hunter's Path:
 *   stat("effect-owner", "em")
 *
 * An intrinsic attack formula:
 *   stat("damage-owner", "hp")
 */
export type CharacterSubject = "effect-owner" | "damage-owner";

export type ConstantValue = {
  type: "constant";
  value: number;
};

export type ConstantFactor = {
  type: "constant";
  value: number;
};

export type StatFactor = {
  type: "stat";
  subject: CharacterSubject;
  stat: CharacterStatKey;
  nonExtra?: true;
  baseline?: number;
};

export type InputFactor = {
  type: "input";
  key: string;
};

export type TalentFactor = {
  type: "talent";
  subject: CharacterSubject;
  talent: TalentKey;
  values: readonly number[];
};

export type RefinementFactor = {
  type: "refinement";
  subject: CharacterSubject;
  values: readonly number[];
};

export type ValueFactor =
  ConstantFactor | StatFactor | InputFactor | TalentFactor | RefinementFactor;

export type ProductValue = {
  type: "product";
  factors: readonly ValueFactor[];
};

export type InputLookupValue = {
  type: "input-lookup";
  key: string;
  values: Readonly<Record<number, ValueExpression>>;
};

export type StackedValue = {
  type: "stacked";
  key: string;
  valuePerStack: ValueExpression;
};

export type InputBranchCase = {
  operator: ComparisonOperator;
  value: number;
  result: ValueExpression;
};

export type InputBranchValue = {
  type: "input-branch";
  key: string;
  cases: readonly InputBranchCase[];
};

export type CappedValue = {
  type: "capped";
  value: ValueExpression;
  maximum: ValueExpression;
};

export type ValueExpression =
  ConstantValue | ProductValue | InputLookupValue | StackedValue | InputBranchValue | CappedValue;

// ============================================================================
// 3. Conditions
// ============================================================================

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

export type Condition = InputToggleCondition | InputComparisonCondition;

// ============================================================================
// 4. Attack definitions
// ============================================================================

export type BaseDamageScaling = {
  stat: MotionValueStatKey;
  multiplier: ValueExpression;
};

export type StandardDamageFormula = {
  type: "standard";
};

export type DirectSpecialReactionDamageFormula = {
  type: "direct-special";
  reaction: SpecialReaction;
};

export type AttackDamageFormula = StandardDamageFormula | DirectSpecialReactionDamageFormula;

/**
 * Modifications intrinsic to this particular attack's base formula.
 *
 * These are deliberately NOT generic Contributions because the mechanic
 * belongs to the attack itself rather than to a separate active effect.
 *
 * Examples:
 * - Navia's Ceremonial Crystalshot multiplier based on shardshots that hit
 * - intrinsic additive base damage defined directly by an attack/talent
 */
export type AttackFormulaModifiers = {
  /**
   * Multiplies the MV/stat-derived portion before additive base damage.
   *
   * Defaults to 1.
   */
  baseDamageMultiplier?: ValueExpression;

  /**
   * Flat amount intrinsic to this attack's base calculation.
   *
   * For a standard attack this participates as ordinary additive base damage.
   * For a direct special reaction this participates as direct
   * Reaction Additive Base DMG.
   */
  additiveBaseDamage?: ValueExpression;
};

export type AttackDefinition = {
  id: string;
  name: string;
  element: DamageElement;
  category: AttackCategory | null;
  damageFormula: AttackDamageFormula;
  baseDamageScalings: readonly BaseDamageScaling[];
  formulaModifiers?: AttackFormulaModifiers;
};

// ============================================================================
// 6. Contribution applicability
// ============================================================================

/**
 * Describes which calculations are eligible to receive a contribution.
 *
 * This is deliberately separate from ContributionTarget.
 *
 * The target says:
 *   "what numerical channel changes?"
 *
 * Applicability says:
 *   "when does that contribution participate?"
 */
export type Applicability = {
  elements?: readonly DamageElement[];

  attack?: {
    attackIds?: readonly string[];
    categories?: readonly AttackCategory[];
    formulas?: readonly AttackDamageFormula["type"][];
  };

  /**
   * Useful when applicability is reaction-dependent but the reaction
   * is not itself part of the calculation channel.
   */
  reactions?: readonly Reaction[];
};

// ============================================================================
// 7. Contribution targets
// ============================================================================

/**
 * The calculation destination of a numeric contribution.
 *
 * These names intentionally follow Genshin / TC semantics instead of reducing
 * everything to one generic stat map.
 */
export type ContributionTarget =
  | CharacterPropertyKey
  | "damageBonus"
  | "baseDamageMultiplier"
  | "additiveBaseDamage"
  | "reactionBonus"
  | "reactionAdditiveBaseDamage"
  | "specialReactionBaseDamageBonus"
  | "elevation"
  | "resistanceReduction"
  | "defenseReduction"
  | "defenseIgnore"
  | "specialReactionCoefficientOverride";

// ============================================================================
// 8. Contributions
// ============================================================================

/**
 * A numeric rule that contributes to one semantic calculation channel.
 *
 * The origin of the contribution does not determine its arithmetic.
 *
 * Examples that can all target `additive-base-damage`:
 * - Shenhe Icy Quill
 * - Hunter's Path
 * - Song of Days Past
 * - other external flat-damage effects
 */
export type Contribution = {
  id?: string;
  label?: string;

  target: ContributionTarget;
  value: ValueExpression;
  extra?: true;
  condition?: Condition;
  appliesTo?: Applicability;
};

// ============================================================================
// 9. Non-numeric effect properties
// ============================================================================

export type InfusionProperty = {
  type: "infusion";
  element: DamageElement;
};

export type EffectProperty = InfusionProperty;

// ============================================================================
// 10. Effects
// ============================================================================

/**
 * An Effect is an active rule, not necessarily a "buff".
 *
 * Examples:
 * - Bennett's Inspiration Field
 * - Shenhe's Icy Quill
 * - VV resistance reduction
 * - Hunter's Path Tireless Hunt
 * - Song of Days Past
 * - an infusion
 *
 * Timing/duration is not part of the EffectDefinition.
 * The scenario/timeline decides whether an effect is active.
 */
export type EffectRecipientScope = "source" | "all-party-members" | "other-party-members";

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

export type EffectDefinition = {
  id: string;
  name: string;
  recipientScope: EffectRecipientScope;
  inputs?: readonly EffectInputDefinition[];
  contributions?: readonly Contribution[];
  properties?: readonly EffectProperty[];
};

// ============================================================================
// 11. Character state
// ============================================================================

export type TalentLevels = Record<TalentKey, number>;

// ============================================================================
// 12. Enemy calculation state
// ============================================================================

export type EnemyState = {
  level: number;
  resistances: Partial<Record<DamageElement, number>>;
};

// ============================================================================
// 14. Runtime identities and value-resolution context
// ============================================================================

export type InputValue = boolean | number;
export type InputState = Readonly<Record<string, InputValue>>;
export type EffectInputState = InputState;
export type AttackInputState = InputState;

/**
 * Runtime state of one character participating in a calculation.
 */
export type CharacterBuild = {
  id: string;
  level: number;
  constellation: number;
  talentLevels: TalentLevels;
  weapon: {
    refinement: number;
  };
  properties: Record<CharacterPropertyKey, number>;
};

export type CharacterState = CharacterBuild & {
  activeEffects: readonly Effect[];
};

export type StatResolver = {
  read(character: CharacterState, stat: CharacterStatKey): number;
  readNonExtra(character: CharacterState, stat: CharacterStatKey): number;
};

export type StatResolutionContext = {
  party: readonly CharacterState[];
  teamEffects: readonly Effect[];
};

/**
 * Bindings used while resolving ValueExpressions.
 *
 * This removes the old assumption that `context.character` is always both:
 * - the owner of the effect
 * - the owner of the attack
 */
export type ValueResolutionContext = {
  effectOwner?: CharacterState;
  damageOwner: CharacterState;
  inputs: InputState;
  stats: StatResolver;
};

// ============================================================================
// 15. Attack / formula evaluation context
// ============================================================================

export type Attack = {
  definition: AttackDefinition;
  reaction?: HitReaction;
  /**
   * Final element of this particular damage instance,
   * after infusion/conversion has been resolved.
   */
  element: DamageElement;
  inputs: AttackInputState;
};

export type AttackDamageInstance = Attack & {
  type: "attack";
  owner: CharacterState;
};

export type TransformativeReactionDamageInstance = {
  type: "transformative-reaction";
  owner: CharacterState;
  reaction: TransformativeReaction;
  element: DamageElement;
};

export type SpecialReactionProcDamageInstance = {
  type: "special-reaction-proc";
  contributors: readonly CharacterState[];
  reaction: SpecialReactionProc;
  element: DamageElement; // stellar-swirl
};

export type DamageInstance =
  AttackDamageInstance | TransformativeReactionDamageInstance | SpecialReactionProcDamageInstance;

type EvaluationContextFields<TInstance extends DamageInstance> = {
  party: readonly CharacterState[];
  teamEffects: readonly Effect[];
  instance: TInstance;
  enemy: EnemyState;
};

export type EvaluationContext<TInstance extends DamageInstance = DamageInstance> =
  TInstance extends DamageInstance ? EvaluationContextFields<TInstance> : never;

export type AttackEvaluationContext = EvaluationContext<AttackDamageInstance>;
export type TransformativeReactionEvaluationContext =
  EvaluationContext<TransformativeReactionDamageInstance>;
export type SpecialReactionProcEvaluationContext =
  EvaluationContext<SpecialReactionProcDamageInstance>;

// ============================================================================
// 16. Active effects
// ============================================================================

/**
 * Runtime instance of an EffectDefinition with its selected inputs.
 *
 * Character ownership, when present, is provided by the surrounding
 * scenario context rather than stored on Effect itself.
 *
 * No start/end timestamps here.
 * A timeline may wrap this in its own interval type later.
 */
export type Effect = {
  definition: EffectDefinition;
  inputs: EffectInputState;
};

// ============================================================================
// 17. Resolved contributions / provenance
// ============================================================================

export type ContributionSource =
  | {
      type: "effect";
      effectId: string;
      ownerId?: string;
    }
  | {
      type: "attack";
      attackId: string;
    }
  | {
      type: "reaction";
      reaction: Reaction;
    }
  | {
      type: "system";
      id: string;
    }
  | {
      type: "manual";
      id: string;
    };

/**
 * Keep this around long enough to produce calculation breakdowns.
 *
 * The formula engine may eventually aggregate these to plain numbers,
 * but provenance should not be destroyed immediately.
 */
export type ResolvedContribution = {
  target: ContributionTarget;
  value: number;
  source: ContributionSource;
  label?: string;
};

// ============================================================================
// 18. Formula inputs
// ============================================================================

/**
 * Formula evaluators should consume a resolved view like this rather than
 * reaching directly into EffectDefinitions.
 */
export type StandardDamageInputs = {
  baseDamage: number;
  additiveBaseDamage: number;
  damageBonus: number;
  critRate: number;
  critDamage: number;
  defenseMultiplier: number;
  resistanceMultiplier: number;
  amplifyingMultiplier: number;
};

export type TransformativeReactionDamageInputs = {
  reactionCoefficient: number;
  levelMultiplier: number;
  emBonus: number;
  reactionBonus: number;
  reactionAdditiveBaseDamage: number;
  critRate: number;
  critDamage: number;
  defenseMultiplier: number;
  resistanceMultiplier: number;
};

export type DirectSpecialReactionDamageInputs = {
  reactionCoefficient: number;
  baseDamage: number;
  emBonus: number;
  reactionBonus: number;
  reactionBaseDamageBonus: number;
  reactionAdditiveBaseDamage: number;
  elevation: number;
  critRate: number;
  critDamage: number;
  defenseMultiplier: number;
  resistanceMultiplier: number;
};

export type IndirectSpecialReactionDamageInputs = {
  reactionCoefficient: number;
  levelMultiplier: number;
  emBonus: number;
  reactionBonus: number;
  reactionBaseDamageBonus: number;
  reactionAdditiveBaseDamage: number;
  elevation: number;
  critRate: number;
  critDamage: number;
  defenseMultiplier: number;
  resistanceMultiplier: number;
};

// ============================================================================
// 19. Damage result / breakdown
// ============================================================================

export type DamageBreakdownEntry = {
  label: string;
  value: number;
  source?: ContributionSource;
};

export type DamageResult = {
  nonCritHit: number;
  critHit: number;
  averageHit: number;
  breakdown: readonly DamageBreakdownEntry[];
};

// ============================================================================
// 21. Game-data inputs
// ============================================================================

export type ArtifactStats = {
  properties: Partial<Record<CharacterPropertyKey, number>>;
};

export type IndirectSpecialReactionContributionResult = {
  nonCrit: number;
  crit: number;
  critRate: number;
};
