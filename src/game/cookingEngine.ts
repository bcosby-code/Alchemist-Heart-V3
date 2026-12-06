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
  | 'starfall_exhaustion';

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

export interface PatronProfile {
  name: string;
  title: string;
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

export interface CookingStateSnapshot {
  selectedIngredients: IngredientId[];
  unlockedRare: IngredientId[];
  activeSpells: SpellId[];
  heatLevel: HeatLevel;
  stirStacks: number;
  potency: number;
  readyDish: CraftedDish | null;
  crowns: number;
  dishesBrewed: number;
  dishesServed: number;
  ailmentsCured: number;
  storyGoalCures: number;
  storyCompleted: boolean;
  currentChapter: StoryChapterDef;
  cureHistory: CureLogEntry[];
  discoveredRecipes: string[];
  currentOrder: OrderDef;
  lastEventMessage: string;
  recentlyUnlocked: IngredientId[];
}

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

export const RECIPES: readonly RecipeDef[] = [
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
  {
    id: 'cosmic_banquet',
    name: 'Sky-Island Grand Banquet',
    required: ['griffin_wing', 'moonmilk_cheese', 'drake_drumstick'],
    preferredSpell: 'enchant',
    baseCrowns: 150,
    dishColor: '#9b2226',
    accentColor: '#f7c948',
    vessel: 'platter',
    description: 'A tri-elemental explorer feast radiating lunar cream, berry, and ember heat.',
  },
  {
    id: 'phoenix_feast',
    name: 'Phoenix Drake Crown Feast',
    required: ['phoenix_spice', 'drake_drumstick'],
    preferredSpell: 'ignite',
    baseCrowns: 210,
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
    baseCrowns: 225,
    dishColor: '#38e8ff',
    accentColor: '#f72585',
    vessel: 'chalice',
    description: 'Zero-gravity nebula nectar infused with bioluminescent glowcap yolk.',
    rare: true,
  },
];

export const TAVERN_PATRONS: readonly PatronProfile[] = [
  { name: 'Lady Isolde', title: 'Knight-Captain' },
  { name: 'Sir Aldric', title: 'Guild Champion' },
  { name: 'Sage Orin', title: 'Arcane Herbalist' },
  { name: 'Bard Lyra', title: 'Starlight Minstrel' },
] as const;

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
    id: 'starfall_exhaustion',
    name: 'Starfall Vitality Drain',
    shortLabel: 'STARFALL DRAIN',
    cureRecipeId: 'cosmic_banquet',
    symptom: 'Sapped of heroic energy by drifting astral comet dust.',
    remedyNote: 'A tri-elemental Sky-Island Grand Banquet restores full vigor.',
    afflictedLine: '"I can barely lift my tankard… only a Grand Banquet will revive me!"',
    curedLine: '"HUZZAH! I feel strong enough to wrestle a sky-kraken!"',
    colorHex: '#fb923c',
    effect: 'drain',
  },
] as const;

export const STORY_GOAL_CURES = 4;

export const STORY_CHAPTERS: readonly StoryChapterDef[] = [
  {
    chapterNumber: 1,
    title: 'The Starfall Miasma',
    minCured: 0,
    summary:
      'A rogue comet dusted the floating island with whimsical curses! Four tavern guests took shelter at your oak tables—and only your Culinary Alchemy can purge their maladies.',
    alchemistGoal: 'Diagnose your first afflicted guest, brew their prescribed remedy, and call "Hands!" for Palmo to deliver the cure.',
  },
  {
    chapterNumber: 2,
    title: 'First Spark of Relief',
    minCured: 1,
    summary:
      'Your first culinary remedy shattered a Starfall curse! Word ripples across the tavern tables as another afflicted guest waves desperately for your cauldron.',
    alchemistGoal: 'Cure a second afflicted patron while unlocking rare mythic ingredients on the back shelf.',
  },
  {
    chapterNumber: 3,
    title: 'The Hearth Awakens',
    minCured: 2,
    summary:
      'Two guests restored! Your living Purple Cauldron Monster hums with golden healing resonance, and the Starfall fog begins to thin around the island rim.',
    alchemistGoal: 'Cure a third afflicted patron. Rare mythic dishes even act as Universal Panaceas for any ailment!',
  },
  {
    chapterNumber: 4,
    title: 'Last Shadow of the Comet',
    minCured: 3,
    summary:
      'Only one final patron awaits relief to break the Starfall Miasma over the whole tavern! Channel your spells and brew one decisive cure.',
    alchemistGoal: 'Cure the fourth patron to earn the title Grand Hearth Alchemist!',
  },
  {
    chapterNumber: 5,
    title: 'Grand Hearth Alchemist',
    minCured: 4,
    summary:
      'Victory! Every tavern patron has felt the warmth of your culinary cures and the Starfall Miasma retreats into the nebula. Keep your cauldron lit—wanderers still catch stray cosmic quirks!',
    alchemistGoal: 'Endless Apothecary Mode: keep curing new random ailments and collecting Gold Crowns.',
  },
] as const;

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

function buildOrderFromPatronAndAilment(
  orderNum: number,
  patron: PatronProfile,
  ailment: AilmentDef,
): OrderDef {
  const recipe = getRecipeById(ailment.cureRecipeId);
  const bonusCrowns = recipe && recipe.required.length >= 3 ? 80 : 50;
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
  buildOrderFromPatronAndAilment(5, TAVERN_PATRONS[0], AILMENTS[4]),
  buildOrderFromPatronAndAilment(6, TAVERN_PATRONS[1], AILMENTS[5]),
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

/**
 * Pinch-only bare-hand VR control schematic (no fragile finger poses, no controllers needed).
 * Every action uses the rock-solid native VR Pinch gesture on glowing 3D cooktop runes,
 * ingredients, cauldron, or service bell — plus saying "Hands" aloud.
 */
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
    action: 'Fire Spell',
    detail: 'Pinch the orange Flame Rune left of the cauldron to stoke fire',
    icon: 'ignite',
  },
  {
    id: 'stir',
    pose: 'PINCH SWIRL',
    action: 'Swirl Spell',
    detail: 'Pinch the cyan Vortex Rune behind the cauldron to stir (3x)',
    icon: 'stir',
  },
  {
    id: 'enchant',
    pose: 'PINCH GLAZE',
    action: 'Rune Glaze',
    detail: 'Pinch the golden Star Rune right of the cauldron (+30% value)',
    icon: 'enchant',
  },
  {
    id: 'brew',
    pose: 'PINCH POT',
    action: 'Brew Remedy',
    detail: 'Pinch the Purple Cauldron Monster when 2–3 ingredients are inside',
    icon: 'brew',
  },
  {
    id: 'clear',
    pose: 'PINCH CLEAR',
    action: 'Empty Pot',
    detail: 'Pinch the coral Clear Rune on the back-left cooktop to reset',
    icon: 'clear',
  },
  {
    id: 'call-waiter',
    pose: 'SAY "HANDS"',
    action: 'Deliver Cure',
    detail: 'Say "Hands" aloud or pinch the Service Bell to send Palmo with the cure',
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

/**
 * Generates concise, high-readability Patient Diagnosis & Cure Directions exclusively for the
 * currently afflicted NPC, using Pinch/Drag cooktop interactions + Voice "Hands".
 */
export function buildOrderDirections(snapshot: CookingStateSnapshot): OrderDirections {
  const order = snapshot.currentOrder;
  const recipe = getRecipeById(order.desiredRecipeId);
  const dishName = recipe ? recipe.name : 'Alchemical Remedy';
  const dishSubtitle = recipe ? recipe.description : 'Restorative sky-island delicacy.';
  const chapterLine = `CH. ${snapshot.currentChapter.chapterNumber} · ${snapshot.currentChapter.title.toUpperCase()}  (${Math.min(snapshot.ailmentsCured, snapshot.storyGoalCures)}/${snapshot.storyGoalCures} CURED)`;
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

  if (recipe.preferredSpell) {
    const spellDone =
      dishCuresOrder || snapshot.activeSpells.includes(recipe.preferredSpell);
    const spellInfo = SPELL_PINCH_STEP[recipe.preferredSpell];
    lines.push(
      `2. ${spellInfo.target}:  ${spellDone ? '✓' : '○'} ${spellInfo.label} (+25 Cr)`,
    );
  }

  const brewStepNum = recipe.preferredSpell ? 3 : 2;
  const serveStepNum = brewStepNum + 1;

  lines.push(
    `${brewStepNum}. PINCH CAULDRON:  ${dishCuresOrder ? '✓ Cure Ready!' : '○ Brew Remedy'}`,
  );
  lines.push(`${serveStepNum}. SAY "HANDS" / BELL:  ○ Deliver Cure via Palmo`);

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

export function matchRecipe(selected: IngredientId[]): RecipeDef | null {
  if (selected.length < MIN_CAULDRON_INGREDIENTS) return null;
  const set = new Set(selected);

  // Prefer more specific (3-ingredient or rare) matches first
  const sorted = [...RECIPES].sort((a, b) => {
    const rareDiff = Number(Boolean(b.rare)) - Number(Boolean(a.rare));
    if (rareDiff !== 0) return rareDiff;
    return b.required.length - a.required.length;
  });

  for (const recipe of sorted) {
    if (recipe.required.every((req) => set.has(req))) {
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
}

export interface ServeDishResult {
  ok: boolean;
  earnedCrowns: number;
  matchedOrder: boolean;
  curedAilment: boolean;
  wasPanacea: boolean;
  curedEntry?: CureLogEntry;
  chapterAdvanced: boolean;
  storyJustCompleted: boolean;
  dish?: CraftedDish;
}

export class CookingEngine {
  private readonly rng: () => number;
  private readonly randomizeOrders: boolean;

  private selectedIngredients: IngredientId[] = [];
  private unlockedRare = new Set<IngredientId>();
  private activeSpells = new Set<SpellId>();
  private heatLevel: HeatLevel = 'warm';
  private stirStacks = 0;
  private readyDish: CraftedDish | null = null;
  private crowns = 0;
  private dishesBrewed = 0;
  private dishesServed = 0;
  private ailmentsCured = 0;
  private discoveredRecipes = new Set<string>();
  private curedPatronNames = new Set<string>();
  private cureHistory: CureLogEntry[] = [];
  private orderIndex = 0;
  private caseCounter = 0;
  private currentOrder: OrderDef;
  private dishCounter = 0;
  private lastEventMessage: string;
  private recentlyUnlocked: IngredientId[] = [];

  constructor(options: CookingEngineOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.randomizeOrders = options.randomizeOrders ?? true;
    this.currentOrder = this.rollNextPatient(null, null);
    const cureRecipe = getRecipeById(this.currentOrder.desiredRecipeId);
    this.lastEventMessage = `Starfall Miasma struck! ${this.currentOrder.patronName} has ${this.currentOrder.ailmentName} — brew ${cureRecipe?.name ?? 'a remedy'} to cure them!`;
  }

  private pickRandom<T>(items: readonly T[]): T {
    const raw = this.rng();
    const clamped = Number.isFinite(raw) ? Math.max(0, Math.min(0.999999, raw)) : 0;
    return items[Math.floor(clamped * items.length)];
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

    // During the 4-patron story arc, prioritize patrons who haven't been cured yet
    const uncuredPatrons = TAVERN_PATRONS.filter(
      (p) => !this.curedPatronNames.has(p.name) && p.name !== prevPatronName,
    );
    const fallbackPatrons = TAVERN_PATRONS.filter((p) => p.name !== prevPatronName);
    const patronPool = uncuredPatrons.length > 0 ? uncuredPatrons : fallbackPatrons;
    const patron = this.pickRandom(patronPool);

    // Pick a fresh random ailment different from the one just cured
    const ailmentPool = AILMENTS.filter((a) => a.id !== prevAilmentId);
    const ailment = this.pickRandom(ailmentPool.length > 0 ? ailmentPool : AILMENTS);

    this.caseCounter += 1;
    return buildOrderFromPatronAndAilment(this.caseCounter, patron, ailment);
  }

  getSnapshot(): CookingStateSnapshot {
    return {
      selectedIngredients: [...this.selectedIngredients],
      unlockedRare: [...this.unlockedRare],
      activeSpells: [...this.activeSpells],
      heatLevel: this.heatLevel,
      stirStacks: this.stirStacks,
      potency: this.computePotency(),
      readyDish: this.readyDish ? { ...this.readyDish } : null,
      crowns: this.crowns,
      dishesBrewed: this.dishesBrewed,
      dishesServed: this.dishesServed,
      ailmentsCured: this.ailmentsCured,
      storyGoalCures: STORY_GOAL_CURES,
      storyCompleted: this.ailmentsCured >= STORY_GOAL_CURES,
      currentChapter: getStoryChapterForCures(this.ailmentsCured),
      cureHistory: this.cureHistory.map((entry) => ({ ...entry })),
      discoveredRecipes: [...this.discoveredRecipes],
      currentOrder: { ...this.currentOrder },
      lastEventMessage: this.lastEventMessage,
      recentlyUnlocked: [...this.recentlyUnlocked],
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
      // Toggle off when re-selected before brewing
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

  /**
   * Idempotent add used when dragging and dropping an ingredient directly into
   * the Purple Cauldron Monster so dropping never accidentally toggles it back out.
   */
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
    this.recentlyUnlocked = [];
    this.lastEventMessage = 'Cauldron emptied. Choose fresh curative ingredients from the cooktop.';
  }

  castSpell(spell: SpellId): { ok: boolean; message: string } {
    this.recentlyUnlocked = [];
    this.activeSpells.add(spell);

    if (spell === 'ignite') {
      if (this.heatLevel === 'warm') this.heatLevel = 'simmer';
      else if (this.heatLevel === 'simmer') this.heatLevel = 'dragonfire';
      const label = this.heatLevel === 'dragonfire' ? 'Dragonfire' : 'Golden Simmer';
      this.lastEventMessage = `Ignis Hearth cast! Cauldron flames roar at ${label}.`;
    } else if (spell === 'stir') {
      this.stirStacks = Math.min(3, this.stirStacks + 1);
      this.lastEventMessage = `Arcane Swirl cast! Resonance tier ${this.stirStacks}/3.`;
    } else if (spell === 'enchant') {
      this.lastEventMessage = 'Rune Glaze cast! Golden enchantment seals the remedy.';
    }
    return { ok: true, message: this.lastEventMessage };
  }

  computePotency(): number {
    let potency = 100;
    if (this.heatLevel === 'simmer') potency += 15;
    if (this.heatLevel === 'dragonfire') potency += 35;
    potency += this.stirStacks * 18;
    if (this.activeSpells.has('enchant')) potency += 30;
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

    const matched = matchRecipe(this.selectedIngredients);
    const potency = this.computePotency();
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

    const crowns = Math.round(baseCrowns * (potency / 100));
    this.dishCounter += 1;
    const dish: CraftedDish = {
      id: `dish-${this.dishCounter}`,
      recipeId,
      name,
      ingredients: [...this.selectedIngredients],
      spellsUsed,
      heatLevel: this.heatLevel,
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

    // Check rare unlock condition 1: Phoenix Feather Spice
    if (
      !this.unlockedRare.has('phoenix_spice') &&
      (this.dishesBrewed >= 2 || usedDrakeWithIgnite)
    ) {
      this.unlockedRare.add('phoenix_spice');
      this.recentlyUnlocked.push('phoenix_spice');
    }

    const curesActive =
      dish.recipeId === this.currentOrder.desiredRecipeId || dish.isRare;
    const cureTag = curesActive
      ? ` Cures ${this.currentOrder.patronName}'s ${this.currentOrder.ailmentName}!`
      : '';
    const unlockNotice = this.recentlyUnlocked.length
      ? ` Rare unlocked: ${getIngredientById(this.recentlyUnlocked[0]).name}!`
      : '';
    this.lastEventMessage = `Brewed ${dish.name} (${dish.crowns} Cr)!${cureTag} Say "Hands!" to deliver.${unlockNotice}`;
    return { ok: true, dish };
  }

  serveReadyDish(): ServeDishResult {
    this.recentlyUnlocked = [];
    if (!this.readyDish) {
      this.lastEventMessage = 'The serving pass is empty! Brew a curative dish first.';
      return {
        ok: false,
        earnedCrowns: 0,
        matchedOrder: false,
        curedAilment: false,
        wasPanacea: false,
        chapterAdvanced: false,
        storyJustCompleted: false,
      };
    }

    const dish = this.readyDish;
    const order = this.currentOrder;
    const exactMatch = dish.recipeId === order.desiredRecipeId;
    const wasPanacea = !exactMatch && dish.isRare;
    const curedAilment = exactMatch || wasPanacea;
    const earnedCrowns = dish.crowns + (curedAilment ? order.bonusCrowns : 0);

    const prevChapterNum = getStoryChapterForCures(this.ailmentsCured).chapterNumber;
    const wasStoryComplete = this.ailmentsCured >= STORY_GOAL_CURES;

    this.crowns += earnedCrowns;
    this.dishesServed += 1;
    this.readyDish = null;

    let curedEntry: CureLogEntry | undefined;
    let chapterAdvanced = false;
    let storyJustCompleted = false;

    if (curedAilment) {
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

      // Roll the next random afflicted patron & random ailment!
      this.currentOrder = this.rollNextPatient(order.patronName, order.ailmentId);
    }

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
      const panaceaTag = wasPanacea ? ' (Mythic Panacea!)' : '';
      const nextRecipe = getRecipeById(this.currentOrder.desiredRecipeId);
      const chapterTag = storyJustCompleted
        ? ' ★ STORY COMPLETE: Grand Hearth Alchemist!'
        : ` Next patient: ${this.currentOrder.patronName} (${this.currentOrder.ailmentName} → ${nextRecipe?.name ?? 'Remedy'}).`;
      this.lastEventMessage = `CURED! ${order.patronName}'s ${order.ailmentName} vanished${panaceaTag} (+${earnedCrowns} Cr)!${chapterTag}${unlockNotice}`;
    } else {
      const needed = getRecipeById(order.desiredRecipeId)?.name ?? 'the prescribed dish';
      this.lastEventMessage = `Served ${dish.name} (+${earnedCrowns} Cr), but ${order.patronName} still has ${order.ailmentName}! Brew ${needed} to cure them.${unlockNotice}`;
    }

    return {
      ok: true,
      earnedCrowns,
      matchedOrder: curedAilment,
      curedAilment,
      wasPanacea,
      curedEntry,
      chapterAdvanced,
      storyJustCompleted,
      dish,
    };
  }
}
