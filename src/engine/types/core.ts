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
  | "healingBonus";

export type BaseStatKey = "hp" | "atk" | "def";
export type MotionValueStatKey = "hp" | "atk" | "def" | "em";
export type TalentKey = "normal" | "skill" | "burst";
export type AttackCategory = "normal" | "charged" | "plunge" | "skill" | "burst";
export type CritMode = "average" | "crit" | "non-crit";

export type AmplifyingReaction = "vaporize" | "melt";
export type CatalyzeReaction = "aggravate" | "spread";
export type DirectHitReaction = AmplifyingReaction | CatalyzeReaction;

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
export type Reaction = DirectHitReaction | TransformativeReaction | SpecialReaction;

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
 *   stat("attack-owner", "hp")
 */
export type CharacterSubject = "effect-owner" | "attack-owner" | "recipient";

export type ConstantValue = {
  type: "constant";
  value: number;
};

export type ConstantFactor = {
  type: "constant";
  value: number;
};

export type StatFactor =
  | {
      type: "stat";
      subject: CharacterSubject;
      stat: CharacterStatKey;
    }
  | {
      type: "stat-above-baseline";
      subject: CharacterSubject;
      stat: CharacterStatKey;
      baseline: number;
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

export type MotionValueTable = {
  stat: MotionValueStatKey;
  multipliers: readonly number[];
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
  motionValues: readonly MotionValueTable[];
  formulaModifiers?: AttackFormulaModifiers;
};

// ============================================================================
// 5. Damage instances
// ============================================================================

export type AttackDamageInstance = {
  type: "attack";
  attackId: string;

  /**
   * Reaction applied to an otherwise standard hit.
   *
   * e.g. Vape, Melt, Spread, Aggravate.
   */
  reaction?: DirectHitReaction;
};

export type TransformativeReactionInstance = {
  type: "transformative-reaction";
  reaction: TransformativeReaction;
};

export type IndirectSpecialReactionInstance = {
  type: "indirect-special-reaction";
  reaction: SpecialReaction;
};

export type DamageInstance =
  AttackDamageInstance | TransformativeReactionInstance | IndirectSpecialReactionInstance;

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
export type AttackApplicability = {
  attackIds?: readonly string[];
  elements?: readonly DamageElement[];
  categories?: readonly AttackCategory[];

  formulas?: readonly AttackDamageFormula["type"][];
};

export type Applicability = {
  attack?: AttackApplicability;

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
export type StatContributionTarget = {
  type: "stat";
  stat: CharacterStatComponent;
};

export type ContributionTarget =
  | StatContributionTarget
  | { type: "damage-bonus" }
  | { type: "base-damage-multiplier" }
  | { type: "additive-base-damage" }
  | { type: "reaction-bonus" }
  | { type: "reaction-additive-base-damage" }
  | { type: "transformative-reaction-crit-rate" }
  | { type: "transformative-reaction-crit-damage" }
  | { type: "special-reaction-base-damage-bonus" }
  | { type: "elevation" }
  | { type: "resistance-reduction" }
  | { type: "defense-reduction" }
  | { type: "defense-ignore" };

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
  /**
   * Optional local identifier useful for debugging / breakdown UI.
   */
  id?: string;
  label?: string;
  target: ContributionTarget;
  value: ValueExpression;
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
// 11. Character calculation state
// ============================================================================

export type CharacterStatComponents = Record<CharacterStatComponent, number>;
export type TalentLevels = Record<TalentKey, number>;

/**
 * Materialized calculation state that can be read as a current property
 * of this character by other mechanics.
 *
 * Formula-only or context-dependent modifiers remain contributions until
 * the relevant damage calculation consumes them.
 */
export type CharacterCalculationState = {
  stats: CharacterStatComponents;
  damageBonusesByElement: Partial<Record<DamageElement, number>>;
};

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
export type CharacterEffectState = Record<string, EffectInputState>;

/**
 * Runtime state of one character participating in a calculation.
 */
export type CharacterState = {
  id: string;
  level: number;
  constellation: number;
  talentLevels: TalentLevels;
  calculation: CharacterCalculationState;
  weapon: {
    refinement: number;
  };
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
  attackOwner: CharacterState;
  recipient: CharacterState;
  inputs: InputState;
};

// ============================================================================
// 15. Attack / formula evaluation context
// ============================================================================

export type AttackDamageContext = {
  type: "attack";
  definition: AttackDefinition;
  /**
   * Final element of this particular damage occurrence,
   * after infusion/conversion has been resolved.
   */
  element: DamageElement;
  reaction?: DirectHitReaction;
  inputs: AttackInputState;
};

export type TransformativeReactionDamageContext = {
  type: "transformative-reaction";
  reaction: TransformativeReaction;
};

export type IndirectSpecialReactionDamageContext = {
  type: "indirect-special-reaction";
  reaction: SpecialReaction;
};

export type DamageContext =
  AttackDamageContext | TransformativeReactionDamageContext | IndirectSpecialReactionDamageContext;

export type EvaluationContext = {
  attacker: CharacterState;
  damage: DamageContext;
  enemy: EnemyState;
};

// ============================================================================
// 16. Active effects
// ============================================================================

/**
 * Runtime instance of an EffectDefinition with its selected inputs.
 *
 * Character ownership, when present, is provided by the surrounding
 * scenario context rather than stored on ActiveEffect itself.
 *
 * No start/end timestamps here.
 * A timeline may wrap this in its own interval type later.
 */
export type ActiveEffect = {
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
  motionValueBaseDamage: number;
  baseDamageMultiplier: number;
  additiveBaseDamage: number;
  damageBonus: number;
  critRate: number;
  critDamage: number;
  defenseMultiplier: number;
  resistanceMultiplier: number;
  amplifyingMultiplier: number;
};

export type TransformativeReactionDamageInputs = {
  reaction: TransformativeReaction;
  levelMultiplier: number;
  reactionCoefficient: number;
  emBonus: number;
  reactionBonus: number;
  reactionAdditiveBaseDamage: number;
  critRate: number;
  critDamage: number;
  resistanceMultiplier: number;
};

export type SpecialReactionDamageInputs = {
  reaction: SpecialReaction;
  mode: SpecialReactionMode;

  /**
   * Ability MV x scaling stat for direct reactions,
   * or level-based base for indirect reactions.
   */
  baseDamage: number;
  reactionCoefficient: number;
  reactionBonus: number;
  reactionBaseDamageBonus: number;
  reactionAdditiveBaseDamage: number;
  elevation: number;
  critRate: number;
  critDamage: number;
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
  nonCrit: number;
  crit: number;
  average: number;
  breakdown: readonly DamageBreakdownEntry[];
};

// ============================================================================
// 20. Damage sheet / authored scenario inputs
// ============================================================================

export type EnemyDefinition = {
  level: number;
  resistances: Record<DamageElement, number>;
};

export type DamageRow = {
  damage: DamageInstance;

  /**
   * Transitional/manual state.
   *
   * Eventually the timeline can replace this as the producer of ActiveEffects.
   */
  effects: CharacterEffectState;
};

export type DamageSheet = {
  enemy: EnemyDefinition;
  rows: readonly DamageRow[];
};

// ============================================================================
// 21. Game-data inputs
// ============================================================================

export type ArtifactStats = {
  stats?: Partial<Record<CharacterStatComponent, number>>;
  damageBonus?: Partial<Record<DamageElement, number>>;
};

export type PartyMemberState = {
  character: CharacterState;
  activeEffects: readonly ActiveEffect[];
};

export type ScenarioEffectState = {
  party: readonly PartyMemberState[];
  environmentEffects: readonly ActiveEffect[];
};
