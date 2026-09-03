# Weapon Affix Labels (ConfigAffix_*.json)

Reference compiling the passive parameter labels (`LDACNDBDKBA`) for each weapon,
grouped by weapon key. Derived from `.datamine-cache/ConfigAffix_*.json`, linked to
weapons via `WeaponExcelConfigData.skillAffix[0]` → `EquipAffixExcelConfigData.id`
(`openConfig` + refinement `level`).

- Each passive config array's **first object** (`PHNIGFHBFMD`) is the trigger/base definition (no label).
- Remaining objects (`GMOELNAHCOH`) each carry a label (`LDACNDBDKBA`) and a value bind
  (`IJFENBIJGLJ.MLHKFPOMJDJ`): `%n` references the refinement `paramList[n-1]`, or a literal.
- Labels are identical across R1–R5 for a given weapon (only the bound param values change).

## Stats

- weapons with a passive: 236
- weapons without a passive (skillAffix 0): 10
- weapons whose affix id had no openConfig/config link: 0
- weapons with identical labels across refinements: 235
- weapons with differing labels across refinements: 1

## By weapon key

### aTeaspoonOfTranscendence (id 12516)

- affixId: 112516
- openConfig: Weapon_Claymore_CrystallineSword
- labels (in order):
  - `AttackRatio` → %1
  - `ReactionUpRatio` → %2
  - `Duration` → %3

### aThousandBlazingSuns (id 12514)

- affixId: 112514
- openConfig: Weapon_Claymore_RadianceSword
- labels (in order):
  - `CritUpRatio` → %1
  - `AttackUpRatio` → %2
  - `NyxUpRatio` → %3
  - `Duration` → %4
  - `TriggerCD` → %5
  - `DurationAdder` → %6
  - `DurationAdderCD` → %7
  - `MaxExtraDurationCount` → %8

### aThousandFloatingDreams (id 14511)

- affixId: 114511
- openConfig: Weapon_Catalyst_Ayus
- labels (in order):
  - `MasteryRate` → %1
  - `DamageRate` → %2
  - `ElemMastery` → %3

### absolution (id 11515)

- affixId: 111515
- openConfig: Weapon_Sword_Estoc
- labels (in order):
  - `Rate` → %2
  - `Time` → %3

### akuoumaru (id 12416)

- affixId: 112416
- openConfig: Weapon_Claymore_Maria
- labels (in order):
  - `Ratio` → %1
  - `Max_Value` → %2

### alleyHunter (id 15410)

- affixId: 115410
- openConfig: Weapon_Bow_Outlaw
- labels (in order):
  - `Rate` → %1
  - `Timer` → %2

### amenomaKageuchi (id 11414)

- affixId: 111414
- openConfig: Weapon_Sword_Bakufu
- labels (in order):
  - `Dura` → %1
  - `MaxStack` → %2
  - `CDTime` → %3
  - `EnergyPerStack` → %4

### amosBow (id 15502)

- affixId: 115502
- openConfig: Weapon_Bow_RiseDMGWithTime
- labels (in order):
  - `RiseAttackBase` → %1
  - `RiseAttackPerStage` → %2

### angelosHeptades (id 14523)

- affixId: 114523
- openConfig: Weapon_Catalyst_Nicole
- labels (in order):
  - `PerAttack` → %2
  - `BuffTransRatio` → %3
  - `BuffRatioMax` → %4
  - `BuffDura` → %5
  - `Energy` → %6
  - `ReviveCD` → %7
  - `Hexenzirkel_Ratio` → %8

### apprenticesNotes (id 14101)

- no passive (skillAffix 0) or no config link

### aquaSimulacra (id 15508)

- affixId: 115508
- openConfig: Weapon_Bow_Kirin
- labels (in order):
  - `Percentage` → %2
  - `Interval` → %3
  - `Dura` → %4

### aquilaFavonia (id 11501)

- affixId: 111501
- openConfig: Weapon_Sword_Legend_Falcon
- labels (in order):
  - `Atk_Rate` → %1
  - `H_Rate` → %2
  - `D_Rate` → %3
  - `CDTime` → %4

### ashGravenDrinkingHorn (id 14427)

- affixId: 114427
- openConfig: Weapon_Catalyst_ConchSprayer
- labels (in order):
  - `Damage` → %1
  - `CDTime` → %2

### astralVulturesCrimsonPlumage (id 15514)

- affixId: 115514
- openConfig: Weapon_Bow_Qoyllorsnova
- labels (in order):
  - `Ratio` → %1
  - `Dura` → %2
  - `Rate11` → %3
  - `Rate12` → %4
  - `Rate21` → %5
  - `Rate22` → %6

### athameArtis (id 11518)

- affixId: 111518
- openConfig: Weapon_Sword_Motsognir
- labels (in order):
  - `BurstUp_Ratio` → %1
  - `AttackUp_Duration` → %2
  - `AttackUp_Caster_Ratio` → %3
  - `AttackUp_LocalAvatar_Ratio` → %4
  - `AttackUp_Extra` → %5

### azurelight (id 11517)

- affixId: 111517
- openConfig: Weapon_Sword_OuterSword
- labels (in order):
  - `AttackUp` → %1
  - `Dura` → %2
  - `AttackUp2` → %3
  - `CrithurtUp` → %4

### balladOfTheBoundlessBlue (id 14426)

- affixId: 114426
- openConfig: Weapon_Catalyst_DandelionPoem
- labels (in order):
  - `Duration` → %1
  - `Interval` → %2
  - `NormalAttackRatio` → %3
  - `ExtraAttackRatio` → %4

### balladOfTheFjords (id 13424)

- affixId: 113424
- openConfig: Weapon_Pole_Shanty
- labels (in order):
  - `MasteryUp` → %1

### beaconOfTheReedSea (id 12511)

- affixId: 112511
- openConfig: Weapon_Claymore_Deshret
- labels (in order):
  - `AttackRate1` → %1
  - `Timer1` → %2
  - `AttackRate2` → %3
  - `Timer2` → %4
  - `HPRate` → %5

### beginnersProtector (id 13101)

- no passive (skillAffix 0) or no config link

### blackTassel (id 13303)

- affixId: 113303
- openConfig: Weapon_Pole_SlimeKiller
- labels (in order):
  - `Rate` → %1

### blackcliffAgate (id 14408)

- affixId: 114408
- openConfig: Weapon_Catalyst_Blackrock
- labels (in order):
  - `Rate` → %1
  - `Dua` → %2

### blackcliffLongsword (id 11408)

- affixId: 111408
- openConfig: Weapon_Sword_Blackrock
- labels (in order):
  - `Rate` → %1
  - `Dua` → %2

### blackcliffPole (id 13404)

- affixId: 113404
- openConfig: Weapon_Pole_Blackrock
- labels (in order):
  - `Rate` → %1
  - `Dua` → %2

### blackcliffSlasher (id 12408)

- affixId: 112408
- openConfig: Weapon_Claymore_Blackrock
- labels (in order):
  - `Rate` → %1
  - `Dua` → %2

### blackcliffWarbow (id 15408)

- affixId: 115408
- openConfig: Weapon_Bow_Blackrock
- labels (in order):
  - `Rate` → %1
  - `Dua` → %2

### blackmarrowLantern (id 14433)

- affixId: 114433
- openConfig: Weapon_Catalyst_Ilmarinen
- labels (in order):
  - `OverGrowUpRatio` → %1
  - `MoonOverGrowUpRatio` → %2
  - `MoonOverGrowUpRatioExtra` → %3

### bladeOfAtonement (id 12436)

- affixId: 112436
- openConfig: Weapon_Claymore_GlintstoneClaymore
- labels (in order):
  - `Mastery` → %1
  - `Duration1` → %2
  - `ATKRatio` → %3
  - `Duration2` → %4

### bloodsoakedRuins (id 13516)

- affixId: 113516
- openConfig: Weapon_Pole_TummaLyhty
- labels (in order):
  - `Timer1` → %1
  - `ShockRatio` → %2
  - `Timer2` → %3
  - `CritHurt` → %4
  - `Energy` → %5
  - `CDTime` → %6

### bloodtaintedGreatsword (id 12302)

- affixId: 112302
- openConfig: Weapon_Claymore_DamageUpToEnemy
- labels (in order):
  - `Rate` → %1

### calamityOfEshu (id 11432)

- affixId: 111432
- openConfig: Weapon_Sword_SacrificialNgombe
- labels (in order):
  - `Rate` → %1
  - `Crit` → %2

### calamityQueller (id 13507)

- affixId: 113507
- openConfig: Weapon_Pole_Santika
- labels (in order):
  - `BaseBuff` → %1
  - `Interval` → %2
  - `AttackRatio` → %3
  - `Dura` → %5

### cashflowSupervision (id 14513)

- affixId: 114513
- openConfig: Weapon_Catalyst_Wheatley
- labels (in order):
  - `Duration` → %1
  - `Interval` → %2
  - `NormalAttackRatio` → %3
  - `ExtraAttackRatio` → %4
  - `AttackSpeedUp` → %5
  - `StarRate` → %6

### chainBreaker (id 15431)

- affixId: 115431
- openConfig: Weapon_Bow_Isikhulu
- labels (in order):
  - `AtkUpRatio` → %1
  - `ElemMasteryUp` → %2

### cinnabarSpindle (id 11415)

- affixId: 111415
- openConfig: Weapon_Sword_Opus
- labels (in order):
  - `DefToArtRatio` → %1
  - `MaxExtraDamage` → %2
  - `CDTime` → %3
  - `Dura` → %4

### clashOfKings (id 14435)

- affixId: 114435
- openConfig: Weapon_Catalyst_SandMemoria
- labels (in order):
  - `ATKRatio` → %1
  - `Mastery` → %2
  - `Duration` → %3
  - `TriggerCD` → %4
  - `DurationAdder` → %5

### cloudforged (id 15426)

- affixId: 115426
- openConfig: Weapon_Bow_Ultimatum
- labels (in order):
  - `Rate` → %1
  - `Time` → %2

### compoundBow (id 15407)

- affixId: 115407
- openConfig: Weapon_Bow_AttackGainAKTSPDBuff
- labels (in order):
  - `AttackRatio` → %1
  - `OverallSpeedRatio` → %2
  - `CDTime` → %3

### coolSteel (id 11301)

- affixId: 111301
- openConfig: Weapon_Sword_DamageUpToEnemy
- labels (in order):
  - `Rate` → %1

### covenantOfFrostAndSnow (id 15436)

- affixId: 115436
- openConfig: Weapon_Bow_GlintstoneBow
- labels (in order):
  - `Mastery_Up` → %1
  - `Time` → %2

### cranesEchoingCall (id 14515)

- affixId: 114515
- openConfig: Weapon_Catalyst_MountainGale
- labels (in order):
  - `Energy` → %1
  - `CDTime` → %2
  - `DamageUp` → %3
  - `Dura` → %4

### crescentPike (id 13403)

- affixId: 113403
- openConfig: Weapon_Pole_NormalAttackExtraDamageWhenGetEnergyBall
- labels (in order):
  - `Rate` → %1

### crimsonMoonsSemblance (id 13512)

- affixId: 113512
- openConfig: Weapon_Pole_BloodMoon
- labels (in order):
  - `Debts` → %1
  - `CD_Time` → %2
  - `DamageUp1` → %3
  - `DebtsCompare` → %4
  - `DamageUp2` → %3
  - `DamageUp2` → %5

### darkIronSword (id 11304)

- affixId: 111304
- openConfig: Weapon_Sword_AttacktUpAfterReaction
- labels (in order):
  - `Rate` → %1
  - `BuffTime` → %2

### dawningFrost (id 14434)

- affixId: 114434
- openConfig: Weapon_Catalyst_Ziedas
- labels (in order):
  - `Mastery1` → %1
  - `Dura1` → %2
  - `Mastery2` → %3
  - `Dura2` → %4

### deathmatch (id 13405)

- affixId: 113405
- openConfig: Weapon_Pole_Dual
- labels (in order):
  - `Count` → %1
  - `Rate` → %2
  - `Atk` → %3
  - `Def` → %4

### debateClub (id 12305)

- affixId: 112305
- openConfig: Weapon_Claymore_NormalAttackExtraDamageAfterSkill
- labels (in order):
  - `Rate` → %1
  - `Time` → %2
  - `CDTime` → %3

### dialoguesOfTheDesertSages (id 13426)

- affixId: 113426
- openConfig: Weapon_Pole_Caduceus
- labels (in order):
  - `Energy` → %1
  - `CDTime` → %2

### disasterAndRemorse (id 13517)

- affixId: 113517
- openConfig: Weapon_Pole_Carbine
- labels (in order):
  - `HandlerDuration` → %1
  - `BuffDuration_Start` → %2
  - `NormalExtraRatio` → %3
  - `ArtBurstRatio` → %4
  - `BuffDuration_Base` → %5
  - `HexenzirkelExtraRatio` → %6
  - `HandlerCD` → %7

### dodocoTales (id 14413)

- affixId: 114413
- openConfig: Weapon_Catalyst_NormalAttackAndExtraAttack
- labels (in order):
  - `Rate_1` → %1
  - `Duration_1` → %2
  - `Rate_2` → %3
  - `Duration_2` → %4

### dragonsBane (id 13401)

- affixId: 113401
- openConfig: Weapon_Pole_DamageUpToWaterEnemy
- labels (in order):
  - `Rate` → %1

### dragonspineSpear (id 13409)

- affixId: 113409
- openConfig: Weapon_Pole_Dragonfell
- labels (in order):
  - `ChanceProb` → %1
  - `Rate` → %2
  - `RateToIce` → %3
  - `CDTime` → %4
  - `Rate` → %2
  - `RateToIce` → %3

### dullBlade (id 11101)

- no passive (skillAffix 0) or no config link

### earthShaker (id 12431)

- affixId: 112431
- openConfig: Weapon_Claymore_Isikhulu
- labels (in order):
  - `DmgUpRatio` → %1
  - `Duration` → %2

### echoesOfTheHeart (id 14436)

- affixId: 114436
- openConfig: Weapon_Catalyst_GlintstoneCatalyst
- labels (in order):
  - `Mastery` → %1
  - `StarRatio` → %2
  - `Duration1` → %3
  - `Duration2` → %4

### elegyForTheEnd (id 15503)

- affixId: 115503
- openConfig: Weapon_Bow_Widsith
- labels (in order):
  - `TriggerCD` → %2
  - `Dura` → %3
  - `BowBuff` → %4
  - `CommonBuff` → %5
  - `CDTime` → %6

### emberwell (id 11436)

- affixId: 111436
- openConfig: Weapon_Sword_GlintstoneSword
- labels (in order):
  - `ATKRatio` → %1
  - `Duration1` → %2
  - `StarRatio` → %3
  - `Duration2` → %4

### emeraldOrb (id 14304)

- affixId: 114304
- openConfig: Weapon_Catalyst_AttacktUpAfterReaction
- labels (in order):
  - `Rate` → %1

### endOfTheLine (id 15418)

- affixId: 115418
- openConfig: Weapon_Bow_Fin
- labels (in order):
  - `Rate` → %1
  - `Time` → %2
  - `Cishu` → %3
  - `Attack_CDTime` → %4
  - `WeaponSkill_CD` → %5

### engulfingLightning (id 13509)

- affixId: 113509
- openConfig: Weapon_Pole_Narukami
- labels (in order):
  - `ChargetoAtk_Factor` → %1
  - `MaxAttackRatio` → %2
  - `ChargeEfficiency` → %3
  - `Dura` → %4

### etherlightSpindlelute (id 14432)

- affixId: 114432
- openConfig: Weapon_Catalyst_SeeliesLute
- labels (in order):
  - `Mastery` → %1
  - `Duration` → %2

### everlastingMoonglow (id 14506)

- affixId: 114506
- openConfig: Weapon_Catalyst_Kaleido
- labels (in order):
  - `HptoExtraDamage_Factor` → %2
  - `Dura` → %3
  - `Energy` → %4
  - `CDTime` → %5

### exaiphanesBlade (id 11521)

- affixId: 111521
- openConfig: Weapon_Sword_WeaponQuestSnezhnaya
- labels (in order):
  - `CritHurtDeltaPerElement` → %3
  - `AttackUpRatio` → %1
  - `Duration` → %2
  - `Energy` → %4
  - `TriggerCD` → %5

### eyeOfPerception (id 14409)

- affixId: 114409
- openConfig: Weapon_Catalyst_BouncingBall
- labels (in order):
  - `Chance` → %1
  - `Times` → %2
  - `Rate` → %3
  - `Rate` → %3
  - `CDTime` → %4

### fadingTwilight (id 15411)

- affixId: 115411
- openConfig: Weapon_Bow_FallenSun
- labels (in order):
  - `Dura` → %1
  - `Buff1` → %2
  - `Buff2` → %3
  - `Buff3` → %4

### fangOfTheMountainKing (id 12513)

- affixId: 112513
- openConfig: Weapon_Claymore_EmeraldSword
- labels (in order):
  - `UpCD` → %1
  - `ReactionCD` → %2
  - `Ratio` → %3
  - `Dura` → %4
  - `MaxStack` → %5

### favoniusCodex (id 14401)

- affixId: 114401
- openConfig: Weapon_Catalyst_GenerateBallWhenCritic
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### favoniusGreatsword (id 12401)

- affixId: 112401
- openConfig: Weapon_Claymore_GenerateBallWhenCritic
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### favoniusLance (id 13407)

- affixId: 113407
- openConfig: Weapon_Pole_GenerateBallWhenCritic
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### favoniusSword (id 11401)

- affixId: 111401
- openConfig: Weapon_Sword_GenerateBallWhenCritic
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### favoniusWarbow (id 15401)

- affixId: 115401
- openConfig: Weapon_Bow_GenerateBallWhenCritic
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### ferrousShadow (id 12301)

- affixId: 112301
- openConfig: Weapon_Claymore_LowHPAddExtraAttackEndura
- labels (in order):
  - `HPRate` → %1
  - `Rate` → %2

### festeringDesire (id 11413)

- affixId: 111413
- openConfig: Weapon_Sword_Magnum
- labels (in order):
  - `Damage_Rate` → %1
  - `Crit_Rate` → %2

### filletBlade (id 11305)

- affixId: 111305
- openConfig: Weapon_Sword_ExtraDamageWhenCDReady
- labels (in order):
  - `C_Rate` → %1
  - `D_Rate` → %2
  - `CDTime` → %3

### finaleOfTheDeep (id 11425)

- affixId: 111425
- openConfig: Weapon_Sword_Vorpal
- labels (in order):
  - `Rate1` → %1
  - `Dura1` → %2
  - `Debts` → %3
  - `Ratio2` → %4
  - `MaxAttack` → %5
  - `Dura2` → %6
  - `CD_Time` → %7

### flameForgedInsight (id 12432)

- affixId: 112432
- openConfig: Weapon_Claymore_Polilith
- labels (in order):
  - `Energy` → %1
  - `Mastery` → %2
  - `Dura` → %3
  - `CD_Timer` → %4

### fleuveCendreFerryman (id 11426)

- affixId: 111426
- openConfig: Weapon_Sword_Machination
- labels (in order):
  - `Crit` → %1
  - `Charge` → %2
  - `Time` → %3

### flowerWreathedFeathers (id 15430)

- affixId: 115430
- openConfig: Weapon_Bow_Umpakati
- labels (in order):
  - `Rate` → %1
  - `Interval` → %2
  - `DamageUp` → %3
  - `MaxLevel` → %4
  - `DownInterval` → %5

### flowingPurity (id 14425)

- affixId: 114425
- openConfig: Weapon_Catalyst_Vorpal
- labels (in order):
  - `Rate1` → %1
  - `Dura1` → %2
  - `Debts` → %3
  - `Ratio2` → %4
  - `MaxAttack` → %5
  - `Dura2` → %6
  - `CD_Time` → %7

### fluteOfEzpitzal (id 11431)

- affixId: 111431
- openConfig: Weapon_Sword_Isikhulu
- labels (in order):
  - `DefenceRatio` → %1
  - `Duration` → %2

### footprintOfTheRainbow (id 13431)

- affixId: 113431
- openConfig: Weapon_Pole_Isikhulu
- labels (in order):
  - `DefenceRatio` → %1
  - `Duration` → %2

### forestRegalia (id 12417)

- affixId: 112417
- openConfig: Weapon_Claymore_Arakalari
- labels (in order):
  - `MasteryDelta` → %1
  - `BuffTime` → %2
  - `ColdDown` → %3
  - `TriggerDuration` → %4

### forgedByTheGoldenMelody (id 12435)

- affixId: 112435
- openConfig: Weapon_Claymore_EscapeWheel
- labels (in order):
  - `ATKRatio` → %1
  - `Mastery` → %2
  - `StarRatio` → %3
  - `BuffDuration` → %4
  - `CycleInterval` → %4
  - `SealDuration` → %5
  - `SealCD` → %6

### fracturedHalo (id 13515)

- affixId: 113515
- openConfig: Weapon_Pole_Perdix
- labels (in order):
  - `AttackUpRatio` → %1
  - `AttackUpDuration` → %2
  - `MoonShockDamageUpR` → %3
  - `MoonShockUpDuration` → %4

### freedomSworn (id 11503)

- affixId: 111503
- openConfig: Weapon_Sword_Widsith
- labels (in order):
  - `TriggerCD` → %2
  - `Dura` → %3
  - `SwordBuff` → %4
  - `CommonBuff` → %5
  - `CDTime` → %6

### frostbearer (id 14412)

- affixId: 114412
- openConfig: Weapon_Catalyst_Dragonfell
- labels (in order):
  - `ChanceProb` → %1
  - `Rate` → %2
  - `Rate` → %2
  - `RateToIce` → %3
  - `RateToIce` → %3
  - `CDTime` → %4

### frostbreath (id 13435)

- affixId: 113435
- openConfig: Weapon_Pole_FaesCrystalle
- labels (in order):
  - `ATKRatio` → %1
  - `Duration` → %2
  - `Energy` → %3
  - `CDTime` → %4

### fruitOfFulfillment (id 14417)

- affixId: 114417
- openConfig: Weapon_Catalyst_Arakalari
- labels (in order):
  - `Attack_Ratio_Per_Stack` → %1
  - `Mastery_Up_Per_Stack` → %2
  - `TriggerCD` → %3
  - `StackReduceTime` → %4

### fruitfulHook (id 12430)

- affixId: 112430
- openConfig: Weapon_Claymore_Umpakati
- labels (in order):
  - `Crit` → %1
  - `Rate` → %2
  - `Dura` → %3

### gestOfTheMightyWolf (id 12515)

- affixId: 112515
- openConfig: Weapon_Claymore_EnsisAquilonis
- labels (in order):
  - `Speed` → %1
  - `DamageRatio` → %2
  - `CritHurt` → %3
  - `Dura` → %4
  - `MaxStack` → %5
  - `Trigger_CD` → %6

### goldenFrostboundOath (id 15516)

- affixId: 115516
- openConfig: Weapon_Bow_Alkonost
- labels (in order):
  - `BuffDuration` → %1
  - `RockDamageUp` → %2
  - `MoonCrystallizeDamageUp` → %3
  - `TeammateDamageUpRatio` → %4

### hakushinRing (id 14414)

- affixId: 114414
- openConfig: Weapon_Catalyst_Bakufu
- labels (in order):
  - `Rate` → %1
  - `BuffTime` → %2
  - `CDTime` → %3

### halberd (id 13302)

- affixId: 113302
- openConfig: Weapon_Pole_ExtraDamageWhenCDReady
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### hamayumi (id 15414)

- affixId: 115414
- openConfig: Weapon_Bow_Bakufu
- labels (in order):
  - `NormalUp` → %1
  - `ExtraUp` → %2
  - `Rate` → %3

### haranGeppakuFutsu (id 11510)

- affixId: 111510
- openConfig: Weapon_Sword_Amenoma
- labels (in order):
  - `BaseBuff` → %1
  - `MaxLevel` → %2
  - `CDTime` → %3
  - `Buff_PerLevel` → %4
  - `Dura` → %5

### harbingerOfDawn (id 11302)

- affixId: 111302
- openConfig: Weapon_Sword_FullHPCriticUp
- labels (in order):
  - `Rate` → %1

### hereticsMoltenBlade (id 11435)

- affixId: 111435
- openConfig: Weapon_Sword_SerpentTooth
- labels (in order):
  - `Duration` → %1
  - `TriggerCD` → %2
  - `MinAttackRatio` → %3
  - `MaxAttackRatio` → %4
  - `SpeedForMax` → %5

### huntersBow (id 15101)

- no passive (skillAffix 0) or no config link

### huntersPath (id 15511)

- affixId: 115511
- openConfig: Weapon_Bow_Ayus
- labels (in order):
  - `BaseBuff` → %1
  - `Ratio` → %2
  - `MaxCount` → %3
  - `Dura` → %4
  - `CDTime` → %5

### ibisPiercer (id 15419)

- affixId: 115419
- openConfig: Weapon_Bow_Ibis
- labels (in order):
  - `Mastery` → %1
  - `Dura` → %2
  - `MaxStack` → %3
  - `TriggerCD` → %4

### ironPoint (id 13201)

- no passive (skillAffix 0) or no config link

### ironSting (id 11407)

- affixId: 111407
- openConfig: Weapon_Sword_AttackGainFullDamgeUpBuff
- labels (in order):
  - `Rate` → %1
  - `Inter_CD` → %2
  - `Time` → %3

### jadeVista (id 15435)

- affixId: 115435
- openConfig: Weapon_Bow_ShatteredMirror
- labels (in order):
  - `AttackRatio` → %1
  - `MasteryUp` → %2

### jadefallsSplendor (id 14505)

- affixId: 114505
- openConfig: Weapon_Catalyst_Morax
- labels (in order):
  - `HPConvertRatio` → %1
  - `MaxBuff` → %2
  - `Dura` → %3
  - `Interval` → %4
  - `Energy` → %5

### kagotsurubeIsshin (id 11416)

- affixId: 111416
- openConfig: Weapon_Sword_Youtou
- labels (in order):
  - `D_Rate` → %1
  - `Attack_Ratio` → %2
  - `Dura` → %3
  - `CDTime` → %4

### kagurasVerity (id 14509)

- affixId: 114509
- openConfig: Weapon_Catalyst_Narukami
- labels (in order):
  - `DamageRatio` → %1
  - `Dura` → %2
  - `Rate` → %3
  - `StarRate` → %4

### katsuragikiriNagamasa (id 12414)

- affixId: 112414
- openConfig: Weapon_Claymore_Bakufu
- labels (in order):
  - `Rate` → %1
  - `EnergyCost` → %2
  - `EnergyPerTime` → %3
  - `Dura` → %4
  - `CDTime` → %5

### keyOfKhajNisut (id 11511)

- affixId: 111511
- openConfig: Weapon_Sword_Deshret
- labels (in order):
  - `MaxHPTransformRatio` → %2
  - `Duration` → %3
  - `ReTriggerCD` → %4
  - `MaxHPTransformRatioForTeam` → %5
  - `DurationForTeam` → %6

### kingsSquire (id 15417)

- affixId: 115417
- openConfig: Weapon_Bow_Arakalari
- labels (in order):
  - `MasteryDelta` → %1
  - `Buff_Time` → %2
  - `Damage_Rate` → %3
  - `BuffColdDown` → %4

### kitainCrossSpear (id 13414)

- affixId: 113414
- openConfig: Weapon_Pole_Bakufu
- labels (in order):
  - `Rate` → %1
  - `EnergyCost` → %2
  - `EnergyPerTime` → %3
  - `Dura` → %4
  - `CDTime` → %5

### lightOfFoliarIncision (id 11512)

- affixId: 111512
- openConfig: Weapon_Sword_Ayus
- labels (in order):
  - `Ratio` → %2
  - `MaxCount` → %3
  - `Dura` → %4
  - `CDTime` → %5

### lightbearingMoonshard (id 11519)

- affixId: 111519
- openConfig: Weapon_Sword_SilverwareSaw
- labels (in order):
  - `MoonCrystallizeUpRatio` → %1
  - `Duration` → %2

### lionsRoar (id 11405)

- affixId: 111405
- openConfig: Weapon_Sword_DamageUpToWindEnemy
- labels (in order):
  - `Rate` → %1

### lithicBlade (id 12410)

- affixId: 112410
- openConfig: Weapon_Claymore_Liyue
- labels (in order):
  - `Rate` → %1
  - `Crit` → %2

### lithicSpear (id 13406)

- affixId: 113406
- openConfig: Weapon_Pole_Liyue
- labels (in order):
  - `Rate` → %1
  - `Crit` → %2

### lostPrayerToTheSacredWinds (id 14502)

- affixId: 114502
- openConfig: Weapon_Catalyst_Legend_Fourwinds
- labels (in order):
  - `Speed` → %1
  - `Rate` → %2

### lumidouceElegy (id 13513)

- affixId: 113513
- openConfig: Weapon_Pole_Muguet
- labels (in order):
  - `DamageUp` → %2
  - `Dura` → %3
  - `Energy` → %4
  - `ChargeInterval` → %5

### luxuriousSeaLord (id 12412)

- affixId: 112412
- openConfig: Weapon_Claymore_MillenniaTuna
- labels (in order):
  - `Rate` → %1
  - `Chance` → %2
  - `AOE_Rate` → %3
  - `CDTime` → %4

### magicGuide (id 14301)

- affixId: 114301
- openConfig: Weapon_Catalyst_DamageUpToEnemy
- labels (in order):
  - `Rate` → %1

### mailedFlower (id 12418)

- affixId: 112418
- openConfig: Weapon_Claymore_Fleurfair
- labels (in order):
  - `Dura` → %1
  - `AttackRate` → %2
  - `ElemMastery` → %3

### makhairaAquamarine (id 12415)

- affixId: 112415
- openConfig: Weapon_Claymore_Pleroma
- labels (in order):
  - `Tick` → %1
  - `MasteryTransformRatio` → %2
  - `Duration` → %3
  - `TeamInheritRatio` → %4

### mappaMare (id 14407)

- affixId: 114407
- openConfig: Weapon_Catalyst_ElementUpAfterReaction
- labels (in order):
  - `Rate` → %1

### masterKey (id 12433)

- affixId: 112433
- openConfig: Weapon_Claymore_Ilmarinen
- labels (in order):
  - `Mastery` → %1
  - `Duration` → %2
  - `MasteryExtra` → %3

### memoryOfDust (id 14504)

- affixId: 114504
- openConfig: Weapon_Catalyst_Kunwu_DamageUpWithShield
- labels (in order):
  - `Shield_Up` → %1
  - `Dmg_Rate` → %2
  - `Timer` → %3

### messenger (id 15305)

- affixId: 115305
- openConfig: Weapon_Bow_HeavyCritical
- labels (in order):
  - `bonusCriticalDamage` → %1

### missiveWindspear (id 13419)

- affixId: 113419
- openConfig: Weapon_Pole_Windvane
- labels (in order):
  - `AttackRate` → %1
  - `ElemMastery` → %2
  - `Dura` → %3

### mistsplitterReforged (id 11509)

- affixId: 111509
- openConfig: Weapon_Sword_Narukami
- labels (in order):
  - `BaseBuff` → %1
  - `Rate1` → %2
  - `Rate2` → %3
  - `Rate3` → %4
  - `Dura2` → %5
  - `Dura3` → %6

### mitternachtsWaltz (id 15412)

- affixId: 115412
- openConfig: Weapon_Bow_NormalAttackAndElementalArt
- labels (in order):
  - `Rate_1` → %1
  - `Duration_1` → %2
  - `Rate_2` → %3
  - `Duration_2` → %4

### moonpiercer (id 13417)

- affixId: 113417
- openConfig: Weapon_Pole_Arakalari
- labels (in order):
  - `Rate` → %1
  - `BuffTime` → %2
  - `ColdDown` → %3
  - `TriggerDuration` → %4

### moonweaversDawn (id 11434)

- affixId: 111434
- openConfig: Weapon_Sword_Miekka
- labels (in order):
  - `Rate` → %1
  - `Rate1` → %2
  - `Rate2` → %3

### mountainBracingBolt (id 13430)

- affixId: 113430
- openConfig: Weapon_Pole_Umpakati
- labels (in order):
  - `Rate` → %1
  - `DamageUp1` → %2
  - `DamageUp2` → %3
  - `Dura` → %4

### mouunsMoon (id 15416)

- affixId: 115416
- openConfig: Weapon_Bow_Maria
- labels (in order):
  - `Ratio` → %1
  - `Max_Value` → %2

### nightweaversLookingGlass (id 14520)

- affixId: 114520
- openConfig: Weapon_Catalyst_MenulisRing
- labels (in order):
  - `Rate1` → %1
  - `Dura1` → %2
  - `Rate2` → %3
  - `Dura2` → %4
  - `Grow` → %5
  - `Grow2` → %6
  - `MoonGrow` → %7

### nocturnesCurtainCall (id 14522)

- affixId: 114522
- openConfig: Weapon_Catalyst_Brisingamen
- labels (in order):
  - `Extra_HpRatio` → %1
  - `CriticalHurtRatio` → %2
  - `Buff_Duration` → %3
  - `Energy_Value` → %4
  - `CD_Timer` → %5

### oathswornEye (id 14415)

- affixId: 114415
- openConfig: Weapon_Catalyst_Jyanome
- labels (in order):
  - `ChargeEfficiency` → %1
  - `Dura` → %2

### oldMercsPal (id 12201)

- no passive (skillAffix 0) or no config link

### otherworldlyStory (id 14303)

- affixId: 114303
- openConfig: Weapon_Catalyst_OnGainEnergyHealHP
- labels (in order):
  - `HealHP` → %1
  - `CDTime` → %2

### peakPatrolSong (id 11516)

- affixId: 111516
- openConfig: Weapon_Sword_XochitlsTube
- labels (in order):
  - `DefenceUp` → %1
  - `Dura` → %2
  - `CDTime` → %3
  - `SelfElementUp` → %4
  - `DefenceRatio3` → %6
  - `BuffDura` → %7
  - `MaxDefence` → %8

### pocketGrimoire (id 14201)

- no passive (skillAffix 0) or no config link

### polarStar (id 15507)

- affixId: 115507
- openConfig: Weapon_Bow_Worldbane
- labels (in order):
  - `Passive_Rate` → %1
  - `Time` → %2
  - `Rate1` → %3
  - `Rate2` → %4
  - `Rate3` → %5
  - `Rate4` → %6

### portablePowerSaw (id 12427)

- affixId: 112427
- openConfig: Weapon_Claymore_Mechanic
- labels (in order):
  - `MarkDuration` → %1
  - `BuffDuration` → %2
  - `BuffCD` → %3
  - `EnergyCharge` → %4
  - `MasteryUp` → %5

### predator (id 15415)

- affixId: 115415
- openConfig: Weapon_Bow_Predator
- labels (in order):
  - `DamageUp` → %1
  - `Dura` → %2
  - `Atk` → %3

### primordialJadeCutter (id 11505)

- affixId: 111505
- openConfig: Weapon_Sword_Morax_HpToAtk
- labels (in order):
  - `Hp_Rate` → %1
  - `HptoAtk_Factor` → %2

### primordialJadeWingedSpear (id 13505)

- affixId: 113505
- openConfig: Weapon_Pole_AttackUpAndSkillDamageUp
- labels (in order):
  - `Rate` → %1
  - `Rate2` → %2

### prospectorsDrill (id 13427)

- affixId: 113427
- openConfig: Weapon_Pole_Mechanic
- labels (in order):
  - `MarkDuration` → %1
  - `BuffDuration` → %2
  - `BuffCD` → %3
  - `AttackUp` → %4
  - `ElementalUp` → %5

### prospectorsShovel (id 13433)

- affixId: 113433
- openConfig: Weapon_Pole_Ilmarinen
- labels (in order):
  - `ShockUpRatio` → %1
  - `MoonShockUPRatio` → %2
  - `MoonShockUPRatioExtra` → %3

### prototypeAmber (id 14406)

- affixId: 114406
- openConfig: Weapon_Catalyst_TeamHealAfterElementalBurst
- labels (in order):
  - `Time` → %1
  - `Interval` → %2
  - `Energy` → %3
  - `HealRatio` → %4

### prototypeArchaic (id 12406)

- affixId: 112406
- openConfig: Weapon_Claymore_AOEDamage
- labels (in order):
  - `C_Rate` → %1
  - `D_Rate` → %2

### prototypeCrescent (id 15406)

- affixId: 115406
- openConfig: Weapon_Bow_AttackGainSPDAKTBuff
- labels (in order):
  - `MoveSpeedRatio` → %1
  - `AttackRatio` → %2
  - `Time` → %3

### prototypeRancour (id 11406)

- affixId: 111406
- openConfig: Weapon_Sword_AttackGainAKTDEFBuff
- labels (in order):
  - `Rate` → %1

### prototypeStarglitter (id 13402)

- affixId: 113402
- openConfig: Weapon_Pole_NormalAttackAndExtraAttackUpAfterSkill
- labels (in order):
  - `Rate` → %1

### rainbowSerpentsRainBow (id 15434)

- affixId: 115434
- openConfig: Weapon_Bow_ElegguaBow
- labels (in order):
  - `Dura` → %1
  - `Rate` → %2

### rainslasher (id 12405)

- affixId: 112405
- openConfig: Weapon_Claymore_DamageUpToElectricEnemy
- labels (in order):
  - `Rate` → %1

### rangeGauge (id 15427)

- affixId: 115427
- openConfig: Weapon_Bow_Mechanic
- labels (in order):
  - `MarkDuration` → %1
  - `BuffDuration` → %2
  - `BuffCD` → %3
  - `AttackUp` → %4
  - `ElementalUp` → %5

### ravenBow (id 15301)

- affixId: 115301
- openConfig: Weapon_Bow_DamageUpToEnemy
- labels (in order):
  - `Rate` → %1

### recurveBow (id 15303)

- affixId: 115303
- openConfig: Weapon_Bow_HealAmountHPonEnemyKilled
- labels (in order):
  - `HealAmount` → %1

### redhornStonethresher (id 12510)

- affixId: 112510
- openConfig: Weapon_Claymore_Itadorimaru
- labels (in order):
  - `DefToExtraRatio` → %2
  - `MaxExtraDamage` → %3

### reliquaryOfTruth (id 14521)

- affixId: 114521
- openConfig: Weapon_Catalyst_Sistrum
- labels (in order):
  - `MasteryUp` → %1
  - `CritDamageUp` → %2
  - `MasteryUpDuration` → %3
  - `CritDamageUpDuration` → %4
  - `ExtraUpRate` → %5

### rightfulReward (id 13425)

- affixId: 113425
- openConfig: Weapon_Pole_Vorpal
- labels (in order):
  - `Rate` → %1
  - `Time` → %2

### ringOfYaxche (id 14431)

- affixId: 114431
- openConfig: Weapon_Catalyst_Isikhulu
- labels (in order):
  - `HP2DmgUpRatio` → %1
  - `Catalyst_Isikhulu_MaxDmgUp` → %2
  - `Duration` → %3

### royalBow (id 15404)

- affixId: 115404
- openConfig: Weapon_Bow_CritUpWhenHitNoCrit
- labels (in order):
  - `Rate` → %1

### royalGreatsword (id 12404)

- affixId: 112404
- openConfig: Weapon_Claymore_CritUpWhenHitNoCrit
- labels: (none)

### royalGrimoire (id 14404)

- affixId: 114404
- openConfig: Weapon_Catalyst_CritUpWhenHitNoCrit
- labels (in order):
  - `Rate` → %1

### royalLongsword (id 11404)

- affixId: 111404
- openConfig: Weapon_Sword_CritUpWhenHitNoCrit
- labels (in order):
  - `Rate` → %1

### royalSpear (id 13408)

- affixId: 113408
- openConfig: Weapon_Pole_CritUpWhenHitNoCrit
- labels (in order):
  - `Rate` → %1

### rust (id 15405)

- affixId: 115405
- openConfig: Weapon_Bow_RiseNormalFallExtra
- labels (in order):
  - `RiseNormalAttack` → %1
  - `FallExtraAttack` → %2

### sacrificersStaff (id 13434)

- affixId: 113434
- openConfig: Weapon_Pole_Krivule
- labels (in order):
  - `Dura` → %1
  - `Attack` → %2
  - `Charge` → %3
  - `Stack` → %4

### sacrificialBow (id 15403)

- affixId: 115403
- openConfig: Weapon_Bow_ResetCDWhenSkillHit
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### sacrificialFragments (id 14403)

- affixId: 114403
- openConfig: Weapon_Catalyst_ResetCDWhenSkillHit
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### sacrificialGreatsword (id 12403)

- affixId: 112403
- openConfig: Weapon_Claymore_ResetCDWhenSkillHit
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### sacrificialJade (id 14424)

- affixId: 114424
- openConfig: Weapon_Catalyst_Yue
- labels (in order):
  - `OnStageTimer` → %1
  - `OffStageTimer` → %2
  - `MAXHPRatio` → %3
  - `MasteryUp` → %4

### sacrificialSword (id 11403)

- affixId: 111403
- openConfig: Weapon_Sword_ResetCDWhenSkillHit
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2

### sapwoodBlade (id 11417)

- affixId: 111417
- openConfig: Weapon_Sword_Arakalari
- labels (in order):
  - `MasteryDelta` → %1
  - `BuffTime` → %2
  - `ColdDown` → %3
  - `TriggerDuration` → %4

### scionOfTheBlazingSun (id 15424)

- affixId: 115424
- openConfig: Weapon_Bow_Gurabad
- labels (in order):
  - `CDTime` → %1
  - `AtkRate` → %2
  - `DebuffDuration` → %3
  - `DamageUpRatio` → %4

### seasonedHuntersBow (id 15201)

- no passive (skillAffix 0) or no config link

### sequenceOfSolitude (id 15432)

- affixId: 115432
- openConfig: Weapon_Bow_Stinger
- labels (in order):
  - `Damage` → %1
  - `CDTime` → %2

### serenitysCall (id 11433)

- affixId: 111433
- openConfig: Weapon_Sword_Ilmarinen
- labels (in order):
  - `HPUp` → %1
  - `Duration` → %2
  - `HPUpExtra` → %3

### serpentSpine (id 12409)

- affixId: 112409
- openConfig: Weapon_Claymore_Berserker
- labels (in order):
  - `Interval` → %1
  - `Rate` → %2
  - `HurtRate` → %3

### sharpshootersOath (id 15302)

- affixId: 115302
- openConfig: Weapon_Bow_DamageUpHitHeadBox
- labels (in order):
  - `Rate` → %1

### silverSword (id 11201)

- no passive (skillAffix 0) or no config link

### silvershowerHeartstrings (id 15513)

- affixId: 115513
- openConfig: Weapon_Bow_Arcdange
- labels (in order):
  - `HPUpRatio1` → %1
  - `HPUpRatio2` → %2
  - `HPUpRatio3` → %3
  - `BuffDurationBase1` → %4
  - `BuffDurationBase2` → %5
  - `BuffDurationBase3` → %6
  - `BuffDurationExtra` → %8
  - `Damage_Up_Ratio` → %7

### skyriderGreatsword (id 12306)

- affixId: 112306
- openConfig: Weapon_Claymore_AttackUpBuff
- labels (in order):
  - `Rate` → %1

### skyriderSword (id 11306)

- affixId: 111306
- openConfig: Weapon_Sword_MoveSpeedAfterULT
- labels (in order):
  - `Rate` → %1
  - `BuffTime` → %2

### skywardAtlas (id 14501)

- affixId: 114501
- openConfig: Weapon_Catalyst_Legend_Dvalin
- labels (in order):
  - `Rate` → %1
  - `Chance` → %2
  - `Rate` → %3
  - `Rate_2` → %3
  - `CDTime` → %4

### skywardBlade (id 11502)

- affixId: 111502
- openConfig: Weapon_Sword_Legend_Dvalin
- labels (in order):
  - `Crit` → %1
  - `Speed` → %2
  - `AtkSpeed` → %3
  - `ExtraDamge` → %4
  - `Time` → %5

### skywardHarp (id 15501)

- affixId: 115501
- openConfig: Weapon_Bow_RangeAttackOnAttackLanded
- labels (in order):
  - `CritHurt` → %1
  - `RangeAttackChance` → %2
  - `Damage` → %3
  - `CDTime` → %4

### skywardPride (id 12501)

- affixId: 112501
- openConfig: Weapon_Claymore_Legend_Dvalin
- labels (in order):
  - `D_Rate` → %2
  - `Time` → %3
  - `Count` → %4
  - `DamageUp` → %1
  - `D_Rate` → %2

### skywardSpine (id 13502)

- affixId: 113502
- openConfig: Weapon_Pole_Dvalin
- labels (in order):
  - `Crit_Rate` → %1
  - `Speed_Rate` → %2
  - `ChanceProb` → %3
  - `Atk_Rate` → %4
  - `Atk_Rate` → %4
  - `CDTime` → %5

### slingshot (id 15304)

- affixId: 115304
- openConfig: Weapon_Bow_RiseDMGWithinTime
- labels (in order):
  - `Time` → %1
  - `AttackUpRatio` → %2
  - `AttackDownRatio` → %3

### snareHook (id 15433)

- affixId: 115433
- openConfig: Weapon_Bow_Ilmarinen
- labels (in order):
  - `Mastery` → %1
  - `Duration` → %2
  - `MasteryExtra` → %3

### snowTombedStarsilver (id 12411)

- affixId: 112411
- openConfig: Weapon_Claymore_Dragonfell
- labels (in order):
  - `ChanceProb` → %1
  - `Rate` → %2
  - `RateToIce` → %3
  - `CDTime` → %4
  - `Rate` → %2
  - `RateToIce` → %3

### solarPearl (id 14405)

- affixId: 114405
- openConfig: Weapon_Catalyst_NormalAttackAndSkillAttack
- labels (in order):
  - `Rate` → %1

### songOfBrokenPines (id 12503)

- affixId: 112503
- openConfig: Weapon_Claymore_Widsith
- labels (in order):
  - `TriggerCD` → %2
  - `Dura` → %3
  - `ClaymoreBuff` → %4
  - `CommonBuff` → %5
  - `CDTime` → %6

### songOfStillness (id 15425)

- affixId: 115425
- openConfig: Weapon_Bow_Vorpal
- labels (in order):
  - `Rate` → %1
  - `Time` → %2

### songOfTheVigil (id 13436)

- affixId: 113436
- openConfig: Weapon_Pole_GlintstonePolearm
- labels (in order):
  - `Energy` → %1
  - `ATKRatio` → %2
  - `CDTime` → %3
  - `Duration` → %4

### splendorOfTranquilWaters (id 11513)

- affixId: 111513
- openConfig: Weapon_Sword_Regalis
- labels (in order):
  - `DamageUp` → %1
  - `Dura1` → %2
  - `CDTime1` → %3
  - `HPUp` → %4
  - `Dura2` → %5
  - `CDTime2` → %6

### staffOfHoma (id 13501)

- affixId: 113501
- openConfig: Weapon_Pole_Homa
- labels (in order):
  - `Hp_Rate` → %1
  - `MaxHptoAtk_Factor` → %2
  - `MaxHptoAtk_Extra_Factor` → %3

### staffOfTheScarletSands (id 13511)

- affixId: 113511
- openConfig: Weapon_Pole_Deshret
- labels (in order):
  - `Ratio_Base` → %1
  - `Ratio_Level` → %2
  - `Dura` → %3
  - `Trigger_CD` → %4

### starcallersWatch (id 14517)

- affixId: 114517
- openConfig: Weapon_Catalyst_Figurines
- labels (in order):
  - `DamageUpRatio` → %1
  - `buffDuration` → %2
  - `buffCD` → %3

### sturdyBone (id 11430)

- affixId: 111430
- openConfig: Weapon_Sword_Umpakati
- labels (in order):
  - `Rate` → %1
  - `DamageRate` → %2
  - `MaxCount` → %3
  - `Dura` → %4

### summitShaper (id 11504)

- affixId: 111504
- openConfig: Weapon_Sword_Kunwu_DamageUpWithShield
- labels (in order):
  - `Shield_Up` → %1
  - `Dmg_Rate` → %2
  - `Timer` → %3

### sunnyMorningSleepIn (id 14518)

- affixId: 114518
- openConfig: Weapon_Catalyst_SakuraFan
- labels (in order):
  - `Buff1` → %1
  - `Buff2` → %2
  - `Buff3` → %3
  - `Dura1` → %4
  - `Dura2` → %5
  - `Dura3` → %6

### surfsUp (id 14516)

- affixId: 114516
- openConfig: Weapon_Catalyst_MechaPufferfish
- labels (in order):
  - `TriggerCD` → %2
  - `Dura` → %3
  - `MaxStack` → %4
  - `LevelRatio` → %5
  - `DownCD` → %6
  - `UpLevel` → %7
  - `UpCD` → %8

### swordOfDescension (id 11412)

- affixId: 111412
- openConfig: Weapon_Sword_Psalmus
- labels (in order):
  - `ChanceProb` → %1
  - `AtkRate` → %2
  - `CDTime` → %3
  - `Atk` → %4

### swordOfNarzissenkreuz (id 11428)

- affixId: 111428
- openConfig: Weapon_Sword_Purewill
- labels (in order):
  - `Ousia_Rate` → %1
  - `Ousia_CDTime` → %2
  - `Pneuma_Rate` → %1
  - `Pneuma_CDTime` → %2

### symphonistOfScents (id 13514)

- affixId: 113514
- openConfig: Weapon_Pole_Trident
- labels (in order):
  - `AttackUp` → %2
  - `BuffRatio` → %3
  - `Dura` → %4

### talkingStick (id 12424)

- affixId: 112424
- openConfig: Weapon_Claymore_BeastTamer
- labels (in order):
  - `FireBuffCD` → %1
  - `OtherBuffCD` → %2
  - `FireBuffDuration` → %3
  - `OtherBuffDuration` → %4
  - `ATKRate` → %5
  - `EleDamageRate` → %6

### tamayurateiNoOhanashi (id 13432)

- affixId: 113432
- openConfig: Weapon_Pole_Aoandon
- labels (in order):
  - `atkRatio` → %1
  - `speedRatio` → %2
  - `dura` → %3

### theAlleyFlash (id 11410)

- affixId: 111410
- openConfig: Weapon_Sword_Outlaw
- labels (in order):
  - `Hurt_Rate` → %1
  - `Timer` → %2

### theBell (id 12402)

- affixId: 112402
- openConfig: Weapon_Claymore_GetShieldBeingHit
- labels (in order):
  - `Rate` → %1
  - `CDTime` → %2
  - `Dmg_Rate` → %3

### theBlackSword (id 11409)

- affixId: 111409
- openConfig: Weapon_Sword_Bloodstained
- labels (in order):
  - `Rate` → %1
  - `HealRate` → %2
  - `CDTime` → %3
  - `Chance` → %4

### theCatch (id 13415)

- affixId: 113415
- openConfig: Weapon_Pole_Mori
- labels (in order):
  - `Damage_Rate` → %1
  - `Crit_Rate` → %2

### theDaybreakChronicles (id 15515)

- affixId: 115515
- openConfig: Weapon_Bow_Arianna
- labels (in order):
  - `ResetTime` → %1
  - `Ratio` → %2
  - `DownRatio` → %3
  - `UpRatio` → %4
  - `UpCD` → %5
  - `UpRatio_Hexenzirkel` → %6

### theDockhandsAssistant (id 11427)

- affixId: 111427
- openConfig: Weapon_Sword_Mechanic
- labels (in order):
  - `MarkDuration` → %1
  - `BuffDuration` → %2
  - `BuffCD` → %3
  - `EnergyCharge` → %4
  - `MasteryUp` → %5

### theFirstGreatMagic (id 15512)

- affixId: 115512
- openConfig: Weapon_Bow_Pledge
- labels (in order):
  - `DamageUp` → %1
  - `SameBuff1` → %2
  - `SameBuff2` → %3
  - `SameBuff3` → %4
  - `DiffBuff1` → %5
  - `DiffBuff2` → %6
  - `DiffBuff3` → %7

### theFlute (id 11402)

- affixId: 111402
- openConfig: Weapon_Sword_MusicBlast
- labels (in order):
  - `Chance` → %1
  - `Rate` → %2

### theStringless (id 15402)

- affixId: 115402
- openConfig: Weapon_Bow_RiseElementalSkillDMG
- labels (in order):
  - `RiseElementalSkill` → %1

### theUnforged (id 12504)

- affixId: 112504
- openConfig: Weapon_Claymore_Kunwu_DamageUpWithShield
- labels (in order):
  - `Dmg_Rate` → %2
  - `Timer` → %3
  - `Shield_Up` → %1

### theViridescentHunt (id 15409)

- affixId: 115409
- openConfig: Weapon_Bow_AttractField
- labels (in order):
  - `Chance` → %1
  - `Damage` → %2
  - `Interval` → %3
  - `Time` → %4
  - `CDTime` → %5
  - `Damage` → %2
  - `Interval` → %3
  - `Time` → %4

### theWidsith (id 14402)

- affixId: 114402
- openConfig: Weapon_Catalyst_RandomBuff
- labels (in order):
  - `AttackUp` → %1
  - `Actor_ElementAddDelta` → %2
  - `ElemMastery` → %3
  - `Time` → %4
  - `CDTime` → %5

### thrillingTalesOfDragonSlayers (id 14302)

- affixId: 114302
- openConfig: Weapon_Catalyst_OnChangeAttackUp
- labels (in order):
  - `AttackUp` → %1
  - `Time` → %2
  - `CDTime` → %3

### thunderingPulse (id 15509)

- affixId: 115509
- openConfig: Weapon_Bow_Narukami
- labels (in order):
  - `Rate1` → %2
  - `Rate2` → %3
  - `Rate3` → %4
  - `Dura2` → %5
  - `Dura3` → %6

### tidalShadow (id 12425)

- affixId: 112425
- openConfig: Weapon_Claymore_Vorpal
- labels (in order):
  - `Rate` → %1
  - `Time` → %2

### tomeOfTheEternalFlow (id 14514)

- affixId: 114514
- openConfig: Weapon_Catalyst_Iudex
- labels (in order):
  - `Duration` → %1
  - `Interval` → %2
  - `ExtraAttackRatio` → %3
  - `EnergyCharge` → %4
  - `ChargeInterval` → %5

### toukabouShigure (id 11422)

- affixId: 111422
- openConfig: Weapon_Sword_Kasabouzu
- labels (in order):
  - `Dura` → %1
  - `Ratio` → %2
  - `CDTime` → %3

### travelersHandySword (id 11303)

- affixId: 111303
- openConfig: Weapon_Sword_OnGainEnergyHealHP
- labels (in order):
  - `HealHP` → %1
  - `CDTime` → %2

### tulaytullahsRemembrance (id 14512)

- affixId: 114512
- openConfig: Weapon_Catalyst_Alaya
- labels (in order):
  - `Speed_Rate` → %1
  - `Ratio_Per_Stack` → %2
  - `Dura` → %3
  - `Interval` → %4
  - `AttackStack` → %5
  - `Trigger_CD` → %6
  - `MaxStack` → %7

### twinNephrite (id 14305)

- affixId: 114305
- openConfig: Weapon_Catalyst_SpeedUponEnemeyKilled
- labels (in order):
  - `Rate` → %1
  - `Time` → %2

### ultimateOverlordsMegaMagicSword (id 12426)

- affixId: 112426
- openConfig: Weapon_Claymore_Champion
- labels (in order):
  - `AttackPerPerson` → %2
  - `Max` → %3

### urakuMisugiri (id 11514)

- affixId: 111514
- openConfig: Weapon_Sword_Needle
- labels (in order):
  - `NormalAndExtra` → %2
  - `ArtDamage` → %3
  - `ExtraRate` → %4
  - `Dura` → %5

### verdict (id 12512)

- affixId: 112512
- openConfig: Weapon_Claymore_GoldenVerdict
- labels (in order):
  - `DamageUpRatio` → %1
  - `Duration` → %2
  - `Trigger_CD` → %3

### vividNotions (id 14519)

- affixId: 114519
- openConfig: Weapon_Catalyst_VaresaTransformer
- labels (in order):
  - `Dura` → %2
  - `BuffA` → %3
  - `BuffB` → %4

### vortexVanquisher (id 13504)

- affixId: 113504
- openConfig: Weapon_Pole_Kunwu_DamageUpWithShield
- labels (in order):
  - `Shield_Up` → %1
  - `Dmg_Rate` → %2
  - `Timer` → %3

### wanderingEvenstar (id 14416)

- affixId: 114416
- openConfig: Weapon_Catalyst_Pleroma
- labels (in order):
  - `Tick` → %1
  - `MasteryTransformRatio` → %2
  - `Duration` → %3
  - `TeamInheritRatio` → %4

### wasterGreatsword (id 12101)

- no passive (skillAffix 0) or no config link

### wavebreakersFin (id 13416)

- affixId: 113416
- openConfig: Weapon_Pole_Maria
- labels (in order):
  - `Ratio` → %1
  - `Max_Value` → %2

### waveridingWhirl (id 14430)

- affixId: 114430
- openConfig: Weapon_Catalyst_Umpakati
- labels (in order):
  - `Rate` → %1
  - `HPRate` → %2
  - `Dura` → %3
  - `CD` → %4
  - `PerRate` → %5

### whiteIronGreatsword (id 12303)

- affixId: 112303
- openConfig: Weapon_Claymore_HealAmountHPonEnemyKilled
- labels (in order):
  - `HealAmount` → %1

### whiteTassel (id 13301)

- affixId: 113301
- openConfig: Weapon_Pole_NormalAttackUp
- labels (in order):
  - `Rate` → %1

### whiteblind (id 12407)

- affixId: 112407
- openConfig: Weapon_Claymore_AttackGainAKTDEFBuff
- labels (in order):
  - `Rate` → %1

### whitelakeFrostfeather (id 11520)

- affixId: 111520
- openConfig: Weapon_Sword_Swanlake
- labels (in order):
  - `Energy` → %1
  - `EnergyCD` → %6
  - `ATKRatio` → %2
  - `Duration` → %3
  - `MaxStack` → %4
  - `StarCriticalHurt` → %5

### windblumeOde (id 15413)

- affixId: 115413
- openConfig: Weapon_Bow_Fleurfair
- labels (in order):
  - `AtkRate` → %1
  - `Dura` → %2

### wineAndSong (id 14410)

- affixId: 114410
- openConfig: Weapon_Catalyst_Outlaw
- labels (in order):
  - `Rate_1` → %1
  - `Dura_1` → %2
  - `Rate_2` → %3
  - `Dura_2` → %4

### wolfFang (id 11424)

- affixId: 111424
- openConfig: Weapon_Sword_Boreas
- labels (in order):
  - `ArtBurst_Up` → %1
  - `ArtBuff_Duration` → %2
  - `Max_Art_Buff_Stack` → %3
  - `Art_Bonus_Crit` → %4
  - `BurstBuff_Duration` → %5
  - `Max_Burst_Buff_Stack` → %6
  - `Burst_Bonus_Crit` → %7
  - `TriggerCD` → %8

### wolfsGravestone (id 12502)

- affixId: 112502
- openConfig: Weapon_Claymore_Legend_Wolfmound
- labels (in order):
  - `Rate` → %2
  - `AttackUp` → %1

### xiphosMoonlight (id 11418)

- affixId: 111418
- openConfig: Weapon_Sword_Pleroma
- labels (in order):
  - `Tick` → %1
  - `MasteryTransformRatio` → %2
  - `Duration` → %3
  - `TeamInheritRatio` → %4
