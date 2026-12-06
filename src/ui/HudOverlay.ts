import {
  ALL_INGREDIENTS,
  BASE_INGREDIENTS,
  RARE_INGREDIENTS,
  RECIPES,
  STORY_CHAPTERS,
  VR_GESTURE_SCHEMATIC,
  getAilmentForRecipe,
  getIngredientById,
  getRecipeById,
  type CookingStateSnapshot,
  type IngredientId,
  type SpellId,
  type VRGestureSchematicItem,
} from '../game/cookingEngine';
import { GREEN_HAND_MONSTER_PORTRAIT_URL } from '../scene/WaiterCharacter';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderGestureSvg(icon: VRGestureSchematicItem['icon']): string {
  const stroke = 'currentColor';
  switch (icon) {
    case 'pinch':
      return `<svg viewBox="0 0 36 36" class="gesture-svg" aria-hidden="true"><circle cx="14" cy="14" r="4" fill="none" stroke="#f7c948" stroke-width="2.2"/><path d="M10 26V17c0-2 2-3 4-3m4 0c2 0 4 1.5 4 4v9M22 17v-5c0-1.5 2.5-1.5 2.5 0v7M24.5 19v-4c0-1.5 2.5-1.5 2.5 0v7c0 5-3.5 9-9 9h-2c-4 0-6-2.5-6-5" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    case 'ignite':
      return `<svg viewBox="0 0 36 36" class="gesture-svg" aria-hidden="true"><path d="M18 6c4 6 8 9.5 8 15a8 8 0 1 1-16 0c0-3.8 2-6.5 4-9 0 2.2 1.2 3.5 2.5 4 0-4 0.5-7 1.5-10z" fill="none" stroke="#ff6b2b" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
    case 'stir':
      return `<svg viewBox="0 0 36 36" class="gesture-svg" aria-hidden="true"><path d="M26 15a8.5 8.5 0 1 0-2.5 7.5M23 11l3 4-4.5 1" fill="none" stroke="#38e8ff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="18" r="2.5" fill="#38e8ff"/></svg>`;
    case 'enchant':
      return `<svg viewBox="0 0 36 36" class="gesture-svg" aria-hidden="true"><path d="M18 5l3.5 9.5L31 18l-9.5 3.5L18 31l-3.5-9.5L5 18l9.5-3.5z" fill="none" stroke="#f7c948" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
    case 'brew':
      return `<svg viewBox="0 0 36 36" class="gesture-svg" aria-hidden="true"><path d="M10 15h16a7 7 0 0 1 2 5c0 5-4 9-10 9s-10-4-10-9a7 7 0 0 1 2-5zM13 11c0-2 2-3 2-5M21 11c0-2 2-3 2-5" fill="none" stroke="#c084fc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    case 'clear':
      return `<svg viewBox="0 0 36 36" class="gesture-svg" aria-hidden="true"><circle cx="18" cy="18" r="11" fill="none" stroke="#f06055" stroke-width="2.2"/><path d="M13 13l10 10M23 13L13 23" fill="none" stroke="#f06055" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    case 'bell':
    default:
      return `<svg viewBox="0 0 36 36" class="gesture-svg" aria-hidden="true"><path d="M8 25h20M11 25a7 7 0 0 1 14 0M18 11v4M15 11h6" fill="none" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
}

export type MicStatus = 'off' | 'starting' | 'listening' | 'blocked' | 'unsupported';

export interface HudCallbacks {
  onSelectIngredient: (id: IngredientId) => void;
  onCastSpell: (spell: SpellId) => void;
  onBrew: () => void;
  onClear: () => void;
  onCallWaiter: () => void;
  onToggleGuide: (open?: boolean) => void;
  onToggleChronicle: (open?: boolean) => void;
  onPanPitch: (deltaRad: number) => void;
  onResetView: () => void;
  onToggleMic: () => void;
  onToggleMute: () => void;
}

/**
 * Astroneer-styled twilight-indigo & cyan 2D HUD shell for the floating rock island kitchen.
 * Keeps >= 85% of the central 3D viewport unobstructed, uses zero backdrop-filter,
 * tracks the Alchemist's healing storyline, renders the 5 uploaded ingredient thumbnails,
 * and houses the clickable Story Chronicle, Victory Climax, and Grimoire Guide modals.
 */
export class HudOverlay {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;

  private chapterEl!: HTMLElement;
  private curedEl!: HTMLElement;
  private crownsEl!: HTMLElement;
  private servedEl!: HTMLElement;
  private orderTextEl!: HTMLElement;
  private statusToastEl!: HTMLElement;
  private micBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private chronicleBtn!: HTMLButtonElement;
  private guideBtn!: HTMLButtonElement;
  private brewBtn!: HTMLButtonElement;
  private callWaiterBtn!: HTMLButtonElement;
  private dockEl!: HTMLElement;
  private dockToggleBtn!: HTMLButtonElement;
  private guideModal!: HTMLElement;
  private guideRareList!: HTMLElement;
  private guideRecipeList!: HTMLElement;
  private chronicleModal!: HTMLElement;
  private chronicleChapterEl!: HTMLElement;
  private chronicleProgressFill!: HTMLElement;
  private chronicleProgressLabel!: HTMLElement;
  private chroniclePatientBox!: HTMLElement;
  private chronicleLogList!: HTMLElement;
  private victoryModal!: HTMLElement;
  private victoryStatsEl!: HTMLElement;
  private pitchReadoutEl!: HTMLElement;

  private readonly ingredientBtns = new Map<IngredientId, HTMLButtonElement>();
  private readonly spellBtns = new Map<SpellId, HTMLButtonElement>();
  private dockCollapsed = false;
  private guideOpen = false;
  private chronicleOpen = false;
  private victoryOpen = false;
  private micStatus: MicStatus = 'off';
  private muted = false;
  private transientStatus: string | null = null;
  private transientStatusUntil = 0;
  private lastShownStatus = '';
  private statusFlashTimer: number | null = null;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.root = document.createElement('div');
    this.root.id = 'hearth-hud';
    this.root.className = 'hearth-hud is-hidden';
    this.root.setAttribute('aria-label', "Alchemist's Hearth Kitchen Controls");
    this.buildDom();
    document.body.appendChild(this.root);
  }

  private buildDom(): void {
    // 1. Top Perimeter Row (Left Alchemist Crest + Right Utility Actions)
    const topBar = document.createElement('div');
    topBar.className = 'hud-top-bar';

    const crest = document.createElement('section');
    crest.className = 'hud-crest';
    crest.setAttribute('aria-label', 'Alchemist Story & Kitchen Status');
    crest.innerHTML = `
      <div class="hud-chapter-kicker" id="hud-chapter" data-testid="hud-chapter">
        CH. 1 · THE STARFALL MIASMA
      </div>
      <div class="hud-crest-stats">
        <div class="stat-block">
          <span class="stat-kicker">CURED</span>
          <span class="stat-value stat-value-emerald" id="hud-cured" data-testid="hud-cured">0/4</span>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-block">
          <span class="stat-kicker">CROWNS</span>
          <span class="stat-value" id="hud-crowns" data-testid="hud-crowns">0</span>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-block">
          <span class="stat-kicker">SERVED</span>
          <span class="stat-value" id="hud-served" data-testid="hud-served">0</span>
        </div>
      </div>
      <div class="hud-order-line" id="hud-order" data-testid="hud-order">
        Patient: Lady Isolde · Cure: Moonmilk Griffin Fondue
      </div>
    `;
    this.chapterEl = crest.querySelector('#hud-chapter')!;
    this.curedEl = crest.querySelector('#hud-cured')!;
    this.crownsEl = crest.querySelector('#hud-crowns')!;
    this.servedEl = crest.querySelector('#hud-served')!;
    this.orderTextEl = crest.querySelector('#hud-order')!;
    topBar.appendChild(crest);

    const actions = document.createElement('div');
    actions.className = 'hud-top-actions';

    this.chronicleBtn = document.createElement('button');
    this.chronicleBtn.type = 'button';
    this.chronicleBtn.className = 'hud-btn hud-btn-chronicle';
    this.chronicleBtn.setAttribute('aria-label', 'Open Alchemist Story Chronicle');
    this.chronicleBtn.setAttribute('aria-expanded', 'false');
    this.chronicleBtn.title = 'Open Story Chronicle & Patient Ledger (C)';
    this.chronicleBtn.innerHTML = `
      <svg viewBox="0 0 24 24" class="hud-icon" aria-hidden="true">
        <path d="M12 3l2.2 5.2L19.5 10l-5.3 1.8L12 17l-2.2-5.2L4.5 10l5.3-1.8L12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M5 20h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
      <span>Chronicle</span>
    `;
    this.chronicleBtn.addEventListener('click', () => {
      this.chronicleBtn.blur();
      this.callbacks.onToggleChronicle();
    });

    this.guideBtn = document.createElement('button');
    this.guideBtn.type = 'button';
    this.guideBtn.className = 'hud-btn hud-btn-gold';
    this.guideBtn.setAttribute('aria-label', 'Open Grimoire Instructions Guide');
    this.guideBtn.setAttribute('aria-expanded', 'false');
    this.guideBtn.innerHTML = `
      <svg viewBox="0 0 24 24" class="hud-icon" aria-hidden="true">
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <path d="M8 7h8M8 11h8M8 15h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
      <span>Grimoire</span>
    `;
    this.guideBtn.addEventListener('click', () => {
      this.guideBtn.blur();
      this.callbacks.onToggleGuide();
    });

    this.micBtn = document.createElement('button');
    this.micBtn.type = 'button';
    this.micBtn.className = 'hud-btn';
    this.micBtn.setAttribute('aria-label', 'Toggle Voice Recognition for Hands command');
    this.micBtn.innerHTML = `
      <svg viewBox="0 0 24 24" class="hud-icon" aria-hidden="true">
        <rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
      <span class="mic-label">Voice: Off</span>
    `;
    this.micBtn.addEventListener('click', () => {
      this.micBtn.blur();
      this.callbacks.onToggleMic();
    });

    this.muteBtn = document.createElement('button');
    this.muteBtn.type = 'button';
    this.muteBtn.className = 'hud-btn hud-btn-icon';
    this.muteBtn.setAttribute('aria-label', 'Toggle Sound Mute');
    this.muteBtn.title = 'Mute / Unmute Audio (M)';
    this.muteBtn.innerHTML = `
      <svg viewBox="0 0 24 24" class="hud-icon" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M16.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
    `;
    this.muteBtn.addEventListener('click', () => {
      this.muteBtn.blur();
      this.callbacks.onToggleMute();
    });

    // Top-center live change readout placed inside topBar flex layout so it never overlaps buttons
    this.statusToastEl = document.createElement('div');
    this.statusToastEl.className = 'hud-status-line';
    this.statusToastEl.setAttribute('role', 'status');
    this.statusToastEl.setAttribute('aria-live', 'polite');
    this.statusToastEl.textContent =
      'Brew curative dishes in the Purple Cauldron Monster to heal your afflicted tavern patrons!';

    actions.append(this.chronicleBtn, this.guideBtn, this.micBtn, this.muteBtn);
    topBar.append(this.statusToastEl, actions);
    this.root.appendChild(topBar);

    // 2. Unified Collapsible Bottom Control Dock
    const dockWrap = document.createElement('div');
    dockWrap.className = 'hud-dock-wrap';

    this.dockToggleBtn = document.createElement('button');
    this.dockToggleBtn.type = 'button';
    this.dockToggleBtn.className = 'hud-dock-toggle';
    this.dockToggleBtn.setAttribute('aria-label', 'Hide or show kitchen controls');
    this.dockToggleBtn.textContent = '▾ Hide Controls';
    this.dockToggleBtn.addEventListener('click', () => {
      this.dockToggleBtn.blur();
      this.dockCollapsed = !this.dockCollapsed;
      this.dockEl.classList.toggle('is-collapsed', this.dockCollapsed);
      this.dockToggleBtn.textContent = this.dockCollapsed ? '▴ Show Controls' : '▾ Hide Controls';
    });

    this.dockEl = document.createElement('div');
    this.dockEl.className = 'hud-dock';

    // Row A: Ingredients (5 Uploaded PNG Base + 2 Unlockable Rare)
    const ingGroup = document.createElement('div');
    ingGroup.className = 'dock-section';
    ingGroup.setAttribute('aria-label', 'Floating Island Cooktop Ingredients');
    for (const ing of ALL_INGREDIENTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dock-chip ${ing.rarity === 'rare' ? 'is-rare' : ''}`;
      btn.dataset.ingredient = ing.id;
      btn.setAttribute('aria-label', `Select ${ing.name}`);
      if (ing.imageSrc) {
        btn.innerHTML = `<img class="chip-thumb" src="${ing.imageSrc}" alt="${ing.shortName}" referrerpolicy="no-referrer" /><span>${ing.shortName}</span>`;
      } else {
        btn.innerHTML = `<span class="chip-swatch" style="background:${ing.colorHex}"></span><span>${ing.shortName}</span>`;
      }
      btn.addEventListener('click', () => {
        btn.blur();
        this.callbacks.onSelectIngredient(ing.id);
      });
      this.ingredientBtns.set(ing.id, btn);
      ingGroup.appendChild(btn);
    }

    // Row B: Spells, Brew, Say "Hands!" Server Call, and Vision Pitch Pan
    const actionRow = document.createElement('div');
    actionRow.className = 'dock-section dock-actions-row';

    const spells: Array<{ id: SpellId; label: string; title: string }> = [
      { id: 'ignite', label: 'Ignis', title: 'Cast Ignis Hearth (Raise Flame)' },
      { id: 'stir', label: 'Swirl', title: 'Cast Arcane Swirl (Stack Resonance)' },
      { id: 'enchant', label: 'Glaze', title: 'Cast Rune Glaze (Seal Enchantment)' },
    ];
    for (const sp of spells) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-spell-btn';
      btn.title = sp.title;
      btn.setAttribute('aria-label', sp.title);
      btn.textContent = sp.label;
      btn.addEventListener('click', () => {
        btn.blur();
        this.callbacks.onCastSpell(sp.id);
      });
      this.spellBtns.set(sp.id, btn);
      actionRow.appendChild(btn);
    }

    this.brewBtn = document.createElement('button');
    this.brewBtn.type = 'button';
    this.brewBtn.className = 'dock-primary-btn';
    this.brewBtn.setAttribute('aria-label', 'Brew Curative Dish');
    this.brewBtn.textContent = 'Brew Remedy';
    this.brewBtn.addEventListener('click', () => {
      this.brewBtn.blur();
      this.callbacks.onBrew();
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'dock-subtle-btn';
    clearBtn.setAttribute('aria-label', 'Clear Cauldron');
    clearBtn.textContent = 'Clear';
    clearBtn.addEventListener('click', () => {
      clearBtn.blur();
      this.callbacks.onClear();
    });

    this.callWaiterBtn = document.createElement('button');
    this.callWaiterBtn.type = 'button';
    this.callWaiterBtn.className = 'dock-waiter-btn';
    this.callWaiterBtn.setAttribute('aria-label', 'Say Hands to Call Palmo the Hand Monster');
    this.callWaiterBtn.textContent = 'Say "Hands!"';
    this.callWaiterBtn.addEventListener('click', () => {
      this.callWaiterBtn.blur();
      this.callbacks.onCallWaiter();
    });

    const panGroup = document.createElement('div');
    panGroup.className = 'dock-pan-group';
    panGroup.setAttribute('aria-label', 'Vision Pan Up and Down');

    const lookUpBtn = document.createElement('button');
    lookUpBtn.type = 'button';
    lookUpBtn.className = 'dock-pan-btn';
    lookUpBtn.setAttribute('aria-label', 'Pan Vision Up');
    lookUpBtn.title = 'Look Up (Arrow Up)';
    lookUpBtn.textContent = 'Look ↑';
    lookUpBtn.addEventListener('click', () => {
      lookUpBtn.blur();
      this.callbacks.onPanPitch(0.28);
    });

    const resetViewBtn = document.createElement('button');
    resetViewBtn.type = 'button';
    resetViewBtn.className = 'dock-pan-btn';
    resetViewBtn.setAttribute('aria-label', 'Center Vision');
    resetViewBtn.title = 'Reset Vision';
    resetViewBtn.textContent = '0°';
    this.pitchReadoutEl = resetViewBtn;
    resetViewBtn.addEventListener('click', () => {
      resetViewBtn.blur();
      this.callbacks.onResetView();
    });

    const lookDownBtn = document.createElement('button');
    lookDownBtn.type = 'button';
    lookDownBtn.className = 'dock-pan-btn';
    lookDownBtn.setAttribute('aria-label', 'Pan Vision Down');
    lookDownBtn.title = 'Look Down (Arrow Down)';
    lookDownBtn.textContent = 'Look ↓';
    lookDownBtn.addEventListener('click', () => {
      lookDownBtn.blur();
      this.callbacks.onPanPitch(-0.28);
    });

    panGroup.append(lookUpBtn, resetViewBtn, lookDownBtn);
    actionRow.append(this.brewBtn, clearBtn, this.callWaiterBtn, panGroup);

    this.dockEl.append(ingGroup, actionRow);
    dockWrap.append(this.dockToggleBtn, this.dockEl);
    this.root.appendChild(dockWrap);

    // 3. Alchemist's Story Chronicle Modal (Narrative Arc, Active Patient Diagnosis, Cured Ledger)
    this.chronicleModal = document.createElement('div');
    this.chronicleModal.id = 'chronicle-modal';
    this.chronicleModal.className = 'grimoire-backdrop is-hidden';
    this.chronicleModal.setAttribute('role', 'dialog');
    this.chronicleModal.setAttribute('aria-modal', 'true');
    this.chronicleModal.setAttribute('aria-labelledby', 'chronicle-title');
    this.chronicleModal.innerHTML = `
      <div class="grimoire-panel chronicle-panel">
        <div class="grimoire-header">
          <div>
            <p class="grimoire-kicker">ALCHEMIST'S HEALING CHRONICLE</p>
            <h2 id="chronicle-title">The Starfall Miasma</h2>
          </div>
          <button type="button" class="grimoire-close chronicle-close" aria-label="Close Story Chronicle">✕ Close</button>
        </div>

        <div class="grimoire-body">
          <section class="grimoire-section">
            <div class="chronicle-chapter-card" id="chronicle-chapter"></div>
            <div class="chronicle-progress-wrap">
              <div class="chronicle-progress-head">
                <span>Story Healing Progress</span>
                <strong id="chronicle-progress-label">0 / 4 Patrons Cured</strong>
              </div>
              <div class="chronicle-progress-track">
                <div class="chronicle-progress-fill" id="chronicle-progress-fill" style="width:0%"></div>
              </div>
            </div>
          </section>

          <section class="grimoire-section">
            <h3>Current Afflicted Patron</h3>
            <div class="chronicle-patient-card" id="chronicle-patient"></div>
          </section>

          <section class="grimoire-section">
            <h3>Cured Patrons Ledger</h3>
            <div class="chronicle-log-list" id="chronicle-log"></div>
          </section>
        </div>
      </div>
    `;
    this.chronicleChapterEl = this.chronicleModal.querySelector('#chronicle-chapter')!;
    this.chronicleProgressFill = this.chronicleModal.querySelector('#chronicle-progress-fill')!;
    this.chronicleProgressLabel = this.chronicleModal.querySelector('#chronicle-progress-label')!;
    this.chroniclePatientBox = this.chronicleModal.querySelector('#chronicle-patient')!;
    this.chronicleLogList = this.chronicleModal.querySelector('#chronicle-log')!;

    const chronicleCloseBtn = this.chronicleModal.querySelector('.chronicle-close') as HTMLButtonElement;
    chronicleCloseBtn.addEventListener('click', () => {
      this.callbacks.onToggleChronicle(false);
    });
    this.chronicleModal.addEventListener('click', (event) => {
      if (event.target === this.chronicleModal) {
        this.callbacks.onToggleChronicle(false);
      }
    });
    this.root.appendChild(this.chronicleModal);

    // 4. Story Climax Celebration Modal (Unlocked when all 4 tavern patrons are cured!)
    this.victoryModal = document.createElement('div');
    this.victoryModal.id = 'story-victory-modal';
    this.victoryModal.className = 'grimoire-backdrop is-hidden';
    this.victoryModal.setAttribute('role', 'dialog');
    this.victoryModal.setAttribute('aria-modal', 'true');
    this.victoryModal.setAttribute('aria-labelledby', 'victory-title');
    this.victoryModal.innerHTML = `
      <div class="grimoire-panel victory-panel">
        <div class="grimoire-header victory-header">
          <div>
            <p class="grimoire-kicker">CHAPTER 5 · STORY COMPLETE</p>
            <h2 id="victory-title">Grand Hearth Alchemist</h2>
          </div>
          <button type="button" class="grimoire-close victory-close" aria-label="Close Story Completion">✕ Close</button>
        </div>
        <div class="grimoire-body victory-body">
          <p class="victory-prose">
            The Starfall Miasma lifts above the floating rock island! Through your culinary alchemy and Palmo's tireless wings, every afflicted patron in the hearth has been restored to vibrant health. New sky-travelers still drift in with fresh magical maladies—keep the Purple Cauldron Monster bubbling in Endless Healing Mode!
          </p>
          <div class="victory-stats-grid" id="victory-stats"></div>
          <div class="victory-actions">
            <button type="button" class="hud-btn hud-btn-gold victory-continue-btn">Continue Endless Curing</button>
            <button type="button" class="hud-btn hud-btn-chronicle victory-chronicle-btn">Open Story Chronicle</button>
          </div>
        </div>
      </div>
    `;
    this.victoryStatsEl = this.victoryModal.querySelector('#victory-stats')!;
    const victoryCloseBtn = this.victoryModal.querySelector('.victory-close') as HTMLButtonElement;
    const victoryContinueBtn = this.victoryModal.querySelector('.victory-continue-btn') as HTMLButtonElement;
    const victoryChronicleBtn = this.victoryModal.querySelector('.victory-chronicle-btn') as HTMLButtonElement;
    victoryCloseBtn.addEventListener('click', () => this.setVictoryOpen(false));
    victoryContinueBtn.addEventListener('click', () => this.setVictoryOpen(false));
    victoryChronicleBtn.addEventListener('click', () => {
      this.setVictoryOpen(false);
      this.callbacks.onToggleChronicle(true);
    });
    this.victoryModal.addEventListener('click', (event) => {
      if (event.target === this.victoryModal) {
        this.setVictoryOpen(false);
      }
    });
    this.root.appendChild(this.victoryModal);

    // 5. Clickable Astroneer Grimoire Instructions Guide Modal
    this.guideModal = document.createElement('div');
    this.guideModal.className = 'grimoire-backdrop is-hidden';
    this.guideModal.setAttribute('role', 'dialog');
    this.guideModal.setAttribute('aria-modal', 'true');
    this.guideModal.setAttribute('aria-labelledby', 'grimoire-title');
    this.guideModal.innerHTML = `
      <div class="grimoire-panel">
        <div class="grimoire-header">
          <div>
            <p class="grimoire-kicker">FLOATING ROCK ISLAND CODEX</p>
            <h2 id="grimoire-title">Alchemist's Healing &amp; Cooking Guide</h2>
          </div>
          <button type="button" class="grimoire-close" aria-label="Close Cooking Guide">✕ Close</button>
        </div>

        <div class="grimoire-body">
          <div class="grimoire-story-callout">
            <strong>Your Mission as the Hearth Alchemist:</strong> A drifting Starfall Miasma has struck the tavern's explorers with random whimsical ailments. Read the Patient Diagnosis card, brew the matching curative recipe (or any unlocked <strong>Mythic Rare Panacea</strong> to cure <em>any</em> ailment!), and summon <strong>Palmo</strong> to heal all 4 patrons.
          </div>

          <section class="grimoire-section">
            <h3>1. Five Pantry Ingredients &amp; Your Server</h3>
            <div class="pantry-showcase-grid">
              ${BASE_INGREDIENTS.map(
                (ing) => `
                <div class="pantry-showcase-card">
                  ${
                    ing.imageSrc
                      ? `<img class="pantry-showcase-img" src="${ing.imageSrc}" alt="${ing.name}" referrerpolicy="no-referrer" />`
                      : ''
                  }
                  <div class="pantry-showcase-name">${ing.shortName}</div>
                  <div class="pantry-showcase-aspect">${ing.aspect}</div>
                </div>
              `,
              ).join('')}
              <div class="pantry-showcase-card is-server-card">
                <img class="pantry-showcase-img" src="${GREEN_HAND_MONSTER_PORTRAIT_URL}" alt="Palmo the Floating Green One-Eyed Hand Monster Server" referrerpolicy="no-referrer" />
                <div class="pantry-showcase-name">Palmo</div>
                <div class="pantry-showcase-aspect">Floating Hand Server</div>
              </div>
            </div>
          </section>

          <section class="grimoire-section">
            <h3>2. Drag-and-Drop, VR Pinch &amp; Cooktop Schematic</h3>
            <p class="grimoire-lead"><strong>Drag and drop</strong> any sculpted 3D ingredient into the living <strong>Purple Cauldron Monster</strong> (or tap/pinch to toggle), cast spells on the carved stone hearth runes, pinch the monster to brew, and say strictly <strong>"Hands"</strong> aloud to summon <strong>Palmo</strong> to deliver the remedy straight to the afflicted patron's table. Only <strong>one hand and one action</strong> triggers at a time; rest in <strong>Neutral Hand</strong> whenever you want to pause hand tracking.</p>
            <div class="gesture-schematic-grid">
              ${VR_GESTURE_SCHEMATIC.map(
                (item) => `
                <div class="gesture-card">
                  <div class="gesture-card-top">
                    ${renderGestureSvg(item.icon)}
                    <div>
                      <div class="gesture-pose">${item.pose}</div>
                      <div class="gesture-action">${item.action}</div>
                    </div>
                  </div>
                  <p class="gesture-detail">${item.detail}</p>
                </div>
              `,
              ).join('')}
            </div>
          </section>

          <section class="grimoire-section">
            <h3>3. Mastering Spell-Based Cooking</h3>
            <div class="spell-grid">
              <div class="spell-card">
                <strong>Ignis Hearth (PINCH Ignis Rune)</strong>
                <p>Pinch the orange Flame Rune left of the cauldron to raise flame: <em>Warm</em> → <em>Simmer (+15%)</em> → <em>Dragonfire (+35%)</em>. Pair with Ember-Scale Drumstick to unlock Phoenix Spice.</p>
              </div>
              <div class="spell-card">
                <strong>Arcane Swirl (PINCH Swirl Rune)</strong>
                <p>Pinch the cyan Vortex Rune behind the cauldron to spin the ladle up to 3 resonance stacks (+18% potency each).</p>
              </div>
              <div class="spell-card">
                <strong>Rune Glaze (PINCH Glaze Rune)</strong>
                <p>Pinch the golden Star Rune right of the cauldron (+30% potency) for maximum Gold Crowns.</p>
              </div>
            </div>
          </section>

          <section class="grimoire-section">
            <h3>4. How to Unlock Rare Panacea Ingredients</h3>
            <div class="rare-grid" id="grimoire-rare-list"></div>
          </section>

          <section class="grimoire-section">
            <h3>5. Curative Recipe &amp; Ailment Compendium</h3>
            <div class="recipe-grid" id="grimoire-recipe-list"></div>
          </section>
        </div>
      </div>
    `;
    this.guideRareList = this.guideModal.querySelector('#grimoire-rare-list')!;
    this.guideRecipeList = this.guideModal.querySelector('#grimoire-recipe-list')!;

    const closeBtn = this.guideModal.querySelector('.grimoire-close') as HTMLButtonElement;
    closeBtn.addEventListener('click', () => {
      this.callbacks.onToggleGuide(false);
    });
    this.guideModal.addEventListener('click', (event) => {
      if (event.target === this.guideModal) {
        this.callbacks.onToggleGuide(false);
      }
    });

    this.root.appendChild(this.guideModal);
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('is-hidden', !visible);
  }

  setGuideOpen(open: boolean): void {
    this.guideOpen = open;
    this.guideModal.classList.toggle('is-hidden', !open);
    this.guideBtn.setAttribute('aria-expanded', String(open));
    document.body.dataset.guide = open ? 'open' : 'closed';
  }

  isGuideOpen(): boolean {
    return this.guideOpen;
  }

  setChronicleOpen(open: boolean): void {
    this.chronicleOpen = open;
    this.chronicleModal.classList.toggle('is-hidden', !open);
    this.chronicleBtn.setAttribute('aria-expanded', String(open));
    document.body.dataset.chronicle = open ? 'open' : 'closed';
  }

  isChronicleOpen(): boolean {
    return this.chronicleOpen;
  }

  showStoryComplete(snapshot: CookingStateSnapshot): void {
    this.victoryStatsEl.innerHTML = `
      <div class="victory-stat-tile">
        <span class="stat-kicker">PATRONS CURED</span>
        <strong class="victory-stat-val">${snapshot.ailmentsCured}</strong>
      </div>
      <div class="victory-stat-tile">
        <span class="stat-kicker">GOLD CROWNS</span>
        <strong class="victory-stat-val">${snapshot.crowns}</strong>
      </div>
      <div class="victory-stat-tile">
        <span class="stat-kicker">REMEDIES BREWED</span>
        <strong class="victory-stat-val">${snapshot.discoveredRecipes.length}/${RECIPES.length}</strong>
      </div>
    `;
    this.setGuideOpen(false);
    this.setChronicleOpen(false);
    this.setVictoryOpen(true);
  }

  setVictoryOpen(open: boolean): void {
    this.victoryOpen = open;
    this.victoryModal.classList.toggle('is-hidden', !open);
    document.body.dataset.storyModal = open ? 'open' : 'closed';
  }

  isVictoryOpen(): boolean {
    return this.victoryOpen;
  }

  setMicStatus(status: MicStatus, detail?: string, mode?: string): void {
    this.micStatus = status;
    this.micBtn.disabled = false;
    this.micBtn.classList.toggle('is-active', status === 'listening');
    this.micBtn.classList.toggle('is-pending', status === 'starting');
    this.micBtn.classList.toggle('is-warning', status === 'blocked' || status === 'unsupported');
    const label = this.micBtn.querySelector('.mic-label');
    if (label) {
      const labels: Record<MicStatus, string> = {
        off: 'Voice: Off',
        starting: 'Starting Mic…',
        listening: mode === 'mic-vad' ? 'VR Mic: "Hands"' : 'Listening: "Hands"',
        blocked: 'Tap to Allow Mic',
        unsupported: 'Mic Unavailable',
      };
      label.textContent = labels[status];
    }
    this.micBtn.title =
      detail ??
      (status === 'listening'
        ? 'Say "Hands" aloud to summon Palmo the Hand Monster'
        : 'Click to listen for "Hands" voice command');
    document.body.dataset.mic = status;
    document.body.dataset.micMode = mode ?? '';
  }

  private updateStatusText(message: string): void {
    if (message === this.lastShownStatus) return;
    this.lastShownStatus = message;
    this.statusToastEl.textContent = message;
    this.statusToastEl.classList.add('is-updated');
    if (this.statusFlashTimer !== null) {
      window.clearTimeout(this.statusFlashTimer);
    }
    this.statusFlashTimer = window.setTimeout(() => {
      this.statusToastEl.classList.remove('is-updated');
      this.statusFlashTimer = null;
    }, 900);
  }

  setTransientStatus(message: string, durationMs = 4500): void {
    this.transientStatus = message;
    this.transientStatusUntil = performance.now() + durationMs;
    this.updateStatusText(message);
  }

  clearTransientStatus(): void {
    this.transientStatus = null;
    this.transientStatusUntil = 0;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.muteBtn.classList.toggle('is-active', muted);
    this.muteBtn.setAttribute('aria-label', muted ? 'Unmute Sound' : 'Mute Sound');
  }

  setPitchDegrees(deg: number): void {
    const rounded = Math.round(deg);
    this.pitchReadoutEl.textContent = `${rounded > 0 ? '+' : ''}${rounded}°`;
  }

  renderState(snapshot: CookingStateSnapshot, waiterBusy: boolean): void {
    const chapter = snapshot.currentChapter;
    this.chapterEl.textContent = `CH. ${chapter.chapterNumber} · ${chapter.title.toUpperCase()}`;
    this.curedEl.textContent = snapshot.storyCompleted
      ? `${snapshot.ailmentsCured} ★`
      : `${snapshot.ailmentsCured}/${snapshot.storyGoalCures}`;
    this.crownsEl.textContent = String(snapshot.crowns);
    this.servedEl.textContent = String(snapshot.dishesServed);

    const order = snapshot.currentOrder;
    const desired = getRecipeById(order.desiredRecipeId);
    const desiredName = desired ? desired.name : 'Alchemical Remedy';
    this.orderTextEl.innerHTML =
      `Patient: <strong>${escapeHtml(order.patronName)}</strong> · ` +
      `<span class="hud-ailment-tag" style="border-color:${escapeHtml(order.ailmentColor)};color:${escapeHtml(order.ailmentColor)}">${escapeHtml(order.ailmentName)}</span>` +
      ` → Cure: <strong>${escapeHtml(desiredName)}</strong>`;

    if (this.transientStatus && performance.now() < this.transientStatusUntil) {
      this.updateStatusText(this.transientStatus);
    } else {
      this.transientStatus = null;
      this.updateStatusText(snapshot.lastEventMessage);
    }

    // Update ingredient chips
    for (const ing of ALL_INGREDIENTS) {
      const btn = this.ingredientBtns.get(ing.id);
      if (!btn) continue;
      const unlocked =
        ing.rarity === 'base' || snapshot.unlockedRare.includes(ing.id);
      const selected = snapshot.selectedIngredients.includes(ing.id);
      btn.disabled = !unlocked;
      btn.classList.toggle('is-selected', selected);
      btn.classList.toggle('is-locked', !unlocked);
      btn.title = unlocked
        ? `${ing.name} (${ing.aspect}) — ${ing.flavorNote}`
        : `Locked Rare Ingredient: ${ing.unlockHint ?? ''}`;
    }

    // Update spell buttons
    for (const [spellId, btn] of this.spellBtns.entries()) {
      const active = snapshot.activeSpells.includes(spellId);
      btn.classList.toggle('is-active', active);
      if (spellId === 'stir' && snapshot.stirStacks > 0) {
        btn.textContent = `Swirl ×${snapshot.stirStacks}`;
      } else if (spellId === 'stir') {
        btn.textContent = 'Swirl';
      } else if (spellId === 'ignite') {
        btn.textContent =
          snapshot.heatLevel === 'dragonfire'
            ? 'Dragonfire'
            : snapshot.heatLevel === 'simmer'
              ? 'Simmer'
              : 'Ignis';
      }
    }

    // Brew & Call Server buttons
    const canBrew = snapshot.selectedIngredients.length >= 2 && !snapshot.readyDish;
    this.brewBtn.disabled = !canBrew;
    this.brewBtn.textContent = snapshot.readyDish
      ? 'Remedy Ready'
      : `Brew (${snapshot.selectedIngredients.length}/3)`;

    this.callWaiterBtn.disabled = waiterBusy;
    this.callWaiterBtn.classList.toggle('is-ready', Boolean(snapshot.readyDish) && !waiterBusy);
    this.callWaiterBtn.textContent = waiterBusy
      ? 'Palmo En Route…'
      : snapshot.readyDish
        ? 'Say "Hands!" (Cure)'
        : 'Say "Hands!"';

    // Sync Story Chronicle modal content
    const pct = Math.min(100, Math.round((snapshot.ailmentsCured / snapshot.storyGoalCures) * 100));
    this.chronicleProgressFill.style.width = `${pct}%`;
    this.chronicleProgressLabel.textContent = snapshot.storyCompleted
      ? `${snapshot.ailmentsCured} Patrons Cured (Endless Healing Active!)`
      : `${snapshot.ailmentsCured} / ${snapshot.storyGoalCures} Patrons Cured`;

    this.chronicleChapterEl.innerHTML = `
      <div class="chronicle-chapter-badge">CHAPTER ${chapter.chapterNumber} OF ${STORY_CHAPTERS.length}</div>
      <h4>${escapeHtml(chapter.title)}</h4>
      <p class="chronicle-summary">${escapeHtml(chapter.summary)}</p>
      <p class="chronicle-goal"><strong>Alchemist's Goal:</strong> ${escapeHtml(chapter.alchemistGoal)}</p>
    `;

    const reqIngs = desired
      ? desired.required.map((id) => getIngredientById(id).shortName).join(' + ')
      : '2–3 Ingredients';
    const spellNote = desired?.preferredSpell ? ` · Best Spell: ${desired.preferredSpell}` : '';
    this.chroniclePatientBox.innerHTML = `
      <div class="chronicle-patient-head">
        <div>
          <strong>${escapeHtml(order.patronName)}</strong>
          <span class="chronicle-patron-role">${escapeHtml(order.patronTitle)}</span>
        </div>
        <span class="chronicle-ailment-pill" style="border-color:${escapeHtml(order.ailmentColor)};color:${escapeHtml(order.ailmentColor)}">
          ⚠ ${escapeHtml(order.ailmentName)}
        </span>
      </div>
      <p class="chronicle-quote">${escapeHtml(order.afflictedLine)}</p>
      <p class="chronicle-symptom"><strong>Observed Symptom:</strong> ${escapeHtml(order.symptom)}</p>
      <p class="chronicle-remedy">
        <strong>Prescribed Remedy:</strong> ${escapeHtml(desiredName)} (${escapeHtml(reqIngs)}${escapeHtml(spellNote)})
        <span class="chronicle-bonus">+${order.bonusCrowns} Cr Cure Bonus</span>
      </p>
    `;

    if (snapshot.cureHistory.length === 0) {
      this.chronicleLogList.innerHTML = `
        <div class="chronicle-empty">
          No patrons cured yet. Feed the prescribed ingredients to the Purple Cauldron Monster, brew the remedy, and say "Hands!" to send Palmo with the cure.
        </div>
      `;
    } else {
      this.chronicleLogList.innerHTML = snapshot.cureHistory
        .map(
          (entry) => `
          <div class="chronicle-log-entry">
            <div class="chronicle-log-top">
              <div>
                <strong>${escapeHtml(entry.patronName)}</strong>
                <span class="chronicle-patron-role">(${escapeHtml(entry.patronTitle)})</span>
              </div>
              <span class="chronicle-cured-pill">✦ CURED</span>
            </div>
            <div class="chronicle-log-meta">
              Healed <strong>${escapeHtml(entry.ailmentName)}</strong> with <strong>${escapeHtml(entry.dishName)}</strong>
              ${entry.wasPanacea ? '<span class="panacea-badge">MYTHIC PANACEA</span>' : ''}
            </div>
            <p class="chronicle-quote">${escapeHtml(entry.curedLine)}</p>
          </div>
        `,
        )
        .join('');
    }

    // Sync Grimoire Rare Unlocks & Recipes dynamically (with Ailment Cure Pairings)
    this.guideRareList.innerHTML = RARE_INGREDIENTS.map((ing) => {
      const unlocked = snapshot.unlockedRare.includes(ing.id);
      return `
        <div class="rare-card ${unlocked ? 'is-unlocked' : ''}">
          <div class="rare-head">
            <span class="chip-swatch" style="background:${ing.colorHex}"></span>
            <strong>${escapeHtml(ing.name)}</strong>
            <span class="rare-badge">${unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
          </div>
          <p class="rare-note">${escapeHtml(ing.flavorNote)}</p>
          <p class="rare-hint"><strong>Unlock Path:</strong> ${escapeHtml(ing.unlockHint ?? '')}</p>
        </div>
      `;
    }).join('');

    this.guideRecipeList.innerHTML = RECIPES.map((recipe) => {
      const discovered = snapshot.discoveredRecipes.includes(recipe.id);
      const reqNames = recipe.required.map((id) => getIngredientById(id).shortName).join(' + ');
      const ailment = getAilmentForRecipe(recipe.id);
      const cureLine = recipe.rare
        ? `<p class="recipe-cure is-panacea">✦ Universal Panacea — Cures ANY Ailment!</p>`
        : ailment
          ? `<p class="recipe-cure">Cures: <strong style="color:${escapeHtml(ailment.colorHex)}">${escapeHtml(ailment.name)}</strong></p>`
          : '';
      return `
        <div class="recipe-card ${discovered ? 'is-discovered' : ''} ${recipe.rare ? 'is-rare' : ''}">
          <div class="recipe-head">
            <strong>${escapeHtml(recipe.name)}</strong>
            <span>${recipe.baseCrowns} Cr</span>
          </div>
          <p class="recipe-req">${escapeHtml(reqNames)}${recipe.preferredSpell ? ` · Best Spell: ${escapeHtml(recipe.preferredSpell)}` : ''}</p>
          ${cureLine}
        </div>
      `;
    }).join('');

    document.body.dataset.baseIngredients = String(BASE_INGREDIENTS.length);
  }

  dispose(): void {
    if (this.statusFlashTimer !== null) {
      window.clearTimeout(this.statusFlashTimer);
      this.statusFlashTimer = null;
    }
    this.root.remove();
  }
}
