import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AILMENTS,
  BASE_INGREDIENTS,
  CONSEQUENCE_SCHEMATIC,
  HERETIC_DEMAND_TIERS,
  HERETIC_ENVOYS,
  HERETIC_FACTION_NAME,
  HERETIC_MAX_VISIT_INTERVAL,
  HERETIC_MIN_VISIT_INTERVAL,
  INITIAL_CROWNS,
  INITIAL_REPUTATION,
  INITIAL_SKILL_LEVEL,
  MAX_REPUTATION,
  MAX_SKILL_LEVEL,
  RARE_INGREDIENTS,
  RECIPES,
  REP_STEPS_PER_RANK,
  SEATED_PATRON_COUNT,
  SKILL_LEVEL_BOONS,
  SKILL_XP_PER_LEVEL,
  STORY_CHAPTERS,
  STORY_GOAL_CURES,
  TAVERN_PATRONS,
  TAVERN_STATUS_RANKS,
  VR_GESTURE_SCHEMATIC,
  CookingEngine,
  buildCompactHudBrief,
  buildOrderDirections,
  getHereticDemandTierForReputation,
  getRecipeById,
  matchRecipe,
  parseVoiceCommand,
  previewCauldronRecipe,
  clampPitchAngle,
  MIN_PITCH_RAD,
  MAX_PITCH_RAD,
  type RecipeDef,
} from './cookingEngine';
import {
  AcousticHandsDetector,
  computeVocalBandRatio,
} from '../audio/voiceHandsListener';
import {
  classifyHandPose,
  GestureHoldStabilizer,
  SingleGestureCoordinator,
  isHandLoweredToRest,
  type HandJointMap,
} from '../xr/handGestureClassifier';
import {
  GESTURE_TUTORIAL_STEPS,
  TutorialProgressTracker,
  buildPinchReferencePose,
} from '../xr/gestureTutorialData';
import {
  TAVERN_POLES,
  TAVERN_SEATS,
  auditTavernSeatingLayout,
} from '../scene/tavernLayout';
import {
  bindHandTrackingVRSessionManager,
  requestHandTrackingVRSession,
  type WebXRSessionManagerLike,
} from '../xr/xrHandSession';

function castRequiredSpells(engine: CookingEngine, recipe: RecipeDef): void {
  if (recipe.requiredHeat === 'simmer') {
    engine.castSpell('ignite');
  } else if (recipe.requiredHeat === 'dragonfire') {
    engine.castSpell('ignite');
    engine.castSpell('ignite');
  }
  if (recipe.minStirStacks) {
    for (let i = 0; i < recipe.minStirStacks; i++) {
      engine.castSpell('stir');
    }
  }
  if (recipe.minGlazeStacks) {
    for (let i = 0; i < recipe.minGlazeStacks; i++) {
      engine.castSpell('enchant');
    }
  }
  if (
    recipe.preferredSpell &&
    !recipe.requiredHeat &&
    !recipe.minStirStacks &&
    !recipe.minGlazeStacks
  ) {
    engine.castSpell(recipe.preferredSpell);
  }
}

test('preserves 5 base & 2 rare ingredients while expanding to 18 recipes, 15 ailments, 10 patrons, and 4 consequence schematic rules', () => {
  assert.equal(BASE_INGREDIENTS.length, 5);
  assert.equal(RARE_INGREDIENTS.length, 2);
  assert.equal(RECIPES.length, 18);
  assert.equal(AILMENTS.length, 15);
  assert.equal(TAVERN_PATRONS.length, 10);
  assert.equal(CONSEQUENCE_SCHEMATIC.length, 4);
  assert.equal(STORY_CHAPTERS.length, 5);
  for (const ailment of AILMENTS) {
    assert.ok(getRecipeById(ailment.cureRecipeId), `ailment ${ailment.id} must map to valid cure recipe`);
  }
  assert.equal(VR_GESTURE_SCHEMATIC.length, 7);
  const schematicIds = new Set(VR_GESTURE_SCHEMATIC.map((g) => g.id));
  for (const required of [
    'pinch-ingredient',
    'ignite',
    'stir',
    'enchant',
    'brew',
    'clear',
    'call-waiter',
  ]) {
    assert.ok(schematicIds.has(required as never), `missing cooktop control ${required}`);
  }
});

test('strictly recognizes ONLY the exact word "Hands" for voice command', () => {
  assert.equal(parseVoiceCommand('Hands'), 'call_waiter');
  assert.equal(parseVoiceCommand('Hands!'), 'call_waiter');
  assert.equal(parseVoiceCommand('hands please!'), 'call_waiter');
  assert.equal(parseVoiceCommand('Chef says hands now'), 'call_waiter');

  // Must reject non-"Hands" words strictly
  assert.equal(parseVoiceCommand('hand'), null);
  assert.equal(parseVoiceCommand('Hans'), null);
  assert.equal(parseVoiceCommand('waiter'), null);
  assert.equal(parseVoiceCommand('service'), null);
  assert.equal(parseVoiceCommand('serve'), null);
  assert.equal(parseVoiceCommand('Order up'), null);
  assert.equal(parseVoiceCommand('ignite the cauldron'), null);
  assert.equal(parseVoiceCommand('stir the brew'), null);
  assert.equal(parseVoiceCommand('enchant with runes'), null);
  assert.equal(parseVoiceCommand('random chatter'), null);
});

test('clamps vertical vision pitch angles safely within bounds', () => {
  assert.equal(clampPitchAngle(0.4), 0.4);
  assert.equal(clampPitchAngle(3.0), MAX_PITCH_RAD);
  assert.equal(clampPitchAngle(-3.0), MIN_PITCH_RAD);
});

test('brewing matches recipes, applies spell multipliers, and unlocks rare ingredients', () => {
  const engine = new CookingEngine({ randomizeOrders: false });

  // Rare ingredients start locked
  assert.equal(engine.isIngredientUnlocked('phoenix_spice'), false);
  assert.equal(engine.isIngredientUnlocked('celestial_dew'), false);
  assert.equal(engine.selectIngredient('phoenix_spice').ok, false);

  // Select 2 ingredients + cast Simmer (Ignis x1) + Swirl x1 -> matches drake_roast
  assert.equal(engine.selectIngredient('kraken_cutlet').ok, true);
  assert.equal(engine.selectIngredient('drake_drumstick').ok, true);
  engine.castSpell('ignite');
  engine.castSpell('stir');

  const brewRes = engine.brew();
  assert.equal(brewRes.ok, true);
  assert.equal(brewRes.dish?.recipeId, 'drake_roast');
  assert.ok((brewRes.dish?.crowns ?? 0) > 110);

  // Ignite + Ember-Scale Drumstick unlocks Phoenix Feather Spice
  assert.equal(engine.isIngredientUnlocked('phoenix_spice'), true);

  // Cannot brew another dish until current dish is served
  engine.selectIngredient('griffin_wing');
  engine.selectIngredient('moonmilk_cheese');
  assert.equal(engine.brew().reason, 'pass_occupied');

  // Serve dish via server ("Hands") -> unlocks Celestial Dewdrop after 1st serve
  // (Order #1 wanted astral_fondue, so drake_roast incurs wrong-dish penalty)
  const wrongServeRes = engine.serveReadyDish();
  assert.equal(wrongServeRes.ok, true);
  assert.equal(wrongServeRes.curedAilment, false);
  assert.equal(wrongServeRes.consequenceType, 'wrong_dish');
  assert.ok(wrongServeRes.crownsDelta < 0);
  assert.equal(engine.isIngredientUnlocked('celestial_dew'), true);
  assert.equal(engine.getSnapshot().dishesServed, 1);
  assert.equal(engine.getSnapshot().readyDish, null);

  // Now brew the exact cure for Order #1 (astral_fondue) -> earns positive crowns and cures patient
  engine.castSpell('stir');
  const cureBrew = engine.brew();
  assert.equal(cureBrew.ok, true);
  assert.equal(cureBrew.dish?.recipeId, 'astral_fondue');
  const cureServe = engine.serveReadyDish();
  assert.equal(cureServe.ok, true);
  assert.equal(cureServe.curedAilment, true);
  assert.ok(cureServe.earnedCrowns > 0);
  assert.ok(cureServe.reputationDelta > 0);
});

test('multi-tier Ignis, Swirl, and Glaze spells unlock distinct advanced recipes from the same base ingredients', () => {
  // Same pair: griffin_wing + moonmilk_cheese
  const baseFondue = matchRecipe(['griffin_wing', 'moonmilk_cheese'], {
    heatLevel: 'warm',
    stirStacks: 1,
    glazeStacks: 0,
  });
  assert.equal(baseFondue?.id, 'astral_fondue');

  const velvetSouffle = matchRecipe(['griffin_wing', 'moonmilk_cheese'], {
    heatLevel: 'warm',
    stirStacks: 3,
    glazeStacks: 1,
  });
  assert.equal(velvetSouffle?.id, 'velvet_vortex_souffle');

  // Same pair: kraken_cutlet + drake_drumstick
  const basicRoast = matchRecipe(['kraken_cutlet', 'drake_drumstick'], {
    heatLevel: 'simmer',
    stirStacks: 0,
    glazeStacks: 0,
  });
  assert.equal(basicRoast?.id, 'drake_roast');

  const infernoSear = matchRecipe(['kraken_cutlet', 'drake_drumstick'], {
    heatLevel: 'dragonfire',
    stirStacks: 0,
    glazeStacks: 1,
  });
  assert.equal(infernoSear?.id, 'inferno_kraken_sear');

  // Sovereign Glaze tier 3 + Ignis Simmer on kraken_cutlet + moonmilk_cheese
  const underGlazed = matchRecipe(['kraken_cutlet', 'moonmilk_cheese'], {
    heatLevel: 'simmer',
    stirStacks: 0,
    glazeStacks: 2,
  });
  assert.equal(underGlazed, null, 'glaze tier 2 should not unlock Sovereign Glaze tier 3 recipe');

  const sovereignGratin = matchRecipe(['kraken_cutlet', 'moonmilk_cheese'], {
    heatLevel: 'simmer',
    stirStacks: 0,
    glazeStacks: 3,
  });
  assert.equal(sovereignGratin?.id, 'sovereign_kraken_gratin');

  // Rare triple-tiered Sovereign Panacea
  const sovereignPanacea = matchRecipe(['phoenix_spice', 'celestial_dew'], {
    heatLevel: 'dragonfire',
    stirStacks: 2,
    glazeStacks: 3,
  });
  assert.equal(sovereignPanacea?.id, 'sovereign_panacea');

  // Live cauldron preview reports missing spell tiers before they are cast
  const engine = new CookingEngine({ randomizeOrders: false });
  engine.selectIngredient('griffin_wing');
  engine.selectIngredient('moonmilk_cheese');
  assert.equal(previewCauldronRecipe(engine.getSnapshot()).curesActivePatient, true);
  // Stack glaze to 3 tiers and verify potency increases (100 + 5 Lv.1 Steady Ladle + 10 Rank 4 Trusted Tonic + 70 Glaze ×3 = 185)
  engine.castSpell('enchant');
  assert.equal(engine.getSnapshot().glazeStacks, 1);
  engine.castSpell('enchant');
  assert.equal(engine.getSnapshot().glazeStacks, 2);
  engine.castSpell('enchant');
  assert.equal(engine.getSnapshot().glazeStacks, 3);
  assert.equal(engine.getSnapshot().potency, 185);
});

test('Consequence Schematic penalizes wrong meals and under-infused dishes with Crowns, 10-step Tavern Reputation/Rank, and Skill losses', () => {
  const engine = new CookingEngine({ randomizeOrders: false, enableHereticVisits: false });
  const startSnap = engine.getSnapshot();
  assert.equal(startSnap.crowns, INITIAL_CROWNS);
  assert.equal(startSnap.reputation, INITIAL_REPUTATION);
  assert.equal(startSnap.skillLevel, INITIAL_SKILL_LEVEL);
  assert.equal(startSnap.repRankProgress, 0);
  assert.equal(startSnap.skillProgress, 0);
  assert.equal(startSnap.tavernRank.label, 'Respected Apothecary');

  // 1. Wrong-dish malpractice against Lady Isolde (needs astral_fondue)
  // At Rep 30 (Respected 0/10) & Lv.2 (0/10): −4/10 Rep drops to 26 (Humble Tavern 6/10) & −4/10 Skill demotes to Lv.1 (6/10)!
  engine.selectIngredient('kraken_cutlet');
  engine.selectIngredient('drake_drumstick');
  assert.equal(engine.brew().ok, true);
  const wrong1 = engine.serveReadyDish();
  assert.equal(wrong1.consequenceType, 'wrong_dish');
  assert.equal(wrong1.crownsDelta, -40);
  assert.equal(wrong1.reputationDelta, -4);
  assert.equal(wrong1.skillProgressDelta, -4);
  assert.equal(wrong1.skillDelta, -1);
  assert.equal(wrong1.rankDropped, true);
  assert.equal(wrong1.newRank.label, 'Humble Tavern');
  assert.equal(engine.getSnapshot().crowns, 10);
  assert.equal(engine.getSnapshot().reputation, 26);
  assert.equal(engine.getSnapshot().repRankProgress, 6);
  assert.equal(engine.getSnapshot().skillLevel, 1);
  assert.equal(engine.getSnapshot().skillProgress, 6);
  assert.equal(engine.getSnapshot().mistakesMade, 1);
  assert.equal(engine.getSnapshot().consequenceHistory.length, 1);

  // 2. Second wrong dish clamps crowns at 0, drops Rep to 22 (Humble 2/10), and drops Skill to Lv.1 (2/10)
  engine.selectIngredient('glowcap_egg');
  engine.selectIngredient('drake_drumstick');
  assert.equal(engine.brew().ok, true);
  const wrong2 = engine.serveReadyDish();
  assert.equal(wrong2.consequenceType, 'wrong_dish');
  assert.equal(engine.getSnapshot().crowns, 0);
  assert.equal(engine.getSnapshot().reputation, 22);
  assert.equal(engine.getSnapshot().skillLevel, 1);
  assert.equal(engine.getSnapshot().skillProgress, 2);
  assert.equal(engine.getSnapshot().tavernRank.label, 'Humble Tavern');
  assert.equal(engine.getSnapshot().mistakesMade, 2);

  // 3. Test under_infused consequence on first tiered order in fixed sequence (−2/10 Rep, −2/10 Skill)
  for (let i = 0; i < 6; i++) {
    const snap = engine.getSnapshot();
    const cureDef = getRecipeById(snap.currentOrder.desiredRecipeId)!;
    if (cureDef.requiredHeat || cureDef.minStirStacks || cureDef.minGlazeStacks) {
      for (const ing of cureDef.required) {
        engine.selectIngredient(ing);
      }
      assert.equal(engine.brew().ok, true);
      const underRes = engine.serveReadyDish();
      assert.equal(underRes.consequenceType, 'under_infused');
      assert.equal(underRes.reputationDelta, -2);
      assert.equal(underRes.skillProgressDelta, -2);
      assert.equal(underRes.curedAilment, false);
      assert.equal(engine.getSnapshot().consequenceHistory[0].kind, 'under_infused');
      return;
    }
    for (const ing of cureDef.required) engine.selectIngredient(ing);
    castRequiredSpells(engine, cureDef);
    assert.equal(engine.brew().ok, true);
    assert.equal(engine.serveReadyDish().curedAilment, true);
  }
  assert.fail('expected to encounter a multi-tier spell order within first 6 fixed orders');
});

test('toggling a selected ingredient removes it and supports up to 3 ingredients', () => {
  const engine = new CookingEngine({ randomizeOrders: false });
  engine.selectIngredient('griffin_wing');
  engine.selectIngredient('glowcap_egg');
  engine.selectIngredient('moonmilk_cheese');
  assert.equal(engine.selectIngredient('drake_drumstick').ok, false);

  // Deselect griffin_wing
  engine.selectIngredient('griffin_wing');
  assert.deepEqual(engine.getSnapshot().selectedIngredients, [
    'glowcap_egg',
    'moonmilk_cheese',
  ]);
});

test('buildOrderDirections shows patient ailment diagnosis, chapter header, and Pinch cure steps', () => {
  const engine = new CookingEngine({ randomizeOrders: false });
  const initial = buildOrderDirections(engine.getSnapshot());
  assert.equal(initial.dishName, 'Moonmilk Griffin Fondue');
  assert.ok(initial.chapterLine.includes('CH. 1'));
  assert.ok(initial.ailmentLine.includes('Moonlight Float-Hiccups'));
  assert.ok(initial.symptomQuote.length > 10);
  assert.equal(initial.stepsText.split('\n').length, 4);
  assert.ok(initial.stepsText.includes('1. PINCH:'));
  assert.ok(initial.stepsText.includes('○ Griffin Wing'));
  assert.ok(initial.stepsText.includes('○ Moonmilk'));
  assert.ok(initial.stepsText.includes('2. PINCH SWIRL RUNE:'));
  assert.ok(initial.stepsText.includes('3. PINCH CAULDRON:'));
  assert.ok(initial.stepsText.includes('4. SAY "HANDS" / BELL:'));
  assert.ok(!initial.stepsText.includes('Drake Leg'));

  engine.selectIngredient('griffin_wing');
  engine.castSpell('stir');
  const mid = buildOrderDirections(engine.getSnapshot());
  assert.ok(mid.stepsText.includes('✓ Griffin Wing'));
  assert.ok(mid.stepsText.includes('○ Moonmilk'));
  assert.ok(mid.stepsText.includes('✓ Swirl Spell'));

  engine.selectIngredient('moonmilk_cheese');
  engine.brew();
  const brewed = buildOrderDirections(engine.getSnapshot());
  assert.ok(brewed.stepsText.includes('✓ Cure Ready!'));

  // Serving the matching remedy cures the ailment and advances to the next afflicted patron
  const res = engine.serveReadyDish();
  assert.equal(res.curedAilment, true);
  assert.equal(res.chapterAdvanced, true);
  const nextOrder = buildOrderDirections(engine.getSnapshot());
  assert.equal(nextOrder.dishName, 'Ember-Scale Kraken Roast');
  assert.ok(nextOrder.ailmentLine.includes('Frostbite Shiver-Hex'));
  assert.ok(nextOrder.stepsText.includes('○ Kraken Cutlet'));
  assert.ok(nextOrder.stepsText.includes('○ Drake Leg'));
  assert.ok(nextOrder.stepsText.includes('2. PINCH IGNIS RUNE:'));
  assert.ok(!nextOrder.stepsText.includes('Moonmilk'));
});

test('alchemist storyline assigns random ailments across 10 patrons with dynamic 6-seat arrivals and completes after 4 cures', () => {
  // Deterministic seeded pseudo-RNG
  let seed = 42;
  const seededRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const engine = new CookingEngine({
    rng: seededRng,
    randomizeOrders: true,
    enableHereticVisits: false,
  });
  const firstSnap = engine.getSnapshot();
  assert.equal(firstSnap.ailmentsCured, 0);
  assert.equal(firstSnap.currentChapter.chapterNumber, 1);
  assert.equal(firstSnap.storyCompleted, false);
  assert.equal(firstSnap.seatedPatrons.length, SEATED_PATRON_COUNT);
  assert.ok(
    firstSnap.seatedPatrons.includes(firstSnap.currentOrder.patronName),
    'active afflicted patient must be seated in the tavern',
  );

  // Serve a NON-matching dish first -> patron stays afflicted and penalty applies
  const wrongRecipe = AILMENTS.find((a) => a.cureRecipeId !== firstSnap.currentOrder.desiredRecipeId)!;
  const wrongRecipeDef = getRecipeById(wrongRecipe.cureRecipeId)!;
  for (const ing of wrongRecipeDef.required) {
    engine.selectIngredient(ing);
  }
  castRequiredSpells(engine, wrongRecipeDef);
  assert.equal(engine.brew().ok, true);
  const wrongServe = engine.serveReadyDish();
  assert.equal(wrongServe.ok, true);
  assert.equal(wrongServe.curedAilment, false);
  assert.ok(wrongServe.reputationDelta < 0);
  assert.equal(engine.getSnapshot().ailmentsCured, 0);
  assert.equal(engine.getSnapshot().currentOrder.patronName, firstSnap.currentOrder.patronName);
  assert.equal(engine.getSnapshot().currentOrder.ailmentId, firstSnap.currentOrder.ailmentId);

  // Now cure 4 unique random patrons across the storyline arc
  const curedPatrons = new Set<string>();
  const seenAilments = new Set<string>();
  const allSeatedSeen = new Set<string>(firstSnap.seatedPatrons);
  let prevAilment = '';
  let storyCompletedTriggered = false;

  for (let i = 0; i < STORY_GOAL_CURES; i++) {
    const snap = engine.getSnapshot();
    const order = snap.currentOrder;
    assert.equal(snap.seatedPatrons.length, SEATED_PATRON_COUNT);
    assert.ok(snap.seatedPatrons.includes(order.patronName));
    if (prevAilment) {
      assert.notEqual(order.ailmentId, prevAilment, 'should not repeat the exact same ailment back-to-back');
    }
    prevAilment = order.ailmentId;
    seenAilments.add(order.ailmentId);
    curedPatrons.add(order.patronName);

    const cureDef = getRecipeById(order.desiredRecipeId)!;
    for (const ing of cureDef.required) {
      engine.selectIngredient(ing);
    }
    castRequiredSpells(engine, cureDef);
    assert.equal(engine.brew().ok, true);
    const serveRes = engine.serveReadyDish();
    assert.equal(serveRes.curedAilment, true);
    assert.equal(serveRes.chapterAdvanced, true);
    for (const seatName of engine.getSnapshot().seatedPatrons) {
      allSeatedSeen.add(seatName);
    }
    if (i === STORY_GOAL_CURES - 1) {
      storyCompletedTriggered = serveRes.storyJustCompleted;
    }
  }

  const finalSnap = engine.getSnapshot();
  assert.equal(finalSnap.ailmentsCured, STORY_GOAL_CURES);
  assert.equal(finalSnap.storyCompleted, true);
  assert.equal(storyCompletedTriggered, true);
  assert.equal(finalSnap.currentChapter.chapterNumber, 5);
  assert.equal(finalSnap.cureHistory.length, STORY_GOAL_CURES);
  assert.equal(curedPatrons.size, 4, '4 unique tavern patrons should be cured across the 4-chapter story');
  assert.ok(allSeatedSeen.size > SEATED_PATRON_COUNT, 'random arrivals should bring more than 6 unique patrons into the tavern over time');
  assert.ok(seenAilments.size >= 2, 'random ailment selection should assign varied ailments');

  // Verify Rare Mythic Dish acts as a Universal Panacea in endless mode!
  assert.equal(engine.isIngredientUnlocked('celestial_dew'), true);
  engine.selectIngredient('celestial_dew');
  engine.selectIngredient('glowcap_egg');
  assert.equal(engine.brew().ok, true);
  const panaceaRes = engine.serveReadyDish();
  assert.equal(panaceaRes.curedAilment, true);
  assert.equal(panaceaRes.wasPanacea, true);
  assert.equal(engine.getSnapshot().ailmentsCured, STORY_GOAL_CURES + 1);
});

test('AcousticHandsDetector ignores ambient noise, clicks, rumbles, and long chatter while firing on a deliberate standalone "Hands!"', () => {
  const detector = new AcousticHandsDetector();

  // Calibrate on quiet room hum (14 frames × 20ms = 280ms)
  for (let i = 0; i < 14; i++) {
    assert.equal(detector.processFrame(0.012, 0.35, 20), null);
  }

  // Quiet background sound / breath (rms 0.032 < 0.055 onset) -> must NOT trigger
  for (let i = 0; i < 12; i++) {
    assert.equal(detector.processFrame(0.032, 0.65, 20), null);
  }
  for (let i = 0; i < 8; i++) {
    assert.equal(detector.processFrame(0.01, 0.25, 20), null);
  }

  // Sharp clap / click (80ms loud spike < 140ms min word length) -> must NOT trigger
  for (let i = 0; i < 4; i++) {
    assert.equal(detector.processFrame(0.14, 0.65, 20), null);
  }
  for (let i = 0; i < 8; i++) {
    assert.equal(detector.processFrame(0.01, 0.25, 20), null);
  }

  // Low-frequency rumble / broadband noise (poor vocal purity) -> must NOT trigger
  for (let i = 0; i < 14; i++) {
    assert.equal(detector.processFrame(0.11, 0.25, 20), null);
  }
  for (let i = 0; i < 8; i++) {
    assert.equal(detector.processFrame(0.01, 0.25, 20), null);
  }

  // Continuous background sentence (> 680ms) -> must NOT trigger
  for (let i = 0; i < 40; i++) {
    assert.equal(detector.processFrame(0.095, 0.72, 20), null);
  }
  // Wait out post-chatter cooldown
  for (let i = 0; i < 55; i++) {
    assert.equal(detector.processFrame(0.01, 0.25, 20), null);
  }

  // Deliberate standalone call of "Hands!" (260ms clear voice + 100ms end-of-word silence) -> MUST trigger!
  for (let i = 0; i < 13; i++) {
    assert.equal(detector.processFrame(0.1, 0.72, 20), null);
  }
  let fired = false;
  for (let i = 0; i < 6; i++) {
    if (detector.processFrame(0.01, 0.25, 20) === 'call_waiter') {
      fired = true;
      break;
    }
  }
  assert.equal(fired, true, 'expected deliberate standalone "Hands!" call to trigger');

  // Immediate follow-up during cooldown must NOT double-trigger
  for (let i = 0; i < 13; i++) {
    assert.equal(detector.processFrame(0.1, 0.72, 20), null);
  }
  for (let i = 0; i < 6; i++) {
    assert.equal(detector.processFrame(0.01, 0.25, 20), null);
  }
});

function makeRealisticHand(opts: {
  extended: { index: boolean; middle: boolean; ring: boolean; pinky: boolean };
  spread?: number;
  thumbDir?: 'up' | 'down' | 'neutral' | 'pinch';
}): HandJointMap {
  const spread = opts.spread ?? 0.018;
  const wrist = { x: 0, y: 1.2, z: -0.4 };
  const joints: HandJointMap = { wrist };

  const fingerDefs: Array<{
    key: 'index' | 'middle' | 'ring' | 'pinky';
    prefix: string;
    xOff: number;
    spreadMult: number;
  }> = [
    { key: 'index', prefix: 'index-finger', xOff: -0.028, spreadMult: -1.5 },
    { key: 'middle', prefix: 'middle-finger', xOff: -0.008, spreadMult: -0.4 },
    { key: 'ring', prefix: 'ring-finger', xOff: 0.012, spreadMult: 0.6 },
    { key: 'pinky', prefix: 'pinky-finger', xOff: 0.032, spreadMult: 1.7 },
  ];

  for (const f of fingerDefs) {
    const mcp = { x: wrist.x + f.xOff, y: wrist.y + 0.088, z: wrist.z };
    joints[`${f.prefix}-phalanx-proximal`] = mcp;
    if (opts.extended[f.key]) {
      // Realistic slight human curve (not laser-straight)
      joints[`${f.prefix}-phalanx-intermediate`] = {
        x: mcp.x + f.spreadMult * spread * 0.45,
        y: mcp.y + 0.042,
        z: mcp.z - 0.005,
      };
      joints[`${f.prefix}-tip`] = {
        x: mcp.x + f.spreadMult * spread,
        y: mcp.y + 0.082,
        z: mcp.z - 0.012,
      };
    } else {
      joints[`${f.prefix}-phalanx-intermediate`] = {
        x: mcp.x,
        y: mcp.y + 0.022,
        z: mcp.z + 0.024,
      };
      joints[`${f.prefix}-tip`] = {
        x: mcp.x,
        y: mcp.y - 0.015,
        z: mcp.z + 0.028,
      };
    }
  }

  const thumbBase = { x: wrist.x - 0.044, y: wrist.y + 0.048, z: wrist.z + 0.012 };
  joints['thumb-phalanx-proximal'] = thumbBase;
  if (opts.thumbDir === 'pinch') {
    const idxTip = joints['index-finger-tip']!;
    joints['thumb-tip'] = { x: idxTip.x - 0.008, y: idxTip.y - 0.006, z: idxTip.z + 0.005 };
  } else if (opts.thumbDir === 'up') {
    joints['thumb-tip'] = { x: thumbBase.x - 0.018, y: thumbBase.y + 0.072, z: thumbBase.z };
  } else if (opts.thumbDir === 'down') {
    joints['thumb-tip'] = { x: thumbBase.x - 0.018, y: thumbBase.y - 0.072, z: thumbBase.z };
  } else {
    joints['thumb-tip'] = { x: thumbBase.x + 0.035, y: thumbBase.y + 0.012, z: thumbBase.z + 0.03 };
  }
  return joints;
}

test('computeVocalBandRatio separates spoken "Hands" from low-frequency rumble and broadband clicks/claps', () => {
  const sampleRate = 48000;
  // Simulate FFT of spoken "Hands": strong vocal formants (250-3400Hz) + moderate sibilance + light noise floor
  const voiceSpectrum = new Uint8Array(512).fill(18);
  for (let i = 5; i <= 75; i++) voiceSpectrum[i] = 155; // voiced vocal band
  for (let i = 100; i <= 180; i++) voiceSpectrum[i] = 95; // "s" sibilance
  const voiceRatio = computeVocalBandRatio(voiceSpectrum, sampleRate);
  assert.ok(voiceRatio >= 0.6, `expected high vocal ratio for "Hands", got ${voiceRatio}`);

  // Simulate low-frequency table bump / AC rumble (<150Hz)
  const rumbleSpectrum = new Uint8Array(512).fill(10);
  for (let i = 1; i <= 3; i++) rumbleSpectrum[i] = 190;
  const rumbleRatio = computeVocalBandRatio(rumbleSpectrum, sampleRate);
  assert.ok(rumbleRatio <= 0.25, `expected low vocal ratio for rumble, got ${rumbleRatio}`);

  // Simulate broadband clap / click / room rustle (flat energy across all bands)
  const clapSpectrum = new Uint8Array(512).fill(120);
  const clapRatio = computeVocalBandRatio(clapSpectrum, sampleRate);
  assert.ok(clapRatio <= 0.4, `expected low vocal ratio for broadband clap, got ${clapRatio}`);
});

test('classifyHandPose recognizes deliberate PINCH and safely ignores Neutral/Rest, lowered, open, and curled hands', () => {
  // 1. Deliberate raised PINCH
  const pinch = classifyHandPose(
    makeRealisticHand({
      extended: { index: true, middle: true, ring: true, pinky: false },
      thumbDir: 'pinch',
    }),
  );
  assert.equal(pinch.gesture, 'pinch');
  assert.equal(pinch.isNeutralRest, false);

  // 2. Lowered Neutral Rest hand (wrist below 0.84m cooktop height) -> IGNORED even if fingers touch!
  const loweredHand = makeRealisticHand({
    extended: { index: true, middle: true, ring: true, pinky: false },
    thumbDir: 'pinch',
  });
  for (const key of Object.keys(loweredHand)) {
    const p = loweredHand[key]!;
    loweredHand[key] = { x: p.x, y: p.y - 0.55, z: p.z }; // wrist at y = 0.65m (lap/sides)
  }
  assert.equal(isHandLoweredToRest(loweredHand), true);
  const loweredResult = classifyHandPose(loweredHand);
  assert.equal(loweredResult.gesture, null);
  assert.equal(loweredResult.isNeutralRest, true);
  assert.equal(loweredResult.restReason, 'lowered');

  // 3. Relaxed open hand -> Neutral Rest
  const openHand = classifyHandPose(
    makeRealisticHand({
      extended: { index: true, middle: true, ring: true, pinky: true },
      spread: 0.015,
      thumbDir: 'neutral',
    }),
  );
  assert.equal(openHand.gesture, null);
  assert.equal(openHand.isNeutralRest, true);
  assert.equal(openHand.restReason, 'open-neutral');

  // 4. Closed fist -> Neutral Rest (never falsely pinches)
  const fist = classifyHandPose(
    makeRealisticHand({
      extended: { index: false, middle: false, ring: false, pinky: false },
      thumbDir: 'neutral',
    }),
  );
  assert.equal(fist.gesture, null);
  assert.equal(fist.isNeutralRest, true);
});

test('GestureHoldStabilizer requires deliberate 110ms hold and mandatory Neutral release before re-triggering', () => {
  const stab = new GestureHoldStabilizer();
  // Brief accidental twitch (60ms < 110ms) must NOT trigger
  assert.equal(stab.update('pinch', 60).triggered, null);
  // Survives brief 2-frame optical dropout (32ms)
  assert.equal(stab.update(null, 32).active, 'pinch');
  // Reaching 110ms deliberate hold triggers once
  assert.equal(stab.update('pinch', 60).triggered, 'pinch');
  // Holding continuously does NOT re-trigger
  assert.equal(stab.update('pinch', 200).triggered, null);
  // Brief release (80ms < 160ms required Neutral release) does NOT allow instant re-trigger
  assert.equal(stab.update(null, 80).active, null);
  assert.equal(stab.update('pinch', 120).triggered, null);
  // Full Neutral release (>= 160ms) + cooldown expiry cleanly resets for next intentional pinch
  assert.equal(stab.update(null, 250).active, null);
  assert.equal(stab.update(null, 350).active, null);
  assert.equal(stab.isReleasedToNeutral(), true);
  assert.equal(stab.update('pinch', 60).triggered, null);
  assert.equal(stab.update('pinch', 60).triggered, 'pinch');
});

test('SingleGestureCoordinator enforces strict one-hand and one-action-at-a-time locking across both hands and WebXR select', () => {
  const coord = new SingleGestureCoordinator();

  // Both hands pinch at the exact same moment -> ONLY ONE hand locks & fires!
  let frame = coord.updateHands('pinch', 'pinch', 60, 1000);
  assert.equal(frame.triggeredHand, null);
  assert.equal(frame.lockedHand, 'right');
  assert.equal(frame.leftActive, null);

  frame = coord.updateHands('pinch', 'pinch', 60, 1060);
  assert.equal(frame.triggeredHand, 'right');
  assert.equal(frame.triggeredGesture, 'pinch');
  assert.equal(frame.leftActive, null);
  assert.equal(frame.inGlobalCooldown, true);

  // Overlapping native WebXR selectstart 20ms later MUST be blocked by the shared 650ms lock!
  assert.equal(coord.tryAcquireExternalAction(1080), false);

  // While right hand is still holding pinch, left hand remains completely suppressed
  frame = coord.updateHands('pinch', 'pinch', 200, 1260);
  assert.equal(frame.triggeredHand, null);
  assert.equal(frame.leftActive, null);

  // Once right hand releases cleanly back to Neutral and 650ms global lock elapses, left hand can take over
  coord.updateHands(null, null, 250, 1510);
  coord.updateHands(null, null, 250, 1760);
  coord.updateHands(null, null, 250, 2010);
  assert.equal(coord.getLockedHand(), null);
  assert.equal(coord.isInCooldown(), false);

  frame = coord.updateHands('pinch', null, 60, 2070);
  assert.equal(frame.lockedHand, 'left');
  frame = coord.updateHands('pinch', null, 60, 2130);
  assert.equal(frame.triggeredHand, 'left');
  assert.equal(frame.triggeredGesture, 'pinch');
});

test('pre-game Pinch & Cooktop tutorial has 5 steps and its 3D Pinch reference hand classifies as pinch', () => {
  assert.equal(GESTURE_TUTORIAL_STEPS.length, 5);
  const pinchPose = buildPinchReferencePose();
  const res = classifyHandPose(pinchPose);
  assert.equal(
    res.gesture,
    'pinch',
    `tutorial 3D Pinch reference pose should classify as pinch, got ${res.gesture}`,
  );
});

test('TutorialProgressTracker steps through all 5 cooktop schematics, toggles overview, and verifies live Pinch', () => {
  const tracker = new TutorialProgressTracker();
  assert.equal(tracker.getSnapshot().stepIndex, 0);
  assert.equal(tracker.getSnapshot().currentStep.id, 'pinch-pose');
  assert.equal(tracker.getSnapshot().viewMode, 'step');
  assert.equal(tracker.getSnapshot().pinchVerified, false);

  // Neutral hand does not verify pinch
  assert.equal(tracker.recordLivePose(null).newlyVerified, false);
  assert.equal(tracker.getSnapshot().pinchVerified, false);

  // Live pinch marks pinch verified!
  assert.equal(tracker.recordLivePose('pinch').newlyVerified, true);
  assert.equal(tracker.getSnapshot().pinchVerified, true);
  assert.equal(tracker.getSnapshot().livePinching, true);

  // Next / Prev / Toggle Overview
  assert.equal(tracker.next().currentStep.id, 'pinch-ingredients');
  assert.equal(tracker.toggleViewMode().viewMode, 'all');
  assert.equal(tracker.prev().currentStep.id, 'pinch-pose');
  assert.equal(tracker.prev().stepIndex, 4);
});

test('requestHandTrackingVRSession and manager binding request immersive-vr with local-floor, bounded-floor, and hand-tracking', async () => {
  const calls: Array<{ mode: XRSessionMode; init?: XRSessionInit }> = [];
  const fakeSession = { id: 'mock-xr-session' } as unknown as XRSession;
  const fakeXr = {
    requestSession: async (mode: XRSessionMode, init?: XRSessionInit) => {
      calls.push({ mode, init });
      return fakeSession;
    },
  };

  const direct = await requestHandTrackingVRSession(fakeXr);
  assert.equal(direct, fakeSession);
  assert.deepEqual(calls[0], {
    mode: 'immersive-vr',
    init: { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] },
  });

  let startedSession: XRSession | null = null;
  const manager: WebXRSessionManagerLike = {
    mode: 'immersive-ar',
    xrModeSupported: true,
    sessionInit: { optionalFeatures: ['local-floor', 'unbounded'] },
    sessionOptions: { optionalFeatures: ['local-floor', 'unbounded'] },
    onSessionStartedInternal: async (s) => {
      startedSession = s;
    },
    startSession: () => {},
  };
  bindHandTrackingVRSessionManager(manager, fakeXr);
  assert.equal(manager.mode, 'immersive-vr');
  assert.deepEqual(manager.sessionOptions?.optionalFeatures, [
    'local-floor',
    'bounded-floor',
    'hand-tracking',
  ]);
  manager.startSession();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(startedSession, fakeSession);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1], {
    mode: 'immersive-vr',
    init: { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] },
  });
});

test('buildCompactHudBrief produces concise non-wordy HUD copy with live ingredient & spell ticks', () => {
  const engine = new CookingEngine({ randomizeOrders: false });
  const initial = buildCompactHudBrief(engine.getSnapshot());
  assert.equal(initial.patronName, 'Lady Isolde');
  assert.equal(initial.cureName, 'Moonmilk Griffin Fondue');
  assert.equal(initial.shortRankLabel, 'Respected');
  assert.equal(initial.cureReadyInPot, false);
  assert.equal(initial.dishPlated, false);
  assert.ok(initial.statsLine.includes('Cured 0/4'));
  assert.ok(initial.statsLine.includes('50 Cr'));
  assert.ok(initial.statsLine.includes('Respected 0/10'));
  assert.ok(initial.statsLine.includes('Lv.2 (0/10)'));
  assert.ok(initial.formulaLine.includes('○ Griffin Wing'));
  assert.ok(initial.formulaLine.includes('○ Moonmilk'));

  // Select ingredients + cast swirl -> ticks turn into ✓ and cureReadyInPot becomes true
  engine.selectIngredient('griffin_wing');
  engine.selectIngredient('moonmilk_cheese');
  engine.castSpell('stir');
  const readyInPot = buildCompactHudBrief(engine.getSnapshot());
  assert.equal(readyInPot.cureReadyInPot, true);
  assert.ok(readyInPot.formulaLine.includes('✓ Griffin Wing'));
  assert.ok(readyInPot.formulaLine.includes('✓ Moonmilk'));
  assert.ok(readyInPot.formulaLine.includes('✓ Swirl'));

  // Brew dish -> switches concisely to Plated state prompting "Hands!"
  assert.equal(engine.brew().ok, true);
  const plated = buildCompactHudBrief(engine.getSnapshot());
  assert.equal(plated.dishPlated, true);
  assert.ok(plated.formulaLine.includes('Plated: Moonmilk Griffin Fondue'));
  assert.ok(plated.formulaLine.includes('Hands!'));
});

test('Reputation Rank and Alchemist Skill require 10 steps per tier and unlock mechanically active Boons at every level', () => {
  assert.equal(SKILL_XP_PER_LEVEL, 10);
  assert.equal(REP_STEPS_PER_RANK, 10);
  assert.equal(SKILL_LEVEL_BOONS.length, MAX_SKILL_LEVEL);
  assert.equal(TAVERN_STATUS_RANKS.length, 6);
  assert.equal(MAX_REPUTATION, 60);

  const engine = new CookingEngine({ randomizeOrders: false, enableHereticVisits: false });
  const start = engine.getSnapshot();
  assert.equal(start.reputation, 30);
  assert.equal(start.repRankProgress, 0);
  assert.equal(start.repRankGoal, 10);
  assert.equal(start.skillLevel, 2);
  assert.equal(start.skillProgress, 0);
  assert.equal(start.skillProgressGoal, 10);
  assert.equal(start.activeSkillBoons.length, 2);
  assert.equal(start.nextSkillBoon?.level, 3);
  assert.equal(start.nextSkillBoon?.boonName, 'Swirl Mastery');

  // Verify initial active boons: Lv.1 Steady Ladle (+5%) + Rank 4 Trusted Tonic (+10%) = 115 base potency
  assert.equal(start.potency, 115);

  // At Lv.2 (before Lv.3 Swirl Mastery), 1 Swirl adds +18% -> 133 potency
  engine.castSpell('stir');
  assert.equal(engine.getSnapshot().potency, 133);
  engine.clearCauldron();

  // Helper to serve exact cure for active order
  const serveExactCure = () => {
    const snap = engine.getSnapshot();
    const cureDef = getRecipeById(snap.currentOrder.desiredRecipeId)!;
    for (const ing of cureDef.required) engine.selectIngredient(ing);
    castRequiredSpells(engine, cureDef);
    assert.equal(engine.brew().ok, true);
    return engine.serveReadyDish();
  };

  // First 9 exact cures advance both Rep and Skill from 0/10 up to 9/10 WITHOUT leveling up early!
  for (let i = 1; i <= 9; i++) {
    const res = serveExactCure();
    assert.equal(res.curedAilment, true);
    assert.equal(res.reputationDelta, 1);
    assert.equal(res.skillProgressDelta, 1);
    assert.equal(res.skillLeveledUp, false, `cure ${i}/10 must not level up early`);
    assert.equal(res.rankPromoted, false, `cure ${i}/10 must not promote rank early`);
    const snap = engine.getSnapshot();
    assert.equal(snap.skillLevel, 2);
    assert.equal(snap.skillProgress, i);
    assert.equal(snap.reputation, 30 + i);
    assert.equal(snap.repRankProgress, i);
  }

  // 10th exact cure completes 10/10 for BOTH Reputation Rank AND Skill Level -> unlocks both Boons!
  const tenth = serveExactCure();
  assert.equal(tenth.skillLeveledUp, true);
  assert.equal(tenth.unlockedSkillBoon?.level, 3);
  assert.equal(tenth.unlockedSkillBoon?.boonName, 'Swirl Mastery');
  assert.equal(tenth.rankPromoted, true);
  assert.equal(tenth.unlockedRankBoon?.id, 'renowned');
  assert.equal(tenth.unlockedRankBoon?.boonName, "Patron's Generosity");

  const lv3Snap = engine.getSnapshot();
  assert.equal(lv3Snap.skillLevel, 3);
  assert.equal(lv3Snap.skillProgress, 0);
  assert.equal(lv3Snap.reputation, 40);
  assert.equal(lv3Snap.repRankProgress, 0);
  assert.equal(lv3Snap.tavernRank.label, 'Renowned Sanctuary');
  assert.equal(lv3Snap.activeSkillBoons.length, 3);

  // Verify Lv.3 Swirl Mastery (+22%/stack) + Rank 5 Patron's Generosity (+15% potency) mechanically!
  // Base potency = 100 + 5 (Steady Ladle) + 15 (Patron's Generosity) = 120
  assert.equal(lv3Snap.potency, 120);
  engine.castSpell('stir');
  assert.equal(engine.getSnapshot().potency, 142, 'Lv.3 Swirl Mastery should grant +22% instead of +18%');
  engine.clearCauldron();

  // Verify Rank 5 Patron's Generosity reduces wrong-dish Rep loss by 1 (from -4 to -3)
  const repBeforeWrong = engine.getSnapshot().reputation;
  const wrongOrder = engine.getSnapshot().currentOrder;
  const wrongPair = wrongOrder.desiredRecipeId === 'drake_roast'
    ? (['griffin_wing', 'glowcap_egg'] as const)
    : (['kraken_cutlet', 'drake_drumstick'] as const);
  engine.selectIngredient(wrongPair[0]);
  engine.selectIngredient(wrongPair[1]);
  assert.equal(engine.brew().ok, true);
  const wrongRes = engine.serveReadyDish();
  assert.equal(wrongRes.consequenceType, 'wrong_dish');
  assert.equal(wrongRes.reputationDelta, -3, "Rank 5 Patron's Generosity should reduce wrong-dish Rep loss from -4 to -3");
  assert.equal(engine.getSnapshot().reputation, repBeforeWrong - 3);

  // Verify Mythic Rare Panacea grants +2/10 Rep and +2/10 Skill steps!
  assert.equal(engine.isIngredientUnlocked('celestial_dew'), true);
  const repBeforePanacea = engine.getSnapshot().reputation;
  const skillProgBeforePanacea = engine.getSnapshot().skillProgress;
  engine.selectIngredient('celestial_dew');
  engine.selectIngredient('glowcap_egg');
  assert.equal(engine.brew().ok, true);
  const panaceaRes = engine.serveReadyDish();
  assert.equal(panaceaRes.wasPanacea, true);
  assert.equal(panaceaRes.reputationDelta, 2);
  assert.equal(panaceaRes.skillProgressDelta, 2);
  assert.equal(engine.getSnapshot().reputation, repBeforePanacea + 2);
  assert.equal(engine.getSnapshot().skillProgress, skillProgBeforePanacea + 2);
});

test('The Ashen Orthodoxy visits randomly at least every 6-7 patients served and scales demands with Reputation', () => {
  assert.equal(HERETIC_FACTION_NAME, 'The Ashen Orthodoxy');
  assert.equal(HERETIC_MIN_VISIT_INTERVAL, 4);
  assert.equal(HERETIC_MAX_VISIT_INTERVAL, 7);
  assert.equal(HERETIC_ENVOYS.length, 4);
  assert.equal(HERETIC_DEMAND_TIERS.length, TAVERN_STATUS_RANKS.length);

  // 1. Verify monotonic demand scaling across all 6 Reputation ranks
  for (let i = 1; i < HERETIC_DEMAND_TIERS.length; i++) {
    const prev = HERETIC_DEMAND_TIERS[i - 1];
    const curr = HERETIC_DEMAND_TIERS[i];
    assert.ok(curr.titheCrowns > prev.titheCrowns, `Tier ${curr.rankIndex} tithe must exceed Tier ${prev.rankIndex}`);
    assert.ok(curr.minRecipeWeight >= prev.minRecipeWeight, `Tier ${curr.rankIndex} complexity must not decrease`);
    assert.ok(curr.rewardCrowns > prev.rewardCrowns, `Tier ${curr.rankIndex} reward must exceed Tier ${prev.rankIndex}`);
    assert.ok(curr.failCrownsFine > prev.failCrownsFine, `Tier ${curr.rankIndex} fine must exceed Tier ${prev.rankIndex}`);
  }

  // Verify reputation lookup picks higher tiers as Rep rises
  const tierLow = getHereticDemandTierForReputation(5);
  const tierMid = getHereticDemandTierForReputation(30);
  const tierMax = getHereticDemandTierForReputation(58);
  assert.equal(tierLow.rankIndex, 1);
  assert.equal(tierMid.rankIndex, 4);
  assert.equal(tierMax.rankIndex, 6);
  assert.ok(tierMax.titheCrowns > tierMid.titheCrowns && tierMid.titheCrowns > tierLow.titheCrowns);

  // 2. Across 5 distinct RNG seeds, verify a Heretic visit ALWAYS triggers within 4..7 patients served (never > 7!)
  for (const initialSeed of [7, 19, 42, 99, 777]) {
    let seed = initialSeed;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const engine = new CookingEngine({ rng, randomizeOrders: true, enableHereticVisits: true });
    let visitAtServe = -1;
    for (let serveNum = 1; serveNum <= HERETIC_MAX_VISIT_INTERVAL; serveNum++) {
      const snap = engine.getSnapshot();
      const cureDef = getRecipeById(snap.currentOrder.desiredRecipeId)!;
      for (const ing of cureDef.required) engine.selectIngredient(ing);
      castRequiredSpells(engine, cureDef);
      assert.equal(engine.brew().ok, true);
      const res = engine.serveReadyDish();
      assert.equal(res.ok, true);
      if (res.hereticTriggered) {
        visitAtServe = serveNum;
        break;
      }
    }
    assert.ok(
      visitAtServe >= HERETIC_MIN_VISIT_INTERVAL && visitAtServe <= HERETIC_MAX_VISIT_INTERVAL,
      `seed ${initialSeed}: expected heretic visit between ${HERETIC_MIN_VISIT_INTERVAL} and ${HERETIC_MAX_VISIT_INTERVAL}, got ${visitAtServe}`,
    );
    assert.ok(engine.getSnapshot().activeHereticEncounter !== null);
  }
});

test('Ashen Orthodoxy encounters support Culinary Trial pass/backlash, Pay Tithe, Defy, and Secret Convert outcomes', () => {
  let seed = 101;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const engine = new CookingEngine({ rng, randomizeOrders: false, enableHereticVisits: true });

  // 1. Hostile Ultimatum -> Wrong dish causes Backlash (fine + Rep loss) and Envoy STAYS until resolved!
  const hostile = engine.triggerHereticEncounterNow('hostile_ultimatum');
  assert.equal(hostile.disposition, 'hostile_ultimatum');
  assert.equal(hostile.tier.rankIndex, 4); // Initial Rep 30 = Rank 4 (Respected)
  assert.equal(hostile.titheCrowns, 180);

  // Compact HUD brief switches smoothly to the visiting Envoy
  const hudBrief = buildCompactHudBrief(engine.getSnapshot());
  assert.equal(hudBrief.isHereticVisit, true);
  assert.equal(hudBrief.patronName, hostile.envoy.name);
  assert.equal(hudBrief.cureName, hostile.demandedRecipeName);

  // Insufficient crowns cannot pay 180 Cr Tithe at start (50 Cr)
  const poorTithe = engine.payHereticTithe();
  assert.equal(poorTithe.ok, false);
  assert.equal(poorTithe.reason, 'insufficient_crowns');

  // Brew a wrong dish -> Heretic Backlash penalizes Crowns & Rep, Envoy remains active!
  const wrongRecipe = RECIPES.find((r) => !r.rare && r.id !== hostile.demandedRecipeId)!;
  for (const ing of wrongRecipe.required) engine.selectIngredient(ing);
  castRequiredSpells(engine, wrongRecipe);
  assert.equal(engine.brew().ok, true);
  const backlash = engine.serveReadyDish();
  assert.equal(backlash.wasHereticServe, true);
  assert.equal(backlash.hereticOutcome, 'trial_failed');
  assert.ok(backlash.crownsDelta < 0);
  assert.ok(backlash.reputationDelta < 0);
  assert.ok(engine.getSnapshot().activeHereticEncounter !== null, 'envoy must stay until player resolves the crisis');
  assert.equal(engine.getSnapshot().activeHereticEncounter?.attemptsFailed, 1);

  // Now brew the exact demanded Trial Dish -> passes trial, awards Crowns + Rep + Skill, clears envoy!
  const demanded = getRecipeById(hostile.demandedRecipeId)!;
  const crownsBeforeWin = engine.getSnapshot().crowns;
  const repBeforeWin = engine.getSnapshot().reputation;
  for (const ing of demanded.required) engine.selectIngredient(ing);
  castRequiredSpells(engine, demanded);
  assert.equal(engine.brew().ok, true);
  const trialWin = engine.serveReadyDish();
  assert.equal(trialWin.wasHereticServe, true);
  assert.equal(trialWin.hereticOutcome, 'trial_passed');
  assert.ok(trialWin.earnedCrowns >= hostile.rewardCrowns);
  assert.equal(engine.getSnapshot().crowns, crownsBeforeWin + trialWin.earnedCrowns);
  assert.equal(engine.getSnapshot().reputation, repBeforeWin + hostile.rewardRepSteps);
  assert.equal(engine.getSnapshot().activeHereticEncounter, null);
  assert.equal(engine.getSnapshot().hereticTrialsWon, 1);

  // 2. Pay Tithe path: trigger another visit (now player has enough Crowns!) -> deducts Tithe, 0 Rep loss!
  const visitForTithe = engine.triggerHereticEncounterNow('hostile_ultimatum');
  const crownsBeforeTithe = engine.getSnapshot().crowns;
  const repBeforeTithe = engine.getSnapshot().reputation;
  const titheRes = engine.payHereticTithe();
  assert.equal(titheRes.ok, true);
  assert.equal(titheRes.outcome, 'tithe_paid');
  assert.equal(titheRes.crownsDelta, -visitForTithe.titheCrowns);
  assert.equal(titheRes.reputationDelta, 0);
  assert.equal(engine.getSnapshot().crowns, crownsBeforeTithe - visitForTithe.titheCrowns);
  assert.equal(engine.getSnapshot().reputation, repBeforeTithe);
  assert.equal(engine.getSnapshot().activeHereticEncounter, null);

  // 3. Defy path: keeps Crowns, loses scaled Rep, dismisses envoy!
  const visitForDefy = engine.triggerHereticEncounterNow('hostile_ultimatum');
  const crownsBeforeDefy = engine.getSnapshot().crowns;
  const repBeforeDefy = engine.getSnapshot().reputation;
  const defyRes = engine.defyHereticEncounter();
  assert.equal(defyRes.ok, true);
  assert.equal(defyRes.outcome, 'defied');
  assert.equal(defyRes.crownsDelta, 0);
  assert.equal(defyRes.reputationDelta, -visitForDefy.defyRepSteps);
  assert.equal(engine.getSnapshot().crowns, crownsBeforeDefy);
  assert.equal(engine.getSnapshot().reputation, repBeforeDefy - visitForDefy.defyRepSteps);
  assert.equal(engine.getSnapshot().activeHereticEncounter, null);

  // 4. Secret Convert path: positive twist (+40 extra Endowment Crowns), flips to hostile if botched!
  const convert = engine.triggerHereticEncounterNow('secret_convert');
  assert.equal(convert.disposition, 'secret_convert');
  assert.equal(convert.rewardCrowns, convert.tier.rewardCrowns + 40);

  // Botch Secret Convert once -> flips disposition to hostile_ultimatum!
  const wrongForConvert = RECIPES.find((r) => !r.rare && r.id !== convert.demandedRecipeId)!;
  for (const ing of wrongForConvert.required) engine.selectIngredient(ing);
  castRequiredSpells(engine, wrongForConvert);
  assert.equal(engine.brew().ok, true);
  const botchedConvert = engine.serveReadyDish();
  assert.equal(botchedConvert.hereticOutcome, 'trial_failed');
  assert.equal(
    engine.getSnapshot().activeHereticEncounter?.disposition,
    'hostile_ultimatum',
    'botching a secret convert should flip them into hostile backlash',
  );
  // Dismiss cleanly via defy and test a fresh Secret Convert healed properly
  engine.defyHereticEncounter();
  const convert2 = engine.triggerHereticEncounterNow('secret_convert');
  const demanded2 = getRecipeById(convert2.demandedRecipeId)!;
  for (const ing of demanded2.required) engine.selectIngredient(ing);
  castRequiredSpells(engine, demanded2);
  assert.equal(engine.brew().ok, true);
  const convertWin = engine.serveReadyDish();
  assert.equal(convertWin.wasHereticServe, true);
  assert.equal(convertWin.hereticOutcome, 'convert_healed');
  assert.ok(convertWin.earnedCrowns >= convert2.rewardCrowns);
  assert.equal(engine.getSnapshot().activeHereticEncounter, null);
  assert.ok(engine.getSnapshot().hereticHistory.length >= 6);
});

test('tavern spatial layout keeps every seated NPC and Heretic Envoy completely unobstructed by poles with generous seating space', () => {
  assert.equal(TAVERN_SEATS.length, SEATED_PATRON_COUNT);
  assert.ok(TAVERN_POLES.length >= 6, 'expected pergola pillars and perimeter lantern posts to be audited');

  const audit = auditTavernSeatingLayout();
  assert.equal(
    audit.ok,
    true,
    `Expected zero pole/spacing obstructions, found:\n${audit.issues.join('\n')}`,
  );
  assert.ok(
    audit.minPoleToSeatDist >= 1.25,
    `Expected >= 1.25m clearance from any pole to any seat, got ${audit.minPoleToSeatDist.toFixed(2)}m`,
  );
  assert.ok(
    audit.minPoleToSightlineClearance >= 0.55,
    `Expected >= 0.55m clearance from any pole to any camera->NPC sightline, got ${audit.minPoleToSightlineClearance.toFixed(2)}m`,
  );
  assert.ok(
    audit.minInterSeatDist >= 1.05,
    `Expected >= 1.05m physical space between seats, got ${audit.minInterSeatDist.toFixed(2)}m`,
  );
  assert.ok(
    audit.minInterSeatAzimuthDeg >= 9.5,
    `Expected >= 9.5 deg horizontal viewing separation between seats, got ${audit.minInterSeatAzimuthDeg.toFixed(1)} deg`,
  );
});

