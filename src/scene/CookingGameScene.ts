import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as xb from 'xrblocks';
import { SoundEngine } from '../audio/soundEngine';
import {
  VoiceHandsListener,
  type VoiceCommandType,
  type VoiceEngineMode,
  type VoiceStatus,
} from '../audio/voiceHandsListener';
import {
  ALL_INGREDIENTS,
  CookingEngine,
  GLAZE_TIER_BONUSES,
  GLAZE_TIER_LABELS,
  RECIPES,
  buildCompactHudBrief,
  clampPitchAngle,
  getIngredientById,
  getRecipeById,
  getRecipeSpellRequirementTags,
  heatLevelRank,
  previewCauldronRecipe,
  type IngredientId,
  type OrderDef,
  type PinchStationId,
  type ServeDishResult,
  type SpellId,
  type VRGestureId,
} from '../game/cookingEngine';
import { HudOverlay } from '../ui/HudOverlay';
import { HandGestureTutorial } from '../xr/HandGestureTutorial';
import { RealHandTracker, type HandTrackingStatus } from '../xr/RealHandTracker';
import type { HandSide } from '../xr/handGestureClassifier';
import { CustomerNPCManager } from './CustomerNPCs';
import { WhimsicalIngredientActor, buildPlatedDishMesh } from './IngredientBuilder';
import { MagicParticles } from './MagicParticles';
import { buildMedievalKitchen, type KitchenHandles } from './MedievalKitchen';
import { PinchStationActor, type PinchStationConfig } from './PinchStationActor';
import { WaiterCharacter } from './WaiterCharacter';

const COOKTOP_Y = 0.92;
export const INGREDIENT_POSITIONS: Record<IngredientId, THREE.Vector3> = {
  griffin_wing: new THREE.Vector3(-1.1, COOKTOP_Y, -0.64),
  kraken_cutlet: new THREE.Vector3(-0.56, COOKTOP_Y, -0.58),
  moonmilk_cheese: new THREE.Vector3(0.0, COOKTOP_Y, -0.55),
  glowcap_egg: new THREE.Vector3(0.56, COOKTOP_Y, -0.58),
  drake_drumstick: new THREE.Vector3(1.1, COOKTOP_Y, -0.64),
  phoenix_spice: new THREE.Vector3(-1.24, COOKTOP_Y, -1.24),
  celestial_dew: new THREE.Vector3(0.44, COOKTOP_Y, -1.54),
};

export const PINCH_STATION_CONFIGS: readonly PinchStationConfig[] = [
  {
    id: 'ignite',
    label: 'IGNIS',
    position: new THREE.Vector3(-0.62, COOKTOP_Y, -1.12),
    colorHex: '#ff6b2b',
    glowHex: '#ff9f1c',
    hitRadius: 0.11,
    hitHeight: 0.21,
  },
  {
    id: 'stir',
    label: 'SWIRL',
    position: new THREE.Vector3(-0.34, COOKTOP_Y, -1.52),
    colorHex: '#38bdf8',
    glowHex: '#7dd3fc',
    hitRadius: 0.11,
    hitHeight: 0.21,
  },
  {
    id: 'enchant',
    label: 'GLAZE',
    position: new THREE.Vector3(0.62, COOKTOP_Y, -1.12),
    colorHex: '#eab308',
    glowHex: '#fde047',
    hitRadius: 0.11,
    hitHeight: 0.21,
  },
  {
    id: 'clear',
    label: 'CLEAR',
    position: new THREE.Vector3(-0.84, COOKTOP_Y, -1.52),
    colorHex: '#ef4444',
    glowHex: '#fca5a5',
    hitRadius: 0.105,
    hitHeight: 0.2,
  },
  {
    id: 'brew',
    label: 'CAULDRON MONSTER',
    position: new THREE.Vector3(0.0, COOKTOP_Y, -1.16),
    colorHex: '#a855f7',
    glowHex: '#d8b4fe',
    hitRadius: 0.25,
    hitHeight: 0.36,
  },
  {
    id: 'call-waiter',
    label: 'SERVICE BELL',
    position: new THREE.Vector3(1.34, COOKTOP_Y, -1.08),
    colorHex: '#d9a84e',
    glowHex: '#ffe066',
    hitRadius: 0.12,
    hitHeight: 0.18,
  },
];

const _targetLiquidColor = new THREE.Color(0x7c3aed);
const _tempColor = new THREE.Color();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(COOKTOP_Y + 0.24));
const _dragRaycaster = new THREE.Raycaster();
const _dragRay = new THREE.Ray();
const _pointerNdc = new THREE.Vector2();
const _dragHitPos = new THREE.Vector3();
const _ctrlOrigin = new THREE.Vector3();
const _ctrlDir = new THREE.Vector3();
const _ctrlQuat = new THREE.Quaternion();

const CAULDRON_DROP_RADIUS = 0.46;
const DRAG_MOVE_THRESHOLD = 0.08;

interface ActiveIngredientDrag {
  id: IngredientId;
  sourceKind: 'pointer' | 'xr-select' | 'real-hand';
  pointerId?: number;
  controller?: xb.Controller;
  handSide?: HandSide;
  startPos: THREE.Vector3;
  currentPos: THREE.Vector3;
  maxMovedDist: number;
  overCauldron: boolean;
  startedAt: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class CookingGameScene extends xb.Script {
  private readonly engine = new CookingEngine();
  private readonly sound = new SoundEngine();
  private readonly ingredientActors = new Map<IngredientId, WhimsicalIngredientActor>();
  private readonly pinchStations = new Map<PinchStationId, PinchStationActor>();
  private readonly particles = new MagicParticles();

  private kitchen!: KitchenHandles;
  private customers!: CustomerNPCManager;
  private waiter!: WaiterCharacter;
  private activeDeliveryPatron: string | null = null;
  private pendingDeliveryResult: ServeDishResult | null = null;
  private pendingDeliveryOrder: OrderDef | null = null;
  private hud!: HudOverlay;

  private platedDishMesh: THREE.Group | null = null;
  private hearthPointLight!: THREE.PointLight;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  // World-Space Spatial UI — ONE high overhead VR-only board (never blocks patrons or tables)
  private spatialHudCard!: xb.UICard;
  private spatialStatsText!: xb.UIText;
  private spatialPatientText!: xb.UIText;
  private spatialFormulaText!: xb.UIText;
  private spatialStatusText!: xb.UIText;
  private spatialVoiceBtn!: xb.UIButton;
  private spatialBrewBtn!: xb.UIButton;
  private spatialWaiterBtn!: xb.UIButton;
  private spatialGuideBtn!: xb.UIButton;
  private spatialChronicleBtn!: xb.UIButton;
  private guideCard!: xb.UICard;
  private guideRareText!: xb.UIText;
  private chronicleCard!: xb.UICard;
  private chronicleBodyText!: xb.UIText;
  private chronicleHereticPanel!: xb.UIPanel;
  private chroniclePayBtn!: xb.UIButton;
  private chronicleDefyBtn!: xb.UIButton;
  private lastModalToggleAt = 0;

  private transientChangeMessage: string | null = null;
  private transientChangeUntil = 0;
  private lastWaiterState = 'idle_hidden';

  // Direct WebXR Real-Hand Registration & 1-At-A-Time Pinch + Neutral Rest Pipeline
  private realHandTracker!: RealHandTracker;
  private gestureTutorial!: HandGestureTutorial;
  private tutorialActive = false;
  private lastHandStatusKey = '';
  private readonly rayToTarget = new THREE.Vector3();

  // Vision Panning State (VR headset tracks natively; desktop simulator pans smoothly up/down & left/right)
  private targetPitch = -0.14;
  private currentPitch = -0.14;
  private targetYaw = 0;
  private currentYaw = 0;
  private panAnimationActive = false;
  private readonly heldKeys = new Set<string>();
  private draggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;

  // Dual-tier VR + Desktop Voice Command Listener ("Hands")
  private voiceListener!: VoiceHandsListener;
  private voiceBaseLabel = 'Enable Voice "Hands"';
  private lastVoiceBarStr = '';
  private elapsed = 0;
  private sessionActive = false;

  // Active Ingredient Drag-and-Drop State (Mouse + XR Controller + Bare-Hand Pinch)
  private activeDrag: ActiveIngredientDrag | null = null;
  private readonly ingredientHitProxies: THREE.Mesh[] = [];

  // Bound event listeners for clean disposal
  private readonly boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
  private readonly boundKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
  private readonly onPointerDownLook = (e: PointerEvent) => this.handlePointerDown(e);
  private readonly onPointerMoveLook = (e: PointerEvent) => this.handlePointerMove(e);
  private readonly onPointerUpLook = (e: PointerEvent) => this.handlePointerUp(e);
  private readonly onWindowBlur = () => {
    this.heldKeys.clear();
    this.draggingLook = false;
    this.cancelActiveDrag();
  };

  init(): void {
    const renderer = xb.core.renderer;
    const scene = xb.core.scene;
    const isSoftwareGl = detectSoftwareWebGL();

    // Configure PBR Color Pipeline & Studio Environment Reflections
    if (renderer && 'toneMapping' in renderer) {
      const webglRenderer = renderer as THREE.WebGLRenderer;
      webglRenderer.outputColorSpace = THREE.SRGBColorSpace;
      webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      webglRenderer.toneMappingExposure = 1.12;
      webglRenderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      webglRenderer.shadowMap.enabled = !isSoftwareGl;
      webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const pmrem = new THREE.PMREMGenerator(webglRenderer);
      this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = this.envRenderTarget.texture;
      pmrem.dispose();
    }

    // Vibrant Astroneer sunset-rose open sky atmosphere & soft horizon haze
    scene.background = new THREE.Color(0xc96888);
    scene.fog = new THREE.FogExp2(0xc46989, 0.015);

    // Astroneer Warm Sunset + Plum-Violet Bounce + Cyan Rim Lighting Rig
    const hemi = new THREE.HemisphereLight(0xffdcb8, 0x6b4292, 1.38);
    this.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe4bc, 2.15);
    keyLight.position.set(2.4, 4.6, 2.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -5.8;
    keyLight.shadow.camera.right = 5.8;
    keyLight.shadow.camera.top = 5.8;
    keyLight.shadow.camera.bottom = -5.8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.add(keyLight);

    // Warm Coral-Orange Hearth Core Light under the Purple Cauldron Monster
    this.hearthPointLight = new THREE.PointLight(0xff893d, 3.0, 5.8, 1.7);
    this.hearthPointLight.position.set(0, 0.72, -0.82);
    this.add(this.hearthPointLight);

    // Overhead Warm Wax-Candle Chandelier Fill
    const chandelierLight = new THREE.PointLight(0xffcb74, 1.85, 7.6, 1.65);
    chandelierLight.position.set(0, 2.75, -1.05);
    this.add(chandelierLight);

    // Warm Magenta Sunset Rim from the Astroneer sky horizon
    const horizonRim = new THREE.PointLight(0xff7aa8, 1.35, 8.5, 1.6);
    horizonRim.position.set(-2.6, 2.1, -3.2);
    this.add(horizonRim);

    // Build Medieval Kitchen & Stone Cooktop
    const maxAniso =
      renderer && 'capabilities' in renderer
        ? (renderer as THREE.WebGLRenderer).capabilities.getMaxAnisotropy()
        : 4;
    this.kitchen = buildMedievalKitchen(maxAniso);
    this.add(this.kitchen.group);

    // Build 5 Base Whimsical Ingredients + 2 Rare Unlockable Ingredients on the Stone Cooktop
    for (const def of ALL_INGREDIENTS) {
      const pos = INGREDIENT_POSITIONS[def.id];
      const actor = new WhimsicalIngredientActor(def, pos, (id, event) => {
        this.handleIngredientObjectSelectStart(id, event);
      });
      this.ingredientActors.set(def.id, actor);
      this.ingredientHitProxies.push(actor.getHitProxy());
      this.add(actor);
    }

    // Build Pinch-Activated 3D Cooktop Runes (Ignis, Swirl, Glaze, Clear), Brew Cauldron & Service Bell
    for (const cfg of PINCH_STATION_CONFIGS) {
      const station = new PinchStationActor(cfg, (id) => {
        if (!this.realHandTracker?.tryAcquireSingleAction()) return;
        this.handlePinchStation(id);
      });
      this.pinchStations.set(cfg.id, station);
      this.add(station);
    }

    // Build Pooled Magical Particle System
    this.add(this.particles.mesh);

    // Build Seated Medieval Fantasy Tavern Patron NPCs at Wooden Dining Tables
    this.customers = new CustomerNPCManager();
    this.add(this.customers.group);

    // Build Floating Green One-Eyed Hand Monster Tavern Server (Palmo)
    this.waiter = new WaiterCharacter(
      this.kitchen.waiterSpawnPos,
      this.kitchen.waiterStopPos,
      {
        onArrivedAtPass: () => this.handleWaiterAtPass(),
        onDeliverAtTable: (dishMesh) => this.handleWaiterDeliverAtTable(dishMesh),
        onServedComplete: () => this.handleWaiterFinishedServing(),
      },
    );
    this.add(this.waiter.group);

    // Build Direct WebXR Real-Hand Tracker & Articulated Alchemist Hands (1-At-A-Time Pinch + Drag & Drop!)
    this.realHandTracker = new RealHandTracker({
      onPinchAction: (side, pinchPoint, aimOrigin, aimDir) =>
        this.handleRealHandPinch(side, pinchPoint, aimOrigin, aimDir),
      onPinchMove: (side, pinchPoint, aimOrigin, aimDir) =>
        this.handleRealHandPinchMove(side, pinchPoint, aimOrigin, aimDir),
      onPinchEnd: (side) => this.handleRealHandPinchEnd(side),
    });
    this.add(this.realHandTracker.group);

    // Build XR Blocks World-Space Spatial UI Cards
    this.buildSpatialUI();

    // Build Pre-Game Pinch & Cooktop Schematic Tutorial
    this.gestureTutorial = new HandGestureTutorial({
      onStartGame: () => this.finishTutorialAndStartGame(),
      onPoseMatched: () => this.sound.playUnlockRare(),
    });
    this.add(this.gestureTutorial.group);

    // Build Accessible 2D Medieval HUD Overlay, Story Chronicle & Grimoire Modal
    this.hud = new HudOverlay({
      onSelectIngredient: (id) => this.handleSelectIngredient(id),
      onCastSpell: (spell) => this.handleCastSpell(spell),
      onBrew: () => this.handleBrew(),
      onClear: () => this.handleClearCauldron(),
      onCallWaiter: () => this.handleCallWaiter('button'),
      onPayHereticTithe: () => this.handlePayHereticTithe(),
      onDefyHeretic: () => this.handleDefyHeretic(),
      onToggleGuide: (open) => this.toggleGuide(open),
      onToggleChronicle: (open) => this.toggleChronicle(open),
      onPanPitch: (delta) => this.panPitch(delta),
      onResetView: () => this.resetView(),
      onToggleMic: () => this.toggleVoiceListening(),
      onToggleMute: () => this.toggleMute(),
    });

    // Expose a clean testing hook for verifying Heretic visits without mutating gameplay flow
    (window as unknown as Record<string, unknown>).__triggerHereticVisit = (
      disposition?: 'hostile_ultimatum' | 'secret_convert',
    ) => {
      const enc = this.engine.triggerHereticEncounterNow(disposition);
      this.announceHereticArrival(enc.envoy.name, enc.disposition === 'hostile_ultimatum', enc.demandedRecipeName, enc.titheCrowns);
      this.syncUI();
      return enc;
    };

    // Initialize Dual-Tier Voice Listener (Web Speech API + Universal VR Mic Fallback)
    this.voiceListener = new VoiceHandsListener({
      onStatusChange: (status, detail, mode) => this.handleVoiceStatusChange(status, detail, mode),
      onCommand: (cmd, heardText, mode) => this.handleVoiceCommand(cmd, heardText, mode),
      onAudioLevel: (level) => this.handleVoiceAudioLevel(level),
    });

    // Attach desktop look-around, drag-and-drop & keyboard controls
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('pointerdown', this.onPointerDownLook);
    window.addEventListener('pointermove', this.onPointerMoveLook);
    window.addEventListener('pointerup', this.onPointerUpLook);
    window.addEventListener('pointercancel', this.onPointerUpLook);
    window.addEventListener('blur', this.onWindowBlur);

    this.syncUI();
  }

  private buildSpatialUI(): void {
    // 1. Single Streamlined Overhead Spatial Board (Immersive VR only; mounted high above patrons & tables)
    this.spatialStatsText = new xb.UIText({
      text: 'Cured 0/4  ·  50 Cr  ·  Rep 65 (Respected)  ·  Lv.2',
      pointerEvents: 'none',
      style: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#f7c948',
        textAlign: 'center',
        width: '100%',
      },
    });

    this.spatialPatientText = new xb.UIText({
      text: 'Patron: Lady Isolde   |   Ailment: Float-Hiccups   |   Meal: Moonmilk Griffin Fondue',
      pointerEvents: 'none',
      style: {
        fontSize: 21,
        fontWeight: 'bold',
        lineHeight: 1.24,
        color: '#fde68a',
        textAlign: 'center',
        width: '100%',
      },
    });

    this.spatialFormulaText = new xb.UIText({
      text: 'INGREDIENTS:  ○ Griffin Wing  +  ○ Moonmilk',
      pointerEvents: 'none',
      style: {
        fontSize: 27,
        fontWeight: 'bold',
        lineHeight: 1.26,
        color: '#ffffff',
        textAlign: 'center',
        width: '100%',
      },
    });

    this.spatialStatusText = new xb.UIText({
      text: 'Spells: ○ Swirl ×1',
      pointerEvents: 'none',
      style: {
        fontSize: 18,
        fontWeight: 'bold',
        lineHeight: 1.22,
        color: '#7dd3fc',
        textAlign: 'center',
        width: '100%',
      },
    });

    const compactBtnStyle = {
      flexGrow: 1,
      backgroundColor: '#242d66',
      color: '#f4f7ff',
      borderColor: '#5c7cfa',
      borderWidth: 1.5,
      fontSize: 17,
      ':hover': { backgroundColor: '#36438f' },
    };

    this.spatialVoiceBtn = new xb.UIButton({
      label: 'Mic',
      icon: 'mic',
      ariaLabel: 'Toggle Voice Recognition for Hands in VR',
      style: {
        ...compactBtnStyle,
        borderColor: '#38e8ff',
      },
      onClick: () => this.toggleVoiceListening(),
    });

    this.spatialBrewBtn = new xb.UIButton({
      label: 'Brew',
      icon: 'science',
      style: {
        ...compactBtnStyle,
        backgroundColor: '#7c3aed',
        color: '#ffffff',
        borderColor: '#e9d5ff',
        ':hover': { backgroundColor: '#9333ea' },
      },
      onClick: () => {
        if (!this.realHandTracker?.tryAcquireSingleAction()) return;
        this.handleBrew();
      },
    });

    this.spatialWaiterBtn = new xb.UIButton({
      label: 'Hands!',
      icon: 'room_service',
      style: {
        ...compactBtnStyle,
        backgroundColor: '#147a55',
        color: '#ecfdf5',
        borderColor: '#6ee7b7',
        ':hover': { backgroundColor: '#1aa36f' },
      },
      onClick: () => {
        if (!this.realHandTracker?.tryAcquireSingleAction()) return;
        this.handleCallWaiter('spatial');
      },
    });

    this.spatialChronicleBtn = new xb.UIButton({
      label: 'Chronicle',
      icon: 'auto_stories',
      style: {
        ...compactBtnStyle,
        backgroundColor: '#124958',
        color: '#ecfeff',
        borderColor: '#38e8ff',
        ':hover': { backgroundColor: '#1a6377' },
      },
      onClick: () => this.toggleChronicle(),
    });

    this.spatialGuideBtn = new xb.UIButton({
      label: 'Grimoire',
      icon: 'menu_book',
      style: {
        ...compactBtnStyle,
        backgroundColor: '#f7c948',
        color: '#191432',
        borderColor: '#fff2b2',
        ':hover': { backgroundColor: '#ffd866' },
      },
      onClick: () => this.toggleGuide(),
    });

    this.spatialHudCard = new xb.UICard({
      size: { width: 1.54, height: 'auto' },
      pixelSize: 0.00132,
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        alignItems: 'center',
        gap: 9,
        paddingTop: 15,
        paddingBottom: 15,
        paddingLeft: 22,
        paddingRight: 22,
        backgroundColor: 'rgba(18, 14, 42, 0.95)',
        borderColor: '#38e8ff',
        borderWidth: 2,
        borderRadius: 18,
      },
      children: [
        this.spatialStatsText,
        this.spatialPatientText,
        this.spatialFormulaText,
        this.spatialStatusText,
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 8 },
          children: [
            this.spatialVoiceBtn,
            this.spatialBrewBtn,
            this.spatialWaiterBtn,
            this.spatialChronicleBtn,
            this.spatialGuideBtn,
          ],
        }),
      ],
    });
    this.spatialHudCard.name = 'Unified Overhead Alchemist HUD';
    // Mounted high overhead above patrons & dining tables so central sightlines stay 100% open
    this.spatialHudCard.position.set(0, 2.38, -1.62);
    this.spatialHudCard.rotation.x = 0.22;
    this.spatialHudCard.visible = false;
    this.add(this.spatialHudCard);

    // 2. Expandable World-Space Grimoire Instructions Card (VR-only on demand)
    this.guideRareText = new xb.UIText({
      text: '• Phoenix Feather Spice [LOCKED]: Brew 2 dishes OR cast Ignis + Ember-Scale Drumstick.\n• Celestial Dewdrop [LOCKED]: Say "Hands!" to serve 1 dish OR reach 180 Crowns.',
      style: {
        fontSize: 17,
        lineHeight: 1.4,
        color: '#f7c948',
        whiteSpace: 'pre-line',
      },
    });

    const guideScroll = new xb.UIScrollView({
      ariaLabel: 'Grimoire Cooking Guide',
      style: { flexGrow: 1, flexBasis: 0, minHeight: 240, gap: 14 },
      children: [
        new xb.UIText({
          text: 'ALCHEMIST HEALING & MULTI-TIER SPELLS (18 RECIPES)\n• Match each patient\'s prescribed ingredients AND spell tiers—wrong meals cost Gold Crowns, Reputation, and Skill!\n• IGNIS HEARTH: Warm (0) → Simmer ×1 (+15%) → Dragonfire ×2 (+35%)\n• ARCANE SWIRL: ×1 (+18%) → ×2 (+36%) → ×3 (+54%)\n• RUNE GLAZE: Shimmer ×1 (+30%) → Astral ×2 (+50%) → Sovereign ×3 (+70%)\n• THE ASHEN ORTHODOXY: Rival anti-alchemy envoys visit every 4–7 patients with Reputation-scaled demands!\n\nVR DRAG, PINCH & COOKTOP CONTROLS\n• DRAG & DROP INGREDIENT: Feed Purple Cauldron Monster (or tap)\n• PINCH RUNES: Stack Ignis, Swirl & Glaze tiers\n• PINCH CAULDRON: Brew Remedy  |  PINCH CLEAR: Reset\n• SAY "HANDS" or PINCH BELL: Summon Palmo the Hand Server',
          style: {
            fontSize: 18,
            fontWeight: 'bold',
            lineHeight: 1.4,
            color: '#ffffff',
            whiteSpace: 'pre-line',
          },
        }),
        new xb.UIText({
          text: 'UNLOCKING RARE UNIVERSAL PANACEA INGREDIENTS',
          style: { fontSize: 20, fontWeight: 'bold', color: '#38e8ff' },
        }),
        this.guideRareText,
      ],
    });

    this.guideCard = new xb.UICard({
      size: { width: 0.82, height: 0.74 },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 12,
        padding: 20,
        backgroundColor: 'rgba(22, 18, 48, 0.97)',
        borderColor: '#38e8ff',
        borderWidth: 2,
        borderRadius: 18,
      },
      children: [
        new xb.UIText({
          text: "ALCHEMIST'S GRIMOIRE",
          style: { fontSize: 24, fontWeight: 'bold', color: '#f7c948', textAlign: 'center' },
        }),
        guideScroll,
        new xb.UIButton({
          label: 'Close Grimoire',
          icon: 'close',
          style: { width: '100%' },
          onClick: () => this.toggleGuide(false),
        }),
      ],
    });
    this.guideCard.name = 'Grimoire Instructions Card';
    this.guideCard.position.set(0, 1.66, -0.96);
    this.guideCard.rotation.y = 0;
    this.guideCard.visible = false;
    this.add(this.guideCard);

    // 3. Expandable World-Space Story Chronicle Card (VR-only on demand — mirrors desktop Chronicle modal)
    this.chronicleBodyText = new xb.UIText({
      text: 'Loading Chronicle...',
      style: {
        fontSize: 18,
        lineHeight: 1.42,
        color: '#f3e8ff',
        whiteSpace: 'pre-line',
      },
    });
    const chronicleScroll = new xb.UIScrollView({
      ariaLabel: 'Story Chronicle & Tavern Standing',
      style: { flexGrow: 1, flexBasis: 0, minHeight: 230, gap: 12 },
      children: [this.chronicleBodyText],
    });

    this.chroniclePayBtn = new xb.UIButton({
      label: 'Pay Tithe',
      icon: 'payments',
      style: {
        flexGrow: 1,
        backgroundColor: '#5a3812',
        borderColor: '#f59e0b',
        color: '#fef3c7',
      },
      onClick: () => this.handlePayHereticTithe(),
    });
    this.chronicleDefyBtn = new xb.UIButton({
      label: 'Defy',
      icon: 'gavel',
      style: {
        flexGrow: 1,
        backgroundColor: '#5b1824',
        borderColor: '#f87171',
        color: '#ffe4e6',
      },
      onClick: () => this.handleDefyHeretic(),
    });
    this.chronicleHereticPanel = new xb.UIPanel({
      style: { width: '100%', flexDirection: 'row', gap: 10 },
      children: [this.chroniclePayBtn, this.chronicleDefyBtn],
    });
    this.chronicleHereticPanel.visible = false;

    this.chronicleCard = new xb.UICard({
      size: { width: 0.84, height: 0.76 },
      manipulation: true,
      edge: true,
      style: {
        flexDirection: 'column',
        gap: 12,
        padding: 20,
        backgroundColor: 'rgba(22, 18, 48, 0.97)',
        borderColor: '#34d399',
        borderWidth: 2,
        borderRadius: 18,
      },
      children: [
        new xb.UIText({
          text: 'STORY CHRONICLE & STANDING',
          style: { fontSize: 24, fontWeight: 'bold', color: '#34d399', textAlign: 'center' },
        }),
        chronicleScroll,
        this.chronicleHereticPanel,
        new xb.UIButton({
          label: 'Close Chronicle',
          icon: 'close',
          style: { width: '100%' },
          onClick: () => this.toggleChronicle(false),
        }),
      ],
    });
    this.chronicleCard.name = 'Story Chronicle Card';
    this.chronicleCard.position.set(0, 1.66, -0.96);
    this.chronicleCard.rotation.y = 0;
    this.chronicleCard.visible = false;
    this.add(this.chronicleCard);
  }

  onSimulatorStarted(): void {
    this.enterActiveSession();
  }

  onXRSessionStarted(): void {
    this.enterActiveSession();
  }

  private enterActiveSession(): void {
    this.sessionActive = true;

    // Position the camera cleanly in front of the widened stone cooktop on simulator start
    const camera = xb.core.camera;
    if (camera && !xb.core.renderer?.xr?.isPresenting) {
      camera.position.set(0, 1.58, 0.52);
      camera.rotation.order = 'YXZ';
      this.targetPitch = -0.14;
      this.currentPitch = -0.14;
      this.targetYaw = 0;
      this.currentYaw = 0;
      camera.rotation.set(this.currentPitch, this.currentYaw, 0);
    }

    // Show Hand Gesture Schematic Tutorial ahead of starting the game without altering gameplay UI
    this.tutorialActive = true;
    document.body.dataset.state = 'tutorial';
    this.spatialHudCard.visible = false;
    this.guideCard.visible = false;
    this.chronicleCard.visible = false;
    this.particles.mesh.visible = false;
    this.hud.setVisible(false);
    this.gestureTutorial.show();
    this.syncUI();
  }

  private finishTutorialAndStartGame(): void {
    if (!this.tutorialActive) return;
    this.tutorialActive = false;
    this.gestureTutorial.hide();

    // Show the single overhead 3D board ONLY in immersive VR; Desktop uses the single unified 2D top bar
    const isPresentingXR = Boolean(xb.core.renderer?.xr?.isPresenting);
    this.spatialHudCard.visible = isPresentingXR;
    this.particles.mesh.visible = true;
    this.hud.setVisible(true);
    document.body.dataset.state = 'playing';

    // Start listening automatically (falls back cleanly to universal VR Mic when Web Speech API is absent)
    void this.voiceListener.start({ userInitiated: false });

    const snap = this.engine.getSnapshot();
    const firstCure = getRecipeById(snap.currentOrder.desiredRecipeId)?.name ?? 'the remedy';
    this.showStatusBanner(
      `New Patient: ${snap.currentOrder.patronName} (${snap.currentOrder.ailmentShortLabel}) → ${firstCure}`,
      4200,
    );
    this.syncUI();
  }

  private handlePinchStation(id: PinchStationId): void {
    if (this.tutorialActive) return;
    this.pinchStations.get(id)?.triggerPulse();
    if (id === 'ignite') {
      this.handleCastSpell('ignite');
    } else if (id === 'stir') {
      this.handleCastSpell('stir');
    } else if (id === 'enchant') {
      this.handleCastSpell('enchant');
    } else if (id === 'brew') {
      this.handleBrew();
    } else if (id === 'clear') {
      this.handleClearCauldron();
    } else if (id === 'call-waiter') {
      this.handleCallWaiter('bell');
    }
  }

  private handleRealHandPinch(
    side: HandSide,
    pinchPoint: THREE.Vector3,
    aimOrigin: THREE.Vector3,
    aimDir: THREE.Vector3,
  ): void {
    if (this.tutorialActive) return;

    // 1. Direct proximity pinch on any cooktop ingredient OR pinch station (within generous radius)
    let bestHit:
      | { kind: 'ingredient'; id: IngredientId; dist: number }
      | { kind: 'station'; id: PinchStationId; dist: number }
      | null = null;

    for (const def of ALL_INGREDIENTS) {
      if (!this.engine.isIngredientUnlocked(def.id)) continue;
      const d = pinchPoint.distanceTo(INGREDIENT_POSITIONS[def.id]);
      if (d < 0.17 && (!bestHit || d < bestHit.dist)) {
        bestHit = { kind: 'ingredient', id: def.id, dist: d };
      }
    }
    for (const station of this.pinchStations.values()) {
      const limit = Math.max(0.17, station.hitRadius + 0.06);
      const d = pinchPoint.distanceTo(station.hitCenterWorld);
      if (d < limit && (!bestHit || d < bestHit.dist)) {
        bestHit = { kind: 'station', id: station.stationId, dist: d };
      }
    }

    // 2. Seated / arm's-length pinch: test hand aim ray against all ingredients & cooktop stations
    if (!bestHit) {
      let bestRayScore = 0.15;
      for (const def of ALL_INGREDIENTS) {
        if (!this.engine.isIngredientUnlocked(def.id)) continue;
        const pos = INGREDIENT_POSITIONS[def.id];
        this.rayToTarget.subVectors(pos, aimOrigin);
        const along = this.rayToTarget.dot(aimDir);
        if (along < 0.08 || along > 2.5) continue;
        const perp = Math.sqrt(Math.max(0, this.rayToTarget.lengthSq() - along * along));
        if (perp < bestRayScore) {
          bestRayScore = perp;
          bestHit = { kind: 'ingredient', id: def.id, dist: perp };
        }
      }
      for (const station of this.pinchStations.values()) {
        this.rayToTarget.subVectors(station.hitCenterWorld, aimOrigin);
        const along = this.rayToTarget.dot(aimDir);
        if (along < 0.08 || along > 2.5) continue;
        const perp = Math.sqrt(Math.max(0, this.rayToTarget.lengthSq() - along * along));
        const maxPerp = Math.min(bestRayScore, Math.max(0.14, station.hitRadius));
        if (perp < maxPerp) {
          bestRayScore = perp;
          bestHit = { kind: 'station', id: station.stationId, dist: perp };
        }
      }
    }

    if (!bestHit) return;
    if (bestHit.kind === 'ingredient') {
      const initialPos = INGREDIENT_POSITIONS[bestHit.id].clone();
      initialPos.y += 0.16;
      this.beginIngredientDrag(bestHit.id, {
        sourceKind: 'real-hand',
        handSide: side,
        initialPos,
      });
    } else {
      this.handlePinchStation(bestHit.id);
    }
  }

  private handleRealHandPinchMove(
    side: HandSide,
    pinchPoint: THREE.Vector3,
    aimOrigin: THREE.Vector3,
    aimDir: THREE.Vector3,
  ): void {
    if (this.tutorialActive || !this.activeDrag) return;
    if (this.activeDrag.sourceKind !== 'real-hand' || this.activeDrag.handSide !== side) return;

    // Direct reach over the cooktop uses the hand's exact 3D pinch point; seated reach projects the hand aim ray
    const isDirectReach =
      pinchPoint.y >= COOKTOP_Y - 0.08 &&
      pinchPoint.y <= COOKTOP_Y + 0.72 &&
      pinchPoint.z <= -0.22 &&
      pinchPoint.z >= -1.85;

    if (isDirectReach) {
      _dragHitPos.copy(pinchPoint);
      this.updateActiveDragPosition(_dragHitPos);
    } else {
      _dragRay.set(aimOrigin, aimDir);
      if (_dragRay.intersectPlane(_dragPlane, _dragHitPos)) {
        this.updateActiveDragPosition(_dragHitPos);
      }
    }
  }

  private handleRealHandPinchEnd(side: HandSide): void {
    if (!this.activeDrag) return;
    if (this.activeDrag.sourceKind !== 'real-hand' || this.activeDrag.handSide !== side) return;
    this.finishActiveDrag();
  }

  private handleIngredientObjectSelectStart(id: IngredientId, event: xb.SelectEvent): void {
    if (this.tutorialActive) return;

    // Deduplicate when desktop pointerdown already initiated the drag on the same click
    if (this.activeDrag && this.activeDrag.id === id && performance.now() - this.activeDrag.startedAt < 120) {
      this.activeDrag.controller = event.source.controller;
      return;
    }

    if (!this.engine.isIngredientUnlocked(id)) {
      this.handleSelectIngredient(id);
      return;
    }

    if (event.source.type !== 'mouse' && !this.realHandTracker?.tryAcquireSingleAction()) {
      return;
    }

    const initialPos = INGREDIENT_POSITIONS[id].clone();
    initialPos.y += 0.16;
    this.beginIngredientDrag(id, {
      sourceKind: 'xr-select',
      controller: event.source.controller,
      initialPos,
    });
  }

  onSelecting(event: xb.SelectEvent): void {
    if (this.tutorialActive || !this.activeDrag) return;
    if (this.activeDrag.sourceKind !== 'xr-select') return;
    if (this.activeDrag.controller && event.source.controller !== this.activeDrag.controller) return;
    // Desktop mouse pointermove handles mouse drags smoothly at full pointer resolution
    if (event.source.type === 'mouse') return;

    const controller = event.source.controller;
    if (!controller) return;
    if (event.source.type === 'direct-touch') {
      controller.getWorldPosition(_dragHitPos);
      this.updateActiveDragPosition(_dragHitPos);
      return;
    }

    controller.getWorldPosition(_ctrlOrigin);
    controller.getWorldQuaternion(_ctrlQuat);
    _ctrlDir.set(0, 0, -1).applyQuaternion(_ctrlQuat).normalize();
    _dragRay.set(_ctrlOrigin, _ctrlDir);
    if (_dragRay.intersectPlane(_dragPlane, _dragHitPos)) {
      this.updateActiveDragPosition(_dragHitPos);
    }
  }

  onSelectEnd(event: xb.SelectEndEvent): void {
    if (!this.activeDrag) return;
    if (
      this.activeDrag.sourceKind === 'xr-select' &&
      (!this.activeDrag.controller || event.source.controller === this.activeDrag.controller)
    ) {
      this.finishActiveDrag();
    }
  }

  private beginIngredientDrag(
    id: IngredientId,
    opts: {
      sourceKind: ActiveIngredientDrag['sourceKind'];
      pointerId?: number;
      controller?: xb.Controller;
      handSide?: HandSide;
      initialPos: THREE.Vector3;
    },
  ): void {
    if (!this.engine.isIngredientUnlocked(id)) {
      this.handleSelectIngredient(id);
      return;
    }

    if (this.activeDrag) {
      this.cancelActiveDrag();
    }

    const def = getIngredientById(id);
    const actor = this.ingredientActors.get(id);
    if (!actor) return;

    this.activeDrag = {
      id,
      sourceKind: opts.sourceKind,
      pointerId: opts.pointerId,
      controller: opts.controller,
      handSide: opts.handSide,
      startPos: opts.initialPos.clone(),
      currentPos: opts.initialPos.clone(),
      maxMovedDist: 0,
      overCauldron: false,
      startedAt: performance.now(),
    };

    actor.setDragging(true, false);
    actor.setDragWorldPosition(opts.initialPos, false);
    this.kitchen.cauldronMonster.setDragState(opts.initialPos, false);
    this.sound.playIngredientLift(def.cooktopSlot);
    this.showStatusBanner(
      `Holding ${def.shortName} — drag & drop into the Purple Cauldron Monster!`,
      3200,
    );
    document.body.dataset.dragging = id;
    this.syncUI();
  }

  private updateActiveDragPosition(rawWorldPos: THREE.Vector3): void {
    if (!this.activeDrag) return;
    const drag = this.activeDrag;

    // Clamp smoothly over the stone cooktop & lift gently as it arcs over the monster's rim
    const clampedX = THREE.MathUtils.clamp(rawWorldPos.x, -1.45, 1.45);
    const clampedZ = THREE.MathUtils.clamp(rawWorldPos.z, -1.62, -0.45);
    const cauldronX = this.kitchen.cauldronWorldPos.x;
    const cauldronZ = this.kitchen.cauldronWorldPos.z;
    const distToCauldron = Math.hypot(clampedX - cauldronX, clampedZ - cauldronZ);
    const overCauldron = distToCauldron <= CAULDRON_DROP_RADIUS;

    const rimArc = THREE.MathUtils.clamp(1 - distToCauldron / 0.65, 0, 1) * 0.14;
    const targetY =
      drag.sourceKind === 'real-hand'
        ? THREE.MathUtils.clamp(rawWorldPos.y, COOKTOP_Y + 0.14, COOKTOP_Y + 0.56)
        : COOKTOP_Y + 0.22 + rimArc;

    drag.currentPos.set(clampedX, targetY, clampedZ);
    const moved = Math.hypot(
      drag.currentPos.x - drag.startPos.x,
      drag.currentPos.z - drag.startPos.z,
    );
    if (moved > drag.maxMovedDist) {
      drag.maxMovedDist = moved;
    }

    const prevOver = drag.overCauldron;
    drag.overCauldron = overCauldron;

    const actor = this.ingredientActors.get(drag.id);
    actor?.setDragWorldPosition(drag.currentPos, overCauldron);
    this.kitchen.cauldronMonster.setDragState(drag.currentPos, overCauldron);

    if (prevOver !== overCauldron) {
      const def = getIngredientById(drag.id);
      if (overCauldron) {
        this.showStatusBanner(
          `Release to feed ${def.shortName} to the Purple Cauldron Monster!`,
          2800,
        );
      } else {
        this.showStatusBanner(
          `Holding ${def.shortName} — drag over the Purple Cauldron Monster!`,
          2800,
        );
      }
      this.syncUI();
    }
  }

  private finishActiveDrag(): void {
    const drag = this.activeDrag;
    if (!drag) return;
    this.activeDrag = null;
    delete document.body.dataset.dragging;

    const actor = this.ingredientActors.get(drag.id);
    actor?.setDragging(false, false);
    this.kitchen.cauldronMonster.setDragState(null, false);

    const def = getIngredientById(drag.id);
    const wasDragged = drag.maxMovedDist >= DRAG_MOVE_THRESHOLD;

    if (wasDragged && drag.overCauldron) {
      this.handleFeedIngredientToMonster(drag.id);
      return;
    }

    if (!wasDragged) {
      // Quick click / tap still toggles cleanly for convenience & accessibility
      this.handleSelectIngredient(drag.id);
      return;
    }

    // Released away from the Cauldron Monster -> spring back to coaster
    this.sound.playIngredientReturn();
    this.showStatusBanner(
      `Returned ${def.shortName} — drop it onto the Purple Cauldron Monster to add!`,
      2600,
    );
    this.syncUI();
  }

  private cancelActiveDrag(): void {
    if (!this.activeDrag) return;
    const actor = this.ingredientActors.get(this.activeDrag.id);
    actor?.setDragging(false, false);
    this.kitchen?.cauldronMonster.setDragState(null, false);
    this.activeDrag = null;
    delete document.body.dataset.dragging;
    this.syncUI();
  }

  private handleFeedIngredientToMonster(id: IngredientId): void {
    if (this.tutorialActive) return;
    this.clearTransientBanner();
    const res = this.engine.addIngredient(id);
    const def = getIngredientById(id);
    if (res.ok) {
      this.sound.playMonsterChomp(def.cooktopSlot);
      this.kitchen.cauldronMonster.triggerEat(def.colorHex);
      this.particles.emitBurst(this.kitchen.cauldronWorldPos, def.glowHex, 18, 0.55);
      this.particles.emitBurst(this.kitchen.cauldronWorldPos, 0xc084fc, 12, 0.45);
    } else if (res.reason === 'already_added') {
      this.kitchen.cauldronMonster.triggerEat(def.colorHex);
      this.sound.playIngredientReturn();
    } else if (res.reason === 'full') {
      this.kitchen.cauldronMonster.triggerClearReact();
      this.sound.playIngredientReturn();
    }
    this.syncUI();
  }

  private updateHandTrackingReadout(handStatus: HandTrackingStatus): void {
    const stateTag = handStatus.rightPose || handStatus.leftPose
      ? 'PINCH (1-Hand Lock)'
      : handStatus.inCooldown
        ? 'LOCKED (Release to Neutral)'
        : 'NEUTRAL (Safe Rest)';

    const key = `${handStatus.leftTracked}|${handStatus.rightTracked}|${stateTag}`;
    if (key === this.lastHandStatusKey) return;
    this.lastHandStatusKey = key;

    const trackedList: string[] = [];
    if (handStatus.leftTracked) trackedList.push('L');
    if (handStatus.rightTracked) trackedList.push('R');
    const activePose = handStatus.rightPose ?? handStatus.leftPose;

    document.body.dataset.handsTracked = trackedList.length > 0 ? trackedList.join(',') : 'none';
    document.body.dataset.handPose = activePose ?? (trackedList.length > 0 ? 'neutral' : 'none');
  }

  private handleSelectIngredient(id: IngredientId): void {
    if (this.tutorialActive) return;
    this.clearTransientBanner();
    const wasSelected = this.engine.getSnapshot().selectedIngredients.includes(id);
    const res = this.engine.selectIngredient(id);
    const def = getIngredientById(id);
    if (res.ok) {
      if (!wasSelected) {
        this.sound.playMonsterChomp(def.cooktopSlot);
        this.kitchen.cauldronMonster.triggerEat(def.colorHex);
      } else {
        this.sound.playIngredientPick(def.cooktopSlot);
      }
      this.particles.emitBurst(INGREDIENT_POSITIONS[id], def.glowHex, 12, 0.42);
      this.particles.emitBurst(this.kitchen.cauldronWorldPos, def.colorHex, 12, 0.38);
    }
    this.syncUI();
  }

  private handleCastSpell(spell: SpellId): void {
    this.clearTransientBanner();
    this.engine.castSpell(spell);
    this.sound.playSpell(spell);
    this.kitchen.cauldronMonster.triggerSpellReact(spell);
    const burstColor =
      spell === 'ignite' ? 0xff7b00 : spell === 'stir' ? 0x60d5ff : 0xfde047;
    this.particles.emitBurst(this.kitchen.cauldronWorldPos, burstColor, 22, 0.72);
    this.syncUI();
  }

  private handleBrew(): void {
    this.clearTransientBanner();
    const res = this.engine.brew();
    if (!res.ok || !res.dish) {
      this.syncUI();
      return;
    }

    this.sound.playBrewComplete(res.dish.isRare);
    this.kitchen.cauldronMonster.triggerBrewReact();
    this.particles.emitBurst(this.kitchen.cauldronWorldPos, res.dish.accentColor, 28, 0.85);
    this.particles.emitBurst(this.kitchen.servingPassPos, res.dish.dishColor, 20, 0.55);

    // Remove previous dish if any and materialize freshly plated 3D dish on stone serving pass
    this.clearPassDishMesh();
    this.platedDishMesh = buildPlatedDishMesh(res.dish);
    this.platedDishMesh.position.copy(this.kitchen.servingPassPos);
    this.add(this.platedDishMesh);

    const snap = this.engine.getSnapshot();
    if (snap.recentlyUnlocked.length > 0) {
      this.sound.playUnlockRare();
      for (const rareId of snap.recentlyUnlocked) {
        this.particles.emitBurst(INGREDIENT_POSITIONS[rareId], 0xffe66d, 26, 0.75);
      }
    }

    this.syncUI();
  }

  private handleClearCauldron(): void {
    this.clearTransientBanner();
    this.engine.clearCauldron();
    this.kitchen.cauldronMonster.triggerClearReact();
    this.syncUI();
  }

  private announceHereticArrival(
    envoyName: string,
    isHostile: boolean,
    demandedRecipeName: string,
    titheCrowns: number,
  ): void {
    const spot = this.customers.getHereticDeliverySpot();
    this.particles.emitBurst(spot.tableLookPos, isHostile ? 0xf43f5e : 0xf59e0b, 30, 0.85);
    this.sound.playWaiterBell();
    this.showStatusBanner(
      isHostile
        ? `⚠ ${envoyName} demands ${demandedRecipeName} or ${titheCrowns} Cr Tithe!`
        : `✦ ${envoyName} seeks ${demandedRecipeName} (+Bonus Crowns & Rep)!`,
      3000,
    );
    this.speakTavernLine(
      isHostile
        ? `Watch out! ${envoyName} of the Ashen Orthodoxy is demanding ${demandedRecipeName} or a tithe!`
        : `Psst! ${envoyName} sneaked in seeking a secret cure of ${demandedRecipeName}!`,
    );
  }

  private handlePayHereticTithe(): void {
    if (this.tutorialActive) return;
    const res = this.engine.payHereticTithe();
    if (!res.ok) {
      this.sound.playIngredientReturn();
      this.showStatusBanner(this.engine.getSnapshot().lastEventMessage, 4200);
      this.syncUI();
      return;
    }
    this.sound.playWaiterServe();
    const spot = this.customers.getHereticDeliverySpot();
    this.particles.emitBurst(spot.tableLookPos, 0xf7c948, 26, 0.7);
    this.showStatusBanner(
      `✓ Paid ${Math.abs(res.crownsDelta)} Cr Ashen Tithe to ${res.envoyName} — Reputation preserved!`,
      4800,
    );
    this.speakTavernLine(`Tithe paid to ${res.envoyName}. The Orthodoxy withdraws for now.`);
    this.syncUI();
  }

  private handleDefyHeretic(): void {
    if (this.tutorialActive) return;
    const res = this.engine.defyHereticEncounter();
    if (!res.ok) return;
    this.sound.playIngredientReturn();
    const spot = this.customers.getHereticDeliverySpot();
    this.particles.emitBurst(spot.tableLookPos, 0xef4444, 28, 0.75);
    const rankTag = res.rankDropped ? ` · Demoted to ${res.newRank.label}` : '';
    this.showStatusBanner(
      `✗ Defied ${res.envoyName} · Kept Crowns, −${Math.abs(res.reputationDelta)}/10 Rep${rankTag}`,
      5000,
    );
    this.speakTavernLine(`You defied ${res.envoyName}! Their sermons have cost you reputation.`);
    this.syncUI();
  }

  private handleCallWaiter(
    source: 'voice' | 'button' | 'spatial' | 'key' | 'bell',
    heardPhrase?: string,
  ): void {
    if (this.waiter.isBusy()) {
      this.showStatusBanner('Palmo the Hand Monster is already gliding to the serving pass!');
      return;
    }
    this.sound.playWaiterBell();
    this.voiceListener?.suppressAcousticFor(1800);

    const snap = this.engine.getSnapshot();
    const targetName = snap.activeHereticEncounter
      ? snap.activeHereticEncounter.envoy.name
      : snap.currentOrder.patronName;
    this.activeDeliveryPatron = targetName;
    const deliverySpot = this.customers.getDeliverySpotForPatron(targetName);
    this.waiter.setDeliveryRoute(deliverySpot.standPos, deliverySpot.tableLookPos);
    this.waiter.summon();
    this.particles.emitBurst(this.kitchen.servingPassPos, 0x34d399, 14, 0.38);

    const hasDish = Boolean(snap.readyDish);
    if (hasDish) {
      this.showStatusBanner(`Palmo delivering to ${targetName}…`, 3200);
      this.speakTavernLine(`Hands! Palmo is rushing this dish to ${targetName}!`);
    } else {
      this.showStatusBanner('Pass empty — brew a cure first.', 2800);
      this.speakTavernLine('Coming, Alchemist! Checking the serving pass.');
    }
    this.syncUI();
  }

  private handleWaiterAtPass(): { hasDish: boolean; dishMesh: THREE.Group | null } {
    const snap = this.engine.getSnapshot();
    if (!snap.readyDish) {
      this.showStatusBanner('Pass empty — brew 2–3 ingredients first.', 3000);
      this.speakTavernLine('The pass is empty, Alchemist. Brew a remedy first!');
      this.syncUI();
      return { hasDish: false, dishMesh: null };
    }

    const orderBeforeServe = snap.currentOrder;
    const hereticBeforeServe = snap.activeHereticEncounter;
    const servedPatron = hereticBeforeServe
      ? hereticBeforeServe.envoy.name
      : orderBeforeServe.patronName;
    this.activeDeliveryPatron = servedPatron;
    const spot = hereticBeforeServe
      ? this.customers.getHereticDeliverySpot()
      : this.customers.getDeliverySpotForPatron(servedPatron);
    this.waiter.setDeliveryRoute(spot.standPos, spot.tableLookPos);

    const mesh = this.platedDishMesh;
    if (mesh) {
      this.remove(mesh);
      this.platedDishMesh = null;
    }

    const res = this.engine.serveReadyDish();
    this.pendingDeliveryResult = res;
    this.pendingDeliveryOrder = orderBeforeServe;

    if (res.ok) {
      this.clearTransientBanner();
      this.sound.playWaiterServe();
      this.particles.emitBurst(this.kitchen.servingPassPos, res.curedAilment ? 0x34d399 : 0xf7c948, 24, 0.65);
      const nextSnap = this.engine.getSnapshot();
      if (nextSnap.recentlyUnlocked.length > 0) {
        this.sound.playUnlockRare();
        for (const rareId of nextSnap.recentlyUnlocked) {
          this.particles.emitBurst(INGREDIENT_POSITIONS[rareId], 0x38e8ff, 28, 0.8);
        }
      }
      this.showStatusBanner(
        `Palmo carrying ${res.dish?.name ?? 'dish'} to ${servedPatron}…`,
        3200,
      );
      this.speakTavernLine(
        res.curedAilment
          ? `Curative ${res.dish?.name}! Rushing straight to ${servedPatron}!`
          : `Serving ${res.dish?.name} to ${servedPatron}!`,
      );
    }

    this.syncUI();
    return { hasDish: true, dishMesh: mesh };
  }

  private handleWaiterDeliverAtTable(dishMesh: THREE.Group | null): void {
    const result = this.pendingDeliveryResult;
    const deliveredOrder = this.pendingDeliveryOrder;
    this.pendingDeliveryResult = null;
    this.pendingDeliveryOrder = null;

    const wasHereticServe = Boolean(result?.wasHereticServe);
    const patron = wasHereticServe
      ? this.activeDeliveryPatron ?? 'Orthodoxy Envoy'
      : deliveredOrder?.patronName ??
        this.activeDeliveryPatron ??
        this.engine.getSnapshot().currentOrder.patronName;

    let burstPos: THREE.Vector3;
    if (wasHereticServe) {
      const spot = this.customers.getHereticDeliverySpot();
      if (dishMesh) {
        burstPos = this.customers.placeServedDishOnTable(patron, dishMesh);
      } else {
        burstPos = spot.platePos;
      }
    } else if (dishMesh) {
      burstPos = this.customers.placeServedDishOnTable(patron, dishMesh);
    } else {
      burstPos = this.customers.getDeliverySpotForPatron(patron).platePos;
    }

    const wasCure = Boolean(result?.curedAilment);

    if (wasHereticServe) {
      if (wasCure) {
        this.particles.emitBurst(burstPos, 0x34d399, 34, 0.85);
        this.particles.emitBurst(burstPos, 0xf7c948, 26, 0.75);
        this.sound.playUnlockRare();
        const isConvert = result?.hereticOutcome === 'convert_healed';
        const repStep = result?.reputationDelta ?? 0;
        const skillStep = result?.skillProgressDelta ?? 0;
        this.showStatusBanner(
          isConvert
            ? `★ Secret Zealot Cured! +${result?.earnedCrowns ?? 0} Cr · +${repStep}/10 Rep · +${skillStep}/10 Skill`
            : `★ Orthodoxy Trial Passed! +${result?.earnedCrowns ?? 0} Cr · +${repStep}/10 Rep · +${skillStep}/10 Skill`,
          5400,
        );
        this.speakTavernLine(
          isConvert
            ? `${patron} leaves in awe with a secret endowment!`
            : `Triumph! ${patron} bows before your alchemy and lifts the embargo!`,
        );
      } else {
        const fineMag = Math.abs(result?.incidentEntry?.crownsDelta ?? 110);
        const repMag = Math.abs(result?.reputationDelta ?? 5);
        this.particles.emitBurst(burstPos, 0xef4444, 32, 0.82);
        this.sound.playIngredientReturn();
        const rankDropText = result?.rankDropped ? ` · ${result.newRank.label}` : '';
        this.showStatusBanner(
          `✗ HERETIC BACKLASH! −${fineMag} Cr · −${repMag}/10 Rep${rankDropText} — Fix or Pay Tithe!`,
          5600,
        );
        this.speakTavernLine(
          `Disastrous! ${patron} denounces the brew! Cook the demanded dish or pay the tithe!`,
        );
      }
      this.syncUI();
      return;
    }

    if (wasCure) {
      this.customers.triggerCelebrate(patron, true);
      this.particles.emitBurst(burstPos, 0x34d399, 30, 0.78);
      this.particles.emitBurst(burstPos, 0xf7c948, 22, 0.65);
      this.sound.playUnlockRare();

      const snap = this.engine.getSnapshot();
      const arrivedTag = result?.newArrivedPatron
        ? ` · ${result.newArrivedPatron.name} arrived`
        : '';
      const repStep = result?.reputationDelta ?? 0;
      const skillStep = result?.skillProgressDelta ?? 0;
      if (result?.hereticTriggered) {
        const enc = result.hereticTriggered;
        this.announceHereticArrival(
          enc.envoy.name,
          enc.disposition === 'hostile_ultimatum',
          enc.demandedRecipeName,
          enc.titheCrowns,
        );
      } else if (result?.storyJustCompleted) {
        this.showStatusBanner(
          `★ Tavern Healed! ${patron} cured (+${result.earnedCrowns} Cr · +${repStep}/10 Rep · +${skillStep}/10 Skill)`,
          5500,
        );
        this.speakTavernLine(`Splendid! ${patron} is cured! The entire tavern is healed!`);
        this.hud.showStoryComplete(snap);
      } else if (result?.unlockedSkillBoon && result?.unlockedRankBoon) {
        this.showStatusBanner(
          `★ Lv.${result.unlockedSkillBoon.level} Boon: ${result.unlockedSkillBoon.boonName} & Rank: ${result.unlockedRankBoon.label} (${result.unlockedRankBoon.boonName})!`,
          5800,
        );
        this.speakTavernLine(
          `${patron} is cured! You unlocked ${result.unlockedSkillBoon.boonName} and reached ${result.unlockedRankBoon.label}!`,
        );
      } else if (result?.unlockedSkillBoon) {
        this.showStatusBanner(
          `★ Lv.${result.unlockedSkillBoon.level} Boon Unlocked: ${result.unlockedSkillBoon.boonName} (${result.unlockedSkillBoon.shortEffect})!`,
          5400,
        );
        this.speakTavernLine(
          `${patron} is cured! Alchemist skill reached level ${result.unlockedSkillBoon.level}, unlocking ${result.unlockedSkillBoon.boonName}!`,
        );
      } else if (result?.unlockedRankBoon) {
        this.showStatusBanner(
          `★ Rank Up: ${result.unlockedRankBoon.label} — Boon: ${result.unlockedRankBoon.boonName} (${result.unlockedRankBoon.boonShortEffect})!`,
          5400,
        );
        this.speakTavernLine(
          `${patron} is cured! Your tavern rose to ${result.unlockedRankBoon.label}!`,
        );
      } else {
        this.showStatusBanner(
          `✓ Cured ${patron}! +${result?.earnedCrowns ?? 0} Cr · +${repStep}/10 Rep · +${skillStep}/10 Skill${arrivedTag}`,
          4500,
        );
        this.speakTavernLine(`${patron} is cured! Next patient awaits your cauldron.`);
      }
    } else {
      // Consequence Schematic: Crimson malpractice reaction on the aggrieved 3D patron!
      const isUnderInfused = result?.consequenceType === 'under_infused';
      const fineMag = Math.abs(
        result?.incidentEntry?.crownsDelta ?? (isUnderInfused ? 25 : 40),
      );
      const repMag = Math.abs(
        result?.reputationDelta ?? (isUnderInfused ? 2 : 4),
      );
      const skillMag = Math.abs(
        result?.skillProgressDelta ?? (isUnderInfused ? 2 : 4),
      );
      const penaltyBadge = isUnderInfused
        ? `✗ UNDER-INFUSED! −${fineMag} Cr · −${repMag}/10 Rep`
        : `✗ WRONG DISH! −${fineMag} Cr · −${repMag}/10 Rep`;

      this.customers.triggerWrongDish(patron, penaltyBadge);
      this.particles.emitBurst(burstPos, 0xef4444, 28, 0.72);
      this.particles.emitBurst(burstPos, 0xf97316, 14, 0.5);
      this.sound.playIngredientReturn();

      if (result?.hereticTriggered) {
        const enc = result.hereticTriggered;
        this.announceHereticArrival(
          enc.envoy.name,
          enc.disposition === 'hostile_ultimatum',
          enc.demandedRecipeName,
          enc.titheCrowns,
        );
      } else {
        const rankDropText = result?.rankDropped ? ` · ${result.newRank.label}` : '';
        const skillDropText = result?.skillDelta ? ` · Lv.${this.engine.getSnapshot().skillLevel}` : '';
        this.showStatusBanner(
          `✗ ${isUnderInfused ? 'Under-Infused' : 'Wrong Remedy'} · −${fineMag} Cr · −${repMag}/10 Rep · −${skillMag}/10 Skill${skillDropText}${rankDropText}`,
          5200,
        );
        this.speakTavernLine(
          `Oh no! Wrong remedy for ${patron}! You lost crowns and tavern standing.`,
        );
      }
    }

    this.syncUI();
  }

  private handleWaiterFinishedServing(): void {
    this.activeDeliveryPatron = null;
    this.pendingDeliveryResult = null;
    this.pendingDeliveryOrder = null;
    this.syncUI();
  }

  private clearPassDishMesh(): void {
    if (this.platedDishMesh) {
      this.remove(this.platedDishMesh);
      this.platedDishMesh = null;
    }
  }

  private toggleGuide(explicitOpen?: boolean): void {
    const now = performance.now();
    if (explicitOpen === undefined && now - this.lastModalToggleAt < 140) return;
    this.lastModalToggleAt = now;

    const next = explicitOpen !== undefined ? explicitOpen : !this.hud.isGuideOpen();
    if (next) {
      if (this.hud.isChronicleOpen()) {
        this.hud.setChronicleOpen(false);
        this.chronicleCard.visible = false;
      }
      if (this.hud.isVictoryOpen()) {
        this.hud.setVictoryOpen(false);
      }
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
    this.hud.setGuideOpen(next);
    const isPresentingXR = Boolean(xb.core.renderer?.xr?.isPresenting);
    this.guideCard.visible = isPresentingXR && next;
    this.syncUI();
  }

  private toggleChronicle(explicitOpen?: boolean): void {
    const now = performance.now();
    if (explicitOpen === undefined && now - this.lastModalToggleAt < 140) return;
    this.lastModalToggleAt = now;

    const next = explicitOpen !== undefined ? explicitOpen : !this.hud.isChronicleOpen();
    if (next) {
      if (this.hud.isGuideOpen()) {
        this.hud.setGuideOpen(false);
        this.guideCard.visible = false;
      }
      if (this.hud.isVictoryOpen()) {
        this.hud.setVictoryOpen(false);
      }
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
    this.hud.setChronicleOpen(next);
    const isPresentingXR = Boolean(xb.core.renderer?.xr?.isPresenting);
    this.chronicleCard.visible = isPresentingXR && next;
    this.syncUI();
  }

  private panPitch(deltaRad: number): void {
    const camera = xb.core.camera;
    if (camera && !this.panAnimationActive) {
      this.currentPitch = camera.rotation.x;
      this.targetPitch = camera.rotation.x;
      this.currentYaw = camera.rotation.y;
      this.targetYaw = camera.rotation.y;
    }
    this.targetPitch = clampPitchAngle(this.targetPitch + deltaRad);
    this.panAnimationActive = true;
  }

  private resetView(): void {
    const camera = xb.core.camera;
    if (camera) {
      this.currentPitch = camera.rotation.x;
      this.currentYaw = camera.rotation.y;
    }
    this.targetPitch = -0.14;
    this.targetYaw = 0;
    this.panAnimationActive = true;
  }

  private toggleMute(): void {
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    this.hud.setMuted(next);
  }

  private clearTransientBanner(): void {
    this.transientChangeMessage = null;
    this.transientChangeUntil = 0;
    this.hud.clearTransientStatus();
  }

  private showStatusBanner(message: string, durationMs = 4200): void {
    this.transientChangeMessage = message;
    this.transientChangeUntil = performance.now() + durationMs;
    this.hud.setTransientStatus(message, durationMs);
    if (this.spatialFormulaText) {
      this.spatialFormulaText.text = message;
      this.spatialFormulaText.style.color = message.startsWith('✗')
        ? '#fca5a5'
        : message.startsWith('✓') || message.startsWith('★')
          ? '#6ee7b7'
          : '#fef08a';
    }
  }

  private handleVoiceStatusChange(
    status: VoiceStatus,
    detail: string,
    mode?: VoiceEngineMode,
  ): void {
    this.hud.setMicStatus(status, detail, mode);
    this.updateSpatialVoiceButton(status, mode);
    if (status === 'blocked' || status === 'unsupported') {
      this.showStatusBanner('Mic blocked — click Mic or press H for Palmo.', 4000);
    }
  }

  private updateSpatialVoiceButton(status: VoiceStatus, mode?: VoiceEngineMode): void {
    if (!this.spatialVoiceBtn) return;
    // Always keep the VR Voice button clickable so players in VR can toggle or retry mic permission
    this.spatialVoiceBtn.disabled = false;
    this.lastVoiceBarStr = '';

    if (status === 'listening') {
      this.voiceBaseLabel = mode === 'mic-vad' ? 'Mic ON' : 'Listening';
      this.spatialVoiceBtn.label = this.voiceBaseLabel;
      this.spatialVoiceBtn.icon = 'mic';
      this.spatialVoiceBtn.style.backgroundColor = '#255c43';
      this.spatialVoiceBtn.style.borderColor = '#6ee7b7';
      this.spatialVoiceBtn.style.color = '#ecfdf5';
    } else if (status === 'starting') {
      this.voiceBaseLabel = 'Mic…';
      this.spatialVoiceBtn.label = this.voiceBaseLabel;
      this.spatialVoiceBtn.icon = 'mic';
      this.spatialVoiceBtn.style.backgroundColor = '#5c4119';
      this.spatialVoiceBtn.style.borderColor = '#fbbf24';
      this.spatialVoiceBtn.style.color = '#fef3c7';
    } else if (status === 'blocked') {
      this.voiceBaseLabel = 'Allow Mic';
      this.spatialVoiceBtn.label = this.voiceBaseLabel;
      this.spatialVoiceBtn.icon = 'mic_off';
      this.spatialVoiceBtn.style.backgroundColor = '#7a222d';
      this.spatialVoiceBtn.style.borderColor = '#fca5a5';
      this.spatialVoiceBtn.style.color = '#fee2e2';
    } else {
      this.voiceBaseLabel = 'Mic';
      this.spatialVoiceBtn.label = this.voiceBaseLabel;
      this.spatialVoiceBtn.icon = 'mic';
      this.spatialVoiceBtn.style.backgroundColor = '#242d66';
      this.spatialVoiceBtn.style.borderColor = '#38e8ff';
      this.spatialVoiceBtn.style.color = '#f4f7ff';
    }
  }

  private handleVoiceAudioLevel(level: number): void {
    if (!this.spatialVoiceBtn || this.voiceListener.getStatus() !== 'listening') return;
    const bars = Math.min(4, Math.floor(level * 5));
    const meter = bars > 0 ? `  [${'|'.repeat(bars)}${'.'.repeat(4 - bars)}]` : '';
    if (meter === this.lastVoiceBarStr) return;
    this.lastVoiceBarStr = meter;
    this.spatialVoiceBtn.label = `${this.voiceBaseLabel}${meter}`;
    document.body.dataset.micLevel = level.toFixed(2);
  }

  private toggleVoiceListening(): void {
    if (this.voiceListener.isActiveOrStarting()) {
      this.voiceListener.stop();
      this.showStatusBanner('Voice listening paused. Tap Voice or press H anytime.', 3000);
    } else {
      void this.voiceListener.start({ userInitiated: true });
    }
  }

  private handleVoiceCommand(
    cmd: VoiceCommandType,
    heardPhrase: string,
    _mode: VoiceEngineMode,
  ): void {
    if (cmd === 'call_waiter') {
      this.handleCallWaiter('voice', heardPhrase);
    }
  }

  private speakTavernLine(text: string): void {
    if (this.sound.isMuted()) return;
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return;
    }
    try {
      const synth = window.speechSynthesis;
      const voices = synth.getVoices();
      if (voices.length === 0) return;

      // Cleanly replace any in-flight line so back-to-back waiter dialogue never rejects
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      const voice =
        voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.name.includes('Google')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (voice) {
        utterance.voice = voice;
      }
      utterance.lang = 'en-US';
      utterance.pitch = 1.0;
      utterance.rate = 1.05;
      utterance.volume = 0.85;
      utterance.onerror = () => {
        // Ignore browser interruption or autoplay-policy speech errors silently
      };
      this.voiceListener?.suppressAcousticFor(2600);
      synth.speak(utterance);
    } catch {
      // Ignore if speech synthesis is unavailable
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.sessionActive) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }

    if (this.tutorialActive) {
      if (event.code === 'ArrowRight' && !event.repeat) {
        event.preventDefault();
        this.gestureTutorial.nextStep();
      } else if (event.code === 'ArrowLeft' && !event.repeat) {
        event.preventDefault();
        this.gestureTutorial.prevStep();
      } else if (event.code === 'KeyV' && !event.repeat) {
        this.gestureTutorial.toggleView();
      } else if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat) {
        event.preventDefault();
        this.finishTutorialAndStartGame();
      }
      return;
    }

    this.heldKeys.add(event.code);

    if (event.code === 'ArrowUp' || event.code === 'ArrowDown' || event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      event.preventDefault();
    } else if (event.code === 'KeyH' && !event.repeat) {
      this.handleCallWaiter('key');
    } else if (event.code === 'KeyG' && !event.repeat) {
      this.toggleGuide();
    } else if (event.code === 'KeyC' && !event.repeat) {
      this.toggleChronicle();
    } else if (event.code === 'KeyM' && !event.repeat) {
      this.toggleMute();
    } else if (event.code === 'Escape') {
      if (this.hud.isVictoryOpen()) {
        this.hud.setVictoryOpen(false);
      } else if (this.hud.isChronicleOpen()) {
        this.toggleChronicle(false);
      } else if (this.hud.isGuideOpen()) {
        this.toggleGuide(false);
      }
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    this.heldKeys.delete(event.code);
  }

  private projectPointerToCooktop(clientX: number, clientY: number, out: THREE.Vector3): boolean {
    const camera = xb.core.camera;
    if (!camera) return false;
    _pointerNdc.set(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1,
    );
    _dragRaycaster.setFromCamera(_pointerNdc, camera);
    return Boolean(_dragRaycaster.ray.intersectPlane(_dragPlane, out));
  }

  private handlePointerDown(event: PointerEvent): void {
    if (!this.sessionActive || this.tutorialActive) return;

    // Shift+left-drag pans vision without conflicting with XR Blocks Simulator Hands/User controls
    if (event.button === 0 && event.shiftKey) {
      const camera = xb.core.camera;
      if (camera) {
        this.currentPitch = camera.rotation.x;
        this.targetPitch = camera.rotation.x;
        this.currentYaw = camera.rotation.y;
        this.targetYaw = camera.rotation.y;
      }
      this.draggingLook = true;
      this.lastDragX = event.clientX;
      this.lastDragY = event.clientY;
      return;
    }

    // Desktop / Simulator mouse & touch drag-and-drop for 3D cooktop ingredients
    if (event.button !== 0 || xb.core.renderer?.xr?.isPresenting) return;
    const targetEl = event.target as HTMLElement | null;
    if (targetEl?.closest('#hearth-hud, .grimoire-backdrop, #XRButtonWrapper, button')) {
      return;
    }

    const camera = xb.core.camera;
    if (!camera) return;
    _pointerNdc.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      -(event.clientY / window.innerHeight) * 2 + 1,
    );
    _dragRaycaster.setFromCamera(_pointerNdc, camera);
    const hits = _dragRaycaster.intersectObjects(this.ingredientHitProxies, false);
    if (hits.length === 0) return;

    const ingId = hits[0].object.userData.ingredientId as IngredientId | undefined;
    if (!ingId) return;

    const initialPos = INGREDIENT_POSITIONS[ingId].clone();
    initialPos.y += 0.16;
    if (this.projectPointerToCooktop(event.clientX, event.clientY, _dragHitPos)) {
      initialPos.copy(_dragHitPos);
    }

    this.beginIngredientDrag(ingId, {
      sourceKind: 'pointer',
      pointerId: event.pointerId,
      initialPos,
    });
  }

  private handlePointerMove(event: PointerEvent): void {
    if (this.draggingLook) {
      const dx = event.clientX - this.lastDragX;
      const dy = event.clientY - this.lastDragY;
      this.lastDragX = event.clientX;
      this.lastDragY = event.clientY;

      this.targetYaw = THREE.MathUtils.clamp(this.targetYaw - dx * 0.0045, -1.35, 1.35);
      this.targetPitch = clampPitchAngle(this.targetPitch - dy * 0.0045);
      return;
    }

    if (
      this.activeDrag &&
      (this.activeDrag.sourceKind === 'pointer' || this.activeDrag.sourceKind === 'xr-select') &&
      !xb.core.renderer?.xr?.isPresenting
    ) {
      if (
        this.activeDrag.pointerId !== undefined &&
        event.pointerId !== this.activeDrag.pointerId
      ) {
        return;
      }
      if (this.projectPointerToCooktop(event.clientX, event.clientY, _dragHitPos)) {
        this.updateActiveDragPosition(_dragHitPos);
      }
    }
  }

  private handlePointerUp(event: PointerEvent): void {
    this.draggingLook = false;
    if (
      this.activeDrag &&
      (this.activeDrag.sourceKind === 'pointer' || this.activeDrag.sourceKind === 'xr-select') &&
      !xb.core.renderer?.xr?.isPresenting
    ) {
      if (
        this.activeDrag.pointerId !== undefined &&
        event.pointerId !== this.activeDrag.pointerId
      ) {
        return;
      }
      this.finishActiveDrag();
    }
  }

  private syncUI(): void {
    const snap = this.engine.getSnapshot();
    const waiterBusy = this.waiter.isBusy();
    const displayedPatientOrder = this.pendingDeliveryOrder ?? snap.currentOrder;
    const seatedList = snap.seatedPatrons.includes(displayedPatientOrder.patronName)
      ? snap.seatedPatrons
      : [displayedPatientOrder.patronName, ...snap.seatedPatrons.slice(1)];
    this.customers?.syncSeatedPatrons(seatedList);
    this.customers?.setActivePatron(displayedPatientOrder.patronName, {
      shortLabel: displayedPatientOrder.ailmentShortLabel,
      colorHex: displayedPatientOrder.ailmentColor,
      effect: displayedPatientOrder.ailmentEffect,
    });
    this.customers?.syncHereticEnvoy(snap.activeHereticEncounter);

    // Update 3D ingredient actor states & live dynamic plaques (target Envoy's demanded recipe when visiting!)
    const targetRecipeId = snap.activeHereticEncounter
      ? snap.activeHereticEncounter.demandedRecipeId
      : snap.currentOrder.desiredRecipeId;
    const orderRecipe = getRecipeById(targetRecipeId);
    const dishMatchesOrder = Boolean(
      orderRecipe &&
        snap.readyDish &&
        (snap.readyDish.recipeId === orderRecipe.id || snap.readyDish.isRare),
    );
    for (const [id, actor] of this.ingredientActors.entries()) {
      actor.setUnlocked(this.engine.isIngredientUnlocked(id));
      actor.setSelected(snap.selectedIngredients.includes(id));
      const neededForOrder = Boolean(
        orderRecipe &&
          !dishMatchesOrder &&
          orderRecipe.required.includes(id) &&
          !snap.selectedIngredients.includes(id),
      );
      actor.setOrderNeeded(neededForOrder);
    }

    // Highlight active/required 3D Pinch Stations & update live multi-tier plaques
    const preferredSpell = orderRecipe?.preferredSpell;
    const reqHeat = orderRecipe?.requiredHeat;
    const reqSwirl = orderRecipe?.minStirStacks ?? 0;
    const reqGlaze = orderRecipe?.minGlazeStacks ?? 0;
    const canBrew = snap.selectedIngredients.length >= 2 && !snap.readyDish;
    const waiterState = this.waiter.getState();

    const needMoreHeat = Boolean(reqHeat && heatLevelRank(snap.heatLevel) < heatLevelRank(reqHeat));
    const ignisStation = this.pinchStations.get('ignite');
    ignisStation?.setHighlighted(
      snap.activeSpells.includes('ignite') || needMoreHeat || preferredSpell === 'ignite',
    );
    ignisStation?.setStatusText(
      'IGNIS',
      snap.heatLevel === 'dragonfire'
        ? '×2 DRAGONFIRE (+35%)'
        : snap.heatLevel === 'simmer'
          ? reqHeat === 'dragonfire'
            ? '×1 SIMMER · NEED ×2!'
            : '×1 SIMMER (+15%)'
          : reqHeat
            ? `★ REQ: ${reqHeat.toUpperCase()}`
            : preferredSpell === 'ignite'
              ? '★ BONUS SPELL'
              : 'WARM · PINCH',
      snap.heatLevel === 'dragonfire' ? '#fb923c' : needMoreHeat ? '#38e8ff' : '#ff9f1c',
    );

    const needMoreSwirl = reqSwirl > 0 && snap.stirStacks < reqSwirl;
    const swirlStation = this.pinchStations.get('stir');
    swirlStation?.setHighlighted(
      snap.activeSpells.includes('stir') || needMoreSwirl || preferredSpell === 'stir',
    );
    swirlStation?.setStatusText(
      'SWIRL',
      snap.stirStacks >= 3
        ? '×3 MAX (+54%)'
        : snap.stirStacks > 0
          ? needMoreSwirl
            ? `×${snap.stirStacks} · NEED ×${reqSwirl}!`
            : `×${snap.stirStacks} (+${snap.stirStacks * 18}%)`
          : reqSwirl > 0
            ? `★ REQ: SWIRL ×${reqSwirl}`
            : preferredSpell === 'stir'
              ? '★ BONUS SPELL'
              : '0/3 · PINCH',
      needMoreSwirl ? '#fde047' : snap.stirStacks > 0 ? '#38bdf8' : '#7dd3fc',
    );

    const glazeActive = snap.glazeStacks > 0;
    const needMoreGlaze = reqGlaze > 0 && snap.glazeStacks < reqGlaze;
    const glazeStation = this.pinchStations.get('enchant');
    glazeStation?.setHighlighted(
      glazeActive || needMoreGlaze || preferredSpell === 'enchant',
    );
    const glazeLabel = GLAZE_TIER_LABELS[snap.glazeStacks] ?? 'Off';
    const glazeBonus = GLAZE_TIER_BONUSES[snap.glazeStacks] ?? 0;
    glazeStation?.setStatusText(
      'GLAZE',
      snap.glazeStacks >= 3
        ? `×3 SOVEREIGN (+${glazeBonus}%)`
        : snap.glazeStacks > 0
          ? needMoreGlaze
            ? `×${snap.glazeStacks} ${glazeLabel.toUpperCase()} · NEED ×${reqGlaze}!`
            : `×${snap.glazeStacks} ${glazeLabel.toUpperCase()} (+${glazeBonus}%)`
          : reqGlaze > 0
            ? `★ REQ: GLAZE ×${reqGlaze}`
            : preferredSpell === 'enchant'
              ? '★ BONUS SPELL'
              : '0/3 · PINCH',
      needMoreGlaze ? '#38e8ff' : glazeActive ? '#4ade80' : '#fde047',
    );

    const brewStation = this.pinchStations.get('brew');
    const draggingOverMonster = Boolean(this.activeDrag?.overCauldron);
    const preview = previewCauldronRecipe(snap);
    brewStation?.setHighlighted(canBrew || draggingOverMonster);
    brewStation?.setStatusText(
      'CAULDRON MONSTER',
      draggingOverMonster
        ? '★ DROP TO FEED!'
        : this.activeDrag
          ? 'FEED ME HERE!'
          : snap.readyDish
            ? 'PLATED ON PASS →'
            : canBrew
              ? preview.curesActivePatient
                ? '★ PINCH: BREW CURE!'
                : `PINCH: BREW (${snap.selectedIngredients.length}/3)`
              : snap.selectedIngredients.length === 1
                ? '1/3 · FEED 1 MORE'
                : 'DRAG 2–3 ITEMS IN',
      draggingOverMonster
        ? '#f0abfc'
        : canBrew && preview.curesActivePatient
          ? '#34d399'
          : canBrew
            ? '#f59e0b'
            : snap.readyDish
              ? '#fde047'
              : '#d8b4fe',
    );

    const clearStation = this.pinchStations.get('clear');
    clearStation?.setHighlighted(snap.selectedIngredients.length > 0);
    clearStation?.setStatusText(
      'CLEAR',
      snap.selectedIngredients.length > 0
        ? `RESET (${snap.selectedIngredients.length} IN POT)`
        : 'POT EMPTY',
      snap.selectedIngredients.length > 0 ? '#f87171' : '#fca5a5',
    );

    const bellStation = this.pinchStations.get('call-waiter');
    bellStation?.setHighlighted(Boolean(snap.readyDish) && !waiterBusy);
    bellStation?.setStatusText(
      'BELL / HANDS',
      waiterState === 'approaching'
        ? 'PALMO GLIDING IN!'
        : waiterState === 'bowing' || waiterState === 'presenting'
          ? 'GRABBING ORDER!'
          : waiterState === 'serving_depart'
            ? 'FLYING TO TABLE...'
            : waiterState === 'serving_at_table'
              ? 'SERVING PATRON!'
              : waiterState === 'returning_home' || waiterState === 'returning_empty'
                ? 'RETURNING...'
                : snap.readyDish
                  ? 'PINCH / SAY "HANDS"!'
                  : 'CALL PALMO',
      waiterBusy ? '#6ee7b7' : snap.readyDish ? '#f7c948' : '#38e8ff',
    );

    // Update ONE Unified Overhead Spatial Board (Immersive VR only)
    const brief = buildCompactHudBrief(snap);
    const isPresentingXR = Boolean(xb.core.renderer?.xr?.isPresenting);
    if (this.spatialHudCard) {
      this.spatialHudCard.visible =
        this.sessionActive &&
        !this.tutorialActive &&
        isPresentingXR &&
        !this.hud.isGuideOpen() &&
        !this.hud.isChronicleOpen();
      this.spatialStatsText.text = brief.statsLine;
      this.spatialPatientText.text = `Patron: ${brief.patronName}   |   Ailment: ${brief.ailmentShort}   |   Meal: ${brief.cureName}`;
      const ingLine = brief.ingredientChecks
        .map((item) => `${item.done ? '✓' : '○'} ${item.label}`)
        .join('  +  ');
      this.spatialFormulaText.text = `INGREDIENTS:  ${ingLine}`;
      this.spatialFormulaText.style.color =
        brief.cureReadyInPot || brief.dishPlated ? '#6ee7b7' : '#ffffff';

      const hasActiveTransient =
        Boolean(this.transientChangeMessage) && performance.now() < this.transientChangeUntil;
      if (hasActiveTransient && this.transientChangeMessage) {
        this.spatialStatusText.text = this.transientChangeMessage;
        this.spatialStatusText.style.color = this.transientChangeMessage.startsWith('✗')
          ? '#fca5a5'
          : this.transientChangeMessage.startsWith('✓') || this.transientChangeMessage.startsWith('★')
            ? '#6ee7b7'
            : '#fef08a';
      } else {
        this.transientChangeMessage = null;
        const spellSummary = brief.dishPlated
          ? brief.formulaLine
          : brief.spellChecks.length > 0
            ? `Spells: ${brief.spellChecks.map((s) => `${s.done ? '✓' : s.required ? '○' : '★'} ${s.label}`).join('  ·  ')}${brief.cureReadyInPot ? '  ·  Ready to Brew!' : ''}`
            : brief.cureReadyInPot
              ? 'Ready to Brew!'
              : 'No required spells';
        this.spatialStatusText.text = spellSummary;
        this.spatialStatusText.style.color =
          brief.cureReadyInPot || brief.dishPlated ? '#6ee7b7' : '#7dd3fc';
      }
      this.spatialBrewBtn.disabled = !canBrew;
      this.spatialWaiterBtn.disabled = waiterBusy;
    }

    const phoenixStatus = snap.unlockedRare.includes('phoenix_spice') ? 'UNLOCKED' : 'LOCKED';
    const dewStatus = snap.unlockedRare.includes('celestial_dew') ? 'UNLOCKED' : 'LOCKED';
    this.guideRareText.text =
      `• Phoenix Feather Spice [${phoenixStatus}]: Brew 2 dishes OR cast Ignis + Ember-Scale Drumstick.\n` +
      `• Celestial Dewdrop [${dewStatus}]: Say "Hands!" to serve 1 dish OR earn 180 Crowns.`;

    if (this.chronicleBodyText) {
      const enc = snap.activeHereticEncounter;
      const nextVisitIn = Math.max(1, snap.nextHereticVisitAt - snap.patientsServedSinceHeretic);
      const hereticLine = enc
        ? `ACTIVE HERETIC VISIT (${enc.tier.tierLabel}): ${enc.envoy.name} demands ${enc.demandedRecipeName} — Win: +${enc.rewardCrowns} Cr / +${enc.rewardRepSteps} Rep | Tithe: ${enc.titheCrowns} Cr | Defy: −${enc.defyRepSteps} Rep`
        : `THE ASHEN ORTHODOXY: Next envoy in <= ${nextVisitIn} patient(s) · Visits: ${snap.hereticVisitsCount} · Trials Won: ${snap.hereticTrialsWon}`;
      this.chronicleBodyText.text =
        `CH.${snap.currentChapter.chapterNumber}: ${snap.currentChapter.title} (${snap.ailmentsCured}/${snap.storyGoalCures} Cured)\n` +
        `${snap.currentChapter.alchemistGoal}\n\n` +
        `STANDING: ${snap.tavernRank.label} (${snap.repRankProgress}/${snap.repRankGoal}) — Boon: ${snap.tavernRank.boonName}\n` +
        `SKILL: Lv.${snap.skillLevel} ${snap.skillTitle} (${snap.skillProgress}/${snap.skillProgressGoal}) — ${snap.activeSkillBoons.length} Boons Active\n` +
        `PATIENT: ${snap.currentOrder.patronName} (${snap.currentOrder.ailmentName}) → ${getRecipeById(snap.currentOrder.desiredRecipeId)?.name ?? 'Cure'}\n\n` +
        hereticLine;
      this.chronicleHereticPanel.visible = Boolean(enc);
      if (enc) {
        this.chroniclePayBtn.label = `Pay ${enc.titheCrowns} Cr`;
        this.chroniclePayBtn.disabled = snap.crowns < enc.titheCrowns;
        this.chronicleDefyBtn.label = `Defy −${enc.defyRepSteps} Rep`;
      }
    }

    // Update 2D unified top HUD bar & slim cooktop dock
    this.hud.renderState(snap, waiterBusy);

    // Expose live observable telemetry attributes on document.body for verification
    document.body.dataset.crowns = String(snap.crowns);
    document.body.dataset.reputation = String(snap.reputation);
    document.body.dataset.repProgress = `${snap.repRankProgress}/${snap.repRankGoal}`;
    document.body.dataset.tavernRank = snap.tavernRank.label;
    document.body.dataset.skillLevel = String(snap.skillLevel);
    document.body.dataset.skillProgress = `${snap.skillProgress}/${snap.skillProgressGoal}`;
    document.body.dataset.activeBoons = String(snap.activeSkillBoons.length + 1);
    document.body.dataset.mistakesMade = String(snap.mistakesMade);
    document.body.dataset.served = String(snap.dishesServed);
    document.body.dataset.ailmentsCured = String(snap.ailmentsCured);
    document.body.dataset.storyGoalCures = String(snap.storyGoalCures);
    document.body.dataset.storyChapter = String(snap.currentChapter.chapterNumber);
    document.body.dataset.storyCompleted = String(snap.storyCompleted);
    document.body.dataset.activePatron = snap.activeHereticEncounter
      ? snap.activeHereticEncounter.envoy.name
      : snap.currentOrder.patronName;
    document.body.dataset.activeAilment = snap.currentOrder.ailmentId;
    document.body.dataset.activeAilmentName = snap.currentOrder.ailmentName;
    document.body.dataset.activeCureRecipe = targetRecipeId;
    document.body.dataset.activeCureIngredients = (orderRecipe?.required ?? []).join(',');
    document.body.dataset.activeRequiredSpells = orderRecipe
      ? getRecipeSpellRequirementTags(orderRecipe).join(',')
      : '';
    document.body.dataset.hereticActive = snap.activeHereticEncounter ? 'true' : 'false';
    document.body.dataset.hereticEnvoy = snap.activeHereticEncounter?.envoy.name ?? '';
    document.body.dataset.hereticDisposition = snap.activeHereticEncounter?.disposition ?? '';
    document.body.dataset.hereticTier = snap.activeHereticEncounter?.tier.tierLabel ?? '';
    document.body.dataset.hereticTithe = snap.activeHereticEncounter
      ? String(snap.activeHereticEncounter.titheCrowns)
      : '';
    document.body.dataset.hereticNextIn = String(
      Math.max(0, snap.nextHereticVisitAt - snap.patientsServedSinceHeretic),
    );
    document.body.dataset.glazeStacks = String(snap.glazeStacks);
    document.body.dataset.seatedPatrons = snap.seatedPatrons.join(',');
    document.body.dataset.recipeCount = String(RECIPES.length);
    document.body.dataset.selected = snap.selectedIngredients.join(',');
    document.body.dataset.dish = snap.readyDish ? snap.readyDish.name : '';
    document.body.dataset.waiter = this.waiter.getState();
    document.body.dataset.unlockedRare = snap.unlockedRare.join(',');
    document.body.dataset.orderCardDish = brief.cureName;
    document.body.dataset.orderCardSteps = brief.formulaLine;
  }

  update(): void {
    const dt = Math.min(xb.getDeltaTime() || 0.016, 0.05);
    this.elapsed += dt;

    // Smooth vertical & horizontal vision panning in desktop simulator
    // Only drives camera rotation while a pan input or Look ↑/↓ animation is active so
    // XR Blocks Simulator's native User/Hands camera controls are never overwritten.
    const isPresentingXR = Boolean(xb.core.renderer?.xr?.isPresenting);
    if (this.sessionActive && !isPresentingXR) {
      const camera = xb.core.camera;
      const pitchSpeed = 1.15;
      const yawSpeed = 1.25;
      const keyPanning =
        this.heldKeys.has('ArrowUp') ||
        this.heldKeys.has('KeyR') ||
        this.heldKeys.has('ArrowDown') ||
        this.heldKeys.has('KeyF') ||
        this.heldKeys.has('ArrowLeft') ||
        this.heldKeys.has('ArrowRight');

      if (keyPanning && camera && !this.panAnimationActive && !this.draggingLook) {
        this.currentPitch = camera.rotation.x;
        this.targetPitch = camera.rotation.x;
        this.currentYaw = camera.rotation.y;
        this.targetYaw = camera.rotation.y;
      }

      if (this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyR')) {
        this.targetPitch = clampPitchAngle(this.targetPitch + pitchSpeed * dt);
        this.panAnimationActive = true;
      }
      if (this.heldKeys.has('ArrowDown') || this.heldKeys.has('KeyF')) {
        this.targetPitch = clampPitchAngle(this.targetPitch - pitchSpeed * dt);
        this.panAnimationActive = true;
      }
      if (this.heldKeys.has('ArrowLeft')) {
        this.targetYaw = THREE.MathUtils.clamp(this.targetYaw + yawSpeed * dt, -1.4, 1.4);
        this.panAnimationActive = true;
      }
      if (this.heldKeys.has('ArrowRight')) {
        this.targetYaw = THREE.MathUtils.clamp(this.targetYaw - yawSpeed * dt, -1.4, 1.4);
        this.panAnimationActive = true;
      }

      if (keyPanning || this.draggingLook || this.panAnimationActive) {
        this.currentPitch = THREE.MathUtils.damp(this.currentPitch, this.targetPitch, 9, dt);
        this.currentYaw = THREE.MathUtils.damp(this.currentYaw, this.targetYaw, 9, dt);

        if (
          !keyPanning &&
          !this.draggingLook &&
          Math.abs(this.currentPitch - this.targetPitch) < 0.002 &&
          Math.abs(this.currentYaw - this.targetYaw) < 0.002
        ) {
          this.currentPitch = this.targetPitch;
          this.currentYaw = this.targetYaw;
          this.panAnimationActive = false;
        }

        if (camera) {
          camera.rotation.order = 'YXZ';
          camera.rotation.x = this.currentPitch;
          camera.rotation.y = this.currentYaw;
        }
      } else if (camera) {
        this.currentPitch = camera.rotation.x;
        this.targetPitch = camera.rotation.x;
        this.currentYaw = camera.rotation.y;
        this.targetYaw = camera.rotation.y;
      }

      const pitchDeg = THREE.MathUtils.radToDeg(this.currentPitch);
      this.hud.setPitchDegrees(pitchDeg);
      document.body.dataset.pitch = this.currentPitch.toFixed(2);
    }

    // Compute blended cauldron liquid color from selected ingredients
    const snap = this.engine.getSnapshot();
    if (snap.selectedIngredients.length === 0) {
      _targetLiquidColor.set(0x7c3aed);
    } else {
      _targetLiquidColor.set(0x000000);
      for (const id of snap.selectedIngredients) {
        _tempColor.set(getIngredientById(id).colorHex);
        _targetLiquidColor.add(_tempColor);
      }
      _targetLiquidColor.multiplyScalar(1 / snap.selectedIngredients.length);
    }

    // Update medieval kitchen & living Purple Cauldron Monster animations
    this.kitchen.update(dt, this.elapsed, {
      heatLevel: snap.heatLevel,
      stirSpeed: snap.stirStacks,
      enchanted: snap.activeSpells.includes('enchant'),
      liquidColor: _targetLiquidColor,
      ingredientCount: snap.selectedIngredients.length,
    });

    // Warm hearth light subtle firelight flicker
    const baseIntensity =
      snap.heatLevel === 'dragonfire' ? 4.4 : snap.heatLevel === 'simmer' ? 3.6 : 2.9;
    this.hearthPointLight.intensity = baseIntensity + Math.sin(this.elapsed * 8.4) * 0.35;

    // Update whimsical ingredient actors & pinch cooktop stations
    for (const actor of this.ingredientActors.values()) {
      actor.updateActor(dt, this.elapsed);
    }
    for (const station of this.pinchStations.values()) {
      station.updateStation(dt, this.elapsed);
    }

    // Gentle hover rotation on freshly plated dish on the stone serving pass
    if (this.platedDishMesh) {
      this.platedDishMesh.rotation.y += dt * 0.55;
    }

    // Update Direct WebXR Real-Hand Registration, 3D Articulated Hands & Pinch Classifier
    let handStatus: HandTrackingStatus | undefined;
    if (this.realHandTracker) {
      handStatus = this.realHandTracker.update(dt);
      this.updateHandTrackingReadout(handStatus);
    }

    // Update Pre-Game Pinch & Cooktop Schematic Tutorial
    if (this.tutorialActive && this.gestureTutorial) {
      this.gestureTutorial.update(dt, handStatus);
    }

    // Drive WebXR frame-synchronized microphone sound tracking for "Hands"
    this.voiceListener?.tick();

    // Keep overhead spatial HUD synced to XR presentation mode & auto-clear expired transient alerts
    if (this.spatialHudCard) {
      const shouldShowSpatial =
        this.sessionActive &&
        !this.tutorialActive &&
        isPresentingXR &&
        !this.hud.isGuideOpen() &&
        !this.hud.isChronicleOpen();
      if (this.spatialHudCard.visible !== shouldShowSpatial) {
        this.spatialHudCard.visible = shouldShowSpatial;
      }
    }
    if (this.transientChangeMessage && performance.now() >= this.transientChangeUntil) {
      this.transientChangeMessage = null;
      this.hud.clearTransientStatus();
      this.syncUI();
    }

    // Update Astroneer Customer NPCs & Palmo the Floating Hand Monster Server
    this.customers.update(dt, this.elapsed);
    this.waiter.update(dt);
    const currentWaiterState = this.waiter.getState();
    if (currentWaiterState !== this.lastWaiterState) {
      this.lastWaiterState = currentWaiterState;
      this.syncUI();
    }

    // Update pooled magical particles
    this.particles.update(
      dt,
      this.kitchen.cauldronWorldPos,
      _targetLiquidColor,
      this.platedDishMesh ? this.kitchen.servingPassPos : undefined,
    );
  }

  dispose(): void {
    this.cancelActiveDrag();
    this.voiceListener?.dispose();
    this.realHandTracker?.dispose();
    this.gestureTutorial?.dispose();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('pointerdown', this.onPointerDownLook);
    window.removeEventListener('pointermove', this.onPointerMoveLook);
    window.removeEventListener('pointerup', this.onPointerUpLook);
    window.removeEventListener('pointercancel', this.onPointerUpLook);
    window.removeEventListener('blur', this.onWindowBlur);

    this.kitchen?.dispose();
    this.customers?.dispose();
    this.waiter?.dispose();
    this.particles.dispose();
    for (const actor of this.ingredientActors.values()) {
      actor.dispose();
    }
    for (const station of this.pinchStations.values()) {
      station.dispose();
    }
    this.envRenderTarget?.dispose();
    this.hud?.dispose();
    this.sound.dispose();
  }
}
