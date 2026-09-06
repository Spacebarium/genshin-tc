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
 * - scenario timeline scheduling
 * - realized effect periods
 * - automatic combat simulation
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
export type WeaponType = "sword" | "claymore" | "polearm" | "bow" | "catalyst";
export type CharacterGroup = "hexerei" | "moonsign";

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

export type ComparisonOperator = "<" | "<=" | "==" | "!=" | ">=" | ">";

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

export type StatExpression = {
  type: "stat";
  subject: CharacterSubject;
  stat: CharacterStatKey;
  nonExtra?: true;
};

export type NumberInputExpression = {
  type: "number-input";
  key: string;
};

export type ToggleInputExpression = {
  type: "toggle-input";
  key: string;
};

export type SelectedInputExpression = {
  type: "selected-input";
  key: string;
};

export type ConstellationExpression = {
  type: "constellation";
  subject: CharacterSubject;
};

export type TalentLevelExpression = {
  type: "talent-level";
  subject: CharacterSubject;
  talent: TalentKey;
};

export type RefinementExpression = {
  type: "refinement";
  subject: CharacterSubject;
};

export type SumExpression = {
  type: "sum";
  values: readonly NumericExpression[];
};

export type ProductExpression = {
  type: "product";
  values: readonly NumericExpression[];
};

export type MinExpression = {
  type: "min";
  values: readonly NumericExpression[];
};

export type MaxExpression = {
  type: "max";
  values: readonly NumericExpression[];
};

export type ComparisonExpression =
  NumericExpression | ToggleInputExpression | SelectedInputExpression | boolean | string;

export type BranchExpression<T> = {
  type: "branch";
  left: ComparisonExpression;
  operator: ComparisonOperator;
  right: ComparisonExpression;
  pass: T;
  fail: T;
};

export interface NumericBranchExpression {
  type: "branch";
  left: ComparisonExpression;
  operator: ComparisonOperator;
  right: ComparisonExpression;
  pass: NumericExpression;
  fail: NumericExpression;
}

export type LookupKeyExpression = NumericExpression | SelectedInputExpression;

export type NumericLookupExpression = {
  type: "lookup";
  key: LookupKeyExpression;
  values: Readonly<Record<string, NumericExpression>>;
  fallback: NumericExpression;
};

export type AtExpression = {
  type: "at";
  values: readonly number[];
  index: NumericExpression;
};

export type NumericExpression =
  | number
  | StatExpression
  | NumberInputExpression
  | ConstellationExpression
  | TalentLevelExpression
  | RefinementExpression
  | SumExpression
  | ProductExpression
  | MinExpression
  | MaxExpression
  | NumericBranchExpression
  | NumericLookupExpression
  | AtExpression;

export interface ElementBranchExpression {
  type: "branch";
  left: ComparisonExpression;
  operator: ComparisonOperator;
  right: ComparisonExpression;
  pass: ElementExpression;
  fail: ElementExpression;
}

export type ElementLookupExpression = {
  type: "lookup";
  key: LookupKeyExpression;
  values: Readonly<Record<string, ElementExpression>>;
  fallback: ElementExpression;
};

export type ElementExpression =
  | DamageElement
  | undefined
  | SelectedInputExpression
  | ElementBranchExpression
  | ElementLookupExpression;

// ============================================================================
// 4. Attack definitions
// ============================================================================

export type BaseDamageScaling = {
  stat: MotionValueStatKey;
  multiplier: NumericExpression;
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
export type AttackDefinition = {
  id: string;
  name: string;
  element: DamageElement;
  category: AttackCategory | null;
  damageFormula: AttackDamageFormula;
  baseDamageScalings: readonly BaseDamageScaling[];
  baseDamageMultiplier?: NumericExpression;
  additiveBaseDamage?: NumericExpression;
  minConstellation?: number;
  hitOffsets?: readonly number[];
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
export type AttackApplicability = {
  attackIds?: readonly string[];
  categories?: readonly AttackCategory[];
  formulas?: readonly AttackDamageFormula["type"][];
};

export type Applicability = {
  elements?: readonly DamageElement[];
  attack?: AttackApplicability;

  /**
   * Useful when applicability is reaction-dependent but the reaction
   * is not itself part of the calculation channel.
   */
  reactions?: readonly Reaction[];
  characterGroups?: readonly CharacterGroup[];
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
  label?: string;

  target: ContributionTarget;
  value: NumericExpression;
  extra?: true;
  appliesTo?: Applicability;
};

// ============================================================================
// 9. Element overrides
// ============================================================================

export type ElementOverride = {
  element: ElementExpression;
  nonOverridable?: true;
  appliesTo?: AttackApplicability;
};

// ============================================================================
// 10. Effects
// ============================================================================

export type EffectRecipient = "owner" | "party" | "party-except-owner" | "onfield";

// this exists because of deployable fields like Bennett Q, Gorou Q, which instead periodically apply effects throughout the field's duration
export type EffectTiming = {
  grantDuration: number;
  applicationInterval?: number;
  applicationOffset?: number;
};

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

export type SelectInputOption = {
  value: string;
  label: string;
};

export type SelectInputDefinition = {
  type: "select";
  key: string;
  label: string;
  options: readonly SelectInputOption[];
  defaultValue?: string;
};

export type EffectInputDefinition =
  ToggleInputDefinition | NumericInputDefinition | SelectInputDefinition;

export type EffectDefinition = {
  id: string;
  name: string;
  recipient: EffectRecipient;
  inputs?: readonly EffectInputDefinition[];
  contributions?: readonly Contribution[];
  elementOverrides?: readonly ElementOverride[];
  duration?: number; // defaulted and editable, until i make a proper effect duration system
  timing?: EffectTiming;
  minConstellation?: number;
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

export type InputValue = boolean | number | string;
export type InputState = Readonly<Record<string, InputValue>>;
export type EffectInputState = InputState;
export type AttackInputState = InputState;

/**
 * Runtime state of one character participating in a calculation.
 */
export type CharacterBuild = {
  id: string;
  weaponType: WeaponType;
  characterGroups: readonly CharacterGroup[];
  level: number;
  constellation: number;
  talentLevels: Record<TalentKey, number>;
  weapon: {
    refinement: number;
  };
  properties: Record<CharacterPropertyKey, number>;
};

export type CharacterState = CharacterBuild & {
  /** Effects whose timing, recipient, and effect-level requirements are already resolved. */
  activeEffects: readonly ResolvedEffect[];
};

export type StatResolver = {
  read(character: CharacterState, stat: CharacterStatKey): number;
  readNonExtra(character: CharacterState, stat: CharacterStatKey): number;
};

export type StatResolutionContext = {
  party: readonly CharacterState[];
};

/**
 * Bindings used while resolving NumericExpressions and ElementExpressions.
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
  inputs: AttackInputState;
};

export type AttackDamageInstance = Attack & {
  type: "attack";
  owner: CharacterState;
  /** Final element after resolving active element overrides. */
  element: DamageElement;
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
 * Provider and timing are intentionally not part of this configured effect.
 */
export type Effect = {
  definition: EffectDefinition;
  inputs: EffectInputState;
};

export type ResolvedEffect = Effect & {
  /** Character who provides the effect for this calculation state. */
  providerId?: string;
};

export type ResolvedContribution = {
  target: ContributionTarget;
  value: number;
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
// 19. Damage result
// ============================================================================

export type DamageResult = {
  nonCritHit: number;
  critHit: number;
  averageHit: number;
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
