export type IngredientId =
  | 'griffin_wing'
  | 'kraken_cutlet'
  | 'moonmilk_cheese'
  | 'glowcap_egg'
  | 'drake_drumstick'
  | 'phoenix_spice'
  | 'celestial_dew';

export type SpellId = 'ignite' | 'stir' | 'enchant';

export type HeatLevel = 'warm' | 'simmer' | 'dragonfire';

export interface SpellContext {
  heatLevel: HeatLevel;
  stirStacks: number;
  glazeStacks: number;
}

export interface IngredientDef {
  id: IngredientId;
  name: string;
  shortName: string;
  aspect: string;
  colorHex: string;
  glowHex: string;
  rarity: 'base' | 'rare';
  flavorNote: string;
  unlockHint?: string;
  cooktopSlot: number;
  imageSrc?: string;
}

export interface RecipeDef {
  id: string;
  name: string;
  required: IngredientId[];
  preferredSpell?: SpellId;
  /** Minimum Ignis flame tier required to craft this specific recipe */
  requiredHeat?: 'simmer' | 'dragonfire';
  /** Minimum Arcane Swirl tier (1..3) required to craft this specific recipe */
  minStirStacks?: 1 | 2 | 3;
  /** Minimum Rune Glaze tier (1=Shimmer, 2=Astral, 3=Sovereign) required */
  minGlazeStacks?: 1 | 2 | 3;
  baseCrowns: number;
  dishColor: string;
  accentColor: string;
  vessel: 'chalice' | 'platter' | 'bowl' | 'tart';
  description: string;
  rare?: boolean;
}

export interface CraftedDish {
  id: string;
  recipeId: string;
  name: string;
  ingredients: IngredientId[];
  spellsUsed: SpellId[];
  heatLevel: HeatLevel;
  stirStacks: number;
  glazeStacks: number;
  potency: number;
  crowns: number;
  dishColor: string;
  accentColor: string;
  vessel: 'chalice' | 'platter' | 'bowl' | 'tart';
  description: string;
  isRare: boolean;
}

export type AilmentId =
  | 'float_hiccups'
  | 'frostbite_hex'
  | 'shadow_drowsiness'
  | 'soot_croak'
  | 'abyssal_vertigo'
  | 'starfall_exhaustion'
  | 'vortex_jitter'
  | 'glacial_lockjaw'
  | 'eclipse_amnesia'
  | 'cinder_chills'
  | 'siren_whispers'
  | 'kraken_sluggishness'
  | 'ember_sneeze'
  | 'feather_faint'
  | 'abyssal_tide_fever';

export type AilmentEffectKind =
  | 'bubbles'
  | 'frost'
  | 'mist'
  | 'smoke'
  | 'stars'
  | 'drain';

export interface AilmentDef {
  id: AilmentId;
  name: string;
  shortLabel: string;
  cureRecipeId: string;
  symptom: string;
  remedyNote: string;
  afflictedLine: string;
  curedLine: string;
  colorHex: string;
  effect: AilmentEffectKind;
}

export type PatronHeadgear =
  | 'circlet'
  | 'beard'
  | 'hood'
  | 'beret'
  | 'bandana'
  | 'crown'
  | 'helm'
  | 'wizard_hat';

export interface PatronProfile {
  id: string;
  name: string;
  title: string;
  tunicColor: number;
  cloakColor: number;
  accentColor: number;
  skinColor: number;
  hairColor: number;
  headgear: PatronHeadgear;
}

export interface TavernStatusRank {
  id: string;
  rankIndex: number;
  label: string;
  minRep: number;
  maxRep: number;
  colorHex: string;
  summary: string;
  boonName: string;
  boonShortEffect: string;
  boonDescription: string;
}

export interface SkillLevelBoon {
  level: number;
  title: string;
  boonName: string;
  shortEffect: string;
  description: string;
}

export type ConsequenceKind = 'exact_cure' | 'panacea' | 'under_infused' | 'wrong_dish';

export interface ConsequenceRuleDef {
  id: ConsequenceKind;
  title: string;
  trigger: string;
  crownsEffect: string;
  statusEffect: string;
  skillEffect: string;
  patientOutcome: string;
  severity: 'positive' | 'mythic' | 'warning' | 'danger';
}

export interface ConsequenceLogEntry {
  id: string;
  kind: ConsequenceKind;
  patronName: string;
  ailmentName: string;
  servedDishName: string;
  expectedDishName: string;
  crownsDelta: number;
  reputationDelta: number;
  skillDelta: number;
  summary: string;
}

export interface StoryChapterDef {
  chapterNumber: number;
  title: string;
  minCured: number;
  summary: string;
  alchemistGoal: string;
}

export interface CureLogEntry {
  id: string;
  patronName: string;
  patronTitle: string;
  ailmentId: AilmentId;
  ailmentName: string;
  dishName: string;
  wasPanacea: boolean;
  curedLine: string;
  chapterNumber: number;
}

export interface OrderDef {
  id: string;
  patronName: string;
  patronTitle: string;
  desiredRecipeId: string;
  bonusCrowns: number;
  ailmentId: AilmentId;
  ailmentName: string;
  ailmentShortLabel: string;
  symptom: string;
  afflictedLine: string;
  curedLine: string;
  ailmentColor: string;
  ailmentEffect: AilmentEffectKind;
}

export type HereticDisposition = 'hostile_ultimatum' | 'secret_convert';

export interface HereticEnvoyProfile {
  id: string;
  name: string;
  title: string;
  robeColor: number;
  trimColor: number;
  accentColor: number;
  hostileQuote: string;
  secretQuote: string;
}

export interface HereticDemandTier {
  rankIndex: number;
  tierLabel: string;
  minRep: number;
  maxRep: number;
  titheCrowns: number;
  minRecipeWeight: number;
  rewardCrowns: number;
  rewardRepSteps: number;
  rewardSkillSteps: number;
  failCrownsFine: number;
  failRepSteps: number;
  defyRepSteps: number;
}

export interface HereticEncounterState {
  id: string;
  envoy: HereticEnvoyProfile;
  disposition: HereticDisposition;
  tier: HereticDemandTier;
  demandedRecipeId: string;
  demandedRecipeName: string;
  titheCrowns: number;
  rewardCrowns: number;
  rewardRepSteps: number;
  rewardSkillSteps: number;
  failCrownsFine: number;
  failRepSteps: number;
  defyRepSteps: number;
  headline: string;
  quote: string;
  attemptsFailed: number;
}

export type HereticResolutionOutcome =
  | 'trial_passed'
  | 'convert_healed'
  | 'tithe_paid'
  | 'defied'
  | 'trial_failed';

export interface HereticLogEntry {
  id: string;
  envoyName: string;
  disposition: HereticDisposition;
  outcome: HereticResolutionOutcome;
  tierLabel: string;
  crownsDelta: number;
  reputationDelta: number;
  summary: string;
}

export interface HereticResolutionResult {
  ok: boolean;
  reason?: string;
  outcome?: HereticResolutionOutcome;
  envoyName?: string;
  crownsDelta: number;
  reputationDelta: number;
  rankDropped: boolean;
  rankPromoted: boolean;
  newRank: TavernStatusRank;
  logEntry?: HereticLogEntry;
}

export interface CookingStateSnapshot {
  selectedIngredients: IngredientId[];
  unlockedRare: IngredientId[];
  activeSpells: SpellId[];
  heatLevel: HeatLevel;
  stirStacks: number;
  glazeStacks: number;
  potency: number;
  readyDish: CraftedDish | null;
  crowns: number;
  reputation: number;
  maxReputation: number;
  repRankProgress: number;
  repRankGoal: number;
  tavernRank: TavernStatusRank;
  nextTavernRank: TavernStatusRank | null;
  skillLevel: number;
  maxSkillLevel: number;
  skillProgress: number;
  skillProgressGoal: number;
  skillTitle: string;
  activeSkillBoons: SkillLevelBoon[];
  nextSkillBoon: SkillLevelBoon | null;
  cureStreak: number;
  mistakesMade: number;
  dishesBrewed: number;
  dishesServed: number;
  ailmentsCured: number;
  storyGoalCures: number;
  storyCompleted: boolean;
  currentChapter: StoryChapterDef;
  cureHistory: CureLogEntry[];
  consequenceHistory: ConsequenceLogEntry[];
  seatedPatrons: string[];
  lastArrivedPatron: PatronProfile | null;
  discoveredRecipes: string[];
  currentOrder: OrderDef;
  activeHereticEncounter: HereticEncounterState | null;
  patientsServedSinceHeretic: number;
  nextHereticVisitAt: number;
  hereticVisitsCount: number;
  hereticTrialsWon: number;
  hereticHistory: HereticLogEntry[];
  lastEventMessage: string;
  recentlyUnlocked: IngredientId[];
}

export const INITIAL_CROWNS = 50;
export const SKILL_XP_PER_LEVEL = 10;
export const REP_STEPS_PER_RANK = 10;
export const MAX_REPUTATION = 60;
export const INITIAL_REPUTATION = 30;
export const INITIAL_SKILL_LEVEL = 2;
export const MAX_SKILL_LEVEL = 10;
export const SEATED_PATRON_COUNT = 6;
export const HERETIC_FACTION_NAME = 'The Ashen Orthodoxy';
export const HERETIC_FACTION_LORE =
  'A fanatical anti-alchemy sect that reveres the Starfall Miasma as a sacred ordeal and denounces the Alchemist’s Hearth as profane cauldron-sorcery. Their envoys visit randomly (at least every 6–7 patients served) with demands that escalate as your Tavern Reputation rises.';
export const HERETIC_MIN_VISIT_INTERVAL = 4;
export const HERETIC_MAX_VISIT_INTERVAL = 7;

export const GLAZE_TIER_LABELS: readonly string[] = [
  'Off',
  'Shimmer',
  'Astral',
  'Sovereign',
] as const;

export const GLAZE_TIER_BONUSES: readonly number[] = [0, 30, 50, 70] as const;

export const SKILL_LEVEL_BOONS: readonly SkillLevelBoon[] = [
  {
    level: 1,
    title: 'Novice',
    boonName: 'Steady Ladle',
    shortEffect: '+5% Potency',
    description: 'Every remedy brewed in the cauldron gains +5% base Potency.',
  },
  {
    level: 2,
    title: 'Apprentice',
    boonName: 'Hearth Spark',
    shortEffect: '+5% Dish Crowns/Lv',
    description: 'Brewed dish values scale +5% higher for each Skill Level above Lv.1.',
  },
  {
    level: 3,
    title: 'Journeyman',
    boonName: 'Swirl Mastery',
    shortEffect: '+4% Swirl Potency/Stack',
    description: 'Each Arcane Swirl cast grants +22% Potency instead of +18%.',
  },
  {
    level: 4,
    title: 'Tonic Weaver',
    boonName: 'Ember Affinity',
    shortEffect: '+10% Ignis Potency',
    description: 'Simmer and Dragonfire flames infuse +10% extra Potency into every cure.',
  },
  {
    level: 5,
    title: 'Adept',
    boonName: 'Glaze Polish',
    shortEffect: '+10% Glaze Potency',
    description: 'Shimmer, Astral, and Sovereign Glaze tiers all grant +10% extra Potency.',
  },
  {
    level: 6,
    title: 'Elixir Smith',
    boonName: "Alchemist's Margin",
    shortEffect: '+20 Cr per Cure',
    description: 'Earn +20 bonus Crowns on every accurate patron cure.',
  },
  {
    level: 7,
    title: 'Master Brewer',
    boonName: 'Refined Palate',
    shortEffect: '−25% Malpractice Fines',
    description: 'Softens Under-Infused and Wrong Dish Crown fines by 25%.',
  },
  {
    level: 8,
    title: 'Hearth Sage',
    boonName: 'Streak Resonance',
    shortEffect: '+10 Cr × Cure Streak',
    description: 'Consecutive cures pay +10 extra Crowns per streak step (up to +50 Cr).',
  },
  {
    level: 9,
    title: 'Grand Apothecary',
    boonName: 'Panacea Surge',
    shortEffect: '+25% Potency & +45 Cr Rare',
    description: 'Mythic Rare Panacea dishes gain +25% Potency and +45 extra Crowns.',
  },
  {
    level: 10,
    title: 'Arch-Alchemist',
    boonName: "Philosopher's Hearth",
    shortEffect: '+20% Value & +1 Streak Rep',
    description: 'All dishes sell for +20% more Crowns, and 3+ cure streaks earn +1 bonus Rep.',
  },
] as const;

export const SKILL_TITLES: readonly string[] = SKILL_LEVEL_BOONS.map((b) => b.title);

export function getSkillBoonForLevel(level: number): SkillLevelBoon {
  const idx = Math.max(0, Math.min(SKILL_LEVEL_BOONS.length - 1, Math.floor(level) - 1));
  return SKILL_LEVEL_BOONS[idx];
}

export function getActiveSkillBoons(level: number): SkillLevelBoon[] {
  const clamped = Math.max(1, Math.min(MAX_SKILL_LEVEL, Math.floor(level)));
  return SKILL_LEVEL_BOONS.slice(0, clamped);
}

export function getNextSkillBoon(level: number): SkillLevelBoon | null {
  const clamped = Math.max(1, Math.floor(level));
  if (clamped >= MAX_SKILL_LEVEL) return null;
  return SKILL_LEVEL_BOONS[clamped] ?? null;
}

export function getSkillTitle(level: number): string {
  return getSkillBoonForLevel(level).title;
}

export const TAVERN_STATUS_RANKS: readonly TavernStatusRank[] = [
  {
    id: 'disgraced',
    rankIndex: 1,
    label: 'Disgraced Cauldron',
    minRep: 0,
    maxRep: 9,
    colorHex: '#ef4444',
    summary: 'Travelers whisper nervously about botched brews. Heal patrons accurately to rebuild trust.',
    boonName: 'Humble Recovery',
    boonShortEffect: '+1 Bonus Rep on Cures',
    boonDescription: 'Accurate cures grant +1 extra Reputation step to help you climb back.',
  },
  {
    id: 'dubious',
    rankIndex: 2,
    label: 'Dubious Hearth',
    minRep: 10,
    maxRep: 19,
    colorHex: '#f97316',
    summary: 'A few sour remedies tarnished the tavern name. Accurate cures will restore your standing.',
    boonName: 'Second Chance',
    boonShortEffect: '−5 Cr Under-Infused Fine',
    boonDescription: 'Under-Infused refund fines are softened by 5 Crowns while rebuilding trust.',
  },
  {
    id: 'humble',
    rankIndex: 3,
    label: 'Humble Tavern',
    minRep: 20,
    maxRep: 29,
    colorHex: '#f59e0b',
    summary: 'Modest sky-island kitchen with steady folk stopping in for warm bowls.',
    boonName: 'Warm Hospitality',
    boonShortEffect: '+10 Cr Cure Tip',
    boonDescription: 'Grateful locals leave a +10 Crown hospitality tip on every accurate cure.',
  },
  {
    id: 'respected',
    rankIndex: 4,
    label: 'Respected Apothecary',
    minRep: 30,
    maxRep: 39,
    colorHex: '#38e8ff',
    summary: 'Explorers trust your culinary cures and flock to your oak tables.',
    boonName: 'Trusted Tonic',
    boonShortEffect: '+15% Cure Bonus · +10% Potency',
    boonDescription: 'Cauldron starts at +10% Potency and cured patrons pay +15% Cure Bonus Crowns.',
  },
  {
    id: 'renowned',
    rankIndex: 5,
    label: 'Renowned Sanctuary',
    minRep: 40,
    maxRep: 49,
    colorHex: '#34d399',
    summary: 'Celebrated across the floating archipelagos for precise multi-tier alchemy.',
    boonName: "Patron's Generosity",
    boonShortEffect: '+30% Cure Bonus · +15% Potency · −1 Rep Loss',
    boonDescription: 'Grants +15% Potency, +30% Cure Bonus Crowns, and reduces mistake Rep loss by 1.',
  },
  {
    id: 'legendary',
    rankIndex: 6,
    label: 'Legendary Hearth',
    minRep: 50,
    maxRep: 60,
    colorHex: '#f7c948',
    summary: 'Unmatched culinary sanctuary — bards sing of your flawless cures!',
    boonName: 'Golden Sanctuary',
    boonShortEffect: '+50% Cure Bonus · +25% Potency · +1 Panacea XP',
    boonDescription: 'Grants +25% Potency, +50% Cure Bonus Crowns, −1 mistake Rep loss, and +1 Panacea Skill step.',
  },
] as const;

export function getTavernStatusForReputation(reputation: number): TavernStatusRank {
  const clamped = Math.max(0, Math.min(MAX_REPUTATION, Math.round(reputation)));
  for (const rank of TAVERN_STATUS_RANKS) {
    if (clamped >= rank.minRep && clamped <= rank.maxRep) {
      return rank;
    }
  }
  return TAVERN_STATUS_RANKS[TAVERN_STATUS_RANKS.length - 1];
}

export function getNextTavernRank(reputation: number): TavernStatusRank | null {
  const current = getTavernStatusForReputation(reputation);
  const idx = TAVERN_STATUS_RANKS.findIndex((r) => r.id === current.id);
  if (idx < 0 || idx >= TAVERN_STATUS_RANKS.length - 1) return null;
  return TAVERN_STATUS_RANKS[idx + 1];
}

export function getRepRankProgress(reputation: number): {
  current: number;
  goal: number;
  isMaxRank: boolean;
} {
  const clamped = Math.max(0, Math.min(MAX_REPUTATION, Math.round(reputation)));
  const rank = getTavernStatusForReputation(clamped);
  const isMaxRank = rank.rankIndex >= TAVERN_STATUS_RANKS.length;
  const current = Math.min(REP_STEPS_PER_RANK, Math.max(0, clamped - rank.minRep));
  return { current, goal: REP_STEPS_PER_RANK, isMaxRank };
}

export const CONSEQUENCE_SCHEMATIC: readonly ConsequenceRuleDef[] = [
  {
    id: 'exact_cure',
    title: 'Exact Curative Remedy',
    trigger: 'Matching ingredients AND required Ignis / Swirl / Glaze spell tiers.',
    crownsEffect: '+Dish Value + Cure Bonus + Active Boons',
    statusEffect: '+1/10 Tavern Rep Step',
    skillEffect: '+1/10 Skill Step & Streak (Unlocks Boons!)',
    patientOutcome: 'Ailment vanishes! Guest cheers & a new random traveler arrives.',
    severity: 'positive',
  },
  {
    id: 'panacea',
    title: 'Mythic Rare Panacea',
    trigger: 'Serving any unlocked Rare Mythic dish (Phoenix, Celestial, or Sovereign).',
    crownsEffect: '+Dish Value + Cure Bonus + 30 Cr + Boons',
    statusEffect: '+2/10 Tavern Rep Steps',
    skillEffect: '+2/10 Skill Steps & Streak',
    patientOutcome: 'Universal Panacea — instantly cures ANY magical ailment!',
    severity: 'mythic',
  },
  {
    id: 'under_infused',
    title: 'Under-Infused / Wrong Spell Tier',
    trigger: 'Right ingredients, but missed the required Ignis, Swirl, or Glaze tier.',
    crownsEffect: '−25 Cr Refund Fine (mitigated by Boons)',
    statusEffect: '−2/10 Tavern Rep Steps',
    skillEffect: '−2/10 Skill Steps (Can Demote Lv!)',
    patientOutcome: 'Patient coughs in dismay — still afflicted until re-brewed properly.',
    severity: 'warning',
  },
  {
    id: 'wrong_dish',
    title: 'Wrong Dish Malpractice',
    trigger: 'Wrong ingredients or Mystery Stew served to an afflicted patient.',
    crownsEffect: '−40 Cr Malpractice Fine (mitigated by Boons)',
    statusEffect: '−4/10 Tavern Rep Steps (Rank Risk!)',
    skillEffect: '−4/10 Skill Steps (Demotes Lv & Resets Streak)',
    patientOutcome: 'Symptoms flare in crimson! Tavern status drops and guest stays ill.',
    severity: 'danger',
  },
] as const;

export const BASE_INGREDIENTS: readonly IngredientDef[] = [
  {
    id: 'griffin_wing',
    name: 'Gloomberry Griffin Wing',
    shortName: 'Griffin Wing',
    aspect: 'Gloomberry',
    colorHex: '#9333ea',
    glowHex: '#f59e0b',
    rarity: 'base',
    flavorNote: 'Crisp roasted griffin wing lacquered in tart violet gloomberry glaze and rosemary.',
    cooktopSlot: 0,
    imageSrc: '/assets/aistudio/gloomberry-glazed-griffin-wing-transparent_0c03f2a7.png',
  },
  {
    id: 'kraken_cutlet',
    name: 'Kraken Tentacle Cutlet',
    shortName: 'Kraken Cutlet',
    aspect: 'Abyssal',
    colorHex: '#2563eb',
    glowHex: '#38e8ff',
    rarity: 'base',
    flavorNote: 'Coiled deep-void tentacle cutlet glistening with sapphire ink reduction.',
    cooktopSlot: 1,
    imageSrc: '/assets/aistudio/kraken-tentacle-cutlet-transparent_dbfeaddc.png',
  },
  {
    id: 'moonmilk_cheese',
    name: 'Moonmilk Cheese Wheel',
    shortName: 'Moonmilk',
    aspect: 'Lunar',
    colorHex: '#cbd5e1',
    glowHex: '#a5f3fc',
    rarity: 'base',
    flavorNote: 'Iridescent crescent-stamped cheese wheel aged under orbiting pastel moons.',
    cooktopSlot: 2,
    imageSrc: '/assets/aistudio/moonmilk-cheese-wheel-transparent_9874d1d5.png',
  },
  {
    id: 'glowcap_egg',
    name: 'Glowcap Egg',
    shortName: 'Glowcap Egg',
    aspect: 'Bioluminescent',
    colorHex: '#14b8a6',
    glowHex: '#fde047',
    rarity: 'base',
    flavorNote: 'Speckled cosmic shell cradling a luminous sun-gold yolk with cyan sheen.',
    cooktopSlot: 3,
    imageSrc: '/assets/aistudio/glowcap-egg-transparent_bc330eb8.png',
  },
  {
    id: 'drake_drumstick',
    name: 'Ember-Scale Drumstick',
    shortName: 'Drake Leg',
    aspect: 'Ember',
    colorHex: '#ea580c',
    glowHex: '#fbbf24',
    rarity: 'base',
    flavorNote: 'Crackling magma-scaled drake drumstick radiating hearth-forged spice.',
    cooktopSlot: 4,
    imageSrc: '/assets/aistudio/ember-scale-drake-drumstick-transparent__1__82afe42b.png',
  },
] as const;

export const RARE_INGREDIENTS: readonly IngredientDef[] = [
  {
    id: 'phoenix_spice',
    name: 'Phoenix Feather Spice',
    shortName: 'Phoenix',
    aspect: 'Solar',
    colorHex: '#ff6b35',
    glowHex: '#ffe66d',
    rarity: 'rare',
    flavorNote: 'Golden-scarlet stardust that ignites dishes with radiant solar warmth.',
    unlockHint: 'Brew 2 magical dishes OR cast Ignis Hearth while brewing with Ember-Scale Drumstick.',
    cooktopSlot: 5,
  },
  {
    id: 'celestial_dew',
    name: 'Celestial Dewdrop',
    shortName: 'Dewdrop',
    aspect: 'Aether',
    colorHex: '#38e8ff',
    glowHex: '#e0aaff',
    rarity: 'rare',
    flavorNote: 'Crystalline teardrop condensed from floating sky-island clouds.',
    unlockHint: 'Call "Hands!" to serve 1 dish with Palmo OR earn 180 Gold Crowns.',
    cooktopSlot: 6,
  },
] as const;

export const ALL_INGREDIENTS: readonly IngredientDef[] = [
  ...BASE_INGREDIENTS,
  ...RARE_INGREDIENTS,
];

/**
 * 18 Diverse Culinary-Alchemy Recipes (15 Base Curative + 3 Mythic Rare Panaceas)
 * utilizing ALL 5 base ingredients plus multi-tier Ignis (Simmer / Dragonfire),
 * Arcane Swirl (×1 / ×2 / ×3), and Rune Glaze (×1 Shimmer / ×2 Astral / ×3 Sovereign)!
 */
export const RECIPES: readonly RecipeDef[] = [
  // --- Tier-0 Classic Base Remedies (Accessible starter pairings) ---
  {
    id: 'astral_fondue',
    name: 'Moonmilk Griffin Fondue',
    required: ['griffin_wing', 'moonmilk_cheese'],
    preferredSpell: 'stir',
    baseCrowns: 95,
    dishColor: '#7c3aed',
    accentColor: '#38e8ff',
    vessel: 'bowl',
    description: 'Velvety lunar cheese fondue crowned with gloomberry-glazed griffin wing.',
  },
  {
    id: 'drake_roast',
    name: 'Ember-Scale Kraken Roast',
    required: ['kraken_cutlet', 'drake_drumstick'],
    preferredSpell: 'ignite',
    baseCrowns: 110,
    dishColor: '#e84a5f',
    accentColor: '#f7c948',
    vessel: 'platter',
    description: 'Char-seared drake drumstick paired with glossy sapphire kraken cutlet.',
  },
  {
    id: 'glowcap_elixir',
    name: 'Glowcap Moonmilk Custard',
    required: ['moonmilk_cheese', 'glowcap_egg'],
    preferredSpell: 'enchant',
    baseCrowns: 90,
    dishColor: '#2ec4b6',
    accentColor: '#fde047',
    vessel: 'chalice',
    description: 'Radiant bioluminescent yolk custard whipped with creamy moonmilk.',
  },
  {
    id: 'gloomberry_tart',
    name: 'Gloomberry Drake Galette',
    required: ['griffin_wing', 'drake_drumstick'],
    preferredSpell: 'ignite',
    baseCrowns: 105,
    dishColor: '#d62828',
    accentColor: '#f7c948',
    vessel: 'tart',
    description: 'Sweet-heat sky-island galette layered with ember scale and violet berry glaze.',
  },
  {
    id: 'abyssal_medley',
    name: 'Abyssal Glowcap Ragout',
    required: ['kraken_cutlet', 'glowcap_egg'],
    preferredSpell: 'stir',
    baseCrowns: 100,
    dishColor: '#3b82f6',
    accentColor: '#4dd9a5',
    vessel: 'bowl',
    description: 'Glowing deep-nebula stew swirling with tender tentacle and golden yolk.',
  },

  // --- Multi-Tier Spell-Infused Base Curative Recipes (Upgrades & New Pairs) ---
  {
    id: 'velvet_vortex_souffle',
    name: 'Velvet Vortex Soufflé',
    required: ['griffin_wing', 'moonmilk_cheese'],
    minStirStacks: 3,
    minGlazeStacks: 1,
    preferredSpell: 'stir',
    baseCrowns: 145,
    dishColor: '#a855f7',
    accentColor: '#f7c948',
    vessel: 'tart',
    description: 'Triple-whipped lunar griffin soufflé sealed with Shimmer Glaze to calm dizzy nerves.',
  },
  {
    id: 'inferno_kraken_sear',
    name: 'Inferno Kraken Sear',
    required: ['kraken_cutlet', 'drake_drumstick'],
    requiredHeat: 'dragonfire',
    minGlazeStacks: 1,
    preferredSpell: 'ignite',
    baseCrowns: 155,
    dishColor: '#dc2626',
    accentColor: '#38e8ff',
    vessel: 'platter',
    description: 'Dragonfire-blasted kraken and drake cutlets lacquered in crackling Shimmer Glaze.',
  },
  {
    id: 'astral_moon_ambrosia',
    name: 'Astral Moon Ambrosia',
    required: ['moonmilk_cheese', 'glowcap_egg'],
    minStirStacks: 2,
    minGlazeStacks: 2,
    preferredSpell: 'enchant',
    baseCrowns: 150,
    dishColor: '#6366f1',
    accentColor: '#fde047',
    vessel: 'chalice',
    description: 'Double-swirled lunar nectar infused with Astral Glaze ×2 to awaken clouded minds.',
  },
  {
    id: 'volcanic_berry_confit',
    name: 'Volcanic Berry Confit',
    required: ['griffin_wing', 'drake_drumstick'],
    requiredHeat: 'dragonfire',
    minGlazeStacks: 2,
    preferredSpell: 'ignite',
    baseCrowns: 160,
    dishColor: '#be123c',
    accentColor: '#fbbf24',
    vessel: 'tart',
    description: 'Dragonfire-caramelized gloomberry wing & drake confit under Astral Glaze ×2.',
  },
  {
    id: 'simmered_abyssal_bisque',
    name: 'Simmered Abyssal Wing Bisque',
    required: ['griffin_wing', 'kraken_cutlet'],
    requiredHeat: 'simmer',
    minStirStacks: 2,
    preferredSpell: 'stir',
    baseCrowns: 135,
    dishColor: '#4f46e5',
    accentColor: '#38e8ff',
    vessel: 'bowl',
    description: 'Gently simmered sapphire-berry bisque swirled twice to quiet siren ear-echoes.',
  },
  {
    id: 'sovereign_kraken_gratin',
    name: 'Sovereign Kraken Gratin',
    required: ['kraken_cutlet', 'moonmilk_cheese'],
    requiredHeat: 'simmer',
    minGlazeStacks: 3,
    preferredSpell: 'enchant',
    baseCrowns: 175,
    dishColor: '#0284c7',
    accentColor: '#f7c948',
    vessel: 'platter',
    description: 'Bubbling simmered moonmilk & kraken gratin crowned with Sovereign Glaze ×3.',
  },
  {
    id: 'dragonfire_glowcap_skillet',
    name: 'Dragonfire Glowcap Skillet',
    required: ['glowcap_egg', 'drake_drumstick'],
    requiredHeat: 'dragonfire',
    minStirStacks: 1,
    preferredSpell: 'ignite',
    baseCrowns: 145,
    dishColor: '#ea580c',
    accentColor: '#fef08a',
    vessel: 'platter',
    description: 'Blistering Dragonfire skillet of sun-gold yolk and spicy ember-scale drake.',
  },
  {
    id: 'gilded_wing_parfait',
    name: 'Gilded Wing Parfait',
    required: ['griffin_wing', 'glowcap_egg'],
    minStirStacks: 1,
    minGlazeStacks: 2,
    preferredSpell: 'enchant',
    baseCrowns: 140,
    dishColor: '#9333ea',
    accentColor: '#fde047',
    vessel: 'chalice',
    description: 'Swirled gloomberry-and-yolk parfait sealed under shimmering Astral Glaze ×2.',
  },

  // --- Tri-Ingredient Grand Feasts ---
  {
    id: 'cosmic_banquet',
    name: 'Sky-Island Grand Banquet',
    required: ['griffin_wing', 'moonmilk_cheese', 'drake_drumstick'],
    requiredHeat: 'simmer',
    minGlazeStacks: 2,
    preferredSpell: 'enchant',
    baseCrowns: 185,
    dishColor: '#9b2226',
    accentColor: '#f7c948',
    vessel: 'platter',
    description: 'Simmered tri-elemental explorer feast glazed twice with Astral runes.',
  },
  {
    id: 'tidal_moon_chowder',
    name: 'Tidal Moon Chowder',
    required: ['kraken_cutlet', 'moonmilk_cheese', 'glowcap_egg'],
    requiredHeat: 'simmer',
    minStirStacks: 3,
    minGlazeStacks: 1,
    preferredSpell: 'stir',
    baseCrowns: 190,
    dishColor: '#0d9488',
    accentColor: '#a5f3fc',
    vessel: 'bowl',
    description: 'Simmered deep-sea chowder triple-swirled and finished with Shimmer Glaze.',
  },

  // --- Mythic Rare Universal Panaceas ---
  {
    id: 'phoenix_feast',
    name: 'Phoenix Drake Crown Feast',
    required: ['phoenix_spice', 'drake_drumstick'],
    preferredSpell: 'ignite',
    baseCrowns: 215,
    dishColor: '#ff5400',
    accentColor: '#ffdd00',
    vessel: 'platter',
    description: 'Mythic solar-spiced drake platter blazing with golden ember plumes.',
    rare: true,
  },
  {
    id: 'celestial_ambrosia',
    name: 'Celestial Glowcap Ambrosia',
    required: ['celestial_dew', 'glowcap_egg'],
    preferredSpell: 'enchant',
    baseCrowns: 230,
    dishColor: '#38e8ff',
    accentColor: '#f72585',
    vessel: 'chalice',
    description: 'Zero-gravity nebula nectar infused with bioluminescent glowcap yolk.',
    rare: true,
  },
  {
    id: 'sovereign_panacea',
    name: 'Sovereign Starfall Panacea',
    required: ['phoenix_spice', 'celestial_dew'],
    requiredHeat: 'dragonfire',
    minStirStacks: 2,
    minGlazeStacks: 3,
    preferredSpell: 'enchant',
    baseCrowns: 320,
    dishColor: '#f59e0b',
    accentColor: '#38e8ff',
    vessel: 'chalice',
    description: 'Legendary Dragonfire + Swirl ×2 + Sovereign Glaze ×3 elixir of pure starlight.',
    rare: true,
  },
];

export const TAVERN_PATRONS: readonly PatronProfile[] = [
  {
    id: 'isolde',
    name: 'Lady Isolde',
    title: 'Knight-Captain',
    tunicColor: 0x4361dc,
    cloakColor: 0xe85a6f,
    accentColor: 0xf7c948,
    skinColor: 0xf4c7a5,
    hairColor: 0x5c3046,
    headgear: 'circlet',
  },
  {
    id: 'aldric',
    name: 'Sir Aldric',
    title: 'Guild Champion',
    tunicColor: 0xe05a52,
    cloakColor: 0x3ba874,
    accentColor: 0xf7c948,
    skinColor: 0xe6b18a,
    hairColor: 0x4a2e38,
    headgear: 'beard',
  },
  {
    id: 'orin',
    name: 'Sage Orin',
    title: 'Arcane Herbalist',
    tunicColor: 0x2ec4b6,
    cloakColor: 0x6b4292,
    accentColor: 0xf7c948,
    skinColor: 0xefd0b4,
    hairColor: 0xe8e2f0,
    headgear: 'hood',
  },
  {
    id: 'lyra',
    name: 'Bard Lyra',
    title: 'Starlight Minstrel',
    tunicColor: 0x9b5de5,
    cloakColor: 0x4dd9a5,
    accentColor: 0xf7c948,
    skinColor: 0xf2bfa0,
    hairColor: 0xd97d54,
    headgear: 'beret',
  },
  {
    id: 'vex',
    name: 'Captain Vex',
    title: 'Skyship Corsair',
    tunicColor: 0x1e3a8a,
    cloakColor: 0xd97706,
    accentColor: 0x38e8ff,
    skinColor: 0xd8a27c,
    hairColor: 0x261c2c,
    headgear: 'bandana',
  },
  {
    id: 'mirella',
    name: 'Duchess Mirella',
    title: 'Astral Envoy',
    tunicColor: 0x7c3aed,
    cloakColor: 0xf472b6,
    accentColor: 0xfde047,
    skinColor: 0xf6d4bc,
    hairColor: 0xf5d07a,
    headgear: 'crown',
  },
  {
    id: 'borin',
    name: 'Forgemaster Borin',
    title: 'Rune Blacksmith',
    tunicColor: 0x9a3412,
    cloakColor: 0x475569,
    accentColor: 0xfb923c,
    skinColor: 0xdfa884,
    hairColor: 0x7c2d12,
    headgear: 'helm',
  },
  {
    id: 'pip',
    name: 'Acolyte Pip',
    title: 'Starlight Novice',
    tunicColor: 0x0d9488,
    cloakColor: 0x38bdf8,
    accentColor: 0xfde047,
    skinColor: 0xf3cab0,
    hairColor: 0x8b5cf6,
    headgear: 'wizard_hat',
  },
  {
    id: 'kael',
    name: 'Ranger Kael',
    title: 'Cloud-Crag Scout',
    tunicColor: 0x15803d,
    cloakColor: 0x854d0e,
    accentColor: 0x6ee7b7,
    skinColor: 0xc9926b,
    hairColor: 0x3b2820,
    headgear: 'hood',
  },
  {
    id: 'vespera',
    name: 'Madame Vespera',
    title: 'Nebula Oracle',
    tunicColor: 0x4c1d95,
    cloakColor: 0xbe185d,
    accentColor: 0x38e8ff,
    skinColor: 0xeac0a4,
    hairColor: 0xcbd5e1,
    headgear: 'wizard_hat',
  },
] as const;

export function getPatronByName(name: string): PatronProfile | undefined {
  return TAVERN_PATRONS.find((p) => p.name === name);
}

export const AILMENTS: readonly AilmentDef[] = [
  {
    id: 'float_hiccups',
    name: 'Moonlight Float-Hiccups',
    shortLabel: 'FLOAT-HICCUPS',
    cureRecipeId: 'astral_fondue',
    symptom: 'Bobs helplessly off their stool with every sparkling hiccup.',
    remedyNote: 'Velvety Moonmilk Griffin Fondue anchors drifting gravity.',
    afflictedLine: '"Hic—! Alchemist, my boots will not stay on the floorboards!"',
    curedLine: '"Sweet gravity! My boots are planted again—bravo, Alchemist!"',
    colorHex: '#a78bfa',
    effect: 'bubbles',
  },
  {
    id: 'frostbite_hex',
    name: 'Frostbite Shiver-Hex',
    shortLabel: 'FROSTBITE HEX',
    cureRecipeId: 'drake_roast',
    symptom: 'Teeth chattering under a creeping glacial rime from the sky-rift.',
    remedyNote: 'Blazing Ember-Scale Kraken Roast melts glacial hexes in one bite.',
    afflictedLine: '"B-b-brrr! My armor is iced solid—brew something fiery!"',
    curedLine: '"By the hearth, I can feel my fingers again! Masterful alchemy!"',
    colorHex: '#38e8ff',
    effect: 'frost',
  },
  {
    id: 'shadow_drowsiness',
    name: 'Twilight Blind-Slumber',
    shortLabel: 'TWILIGHT SLUMBER',
    cureRecipeId: 'glowcap_elixir',
    symptom: 'Wrapped in indigo dusk-fog, nodding off mid-sentence.',
    remedyNote: 'Luminous Glowcap Moonmilk Custard banishes twilight mist.',
    afflictedLine: '"Yaaawn… the candles look like fireflies in fog… need glowing custard…"',
    curedLine: '"Whoa! My eyes are bright as midday starlight—what a cure!"',
    colorHex: '#818cf8',
    effect: 'mist',
  },
  {
    id: 'soot_croak',
    name: 'Cinder-Throat Croak',
    shortLabel: 'CINDER CROAK',
    cureRecipeId: 'gloomberry_tart',
    symptom: 'Coughing violet smoke puffs and croaking like a hearth-toad.',
    remedyNote: 'Tart Gloomberry Drake Galette soothes ash-parched throats.',
    afflictedLine: '"*Koff!* My voice sounds like rusty bellows—bake me a berry galette!"',
    curedLine: '"La-la-laaa! My voice rings clear across the floating island!"',
    colorHex: '#f472b6',
    effect: 'smoke',
  },
  {
    id: 'abyssal_vertigo',
    name: 'Abyssal Vertigo Swirl',
    shortLabel: 'ABYSSAL VERTIGO',
    cureRecipeId: 'abyssal_medley',
    symptom: 'Dizzy star-rings spin overhead from staring into the sky-void.',
    remedyNote: 'Abyssal Glowcap Ragout restores swirling arcane balance.',
    afflictedLine: '"Whoa… why are there three chandeliers?! Steady my compass!"',
    curedLine: '"The tavern stopped spinning! That ragout worked like pure magic!"',
    colorHex: '#2dd4bf',
    effect: 'stars',
  },
  {
    id: 'vortex_jitter',
    name: 'Vortex Jitter-Spins',
    shortLabel: 'VORTEX JITTERS',
    cureRecipeId: 'velvet_vortex_souffle',
    symptom: 'Spinning in frantic tiny arcs from a runaway wind-sigil.',
    remedyNote: 'Requires Velvet Vortex Soufflé (Swirl ×3 + Glaze ×1 Shimmer).',
    afflictedLine: '"Hold the table! I need a triple-swirled, glazed soufflé to stop spinning!"',
    curedLine: '"Ah, blissful stillness! What a sublime triple-swirl soufflé!"',
    colorHex: '#c084fc',
    effect: 'stars',
  },
  {
    id: 'glacial_lockjaw',
    name: 'Glacial Lockjaw Curse',
    shortLabel: 'GLACIAL LOCKJAW',
    cureRecipeId: 'inferno_kraken_sear',
    symptom: 'Frozen solid by a high-altitude comet gale; only Dragonfire can thaw it.',
    remedyNote: 'Requires Inferno Kraken Sear (Dragonfire + Glaze ×1 Shimmer).',
    afflictedLine: '"Mmph—! Only a Dragonfire-seared, glazed Kraken feast can thaw this frost!"',
    curedLine: '"WOOHOO! That Dragonfire sear thawed me right down to my boots!"',
    colorHex: '#38bdf8',
    effect: 'frost',
  },
  {
    id: 'eclipse_amnesia',
    name: 'Eclipse Fog-Daze',
    shortLabel: 'ECLIPSE DAZE',
    cureRecipeId: 'astral_moon_ambrosia',
    symptom: 'Staring blankly into crescent mist, forgetting their own quest.',
    remedyNote: 'Requires Astral Moon Ambrosia (Swirl ×2 + Glaze ×2 Astral).',
    afflictedLine: '"Wait… what island is this? Brew Astral Moon Ambrosia before I forget my name!"',
    curedLine: '"Aha! My memories just snapped back crystal clear—bless your cauldron!"',
    colorHex: '#818cf8',
    effect: 'mist',
  },
  {
    id: 'cinder_chills',
    name: 'Volcanic Ash-Fever',
    shortLabel: 'ASH-FEVER',
    cureRecipeId: 'volcanic_berry_confit',
    symptom: 'Alternating sparks and shivers from inhaling rift-volcano cinders.',
    remedyNote: 'Requires Volcanic Berry Confit (Dragonfire + Glaze ×2 Astral).',
    afflictedLine: '"*Hiss-brrr!* Fighting fire with Dragonfire—fetch me Volcanic Berry Confit!"',
    curedLine: '"The ash-fever broke instantly! Pure culinary mastery!"',
    colorHex: '#fb7185',
    effect: 'smoke',
  },
  {
    id: 'siren_whispers',
    name: 'Siren Echo-Buzz',
    shortLabel: 'SIREN ECHOES',
    cureRecipeId: 'simmered_abyssal_bisque',
    symptom: 'Phantom sea-shanties humming louder than the tavern hearth.',
    remedyNote: 'Requires Simmered Abyssal Wing Bisque (Simmer + Swirl ×2).',
    afflictedLine: '"Make the phantom choir stop! Simmer and double-swirl an Abyssal Wing Bisque!"',
    curedLine: '"Peace and quiet at last! That bisque silenced every last echo!"',
    colorHex: '#60a5fa',
    effect: 'bubbles',
  },
  {
    id: 'kraken_sluggishness',
    name: 'Deep-Tide Lead-Limbs',
    shortLabel: 'LEAD-LIMBS',
    cureRecipeId: 'sovereign_kraken_gratin',
    symptom: 'Weighed down as if dragging an anchor across the dining hall.',
    remedyNote: 'Requires Sovereign Kraken Gratin (Simmer + Glaze ×3 Sovereign).',
    afflictedLine: '"Ugh… my arms feel like granite… only Sovereign Glaze ×3 Gratin can lift this!"',
    curedLine: '"Light as a griffin feather! Sovereign Glaze alchemy is unmatched!"',
    colorHex: '#0ea5e9',
    effect: 'drain',
  },
  {
    id: 'ember_sneeze',
    name: 'Spark-Sneeze Malady',
    shortLabel: 'SPARK-SNEEZE',
    cureRecipeId: 'dragonfire_glowcap_skillet',
    symptom: 'Sneezing tiny golden firecrackers every few seconds.',
    remedyNote: 'Requires Dragonfire Glowcap Skillet (Dragonfire + Swirl ×1).',
    afflictedLine: '"AH-CHOO—*POP!* Sorry about the curtains! Quick, a Dragonfire Glowcap Skillet!"',
    curedLine: '"Not a single spark left in my nose! Finest skillet in the sky!"',
    colorHex: '#fb923c',
    effect: 'smoke',
  },
  {
    id: 'feather_faint',
    name: 'Cloud-Drift Faintness',
    shortLabel: 'CLOUD FAINT',
    cureRecipeId: 'gilded_wing_parfait',
    symptom: 'Swooning gently in pastel puffs of cloud-pollen.',
    remedyNote: 'Requires Gilded Wing Parfait (Swirl ×1 + Glaze ×2 Astral).',
    afflictedLine: '"Oh dear… the ceiling looks so fluffy… a Gilded Wing Parfait, please…"',
    curedLine: '"My word, I feel radiant! What an exquisite Astral-glazed parfait!"',
    colorHex: '#e879f9',
    effect: 'bubbles',
  },
  {
    id: 'starfall_exhaustion',
    name: 'Starfall Vitality Drain',
    shortLabel: 'STARFALL DRAIN',
    cureRecipeId: 'cosmic_banquet',
    symptom: 'Sapped of heroic energy by drifting astral comet dust.',
    remedyNote: 'Requires Sky-Island Grand Banquet (Simmer + Glaze ×2 Astral).',
    afflictedLine: '"I can barely lift my tankard… only a simmered, Astral-glazed Grand Banquet will revive me!"',
    curedLine: '"HUZZAH! I feel strong enough to wrestle a sky-kraken!"',
    colorHex: '#f59e0b',
    effect: 'drain',
  },
  {
    id: 'abyssal_tide_fever',
    name: 'Nebula Tide-Fever',
    shortLabel: 'TIDE-FEVER',
    cureRecipeId: 'tidal_moon_chowder',
    symptom: 'Shimmering sea-stars ripple over their cloak from rift-tide fog.',
    remedyNote: 'Requires Tidal Moon Chowder (Simmer + Swirl ×3 + Glaze ×1 Shimmer).',
    afflictedLine: '"My fever rises with the astral tide! Simmer and triple-swirl Tidal Moon Chowder!"',
    curedLine: '"The tide-fever receded on the first spoonful—long live the Hearth Alchemist!"',
    colorHex: '#14b8a6',
    effect: 'stars',
  },
] as const;

export const STORY_GOAL_CURES = 4;

export const STORY_CHAPTERS: readonly StoryChapterDef[] = [
  {
    chapterNumber: 1,
    title: 'The Starfall Miasma',
    minCured: 0,
    summary:
      'A rogue comet dusted the floating island with whimsical curses! Ten wandering travelers are drifting into your oak tavern—and only your tiered Culinary Alchemy can purge their maladies without ruining your tavern reputation.',
    alchemistGoal: 'Diagnose your first afflicted guest, match their exact Ignis/Swirl/Glaze spell tiers, and call "Hands!" for Palmo to cure them.',
  },
  {
    chapterNumber: 2,
    title: 'First Spark of Relief',
    minCured: 1,
    summary:
      'Your first culinary remedy shattered a Starfall curse! Fresh travelers walk into the dining hall as another afflicted guest waves desperately for your cauldron.',
    alchemistGoal: 'Cure a second patron accurately to climb your Tavern Status and unlock rare mythic ingredients.',
  },
  {
    chapterNumber: 3,
    title: 'The Hearth Awakens',
    minCured: 2,
    summary:
      'Two guests restored! Your Purple Cauldron Monster hums with healing resonance—drawing the jealous gaze of The Ashen Orthodoxy, a zealous anti-alchemy sect that condemns cauldron-craft.',
    alchemistGoal: 'Cure a third afflicted patron and prepare for Ashen Orthodoxy inquisitors as your reputation grows!',
  },
  {
    chapterNumber: 4,
    title: 'Last Shadow of the Comet',
    minCured: 3,
    summary:
      'Only one final cure stands between your tavern and triumph over the Starfall Miasma! Meanwhile, Ashen Orthodoxy envoys stalk the sky-lanes to test famous apothecaries.',
    alchemistGoal: 'Cure the fourth patron to earn Grand Hearth Alchemist and withstand Orthodoxy trials!',
  },
  {
    chapterNumber: 5,
    title: 'Grand Hearth Alchemist',
    minCured: 4,
    summary:
      'Victory! Your floating sanctuary shines across the skies, but fame attracts The Ashen Orthodoxy—expect hostile inquisitors or secretly afflicted zealots at least every 6–7 patients served, with demands scaling to your Reputation!',
    alchemistGoal: 'Endless Apothecary Mode: cure travelers, outwit escalating Orthodoxy visits, and reach Legendary Hearth.',
  },
] as const;

export const HERETIC_ENVOYS: readonly HereticEnvoyProfile[] = [
  {
    id: 'malakor',
    name: 'Inquisitor Malakor',
    title: 'Ash-Censer Prelate',
    robeColor: 0x3b1224,
    trimColor: 0xef4444,
    accentColor: 0xf97316,
    hostileQuote:
      '“Profane boiler of sacred Starfall! Pay the Ashen Tithe or prove your heresy with a worthy dish!”',
    secretQuote:
      '“Hush, Alchemist… the sacred miasma burns my lungs. Cure me in secret and my purse is yours!”',
  },
  {
    id: 'cinder_veil',
    name: 'Sister Cinder-Veil',
    title: 'Vowkeeper of the Unboiled',
    robeColor: 0x2f1333,
    trimColor: 0xf43f5e,
    accentColor: 0xfbbf24,
    hostileQuote:
      '“Your bubbling cauldron defies the Unboiled Creed! Satisfy our trial or surrender Gold Crowns!”',
    secretQuote:
      '“Speak not of my visit to the Prelates… brew this remedy quietly and I shall sway the flock in your favor.”',
  },
  {
    id: 'ash_tongue',
    name: 'Deacon Ash-Tongue',
    title: 'Herald of Raw Starfall',
    robeColor: 0x26152b,
    trimColor: 0xe11d48,
    accentColor: 0xfb7185,
    hostileQuote:
      '“The higher your tavern’s fame climbs, the heavier the Orthodoxy’s toll! Cook our trial or pay!”',
    secretQuote:
      '“My sermon voice is failing from Starfall soot! Heal me discreetly—and earn a generous endowment.”',
  },
  {
    id: 'null_flame',
    name: 'Arch-Zealot Null-Flame',
    title: 'Purifier of Cauldrons',
    robeColor: 0x1f0f24,
    trimColor: 0xdc2626,
    accentColor: 0xf59e0b,
    hostileQuote:
      '“By order of the Ashen Orthodoxy, this Hearth stands under Embargo until our demand is met!”',
    secretQuote:
      '“Even an Arch-Zealot bleeds under the comet’s hex… keep my secret and brew this master cure!”',
  },
] as const;

/**
 * Scalable Reputation-tiered demand table for The Ashen Orthodoxy.
 * Higher Tavern Reputation triggers steeper Crown tithes, tougher multi-tier trial dishes,
 * larger victory rewards, and harsher defiance/failure stakes.
 */
export const HERETIC_DEMAND_TIERS: readonly HereticDemandTier[] = [
  {
    rankIndex: 1,
    tierLabel: 'Tier I · Roadside Scorn',
    minRep: 0,
    maxRep: 9,
    titheCrowns: 40,
    minRecipeWeight: 0,
    rewardCrowns: 60,
    rewardRepSteps: 2,
    rewardSkillSteps: 2,
    failCrownsFine: 30,
    failRepSteps: 3,
    defyRepSteps: 2,
  },
  {
    rankIndex: 2,
    tierLabel: 'Tier II · Hearth Audit',
    minRep: 10,
    maxRep: 19,
    titheCrowns: 75,
    minRecipeWeight: 2,
    rewardCrowns: 95,
    rewardRepSteps: 2,
    rewardSkillSteps: 2,
    failCrownsFine: 50,
    failRepSteps: 3,
    defyRepSteps: 3,
  },
  {
    rankIndex: 3,
    tierLabel: 'Tier III · Censer Tithe',
    minRep: 20,
    maxRep: 29,
    titheCrowns: 120,
    minRecipeWeight: 3,
    rewardCrowns: 135,
    rewardRepSteps: 3,
    rewardSkillSteps: 2,
    failCrownsFine: 75,
    failRepSteps: 4,
    defyRepSteps: 4,
  },
  {
    rankIndex: 4,
    tierLabel: 'Tier IV · Inquisitor Ultimatum',
    minRep: 30,
    maxRep: 39,
    titheCrowns: 180,
    minRecipeWeight: 5,
    rewardCrowns: 185,
    rewardRepSteps: 3,
    rewardSkillSteps: 3,
    failCrownsFine: 110,
    failRepSteps: 5,
    defyRepSteps: 5,
  },
  {
    rankIndex: 5,
    tierLabel: 'Tier V · Grand Excommunication',
    minRep: 40,
    maxRep: 49,
    titheCrowns: 260,
    minRecipeWeight: 7,
    rewardCrowns: 250,
    rewardRepSteps: 4,
    rewardSkillSteps: 3,
    failCrownsFine: 150,
    failRepSteps: 6,
    defyRepSteps: 6,
  },
  {
    rankIndex: 6,
    tierLabel: 'Tier VI · Crusade of the Unboiled',
    minRep: 50,
    maxRep: 60,
    titheCrowns: 360,
    minRecipeWeight: 8,
    rewardCrowns: 340,
    rewardRepSteps: 5,
    rewardSkillSteps: 4,
    failCrownsFine: 200,
    failRepSteps: 7,
    defyRepSteps: 7,
  },
] as const;

export function getHereticDemandTierForReputation(reputation: number): HereticDemandTier {
  const rank = getTavernStatusForReputation(reputation);
  return (
    HERETIC_DEMAND_TIERS.find((t) => t.rankIndex === rank.rankIndex) ??
    HERETIC_DEMAND_TIERS[HERETIC_DEMAND_TIERS.length - 1]
  );
}

export function selectHereticDemandRecipe(
  tier: HereticDemandTier,
  rng: () => number,
  excludeRecipeId?: string,
): RecipeDef {
  const nonRare = RECIPES.filter((r) => !r.rare);
  const scored = nonRare.map((recipe) => ({
    recipe,
    complexity: recipeSpellWeight(recipe) + (recipe.required.length >= 3 ? 3 : 0),
  }));
  let eligible = scored.filter(
    (item) => item.complexity >= tier.minRecipeWeight && item.recipe.id !== excludeRecipeId,
  );
  if (eligible.length === 0) {
    eligible = scored.filter((item) => item.complexity >= tier.minRecipeWeight);
  }
  if (eligible.length === 0) {
    // Fallback to highest complexity recipes available
    const maxC = Math.max(...scored.map((s) => s.complexity));
    eligible = scored.filter((s) => s.complexity >= maxC - 2);
  }
  const raw = rng();
  const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
  return eligible[Math.floor(clamped * eligible.length)].recipe;
}

export function getAilmentById(id: AilmentId): AilmentDef {
  const found = AILMENTS.find((a) => a.id === id);
  if (!found) {
    throw new Error(`Unknown ailment: ${id}`);
  }
  return found;
}

export function getAilmentForRecipe(recipeId: string): AilmentDef | undefined {
  return AILMENTS.find((a) => a.cureRecipeId === recipeId);
}

export function getStoryChapterForCures(ailmentsCured: number): StoryChapterDef {
  let active = STORY_CHAPTERS[0];
  for (const ch of STORY_CHAPTERS) {
    if (ailmentsCured >= ch.minCured) {
      active = ch;
    }
  }
  return active;
}

export function heatLevelRank(level: HeatLevel): number {
  if (level === 'dragonfire') return 2;
  if (level === 'simmer') return 1;
  return 0;
}

export function getRecipeSpellRequirementTags(recipe: RecipeDef): string[] {
  const tags: string[] = [];
  if (recipe.requiredHeat === 'simmer') tags.push('Ignis ×1 Simmer');
  else if (recipe.requiredHeat === 'dragonfire') tags.push('Ignis ×2 Dragonfire');
  if (recipe.minStirStacks) tags.push(`Swirl ×${recipe.minStirStacks}`);
  if (recipe.minGlazeStacks) {
    tags.push(`Glaze ×${recipe.minGlazeStacks} ${GLAZE_TIER_LABELS[recipe.minGlazeStacks]}`);
  }
  return tags;
}

export function recipeMeetsSpellContext(recipe: RecipeDef, ctx: SpellContext): boolean {
  if (recipe.requiredHeat) {
    if (heatLevelRank(ctx.heatLevel) < heatLevelRank(recipe.requiredHeat)) return false;
  }
  if (recipe.minStirStacks && ctx.stirStacks < recipe.minStirStacks) return false;
  if (recipe.minGlazeStacks && ctx.glazeStacks < recipe.minGlazeStacks) return false;
  return true;
}

function recipeSpellWeight(recipe: RecipeDef): number {
  const heatW = recipe.requiredHeat ? heatLevelRank(recipe.requiredHeat) * 3 : 0;
  const stirW = (recipe.minStirStacks ?? 0) * 2;
  const glazeW = (recipe.minGlazeStacks ?? 0) * 2;
  return heatW + stirW + glazeW;
}

function buildOrderFromPatronAndAilment(
  orderNum: number,
  patron: PatronProfile,
  ailment: AilmentDef,
): OrderDef {
  const recipe = getRecipeById(ailment.cureRecipeId);
  const spellWeight = recipe ? recipeSpellWeight(recipe) : 0;
  const bonusCrowns =
    recipe && recipe.required.length >= 3
      ? 90
      : spellWeight >= 5
        ? 75
        : spellWeight > 0
          ? 65
          : 50;
  return {
    id: `case-${orderNum}`,
    patronName: patron.name,
    patronTitle: patron.title,
    desiredRecipeId: ailment.cureRecipeId,
    bonusCrowns,
    ailmentId: ailment.id,
    ailmentName: ailment.name,
    ailmentShortLabel: ailment.shortLabel,
    symptom: ailment.symptom,
    afflictedLine: ailment.afflictedLine,
    curedLine: ailment.curedLine,
    ailmentColor: ailment.colorHex,
    ailmentEffect: ailment.effect,
  };
}

export const TAVERN_ORDERS: readonly OrderDef[] = [
  buildOrderFromPatronAndAilment(1, TAVERN_PATRONS[0], AILMENTS[0]),
  buildOrderFromPatronAndAilment(2, TAVERN_PATRONS[1], AILMENTS[1]),
  buildOrderFromPatronAndAilment(3, TAVERN_PATRONS[2], AILMENTS[2]),
  buildOrderFromPatronAndAilment(4, TAVERN_PATRONS[3], AILMENTS[3]),
  buildOrderFromPatronAndAilment(5, TAVERN_PATRONS[4], AILMENTS[5]),
  buildOrderFromPatronAndAilment(6, TAVERN_PATRONS[5], AILMENTS[6]),
];

export const MAX_CAULDRON_INGREDIENTS = 3;
export const MIN_CAULDRON_INGREDIENTS = 2;
export const MIN_PITCH_RAD = -1.15;
export const MAX_PITCH_RAD = 1.15;

export function clampPitchAngle(radians: number): number {
  return Math.max(MIN_PITCH_RAD, Math.min(MAX_PITCH_RAD, radians));
}

export function getIngredientById(id: IngredientId): IngredientDef {
  const found = ALL_INGREDIENTS.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Unknown ingredient: ${id}`);
  }
  return found;
}

export function getRecipeById(id: string): RecipeDef | undefined {
  return RECIPES.find((recipe) => recipe.id === id);
}

export const INGREDIENT_COOKTOP_HINTS: Record<IngredientId, string> = {
  griffin_wing: 'Wing',
  kraken_cutlet: 'Tentacle',
  moonmilk_cheese: 'Cheese',
  glowcap_egg: 'Egg',
  drake_drumstick: 'Drumstick',
  phoenix_spice: 'Solar Jar',
  celestial_dew: 'Aether Vial',
};

export type VRGestureId = 'pinch';

export type PinchStationId =
  | 'ignite'
  | 'stir'
  | 'enchant'
  | 'brew'
  | 'clear'
  | 'call-waiter';

export interface VRGestureSchematicItem {
  id: 'pinch-ingredient' | PinchStationId;
  pose: string;
  action: string;
  detail: string;
  icon: 'pinch' | 'ignite' | 'stir' | 'enchant' | 'brew' | 'clear' | 'bell';
}

export const VR_GESTURE_SCHEMATIC: readonly VRGestureSchematicItem[] = [
  {
    id: 'pinch-ingredient',
    pose: 'DRAG / PINCH',
    action: 'Feed Monster',
    detail: 'Drag & drop any ingredient into the Purple Cauldron Monster (or tap to toggle)',
    icon: 'pinch',
  },
  {
    id: 'ignite',
    pose: 'PINCH IGNIS',
    action: 'Fire Tiers',
    detail: 'Pinch Flame Rune: Warm → Simmer (×1) → Dragonfire (×2) for fiery cures',
    icon: 'ignite',
  },
  {
    id: 'stir',
    pose: 'PINCH SWIRL',
    action: 'Swirl ×1–3',
    detail: 'Pinch Vortex Rune behind cauldron up to ×3 stacks for soufflés & bisques',
    icon: 'stir',
  },
  {
    id: 'enchant',
    pose: 'PINCH GLAZE',
    action: 'Glaze ×1–3',
    detail: 'Pinch Star Rune right of cauldron: Shimmer (×1) → Astral (×2) → Sovereign (×3)',
    icon: 'enchant',
  },
  {
    id: 'brew',
    pose: 'PINCH POT',
    action: 'Brew Remedy',
    detail: 'Pinch the Purple Cauldron Monster when 2–3 ingredients & required tiers are ready',
    icon: 'brew',
  },
  {
    id: 'clear',
    pose: 'PINCH CLEAR',
    action: 'Empty Pot',
    detail: 'Pinch the coral Clear Rune on the back-left cooktop to reset ingredients & spells',
    icon: 'clear',
  },
  {
    id: 'call-waiter',
    pose: 'SAY "HANDS"',
    action: 'Deliver Cure',
    detail: 'Say "Hands" aloud or pinch Service Bell to send Palmo — wrong dishes incur fines!',
    icon: 'bell',
  },
] as const;

const SPELL_PINCH_STEP: Record<SpellId, { target: string; label: string }> = {
  ignite: { target: 'PINCH IGNIS RUNE', label: 'Fire Spell' },
  stir: { target: 'PINCH SWIRL RUNE', label: 'Swirl Spell' },
  enchant: { target: 'PINCH GLAZE RUNE', label: 'Rune Glaze' },
};

export interface OrderDirections {
  chapterLine: string;
  patronLine: string;
  ailmentLine: string;
  symptomQuote: string;
  dishName: string;
  dishSubtitle: string;
  stepsText: string;
}

export interface CauldronPreview {
  matchedRecipe: RecipeDef | null;
  curesActivePatient: boolean;
  missingSpellTags: string[];
  label: string;
}

export function previewCauldronRecipe(snapshot: CookingStateSnapshot): CauldronPreview {
  const heretic = snapshot.activeHereticEncounter;
  const targetRecipeId = heretic ? heretic.demandedRecipeId : snapshot.currentOrder.desiredRecipeId;
  const desired = getRecipeById(targetRecipeId);
  const ctx: SpellContext = {
    heatLevel: snapshot.heatLevel,
    stirStacks: snapshot.stirStacks,
    glazeStacks: snapshot.glazeStacks,
  };

  if (snapshot.selectedIngredients.length < MIN_CAULDRON_INGREDIENTS) {
    return {
      matchedRecipe: null,
      curesActivePatient: false,
      missingSpellTags: [],
      label: 'Add 2–3 ingredients',
    };
  }

  const matched = matchRecipe(snapshot.selectedIngredients, ctx);
  const curesActivePatient = Boolean(
    matched && (matched.id === targetRecipeId || matched.rare),
  );

  // Check if player has the exact base ingredients for the active order, just missing spell tiers
  const missingSpellTags: string[] = [];
  if (
    desired &&
    !curesActivePatient &&
    desired.required.every((req) => snapshot.selectedIngredients.includes(req))
  ) {
    if (desired.requiredHeat && heatLevelRank(ctx.heatLevel) < heatLevelRank(desired.requiredHeat)) {
      missingSpellTags.push(
        desired.requiredHeat === 'dragonfire' ? 'Ignis ×2 Dragonfire' : 'Ignis ×1 Simmer',
      );
    }
    if (desired.minStirStacks && ctx.stirStacks < desired.minStirStacks) {
      missingSpellTags.push(`Swirl ×${desired.minStirStacks}`);
    }
    if (desired.minGlazeStacks && ctx.glazeStacks < desired.minGlazeStacks) {
      missingSpellTags.push(
        `Glaze ×${desired.minGlazeStacks} ${GLAZE_TIER_LABELS[desired.minGlazeStacks]}`,
      );
    }
  }

  const label = matched
    ? curesActivePatient
      ? `✓ CURE READY: ${matched.name}`
      : missingSpellTags.length > 0
        ? `${matched.name} (Need ${missingSpellTags.join(' + ')} for Cure!)`
        : `⚠ ${matched.name} (Wrong Remedy!)`
    : missingSpellTags.length > 0
      ? `Needs ${missingSpellTags.join(' + ')} for ${desired?.name ?? 'Cure'}`
      : '⚠ Sky-Island Cosmic Stew (Wrong Remedy!)';

  return {
    matchedRecipe: matched,
    curesActivePatient,
    missingSpellTags,
    label,
  };
}

export interface CompactHudCheckItem {
  label: string;
  done: boolean;
  required: boolean;
}

export interface CompactHudBrief {
  patronName: string;
  ailmentShort: string;
  ailmentColor: string;
  cureName: string;
  shortRankLabel: string;
  ingredientChecks: CompactHudCheckItem[];
  spellChecks: CompactHudCheckItem[];
  formulaLine: string;
  statsLine: string;
  cureReadyInPot: boolean;
  dishPlated: boolean;
  isHereticVisit: boolean;
  hereticDisposition: HereticDisposition | null;
}

const SHORT_RANK_LABELS: Record<string, string> = {
  disgraced: 'Disgraced',
  dubious: 'Dubious',
  humble: 'Humble',
  respected: 'Respected',
  renowned: 'Renowned',
  legendary: 'Legendary',
};

/**
 * Produces ultra-concise, low-wordiness HUD readouts (essential stats + live
 * ingredient/spell checklist) designed for a single unobtrusive HUD surface.
 */
export function buildCompactHudBrief(snapshot: CookingStateSnapshot): CompactHudBrief {
  const heretic = snapshot.activeHereticEncounter;
  const order = snapshot.currentOrder;
  const targetRecipeId = heretic ? heretic.demandedRecipeId : order.desiredRecipeId;
  const recipe = getRecipeById(targetRecipeId);
  const cureName = recipe ? recipe.name : 'Alchemical Remedy';
  const shortRankLabel = SHORT_RANK_LABELS[snapshot.tavernRank.id] ?? snapshot.tavernRank.label;

  const dishCuresOrder = Boolean(
    snapshot.readyDish &&
      ((recipe ? snapshot.readyDish.recipeId === recipe.id : false) ||
        snapshot.readyDish.isRare),
  );
  const preview = previewCauldronRecipe(snapshot);

  const ingredientChecks: CompactHudCheckItem[] = (recipe?.required ?? []).map((ingId) => {
    const ing = getIngredientById(ingId);
    const done = dishCuresOrder || snapshot.selectedIngredients.includes(ingId);
    return { label: ing.shortName, done, required: true };
  });

  const spellChecks: CompactHudCheckItem[] = [];
  if (recipe?.requiredHeat) {
    const met =
      dishCuresOrder ||
      heatLevelRank(snapshot.heatLevel) >= heatLevelRank(recipe.requiredHeat);
    spellChecks.push({
      label: recipe.requiredHeat === 'dragonfire' ? 'Ignis ×2' : 'Ignis ×1',
      done: met,
      required: true,
    });
  }
  if (recipe?.minStirStacks) {
    spellChecks.push({
      label: `Swirl ×${recipe.minStirStacks}`,
      done: dishCuresOrder || snapshot.stirStacks >= recipe.minStirStacks,
      required: true,
    });
  }
  if (recipe?.minGlazeStacks) {
    spellChecks.push({
      label: `Glaze ×${recipe.minGlazeStacks}`,
      done: dishCuresOrder || snapshot.glazeStacks >= recipe.minGlazeStacks,
      required: true,
    });
  }
  if (spellChecks.length === 0 && recipe?.preferredSpell) {
    const spellLabel =
      recipe.preferredSpell === 'ignite'
        ? 'Ignis (+25)'
        : recipe.preferredSpell === 'stir'
          ? 'Swirl (+25)'
          : 'Glaze (+25)';
    spellChecks.push({
      label: spellLabel,
      done: dishCuresOrder || snapshot.activeSpells.includes(recipe.preferredSpell),
      required: false,
    });
  }

  const ingStr = ingredientChecks.map((i) => `${i.done ? '✓' : '○'} ${i.label}`).join(' + ');
  const spellStr = spellChecks.map((s) => `${s.done ? '✓' : '○'} ${s.label}`).join(' · ');
  const formulaLine = snapshot.readyDish
    ? `Plated: ${snapshot.readyDish.name} — Say "Hands!"`
    : spellStr
      ? `${ingStr}  ·  ${spellStr}`
      : ingStr;

  const curedStr = snapshot.storyCompleted
    ? `${snapshot.ailmentsCured}★`
    : `${snapshot.ailmentsCured}/${snapshot.storyGoalCures}`;
  const repStepStr = snapshot.nextTavernRank
    ? `${snapshot.repRankProgress}/${snapshot.repRankGoal}`
    : 'MAX';
  const skillStepStr =
    snapshot.skillLevel < snapshot.maxSkillLevel
      ? `${snapshot.skillProgress}/${snapshot.skillProgressGoal}`
      : 'MAX';
  const statsLine = `Cured ${curedStr}  ·  ${snapshot.crowns} Cr  ·  ${shortRankLabel} ${repStepStr}  ·  Lv.${snapshot.skillLevel} (${skillStepStr})`;

  return {
    patronName: heretic ? heretic.envoy.name : order.patronName,
    ailmentShort: heretic
      ? heretic.disposition === 'hostile_ultimatum'
        ? 'HERETIC'
        : 'CONVERT'
      : order.ailmentShortLabel,
    ailmentColor: heretic
      ? heretic.disposition === 'hostile_ultimatum'
        ? '#f43f5e'
        : '#f59e0b'
      : order.ailmentColor,
    cureName,
    shortRankLabel,
    ingredientChecks,
    spellChecks,
    formulaLine,
    statsLine,
    cureReadyInPot: !snapshot.readyDish && preview.curesActivePatient,
    dishPlated: Boolean(snapshot.readyDish),
    isHereticVisit: Boolean(heretic),
    hereticDisposition: heretic?.disposition ?? null,
  };
}

/**
 * Generates concise, high-readability Patient Diagnosis & Cure Directions exclusively for the
 * currently afflicted NPC, including exact required Ignis/Swirl/Glaze tiers.
 */
export function buildOrderDirections(snapshot: CookingStateSnapshot): OrderDirections {
  const order = snapshot.currentOrder;
  const recipe = getRecipeById(order.desiredRecipeId);
  const dishName = recipe ? recipe.name : 'Alchemical Remedy';
  const dishSubtitle = recipe ? recipe.description : 'Restorative sky-island delicacy.';
  const chapterLine = `CH. ${snapshot.currentChapter.chapterNumber} · ${snapshot.currentChapter.title.toUpperCase()}  (${Math.min(snapshot.ailmentsCured, snapshot.storyGoalCures)}/${snapshot.storyGoalCures} CURED · ${snapshot.tavernRank.label.toUpperCase()})`;
  const patronLine = `${order.patronName} (${order.patronTitle})  ·  +${order.bonusCrowns} Cr Cure Bonus`;
  const ailmentLine = `AILMENT: ${order.ailmentName}`;
  const symptomQuote = order.afflictedLine;

  if (!recipe) {
    return {
      chapterLine,
      patronLine,
      ailmentLine,
      symptomQuote,
      dishName,
      dishSubtitle,
      stepsText:
        '1. PINCH: 2–3 Ingredients\n2. PINCH CAULDRON: Brew Remedy\n3. SAY "HANDS" or PINCH BELL: Cure Patient',
    };
  }

  const dishCuresOrder = Boolean(
    snapshot.readyDish &&
      (snapshot.readyDish.recipeId === recipe.id || snapshot.readyDish.isRare),
  );
  const lines: string[] = [];

  const ingParts = recipe.required.map((ingId) => {
    const ing = getIngredientById(ingId);
    const done = dishCuresOrder || snapshot.selectedIngredients.includes(ingId);
    return `${done ? '✓' : '○'} ${ing.shortName} (${INGREDIENT_COOKTOP_HINTS[ingId]})`;
  });
  lines.push(`1. PINCH:  ${ingParts.join('  +  ')}`);

  const hasTierReqs = Boolean(
    recipe.requiredHeat || recipe.minStirStacks || recipe.minGlazeStacks,
  );
  if (hasTierReqs) {
    const tierChecks: string[] = [];
    if (recipe.requiredHeat) {
      const met =
        dishCuresOrder ||
        heatLevelRank(snapshot.heatLevel) >= heatLevelRank(recipe.requiredHeat);
      const label =
        recipe.requiredHeat === 'dragonfire' ? 'Ignis ×2 (Dragonfire)' : 'Ignis ×1 (Simmer)';
      tierChecks.push(`${met ? '✓' : '○'} ${label}`);
    }
    if (recipe.minStirStacks) {
      const met = dishCuresOrder || snapshot.stirStacks >= recipe.minStirStacks;
      tierChecks.push(`${met ? '✓' : '○'} Swirl ×${recipe.minStirStacks}`);
    }
    if (recipe.minGlazeStacks) {
      const met = dishCuresOrder || snapshot.glazeStacks >= recipe.minGlazeStacks;
      tierChecks.push(
        `${met ? '✓' : '○'} Glaze ×${recipe.minGlazeStacks} (${GLAZE_TIER_LABELS[recipe.minGlazeStacks]})`,
      );
    }
    lines.push(`2. SPELL TIERS (REQ):  ${tierChecks.join('  +  ')}`);
  } else if (recipe.preferredSpell) {
    const spellDone =
      dishCuresOrder || snapshot.activeSpells.includes(recipe.preferredSpell);
    const spellInfo = SPELL_PINCH_STEP[recipe.preferredSpell];
    lines.push(
      `2. ${spellInfo.target}:  ${spellDone ? '✓' : '○'} ${spellInfo.label} (+25 Cr)`,
    );
  }

  const brewStepNum = hasTierReqs || recipe.preferredSpell ? 3 : 2;
  const serveStepNum = brewStepNum + 1;

  lines.push(
    `${brewStepNum}. PINCH CAULDRON:  ${dishCuresOrder ? '✓ Cure Ready!' : '○ Brew Remedy'}`,
  );
  lines.push(`${serveStepNum}. SAY "HANDS" / BELL:  ○ Deliver Cure (Wrong dish = Fine & Rep Loss!)`);

  return {
    chapterLine,
    patronLine,
    ailmentLine,
    symptomQuote,
    dishName,
    dishSubtitle,
    stepsText: lines.join('\n'),
  };
}

/**
 * Strictly parses a speech transcript for the exact word "Hands" only.
 * Ignores all other words (including "hand", "hans", "waiter", "service", etc.).
 */
export function parseVoiceCommand(transcript: string): 'call_waiter' | null {
  const normalized = transcript.toLowerCase().replace(/[^a-z0-9\s']/g, ' ').trim();
  if (!normalized) return null;

  if (/\bhands\b/.test(normalized)) {
    return 'call_waiter';
  }
  return null;
}

export function matchRecipe(
  selected: IngredientId[],
  spellContext?: Partial<SpellContext>,
): RecipeDef | null {
  if (selected.length < MIN_CAULDRON_INGREDIENTS) return null;
  const set = new Set(selected);
  const ctx: SpellContext = {
    heatLevel: spellContext?.heatLevel ?? 'warm',
    stirStacks: spellContext?.stirStacks ?? 0,
    glazeStacks: spellContext?.glazeStacks ?? 0,
  };

  // Prefer rare -> 3-ingredient -> higher spell-tier matches first
  const sorted = [...RECIPES].sort((a, b) => {
    const rareDiff = Number(Boolean(b.rare)) - Number(Boolean(a.rare));
    if (rareDiff !== 0) return rareDiff;
    const lenDiff = b.required.length - a.required.length;
    if (lenDiff !== 0) return lenDiff;
    return recipeSpellWeight(b) - recipeSpellWeight(a);
  });

  for (const recipe of sorted) {
    if (
      recipe.required.every((req) => set.has(req)) &&
      recipeMeetsSpellContext(recipe, ctx)
    ) {
      return recipe;
    }
  }
  return null;
}

export interface CookingEngineOptions {
  /** Custom RNG returning [0, 1) for deterministic testing. Defaults to Math.random. */
  rng?: () => number;
  /** When false, walks fixed TAVERN_ORDERS sequentially (useful for fixed recipe tests). Defaults to true. */
  randomizeOrders?: boolean;
  /** Enable random Ashen Orthodoxy heretic visits (at least every 6-7 patients served). Defaults to true. */
  enableHereticVisits?: boolean;
  /** Optional fixed interval (in patients served) for deterministic Heretic Visit tests. */
  hereticVisitInterval?: number;
}

export interface ServeDishResult {
  ok: boolean;
  earnedCrowns: number;
  crownsDelta: number;
  reputationDelta: number;
  skillDelta: number;
  skillProgressDelta: number;
  skillLeveledUp: boolean;
  unlockedSkillBoon: SkillLevelBoon | null;
  rankPromoted: boolean;
  unlockedRankBoon: TavernStatusRank | null;
  rankDropped: boolean;
  previousRank: TavernStatusRank;
  newRank: TavernStatusRank;
  consequenceType: ConsequenceKind;
  matchedOrder: boolean;
  curedAilment: boolean;
  wasPanacea: boolean;
  curedEntry?: CureLogEntry;
  incidentEntry?: ConsequenceLogEntry;
  newArrivedPatron?: PatronProfile | null;
  wasHereticServe: boolean;
  hereticOutcome?: HereticResolutionOutcome;
  hereticLogEntry?: HereticLogEntry;
  hereticTriggered?: HereticEncounterState | null;
  chapterAdvanced: boolean;
  storyJustCompleted: boolean;
  dish?: CraftedDish;
}

export class CookingEngine {
  private readonly rng: () => number;
  private readonly randomizeOrders: boolean;
  private readonly enableHereticVisits: boolean;
  private readonly fixedHereticInterval: number | null;

  private selectedIngredients: IngredientId[] = [];
  private unlockedRare = new Set<IngredientId>();
  private activeSpells = new Set<SpellId>();
  private heatLevel: HeatLevel = 'warm';
  private stirStacks = 0;
  private glazeStacks = 0;
  private readyDish: CraftedDish | null = null;
  private crowns = INITIAL_CROWNS;
  private reputation = INITIAL_REPUTATION;
  private skillLevel = INITIAL_SKILL_LEVEL;
  private skillProgress = 0;
  private cureStreak = 0;
  private mistakesMade = 0;
  private dishesBrewed = 0;
  private dishesServed = 0;
  private ailmentsCured = 0;
  private discoveredRecipes = new Set<string>();
  private curedPatronNames = new Set<string>();
  private cureHistory: CureLogEntry[] = [];
  private consequenceHistory: ConsequenceLogEntry[] = [];
  private seatedPatrons: string[] = [];
  private lastArrivedPatron: PatronProfile | null = null;
  private orderIndex = 0;
  private caseCounter = 0;
  private incidentCounter = 0;
  private currentOrder: OrderDef;
  private dishCounter = 0;
  private lastEventMessage: string;
  private recentlyUnlocked: IngredientId[] = [];
  private activeHereticEncounter: HereticEncounterState | null = null;
  private patientsServedSinceHeretic = 0;
  private nextHereticVisitAt = 6;
  private hereticVisitsCount = 0;
  private hereticTrialsWon = 0;
  private hereticHistory: HereticLogEntry[] = [];

  constructor(options: CookingEngineOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.randomizeOrders = options.randomizeOrders ?? true;
    this.enableHereticVisits = options.enableHereticVisits ?? true;
    this.fixedHereticInterval =
      options.hereticVisitInterval !== undefined
        ? Math.max(1, Math.min(HERETIC_MAX_VISIT_INTERVAL, Math.round(options.hereticVisitInterval)))
        : null;
    this.nextHereticVisitAt = this.rollNextHereticInterval();
    this.currentOrder = this.rollNextPatient(null, null);
    this.initSeatedPatrons();
    const cureRecipe = getRecipeById(this.currentOrder.desiredRecipeId);
    this.lastEventMessage = `Starfall Miasma struck! ${this.currentOrder.patronName} has ${this.currentOrder.ailmentName} — brew ${cureRecipe?.name ?? 'a remedy'} to cure them!`;
  }

  private rollNextHereticInterval(): number {
    if (this.fixedHereticInterval !== null) {
      return this.fixedHereticInterval;
    }
    const span = HERETIC_MAX_VISIT_INTERVAL - HERETIC_MIN_VISIT_INTERVAL + 1;
    const raw = this.rng();
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
    return HERETIC_MIN_VISIT_INTERVAL + Math.floor(clamped * span);
  }

  private pickRandom<T>(items: readonly T[]): T {
    const raw = this.rng();
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
    return items[Math.floor(clamped * items.length)];
  }

  private initSeatedPatrons(): void {
    const seats: string[] = [this.currentOrder.patronName];
    const remaining = TAVERN_PATRONS.map((p) => p.name).filter(
      (n) => n !== this.currentOrder.patronName,
    );
    while (seats.length < SEATED_PATRON_COUNT && remaining.length > 0) {
      const idx = Math.floor(
        Math.max(0, Math.min(0.999999, this.rng())) * remaining.length,
      );
      seats.push(remaining.splice(idx, 1)[0]);
    }
    this.seatedPatrons = seats;
  }

  private rotateArrivingPatron(nextPatientName: string): PatronProfile | null {
    let arrivedName: string | null = null;

    if (!this.seatedPatrons.includes(nextPatientName)) {
      // Seat the newly arriving afflicted patient at a non-active stool!
      const replaceIndex = this.seatedPatrons.findIndex(
        (name) => name !== this.currentOrder.patronName,
      );
      if (replaceIndex >= 0) {
        this.seatedPatrons[replaceIndex] = nextPatientName;
      } else if (this.seatedPatrons.length < SEATED_PATRON_COUNT) {
        this.seatedPatrons.push(nextPatientName);
      } else {
        this.seatedPatrons[0] = nextPatientName;
      }
      arrivedName = nextPatientName;
    } else {
      // Bring in a random fresh traveler from the unseated roster so the dining hall feels alive!
      const unseated = TAVERN_PATRONS.filter(
        (p) => !this.seatedPatrons.includes(p.name),
      );
      if (unseated.length > 0) {
        const newcomer = this.pickRandom(unseated);
        const healthyIndices = this.seatedPatrons
          .map((name, idx) => ({ name, idx }))
          .filter((item) => item.name !== nextPatientName);
        if (healthyIndices.length > 0) {
          const target = this.pickRandom(healthyIndices);
          this.seatedPatrons[target.idx] = newcomer.name;
          arrivedName = newcomer.name;
        }
      }
    }

    this.lastArrivedPatron = arrivedName ? getPatronByName(arrivedName) ?? null : null;
    return this.lastArrivedPatron;
  }

  private rollNextPatient(
    prevPatronName: string | null,
    prevAilmentId: AilmentId | null,
  ): OrderDef {
    if (!this.randomizeOrders) {
      const fixed = TAVERN_ORDERS[this.orderIndex % TAVERN_ORDERS.length];
      this.orderIndex = (this.orderIndex + 1) % TAVERN_ORDERS.length;
      return fixed;
    }

    // Prioritize uncured patrons from the 10-patron roster so every arrival feels fresh
    const uncuredPatrons = TAVERN_PATRONS.filter(
      (p) => !this.curedPatronNames.has(p.name) && p.name !== prevPatronName,
    );
    const fallbackPatrons = TAVERN_PATRONS.filter((p) => p.name !== prevPatronName);
    const patronPool = uncuredPatrons.length > 0 ? uncuredPatrons : fallbackPatrons;
    const patron = this.pickRandom(patronPool);

    // Pick a fresh random ailment across all 15 ailments (never repeating the last one)
    // On the very first patient, favor a rich mix while still showcasing tiered spells early!
    const ailmentPool = AILMENTS.filter((a) => a.id !== prevAilmentId);
    const ailment = this.pickRandom(ailmentPool.length > 0 ? ailmentPool : AILMENTS);

    this.caseCounter += 1;
    return buildOrderFromPatronAndAilment(this.caseCounter, patron, ailment);
  }

  getSnapshot(): CookingStateSnapshot {
    const tavernRank = getTavernStatusForReputation(this.reputation);
    const repProg = getRepRankProgress(this.reputation);
    return {
      selectedIngredients: [...this.selectedIngredients],
      unlockedRare: [...this.unlockedRare],
      activeSpells: [...this.activeSpells],
      heatLevel: this.heatLevel,
      stirStacks: this.stirStacks,
      glazeStacks: this.glazeStacks,
      potency: this.computePotency(),
      readyDish: this.readyDish ? { ...this.readyDish } : null,
      crowns: this.crowns,
      reputation: this.reputation,
      maxReputation: MAX_REPUTATION,
      repRankProgress: repProg.current,
      repRankGoal: repProg.goal,
      tavernRank,
      nextTavernRank: getNextTavernRank(this.reputation),
      skillLevel: this.skillLevel,
      maxSkillLevel: MAX_SKILL_LEVEL,
      skillProgress: this.skillProgress,
      skillProgressGoal: SKILL_XP_PER_LEVEL,
      skillTitle: getSkillTitle(this.skillLevel),
      activeSkillBoons: getActiveSkillBoons(this.skillLevel),
      nextSkillBoon: getNextSkillBoon(this.skillLevel),
      cureStreak: this.cureStreak,
      mistakesMade: this.mistakesMade,
      dishesBrewed: this.dishesBrewed,
      dishesServed: this.dishesServed,
      ailmentsCured: this.ailmentsCured,
      storyGoalCures: STORY_GOAL_CURES,
      storyCompleted: this.ailmentsCured >= STORY_GOAL_CURES,
      currentChapter: getStoryChapterForCures(this.ailmentsCured),
      cureHistory: this.cureHistory.map((entry) => ({ ...entry })),
      consequenceHistory: this.consequenceHistory.map((entry) => ({ ...entry })),
      seatedPatrons: [...this.seatedPatrons],
      lastArrivedPatron: this.lastArrivedPatron ? { ...this.lastArrivedPatron } : null,
      discoveredRecipes: [...this.discoveredRecipes],
      currentOrder: { ...this.currentOrder },
      activeHereticEncounter: this.activeHereticEncounter
        ? {
            ...this.activeHereticEncounter,
            envoy: { ...this.activeHereticEncounter.envoy },
            tier: { ...this.activeHereticEncounter.tier },
          }
        : null,
      patientsServedSinceHeretic: this.patientsServedSinceHeretic,
      nextHereticVisitAt: this.nextHereticVisitAt,
      hereticVisitsCount: this.hereticVisitsCount,
      hereticTrialsWon: this.hereticTrialsWon,
      hereticHistory: this.hereticHistory.map((h) => ({ ...h })),
      lastEventMessage: this.lastEventMessage,
      recentlyUnlocked: [...this.recentlyUnlocked],
    };
  }

  /**
   * Triggers a visit from The Ashen Orthodoxy, scaling Crown tithes, recipe complexity,
   * and Rep stakes directly from current Tavern Reputation.
   */
  triggerHereticEncounterNow(forcedDisposition?: HereticDisposition): HereticEncounterState {
    this.hereticVisitsCount += 1;
    const envoy = this.pickRandom(HERETIC_ENVOYS);
    const tier = getHereticDemandTierForReputation(this.reputation);
    const disposition: HereticDisposition =
      forcedDisposition ?? (this.rng() < 0.6 ? 'hostile_ultimatum' : 'secret_convert');
    const demanded = selectHereticDemandRecipe(
      tier,
      this.rng,
      this.currentOrder.desiredRecipeId,
    );

    const isHostile = disposition === 'hostile_ultimatum';
    const titheCrowns = isHostile
      ? tier.titheCrowns
      : Math.max(25, Math.round(tier.titheCrowns * 0.75));
    const rewardCrowns = isHostile ? tier.rewardCrowns : tier.rewardCrowns + 40;
    const defyRepSteps = isHostile ? tier.defyRepSteps : Math.max(1, tier.defyRepSteps - 1);

    const encounter: HereticEncounterState = {
      id: `heretic-${this.hereticVisitsCount}`,
      envoy,
      disposition,
      tier,
      demandedRecipeId: demanded.id,
      demandedRecipeName: demanded.name,
      titheCrowns,
      rewardCrowns,
      rewardRepSteps: tier.rewardRepSteps,
      rewardSkillSteps: tier.rewardSkillSteps,
      failCrownsFine: tier.failCrownsFine,
      failRepSteps: tier.failRepSteps,
      defyRepSteps,
      headline: isHostile
        ? `${HERETIC_FACTION_NAME} Embargo — ${tier.tierLabel}`
        : `Secret Zealot Plea — ${tier.tierLabel}`,
      quote: isHostile ? envoy.hostileQuote : envoy.secretQuote,
      attemptsFailed: 0,
    };

    this.activeHereticEncounter = encounter;
    this.patientsServedSinceHeretic = 0;
    this.nextHereticVisitAt = this.rollNextHereticInterval();
    this.lastEventMessage = isHostile
      ? `⚠ ${envoy.name} (${HERETIC_FACTION_NAME}) demands ${demanded.name} or ${titheCrowns} Cr Tithe!`
      : `✦ ${envoy.name} seeks a secret ${demanded.name} cure (+${rewardCrowns} Cr & +${tier.rewardRepSteps}/10 Rep)!`;
    return { ...encounter, envoy: { ...envoy }, tier: { ...tier } };
  }

  /**
   * Resolves an active Ashen Orthodoxy visit by paying their Reputation-scaled Crown Tithe.
   */
  payHereticTithe(): HereticResolutionResult {
    const encounter = this.activeHereticEncounter;
    const currentRank = getTavernStatusForReputation(this.reputation);
    if (!encounter) {
      return {
        ok: false,
        reason: 'no_heretic',
        crownsDelta: 0,
        reputationDelta: 0,
        rankDropped: false,
        rankPromoted: false,
        newRank: currentRank,
      };
    }
    if (this.crowns < encounter.titheCrowns) {
      this.lastEventMessage = `Need ${encounter.titheCrowns} Cr for the Ashen Tithe (have ${this.crowns} Cr) — cook ${encounter.demandedRecipeName} or Defy!`;
      return {
        ok: false,
        reason: 'insufficient_crowns',
        crownsDelta: 0,
        reputationDelta: 0,
        rankDropped: false,
        rankPromoted: false,
        newRank: currentRank,
      };
    }

    this.crowns -= encounter.titheCrowns;
    const crownsDelta = -encounter.titheCrowns;
    const logEntry: HereticLogEntry = {
      id: `hlog-${this.hereticHistory.length + 1}`,
      envoyName: encounter.envoy.name,
      disposition: encounter.disposition,
      outcome: 'tithe_paid',
      tierLabel: encounter.tier.tierLabel,
      crownsDelta,
      reputationDelta: 0,
      summary: `Paid ${encounter.titheCrowns} Cr Tithe to ${encounter.envoy.name} (${encounter.tier.tierLabel}) — Tavern Reputation preserved.`,
    };
    this.hereticHistory.unshift(logEntry);
    this.activeHereticEncounter = null;
    this.lastEventMessage = `Paid ${encounter.titheCrowns} Cr Tithe to ${encounter.envoy.name}. Embargo lifted; Reputation untouched.`;
    return {
      ok: true,
      outcome: 'tithe_paid',
      envoyName: encounter.envoy.name,
      crownsDelta,
      reputationDelta: 0,
      rankDropped: false,
      rankPromoted: false,
      newRank: currentRank,
      logEntry,
    };
  }

  /**
   * Dismisses an active Ashen Orthodoxy envoy by defying their demand: keeps Crowns intact,
   * but suffers Reputation loss from their public sermons.
   */
  defyHereticEncounter(): HereticResolutionResult {
    const encounter = this.activeHereticEncounter;
    const previousRank = getTavernStatusForReputation(this.reputation);
    if (!encounter) {
      return {
        ok: false,
        reason: 'no_heretic',
        crownsDelta: 0,
        reputationDelta: 0,
        rankDropped: false,
        rankPromoted: false,
        newRank: previousRank,
      };
    }

    const repLoss =
      previousRank.rankIndex >= 5
        ? Math.max(1, encounter.defyRepSteps - 1)
        : encounter.defyRepSteps;
    const prevRep = this.reputation;
    this.reputation = Math.max(0, this.reputation - repLoss);
    const reputationDelta = this.reputation - prevRep;
    const newRank = getTavernStatusForReputation(this.reputation);
    const rankDropped = newRank.minRep < previousRank.minRep;

    const logEntry: HereticLogEntry = {
      id: `hlog-${this.hereticHistory.length + 1}`,
      envoyName: encounter.envoy.name,
      disposition: encounter.disposition,
      outcome: 'defied',
      tierLabel: encounter.tier.tierLabel,
      crownsDelta: 0,
      reputationDelta,
      summary: `Defied ${encounter.envoy.name} (${encounter.tier.tierLabel}) — saved ${encounter.titheCrowns} Cr, but Orthodoxy sermons cost ${reputationDelta}/10 Rep${rankDropped ? ` (→ ${newRank.label})` : ''}.`,
    };
    this.hereticHistory.unshift(logEntry);
    this.activeHereticEncounter = null;
    this.lastEventMessage = `Defied ${encounter.envoy.name}! Saved Crowns, but lost ${Math.abs(reputationDelta)}/10 Rep${rankDropped ? ` · Demoted to ${newRank.label}` : ''}.`;
    return {
      ok: true,
      outcome: 'defied',
      envoyName: encounter.envoy.name,
      crownsDelta: 0,
      reputationDelta,
      rankDropped,
      rankPromoted: false,
      newRank,
      logEntry,
    };
  }

  isIngredientUnlocked(id: IngredientId): boolean {
    const def = getIngredientById(id);
    if (def.rarity === 'base') return true;
    return this.unlockedRare.has(id);
  }

  selectIngredient(id: IngredientId): { ok: boolean; reason?: string } {
    this.recentlyUnlocked = [];
    if (!this.isIngredientUnlocked(id)) {
      this.lastEventMessage = `${getIngredientById(id).name} is still locked. Check the Grimoire Guide!`;
      return { ok: false, reason: 'locked' };
    }
    if (this.selectedIngredients.includes(id)) {
      this.selectedIngredients = this.selectedIngredients.filter((item) => item !== id);
      this.lastEventMessage = `Removed ${getIngredientById(id).shortName} from the cauldron.`;
      return { ok: true };
    }
    if (this.selectedIngredients.length >= MAX_CAULDRON_INGREDIENTS) {
      this.lastEventMessage = 'Cauldron holds 3 ingredients. Brew or clear to swap.';
      return { ok: false, reason: 'full' };
    }
    this.selectedIngredients.push(id);
    this.lastEventMessage = `Fed ${getIngredientById(id).name} to the Cauldron Monster (${this.selectedIngredients.length}/${MAX_CAULDRON_INGREDIENTS}).`;
    return { ok: true };
  }

  addIngredient(id: IngredientId): { ok: boolean; reason?: 'locked' | 'already_added' | 'full' } {
    this.recentlyUnlocked = [];
    if (!this.isIngredientUnlocked(id)) {
      this.lastEventMessage = `${getIngredientById(id).name} is still locked. Check the Grimoire Guide!`;
      return { ok: false, reason: 'locked' };
    }
    if (this.selectedIngredients.includes(id)) {
      this.lastEventMessage = `${getIngredientById(id).shortName} is already bubbling inside the Cauldron Monster!`;
      return { ok: false, reason: 'already_added' };
    }
    if (this.selectedIngredients.length >= MAX_CAULDRON_INGREDIENTS) {
      this.lastEventMessage = 'Cauldron Monster is full (3/3)! Pinch it to brew or clear to swap.';
      return { ok: false, reason: 'full' };
    }
    this.selectedIngredients.push(id);
    this.lastEventMessage = `Chomp! Fed ${getIngredientById(id).name} to the Cauldron Monster (${this.selectedIngredients.length}/${MAX_CAULDRON_INGREDIENTS}).`;
    return { ok: true };
  }

  clearCauldron(): void {
    this.selectedIngredients = [];
    this.activeSpells.clear();
    this.heatLevel = 'warm';
    this.stirStacks = 0;
    this.glazeStacks = 0;
    this.recentlyUnlocked = [];
    this.lastEventMessage = 'Cauldron emptied. Choose fresh curative ingredients and spell tiers.';
  }

  castSpell(spell: SpellId): { ok: boolean; message: string } {
    this.recentlyUnlocked = [];
    this.activeSpells.add(spell);

    if (spell === 'ignite') {
      if (this.heatLevel === 'warm') this.heatLevel = 'simmer';
      else if (this.heatLevel === 'simmer') this.heatLevel = 'dragonfire';
      const label =
        this.heatLevel === 'dragonfire' ? 'Dragonfire (Tier 2)' : 'Golden Simmer (Tier 1)';
      this.lastEventMessage = `Ignis Hearth cast! Cauldron flames roar at ${label}.`;
    } else if (spell === 'stir') {
      this.stirStacks = Math.min(3, this.stirStacks + 1);
      this.lastEventMessage = `Arcane Swirl cast! Vortex resonance tier ${this.stirStacks}/3.`;
    } else if (spell === 'enchant') {
      this.glazeStacks = Math.min(3, this.glazeStacks + 1);
      const glazeLabel = GLAZE_TIER_LABELS[this.glazeStacks];
      const glazeBonus = GLAZE_TIER_BONUSES[this.glazeStacks];
      this.lastEventMessage = `Rune Glaze cast! Tier ${this.glazeStacks}/3 — ${glazeLabel} Glaze (+${glazeBonus}%).`;
    }
    return { ok: true, message: this.lastEventMessage };
  }

  computePotency(): number {
    // Skill Lv.1 Boon ("Steady Ladle"): +5% base potency
    let potency = 100 + (this.skillLevel >= 1 ? 5 : 0);

    // Tavern Rank Boons: Trusted Tonic (+10%), Patron's Generosity (+15%), Golden Sanctuary (+25%)
    const rank = getTavernStatusForReputation(this.reputation);
    if (rank.rankIndex >= 6) potency += 25;
    else if (rank.rankIndex >= 5) potency += 15;
    else if (rank.rankIndex >= 4) potency += 10;

    // Ignis + Skill Lv.4 Boon ("Ember Affinity": +10% extra on Simmer/Dragonfire)
    const emberBonus = this.skillLevel >= 4 ? 10 : 0;
    if (this.heatLevel === 'simmer') potency += 15 + emberBonus;
    if (this.heatLevel === 'dragonfire') potency += 35 + emberBonus;

    // Swirl + Skill Lv.3 Boon ("Swirl Mastery": +4% extra per stack)
    const swirlPerStack = 18 + (this.skillLevel >= 3 ? 4 : 0);
    potency += this.stirStacks * swirlPerStack;

    // Glaze + Skill Lv.5 Boon ("Glaze Polish": +10% extra when glazed)
    potency += GLAZE_TIER_BONUSES[this.glazeStacks] ?? 0;
    if (this.glazeStacks > 0 && this.skillLevel >= 5) {
      potency += 10;
    }
    return potency;
  }

  brew(): { ok: boolean; dish?: CraftedDish; reason?: string } {
    this.recentlyUnlocked = [];
    if (this.selectedIngredients.length < MIN_CAULDRON_INGREDIENTS) {
      this.lastEventMessage = 'Add at least 2 ingredients to the Cauldron Monster before brewing.';
      return { ok: false, reason: 'not_enough_ingredients' };
    }
    if (this.readyDish) {
      this.lastEventMessage = `Serve "${this.readyDish.name}" first — say "Hands!" to summon Palmo.`;
      return { ok: false, reason: 'pass_occupied' };
    }

    const spellCtx: SpellContext = {
      heatLevel: this.heatLevel,
      stirStacks: this.stirStacks,
      glazeStacks: this.glazeStacks,
    };
    const matched = matchRecipe(this.selectedIngredients, spellCtx);
    let potency = this.computePotency();
    const spellsUsed = [...this.activeSpells];
    const usedDrakeWithIgnite =
      this.selectedIngredients.includes('drake_drumstick') && this.activeSpells.has('ignite');

    let recipeId = 'mystery_stew';
    let name = 'Sky-Island Cosmic Stew';
    let baseCrowns = 70;
    let dishColor = '#6b4c9a';
    let accentColor = '#f7c948';
    let vessel: CraftedDish['vessel'] = 'bowl';
    let description = 'A bubbling bespoke concoction humming with floating-island charm.';
    let isRare = false;

    if (matched) {
      recipeId = matched.id;
      name = matched.name;
      baseCrowns = matched.baseCrowns;
      dishColor = matched.dishColor;
      accentColor = matched.accentColor;
      vessel = matched.vessel;
      description = matched.description;
      isRare = Boolean(matched.rare);
      this.discoveredRecipes.add(matched.id);
      if (matched.preferredSpell && this.activeSpells.has(matched.preferredSpell)) {
        baseCrowns += 25;
      }
    }

    // Skill Lv.9 Boon ("Panacea Surge"): +25% potency on Mythic Rare dishes
    if (isRare && this.skillLevel >= 9) {
      potency += 25;
    }

    // Skill Lv.2 Boon ("Hearth Spark"): +5% per level above Lv.1
    // Skill Lv.10 Boon ("Philosopher's Hearth"): +20% total dish value
    const skillMult =
      (1 + (this.skillLevel - 1) * 0.05) * (this.skillLevel >= 10 ? 1.2 : 1);
    const crowns = Math.round(baseCrowns * (potency / 100) * skillMult);
    this.dishCounter += 1;
    const dish: CraftedDish = {
      id: `dish-${this.dishCounter}`,
      recipeId,
      name,
      ingredients: [...this.selectedIngredients],
      spellsUsed,
      heatLevel: this.heatLevel,
      stirStacks: this.stirStacks,
      glazeStacks: this.glazeStacks,
      potency,
      crowns,
      dishColor,
      accentColor,
      vessel,
      description,
      isRare,
    };

    this.readyDish = dish;
    this.dishesBrewed += 1;

    // Reset cauldron state for next brew
    this.selectedIngredients = [];
    this.activeSpells.clear();
    this.heatLevel = 'warm';
    this.stirStacks = 0;
    this.glazeStacks = 0;

    // Check rare unlock condition 1: Phoenix Feather Spice
    if (
      !this.unlockedRare.has('phoenix_spice') &&
      (this.dishesBrewed >= 2 || usedDrakeWithIgnite)
    ) {
      this.unlockedRare.add('phoenix_spice');
      this.recentlyUnlocked.push('phoenix_spice');
    }

    const activeTargetId = this.activeHereticEncounter
      ? this.activeHereticEncounter.demandedRecipeId
      : this.currentOrder.desiredRecipeId;
    const curesActive = dish.recipeId === activeTargetId || dish.isRare;
    const cureTag = this.activeHereticEncounter
      ? curesActive
        ? ` ✓ Satisfies ${this.activeHereticEncounter.envoy.name}'s demand!`
        : ` ⚠ Wrong dish for ${this.activeHereticEncounter.envoy.name} (serving triggers Orthodoxy Backlash!).`
      : curesActive
        ? ` ✓ Cures ${this.currentOrder.patronName}'s ${this.currentOrder.ailmentName}!`
        : ` ⚠ Wrong remedy for ${this.currentOrder.patronName} (serving incurs fine & Rep loss!).`;
    const unlockNotice = this.recentlyUnlocked.length
      ? ` Rare unlocked: ${getIngredientById(this.recentlyUnlocked[0]).name}!`
      : '';
    this.lastEventMessage = `Brewed ${dish.name} (${dish.crowns} Cr)!${cureTag}${unlockNotice}`;
    return { ok: true, dish };
  }

  serveReadyDish(): ServeDishResult {
    this.recentlyUnlocked = [];
    const currentRank = getTavernStatusForReputation(this.reputation);
    if (!this.readyDish) {
      this.lastEventMessage = 'The serving pass is empty! Brew a curative dish first.';
      return {
        ok: false,
        earnedCrowns: 0,
        crownsDelta: 0,
        reputationDelta: 0,
        skillDelta: 0,
        skillProgressDelta: 0,
        skillLeveledUp: false,
        unlockedSkillBoon: null,
        rankPromoted: false,
        unlockedRankBoon: null,
        rankDropped: false,
        previousRank: currentRank,
        newRank: currentRank,
        consequenceType: 'wrong_dish',
        matchedOrder: false,
        curedAilment: false,
        wasPanacea: false,
        wasHereticServe: false,
        chapterAdvanced: false,
        storyJustCompleted: false,
      };
    }

    // If an Ashen Orthodoxy envoy is actively visiting, Palmo serves the dish to resolve their trial!
    if (this.activeHereticEncounter) {
      return this.serveToActiveHeretic(currentRank);
    }

    const dish = this.readyDish;
    const order = this.currentOrder;
    const desiredRecipe = getRecipeById(order.desiredRecipeId);
    const exactMatch = dish.recipeId === order.desiredRecipeId;
    const wasPanacea = !exactMatch && dish.isRare;
    const curedAilment = exactMatch || wasPanacea;

    const prevChapterNum = getStoryChapterForCures(this.ailmentsCured).chapterNumber;
    const wasStoryComplete = this.ailmentsCured >= STORY_GOAL_CURES;
    const previousRank = currentRank;
    const prevSkill = this.skillLevel;

    this.dishesServed += 1;
    this.readyDish = null;

    let earnedCrowns = 0;
    let crownsDelta = 0;
    let reputationDelta = 0;
    let skillDelta = 0;
    let skillProgressDelta = 0;
    let skillLeveledUp = false;
    let unlockedSkillBoon: SkillLevelBoon | null = null;
    let consequenceType: ConsequenceKind = 'wrong_dish';
    let curedEntry: CureLogEntry | undefined;
    let incidentEntry: ConsequenceLogEntry | undefined;
    let newArrivedPatron: PatronProfile | null = null;
    let chapterAdvanced = false;
    let storyJustCompleted = false;

    if (curedAilment) {
      consequenceType = wasPanacea ? 'panacea' : 'exact_cure';
      this.cureStreak += 1;

      // Apply Tavern Rank & Skill Level Crown Boons!
      const rankBonusCrowns =
        previousRank.rankIndex >= 6
          ? Math.round(order.bonusCrowns * 0.5)
          : previousRank.rankIndex >= 5
            ? Math.round(order.bonusCrowns * 0.3)
            : previousRank.rankIndex >= 4
              ? Math.round(order.bonusCrowns * 0.15)
              : previousRank.rankIndex === 3
                ? 10 // Warm Hospitality tip
                : 0;
      const marginBonus = this.skillLevel >= 6 ? 20 : 0; // Lv.6 Alchemist's Margin
      const streakBonus = this.skillLevel >= 8 ? Math.min(50, this.cureStreak * 10) : 0; // Lv.8 Streak Resonance
      const panaceaBonus = wasPanacea ? 30 + (this.skillLevel >= 9 ? 45 : 0) : 0; // Lv.9 Panacea Surge

      earnedCrowns =
        dish.crowns + order.bonusCrowns + rankBonusCrowns + marginBonus + streakBonus + panaceaBonus;
      crownsDelta = earnedCrowns;

      // 1-of-10 Progression: Exact cure = +1 Rep step & +1 Skill step; Panacea = +2 steps
      let repGain = wasPanacea ? 2 : 1;
      if (previousRank.id === 'disgraced') {
        repGain += 1; // Rank 1 Boon: Humble Recovery
      }
      if (this.skillLevel >= 10 && this.cureStreak >= 3) {
        repGain += 1; // Lv.10 Boon: Philosopher's Hearth
      }
      const prevRep = this.reputation;
      this.reputation = Math.min(MAX_REPUTATION, this.reputation + repGain);
      reputationDelta = this.reputation - prevRep;

      let skillGain = wasPanacea ? 2 : 1;
      if (wasPanacea && previousRank.rankIndex >= 6) {
        skillGain += 1; // Rank 6 Boon: Golden Sanctuary
      }
      skillProgressDelta = skillGain;
      if (this.skillLevel < MAX_SKILL_LEVEL) {
        this.skillProgress += skillGain;
        while (this.skillProgress >= SKILL_XP_PER_LEVEL && this.skillLevel < MAX_SKILL_LEVEL) {
          this.skillProgress -= SKILL_XP_PER_LEVEL;
          this.skillLevel += 1;
        }
        if (this.skillLevel >= MAX_SKILL_LEVEL) {
          this.skillProgress = SKILL_XP_PER_LEVEL;
        }
      }
      skillDelta = this.skillLevel - prevSkill;
      skillLeveledUp = skillDelta > 0;
      unlockedSkillBoon = skillLeveledUp ? getSkillBoonForLevel(this.skillLevel) : null;

      this.crowns += crownsDelta;
      this.ailmentsCured += 1;
      this.curedPatronNames.add(order.patronName);

      const nextChapter = getStoryChapterForCures(this.ailmentsCured);
      chapterAdvanced = nextChapter.chapterNumber > prevChapterNum;
      storyJustCompleted = !wasStoryComplete && this.ailmentsCured >= STORY_GOAL_CURES;

      curedEntry = {
        id: `cure-${this.ailmentsCured}`,
        patronName: order.patronName,
        patronTitle: order.patronTitle,
        ailmentId: order.ailmentId,
        ailmentName: order.ailmentName,
        dishName: dish.name,
        wasPanacea,
        curedLine: order.curedLine,
        chapterNumber: nextChapter.chapterNumber,
      };
      this.cureHistory.unshift(curedEntry);

      // Roll the next random afflicted patron & random ailment, and rotate an arriving guest!
      this.currentOrder = this.rollNextPatient(order.patronName, order.ailmentId);
      newArrivedPatron = this.rotateArrivingPatron(this.currentOrder.patronName);
    } else {
      // Consequence Schematic: distinguish Under-Infused vs Wrong Dish Malpractice
      const hadRightIngredients = Boolean(
        desiredRecipe &&
          desiredRecipe.required.every((req) => dish.ingredients.includes(req)),
      );
      consequenceType = hadRightIngredients ? 'under_infused' : 'wrong_dish';

      let fine = hadRightIngredients ? 25 : 40;
      if (hadRightIngredients && previousRank.id === 'dubious') {
        fine = Math.max(0, fine - 5); // Rank 2 Boon: Second Chance
      }
      if (this.skillLevel >= 7) {
        fine = Math.round(fine * 0.75); // Lv.7 Boon: Refined Palate (−25% fine)
      }

      let repLoss = hadRightIngredients ? 2 : 4;
      if (previousRank.rankIndex >= 5) {
        repLoss = Math.max(1, repLoss - 1); // Rank 5/6 Boon: −1 Rep loss
      }
      const skillXpLoss = hadRightIngredients ? 2 : 4;

      const prevCrowns = this.crowns;
      this.crowns = Math.max(0, this.crowns - fine);
      crownsDelta = this.crowns - prevCrowns;
      const appliedFine = Math.abs(crownsDelta);

      const prevRep = this.reputation;
      this.reputation = Math.max(0, this.reputation - repLoss);
      reputationDelta = this.reputation - prevRep;

      // Deduct Skill XP steps and demote Skill Level if progress drops below 0
      skillProgressDelta = -skillXpLoss;
      this.skillProgress -= skillXpLoss;
      while (this.skillProgress < 0 && this.skillLevel > 1) {
        this.skillLevel -= 1;
        this.skillProgress += SKILL_XP_PER_LEVEL;
      }
      if (this.skillLevel <= 1 && this.skillProgress < 0) {
        this.skillProgress = 0;
      }
      skillDelta = this.skillLevel - prevSkill;

      this.cureStreak = 0;
      this.mistakesMade += 1;
      this.incidentCounter += 1;

      const expectedName = desiredRecipe?.name ?? 'the prescribed cure';
      incidentEntry = {
        id: `incident-${this.incidentCounter}`,
        kind: consequenceType,
        patronName: order.patronName,
        ailmentName: order.ailmentName,
        servedDishName: dish.name,
        expectedDishName: expectedName,
        crownsDelta: -fine,
        reputationDelta: -repLoss,
        skillDelta,
        summary: hadRightIngredients
          ? `Under-infused ${dish.name} served to ${order.patronName} instead of ${expectedName} (−${appliedFine || fine} Cr, −${repLoss} Rep, −${skillXpLoss}/10 Skill${skillDelta < 0 ? ` → Lv.${this.skillLevel}` : ''}).`
          : `Malpractice! Wrong dish (${dish.name}) served to ${order.patronName} instead of ${expectedName} (−${appliedFine || fine} Cr, −${repLoss} Rep, −${skillXpLoss}/10 Skill${skillDelta < 0 ? ` → Lv.${this.skillLevel}` : ''}).`,
      };
      this.consequenceHistory.unshift(incidentEntry);
    }

    const newRank = getTavernStatusForReputation(this.reputation);
    const rankDropped = newRank.minRep < previousRank.minRep;
    const rankPromoted = newRank.minRep > previousRank.minRep;
    const unlockedRankBoon = rankPromoted ? newRank : null;

    // Check rare unlock condition 2: Celestial Dewdrop
    if (
      !this.unlockedRare.has('celestial_dew') &&
      (this.dishesServed >= 1 || this.crowns >= 180)
    ) {
      this.unlockedRare.add('celestial_dew');
      this.recentlyUnlocked.push('celestial_dew');
    }

    const unlockNotice = this.recentlyUnlocked.length
      ? ` Unlocked rare ingredient: ${getIngredientById(this.recentlyUnlocked[0]).name}!`
      : '';

    if (curedAilment) {
      const boonParts: string[] = [];
      if (unlockedSkillBoon) {
        boonParts.push(`★ Skill Lv.${unlockedSkillBoon.level} Boon: ${unlockedSkillBoon.boonName} (${unlockedSkillBoon.shortEffect})`);
      }
      if (unlockedRankBoon) {
        boonParts.push(`★ Rank Up: ${unlockedRankBoon.label} — Boon: ${unlockedRankBoon.boonName}`);
      }
      const boonTag = boonParts.length > 0 ? ` ${boonParts.join(' · ')}!` : '';
      const panaceaTag = wasPanacea ? ' (Mythic Panacea!)' : '';
      const arrivalTag = newArrivedPatron
        ? ` ✦ ${newArrivedPatron.name} arrived!`
        : '';
      this.lastEventMessage = `CURED! ${order.patronName} healed${panaceaTag} (+${earnedCrowns} Cr, +${reputationDelta}/10 Rep, +${skillProgressDelta}/10 Skill)!${boonTag}${arrivalTag}${unlockNotice}`;
    } else {
      const fineDisplay = Math.abs(incidentEntry?.crownsDelta ?? (consequenceType === 'under_infused' ? 25 : 40));
      const repDisplay = Math.abs(incidentEntry?.reputationDelta ?? (consequenceType === 'under_infused' ? 2 : 4));
      const rankTag = rankDropped ? ` Demoted to ${newRank.label}!` : '';
      const skillTag = skillDelta < 0 ? `, Skill Lv.${this.skillLevel}` : '';
      this.lastEventMessage =
        consequenceType === 'under_infused'
          ? `✗ Under-Infused (−${fineDisplay} Cr, −${repDisplay}/10 Rep${skillTag}).${rankTag}${unlockNotice}`
          : `✗ Wrong Remedy (−${fineDisplay} Cr, −${repDisplay}/10 Rep${skillTag}).${rankTag}${unlockNotice}`;
    }

    // Track regular patients served since last Ashen Orthodoxy visit; trigger randomly (at least every 6-7 served!)
    let hereticTriggered: HereticEncounterState | null = null;
    if (this.enableHereticVisits) {
      this.patientsServedSinceHeretic += 1;
      if (this.patientsServedSinceHeretic >= this.nextHereticVisitAt) {
        hereticTriggered = this.triggerHereticEncounterNow();
      }
    }

    return {
      ok: true,
      earnedCrowns,
      crownsDelta,
      reputationDelta,
      skillDelta,
      skillProgressDelta,
      skillLeveledUp,
      unlockedSkillBoon,
      rankPromoted,
      unlockedRankBoon,
      rankDropped,
      previousRank,
      newRank,
      consequenceType,
      matchedOrder: curedAilment,
      curedAilment,
      wasPanacea,
      curedEntry,
      incidentEntry,
      newArrivedPatron,
      wasHereticServe: false,
      hereticTriggered,
      chapterAdvanced,
      storyJustCompleted,
      dish,
    };
  }

  private serveToActiveHeretic(previousRank: TavernStatusRank): ServeDishResult {
    const encounter = this.activeHereticEncounter!;
    const dish = this.readyDish!;
    const prevSkill = this.skillLevel;
    this.dishesServed += 1;
    this.readyDish = null;

    const exactMatch = dish.recipeId === encounter.demandedRecipeId;
    const wasPanacea = !exactMatch && dish.isRare;
    const passed = exactMatch || wasPanacea;

    let earnedCrowns = 0;
    let crownsDelta = 0;
    let reputationDelta = 0;
    let skillDelta = 0;
    let skillProgressDelta = 0;
    let skillLeveledUp = false;
    let unlockedSkillBoon: SkillLevelBoon | null = null;
    let hereticOutcome: HereticResolutionOutcome;
    let hereticLogEntry: HereticLogEntry;
    let incidentEntry: ConsequenceLogEntry | undefined;

    if (passed) {
      this.hereticTrialsWon += 1;
      this.cureStreak += 1;
      const panaceaExtra = wasPanacea ? 35 : 0;
      earnedCrowns = dish.crowns + encounter.rewardCrowns + panaceaExtra;
      crownsDelta = earnedCrowns;
      this.crowns += crownsDelta;

      const repGain = encounter.rewardRepSteps + (wasPanacea ? 1 : 0);
      const prevRep = this.reputation;
      this.reputation = Math.min(MAX_REPUTATION, this.reputation + repGain);
      reputationDelta = this.reputation - prevRep;

      const skillGain = encounter.rewardSkillSteps + (wasPanacea ? 1 : 0);
      skillProgressDelta = skillGain;
      if (this.skillLevel < MAX_SKILL_LEVEL) {
        this.skillProgress += skillGain;
        while (this.skillProgress >= SKILL_XP_PER_LEVEL && this.skillLevel < MAX_SKILL_LEVEL) {
          this.skillProgress -= SKILL_XP_PER_LEVEL;
          this.skillLevel += 1;
        }
        if (this.skillLevel >= MAX_SKILL_LEVEL) {
          this.skillProgress = SKILL_XP_PER_LEVEL;
        }
      }
      skillDelta = this.skillLevel - prevSkill;
      skillLeveledUp = skillDelta > 0;
      unlockedSkillBoon = skillLeveledUp ? getSkillBoonForLevel(this.skillLevel) : null;

      hereticOutcome =
        encounter.disposition === 'secret_convert' ? 'convert_healed' : 'trial_passed';
      hereticLogEntry = {
        id: `hlog-${this.hereticHistory.length + 1}`,
        envoyName: encounter.envoy.name,
        disposition: encounter.disposition,
        outcome: hereticOutcome,
        tierLabel: encounter.tier.tierLabel,
        crownsDelta,
        reputationDelta,
        summary:
          hereticOutcome === 'convert_healed'
            ? `Secretly cured ${encounter.envoy.name} with ${dish.name} (+${earnedCrowns} Cr, +${reputationDelta}/10 Rep, +${skillProgressDelta}/10 Skill)!`
            : `Passed ${encounter.envoy.name}'s ${encounter.tier.tierLabel} with ${dish.name} (+${earnedCrowns} Cr, +${reputationDelta}/10 Rep, +${skillProgressDelta}/10 Skill)!`,
      };
      this.hereticHistory.unshift(hereticLogEntry);
      this.activeHereticEncounter = null;
    } else {
      // Heretic Backlash! Penalty scales with Reputation tier & Secret Convert flips hostile until fixed!
      let fine = encounter.failCrownsFine;
      if (this.skillLevel >= 7) {
        fine = Math.round(fine * 0.75); // Lv.7 Refined Palate still softens fines by 25%
      }
      const repLoss =
        previousRank.rankIndex >= 5
          ? Math.max(1, encounter.failRepSteps - 1)
          : encounter.failRepSteps;
      const skillXpLoss = 3;

      const prevCrowns = this.crowns;
      this.crowns = Math.max(0, this.crowns - fine);
      crownsDelta = this.crowns - prevCrowns;

      const prevRep = this.reputation;
      this.reputation = Math.max(0, this.reputation - repLoss);
      reputationDelta = this.reputation - prevRep;

      skillProgressDelta = -skillXpLoss;
      this.skillProgress -= skillXpLoss;
      while (this.skillProgress < 0 && this.skillLevel > 1) {
        this.skillLevel -= 1;
        this.skillProgress += SKILL_XP_PER_LEVEL;
      }
      if (this.skillLevel <= 1 && this.skillProgress < 0) {
        this.skillProgress = 0;
      }
      skillDelta = this.skillLevel - prevSkill;

      this.cureStreak = 0;
      this.mistakesMade += 1;
      this.incidentCounter += 1;
      encounter.attemptsFailed += 1;
      if (encounter.disposition === 'secret_convert') {
        encounter.disposition = 'hostile_ultimatum';
        encounter.headline = `${HERETIC_FACTION_NAME} Backlash — ${encounter.tier.tierLabel}`;
        encounter.quote =
          '“You poisoned a secret seeker! Now face our Embargo—cook the true dish or pay!”';
      }

      hereticOutcome = 'trial_failed';
      hereticLogEntry = {
        id: `hlog-${this.hereticHistory.length + 1}`,
        envoyName: encounter.envoy.name,
        disposition: encounter.disposition,
        outcome: 'trial_failed',
        tierLabel: encounter.tier.tierLabel,
        crownsDelta: -fine,
        reputationDelta: -repLoss,
        summary: `Failed ${encounter.envoy.name}'s trial with ${dish.name} instead of ${encounter.demandedRecipeName} (−${fine} Cr, −${repLoss}/10 Rep). Envoy remains until resolved!`,
      };
      this.hereticHistory.unshift(hereticLogEntry);
      incidentEntry = {
        id: `incident-${this.incidentCounter}`,
        kind: 'wrong_dish',
        patronName: encounter.envoy.name,
        ailmentName: encounter.headline,
        servedDishName: dish.name,
        expectedDishName: encounter.demandedRecipeName,
        crownsDelta: -fine,
        reputationDelta: -repLoss,
        skillDelta,
        summary: hereticLogEntry.summary,
      };
      this.consequenceHistory.unshift(incidentEntry);
    }

    const newRank = getTavernStatusForReputation(this.reputation);
    const rankDropped = newRank.minRep < previousRank.minRep;
    const rankPromoted = newRank.minRep > previousRank.minRep;
    const unlockedRankBoon = rankPromoted ? newRank : null;

    if (
      !this.unlockedRare.has('celestial_dew') &&
      (this.dishesServed >= 1 || this.crowns >= 180)
    ) {
      this.unlockedRare.add('celestial_dew');
      this.recentlyUnlocked.push('celestial_dew');
    }

    this.lastEventMessage = hereticLogEntry.summary;
    return {
      ok: true,
      earnedCrowns,
      crownsDelta,
      reputationDelta,
      skillDelta,
      skillProgressDelta,
      skillLeveledUp,
      unlockedSkillBoon,
      rankPromoted,
      unlockedRankBoon,
      rankDropped,
      previousRank,
      newRank,
      consequenceType: passed ? (wasPanacea ? 'panacea' : 'exact_cure') : 'wrong_dish',
      matchedOrder: passed,
      curedAilment: passed,
      wasPanacea,
      incidentEntry,
      wasHereticServe: true,
      hereticOutcome,
      hereticLogEntry,
      hereticTriggered: null,
      chapterAdvanced: false,
      storyJustCompleted: false,
      dish,
    };
  }
}
