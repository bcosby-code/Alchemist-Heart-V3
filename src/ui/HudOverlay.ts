import {
  ALL_INGREDIENTS,
  BASE_INGREDIENTS,
  CONSEQUENCE_SCHEMATIC,
  GLAZE_TIER_LABELS,
  HERETIC_DEMAND_TIERS,
  HERETIC_FACTION_LORE,
  HERETIC_FACTION_NAME,
  HERETIC_MAX_VISIT_INTERVAL,
  HERETIC_MIN_VISIT_INTERVAL,
  RARE_INGREDIENTS,
  RECIPES,
  SKILL_LEVEL_BOONS,
  STORY_CHAPTERS,
  TAVERN_PATRONS,
  TAVERN_STATUS_RANKS,
  VR_GESTURE_SCHEMATIC,
  buildCompactHudBrief,
  getAilmentForRecipe,
  getIngredientById,
  getRecipeById,
  getRecipeSpellRequirementTags,
  heatLevelRank,
  previewCauldronRecipe,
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

function renderConsequenceSchematicHtml(): string {
  return `
    <div class="consequence-schematic-grid">
      ${CONSEQUENCE_SCHEMATIC.map(
        (rule) => `
        <div class="consequence-card is-${rule.severity}">
          <div class="consequence-card-head">
            <strong>${escapeHtml(rule.title)}</strong>
          </div>
          <p class="consequence-trigger">${escapeHtml(rule.trigger)}</p>
          <div class="consequence-metrics">
            <span><strong>Crowns:</strong> ${escapeHtml(rule.crownsEffect)}</span>
            <span><strong>Tavern Status:</strong> ${escapeHtml(rule.statusEffect)}</span>
            <span><strong>Alchemist Skill:</strong> ${escapeHtml(rule.skillEffect)}</span>
          </div>
          <p class="consequence-outcome">${escapeHtml(rule.patientOutcome)}</p>
        </div>
      `,
      ).join('')}
    </div>
  `;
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
  onPayHereticTithe: () => void;
  onDefyHeretic: () => void;
}

/**
 * Astroneer-styled twilight-indigo & cyan 2D HUD shell for the floating rock island kitchen.
 * Keeps >= 85% of the central 3D viewport unobstructed, uses zero backdrop-filter,
 * displays Tavern Status / Reputation, Alchemist Skill, multi-tier spell states,
 * and houses the clickable Story Chronicle, Consequence Schematic, Victory Climax, and Grimoire modals.
 */
export class HudOverlay {
  private readonly root: HTMLElement;
  private readonly callbacks: HudCallbacks;

  private rankBadgeEl!: HTMLElement;
  private curedEl!: HTMLElement;
  private crownsEl!: HTMLElement;
  private repEl!: HTMLElement;
  private repBarEl!: HTMLElement;
  private repBlockEl!: HTMLElement;
  private skillEl!: HTMLElement;
  private skillStepEl!: HTMLElement;
  private skillBarEl!: HTMLElement;
  private skillBlockEl!: HTMLElement;
  private orderTextEl!: HTMLElement;
  private patronNameEl!: HTMLElement;
  private ailmentEl!: HTMLElement;
  private mealWantedEl!: HTMLElement;
  private ingredientsEl!: HTMLElement;
  private ingredientsProgressEl!: HTMLElement;
  private spellsSublineEl!: HTMLElement;
  private statusToastEl!: HTMLElement;
  private unifiedBarEl!: HTMLElement;
  private micBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private chronicleBtn!: HTMLButtonElement;
  private guideBtn!: HTMLButtonElement;
  private hereticActionsEl!: HTMLElement;
  private hereticPayBtn!: HTMLButtonElement;
  private hereticDefyBtn!: HTMLButtonElement;
  private brewBtn!: HTMLButtonElement;
  private callWaiterBtn!: HTMLButtonElement;
  private dockEl!: HTMLElement;
  private dockToggleBtn!: HTMLButtonElement;
  private guideModal!: HTMLElement;
  private guideRareList!: HTMLElement;
  private guideRecipeList!: HTMLElement;
  private chronicleModal!: HTMLElement;
  private chronicleChapterEl!: HTMLElement;
  private chronicleStatusBox!: HTMLElement;
  private chronicleProgressFill!: HTMLElement;
  private chronicleProgressLabel!: HTMLElement;
  private chroniclePatientBox!: HTMLElement;
  private chronicleHereticBox!: HTMLElement;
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
  private chronicleOpenedAt = 0;
  private guideOpenedAt = 0;
  private lastChronicleKey = '';
  private lastGuideKey = '';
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
    // Mount modals directly on document.body so they are never trapped inside a lower stacking context
    document.body.append(this.chronicleModal, this.victoryModal, this.guideModal);
  }

  private isolateInteractiveSurface(el: HTMLElement, blockWheel = false): void {
    const stop = (event: Event) => {
      event.stopPropagation();
    };
    el.addEventListener('pointerdown', stop);
    el.addEventListener('mousedown', stop);
    el.addEventListener('touchstart', stop, { passive: true });
    if (blockWheel) {
      el.addEventListener('wheel', stop, { passive: true });
    }
  }

  private buildDom(): void {
    // 1. ONE Unified Streamlined Top Edge Bar (Stats · Active Cure + Live Checklist/Alert · Actions)
    const unifiedBar = document.createElement('header');
    unifiedBar.className = 'hud-unified-bar';
    unifiedBar.setAttribute('aria-label', 'Alchemist Status & Active Remedy');
    this.unifiedBarEl = unifiedBar;
    this.isolateInteractiveSurface(unifiedBar);

    const statsCluster = document.createElement('div');
    statsCluster.className = 'hud-stats-cluster';
    statsCluster.innerHTML = `
      <div class="stat-block">
        <span class="stat-kicker">CURED</span>
        <span class="stat-value stat-value-emerald" id="hud-cured" data-testid="hud-cured">0/4</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-block">
        <span class="stat-kicker">CROWNS</span>
        <span class="stat-value" id="hud-crowns" data-testid="hud-crowns">50</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-block stat-block-prog" id="hud-rep-block">
        <span class="stat-kicker">REP <span class="hud-rank-inline" id="hud-rank" data-testid="hud-rank">Respected</span></span>
        <span class="stat-value stat-value-cyan" id="hud-rep" data-testid="hud-rep">0/10</span>
        <div class="hud-mini-progress" aria-hidden="true"><div class="hud-mini-fill is-rep" id="hud-rep-bar" style="width:0%"></div></div>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-block stat-block-prog" id="hud-skill-block">
        <span class="stat-kicker">SKILL <span class="hud-step-inline" id="hud-skill-step" data-testid="hud-skill-step">0/10</span></span>
        <span class="stat-value stat-value-violet" id="hud-skill" data-testid="hud-skill">Lv.2</span>
        <div class="hud-mini-progress" aria-hidden="true"><div class="hud-mini-fill is-skill" id="hud-skill-bar" style="width:0%"></div></div>
      </div>
    `;
    this.curedEl = statsCluster.querySelector('#hud-cured')!;
    this.crownsEl = statsCluster.querySelector('#hud-crowns')!;
    this.repBlockEl = statsCluster.querySelector('#hud-rep-block')!;
    this.repEl = statsCluster.querySelector('#hud-rep')!;
    this.repBarEl = statsCluster.querySelector('#hud-rep-bar')!;
    this.rankBadgeEl = statsCluster.querySelector('#hud-rank')!;
    this.skillBlockEl = statsCluster.querySelector('#hud-skill-block')!;
    this.skillEl = statsCluster.querySelector('#hud-skill')!;
    this.skillStepEl = statsCluster.querySelector('#hud-skill-step')!;
    this.skillBarEl = statsCluster.querySelector('#hud-skill-bar')!;

    // Row 1: Compact Utility Strip (Stats · Non-destructive Inline Alert · Actions)
    const topRow = document.createElement('div');
    topRow.className = 'hud-top-row';

    this.statusToastEl = document.createElement('div');
    this.statusToastEl.id = 'hud-alert';
    this.statusToastEl.className = 'hud-alert-inline is-empty';
    this.statusToastEl.dataset.testid = 'hud-alert';
    this.statusToastEl.setAttribute('role', 'status');
    this.statusToastEl.setAttribute('aria-live', 'polite');

    // Row 2: Breathable Structured Patient & Prioritized Ingredients Band
    const orderBand = document.createElement('div');
    orderBand.id = 'hud-order';
    orderBand.className = 'hud-order-band';
    orderBand.dataset.testid = 'hud-order';
    orderBand.innerHTML = `
      <div class="hud-field hud-field-patron">
        <span class="hud-field-label">Patron Name</span>
        <span class="hud-field-value hud-patron-name" id="hud-patron" data-testid="hud-patron">Lady Isolde</span>
      </div>
      <div class="hud-field hud-field-ailment">
        <span class="hud-field-label">Ailment</span>
        <span class="hud-field-value hud-ailment-inline" id="hud-ailment" data-testid="hud-ailment">Float-Hiccups</span>
      </div>
      <div class="hud-field hud-field-meal">
        <span class="hud-field-label">Meal Wanted</span>
        <span class="hud-field-value hud-cure-name" id="hud-meal" data-testid="hud-meal">Moonmilk Griffin Fondue</span>
      </div>
      <div class="hud-field hud-field-ingredients">
        <div class="hud-field-head">
          <span class="hud-field-label hud-field-label-priority">Ingredients</span>
          <span class="hud-ing-progress" id="hud-ing-progress">0/2</span>
        </div>
        <div class="hud-ingredients-list" id="hud-formula" data-testid="hud-formula">
          <span class="check-item">○ Griffin Wing</span><span class="check-sep">+</span><span class="check-item">○ Moonmilk</span>
        </div>
        <div class="hud-spells-subline" id="hud-spells-subline" data-testid="hud-spells">
          <span class="hud-spells-tag">Spells:</span> <span class="check-item is-req">○ Swirl ×1</span>
        </div>
      </div>
    `;
    this.orderTextEl = orderBand;
    this.patronNameEl = orderBand.querySelector('#hud-patron')!;
    this.ailmentEl = orderBand.querySelector('#hud-ailment')!;
    this.mealWantedEl = orderBand.querySelector('#hud-meal')!;
    this.ingredientsEl = orderBand.querySelector('#hud-formula')!;
    this.ingredientsProgressEl = orderBand.querySelector('#hud-ing-progress')!;
    this.spellsSublineEl = orderBand.querySelector('#hud-spells-subline')!;

    const actions = document.createElement('div');
    actions.className = 'hud-actions-cluster';

    this.chronicleBtn = document.createElement('button');
    this.chronicleBtn.type = 'button';
    this.chronicleBtn.className = 'hud-btn hud-btn-chronicle';
    this.chronicleBtn.setAttribute('aria-label', 'Open Alchemist Story Chronicle & Consequences');
    this.chronicleBtn.setAttribute('aria-expanded', 'false');
    this.chronicleBtn.title = 'Story Chronicle & Consequences (C)';
    this.chronicleBtn.innerHTML = `
      <svg viewBox="0 0 24 24" class="hud-icon" aria-hidden="true">
        <path d="M12 3l2.2 5.2L19.5 10l-5.3 1.8L12 17l-2.2-5.2L4.5 10l5.3-1.8L12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M5 20h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
      <span>Chronicle</span>
    `;
    this.chronicleBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.chronicleBtn.blur();
      this.callbacks.onToggleChronicle();
    });

    this.guideBtn = document.createElement('button');
    this.guideBtn.type = 'button';
    this.guideBtn.className = 'hud-btn hud-btn-gold';
    this.guideBtn.setAttribute('aria-label', 'Open Grimoire Instructions Guide');
    this.guideBtn.setAttribute('aria-expanded', 'false');
    this.guideBtn.title = 'Recipe Grimoire (G)';
    this.guideBtn.innerHTML = `
      <svg viewBox="0 0 24 24" class="hud-icon" aria-hidden="true">
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <path d="M8 7h8M8 11h8M8 15h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>
      <span>Grimoire</span>
    `;
    this.guideBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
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
      <span class="mic-label">Mic</span>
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

    this.hereticActionsEl = document.createElement('div');
    this.hereticActionsEl.className = 'hud-heretic-actions is-hidden';
    this.hereticActionsEl.setAttribute('aria-label', 'Ashen Orthodoxy Envoy Response Actions');

    this.hereticPayBtn = document.createElement('button');
    this.hereticPayBtn.type = 'button';
    this.hereticPayBtn.id = 'hud-heretic-pay';
    this.hereticPayBtn.className = 'hud-btn hud-btn-tithe';
    this.hereticPayBtn.dataset.testid = 'hud-heretic-pay';
    this.hereticPayBtn.textContent = 'Pay Tithe';
    this.hereticPayBtn.addEventListener('click', () => {
      this.hereticPayBtn.blur();
      this.callbacks.onPayHereticTithe();
    });

    this.hereticDefyBtn = document.createElement('button');
    this.hereticDefyBtn.type = 'button';
    this.hereticDefyBtn.id = 'hud-heretic-defy';
    this.hereticDefyBtn.className = 'hud-btn hud-btn-defy';
    this.hereticDefyBtn.dataset.testid = 'hud-heretic-defy';
    this.hereticDefyBtn.textContent = 'Defy';
    this.hereticDefyBtn.addEventListener('click', () => {
      this.hereticDefyBtn.blur();
      this.callbacks.onDefyHeretic();
    });

    this.hereticActionsEl.append(this.hereticPayBtn, this.hereticDefyBtn);

    actions.append(this.hereticActionsEl, this.chronicleBtn, this.guideBtn, this.micBtn, this.muteBtn);
    topRow.append(statsCluster, this.statusToastEl, actions);
    unifiedBar.append(topRow, orderBand);
    this.root.appendChild(unifiedBar);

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
    this.isolateInteractiveSurface(this.dockEl);

    // Row A: Ingredients (5 Base + 2 Rare — UNCHANGED!)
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

    // Row B: Multi-Tier Spells, Brew, Say "Hands!" Server Call, and Vision Pitch Pan
    const actionRow = document.createElement('div');
    actionRow.className = 'dock-section dock-actions-row';

    const spells: Array<{ id: SpellId; label: string; title: string }> = [
      { id: 'ignite', label: 'Ignis', title: 'Cast Ignis Hearth (Warm → Simmer ×1 → Dragonfire ×2)' },
      { id: 'stir', label: 'Swirl', title: 'Cast Arcane Swirl (Tier ×1 → ×2 → ×3)' },
      { id: 'enchant', label: 'Glaze', title: 'Cast Rune Glaze (Shimmer ×1 → Astral ×2 → Sovereign ×3)' },
    ];
    for (const sp of spells) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-spell-btn';
      btn.dataset.spell = sp.id;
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

    // 3. Alchemist's Story Chronicle & Consequence Schematic Modal
    this.chronicleModal = document.createElement('div');
    this.chronicleModal.id = 'chronicle-modal';
    this.chronicleModal.dataset.testid = 'chronicle-modal';
    this.chronicleModal.className = 'grimoire-backdrop is-hidden';
    this.chronicleModal.setAttribute('role', 'dialog');
    this.chronicleModal.setAttribute('aria-modal', 'true');
    this.chronicleModal.setAttribute('aria-labelledby', 'chronicle-title');
    this.isolateInteractiveSurface(this.chronicleModal, true);
    this.chronicleModal.innerHTML = `
      <div class="grimoire-panel chronicle-panel">
        <div class="grimoire-header">
          <div>
            <p class="grimoire-kicker">ALCHEMIST'S HEALING CHRONICLE &amp; TAVERN STANDING</p>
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
            <h3>Reputation, Skill Progression (10 Steps/Tier) &amp; Active Boons</h3>
            <div class="chronicle-status-box" id="chronicle-status-box"></div>
          </section>

          <section class="grimoire-section">
            <h3>Current Afflicted Patron</h3>
            <div class="chronicle-patient-card" id="chronicle-patient"></div>
          </section>

          <section class="grimoire-section">
            <h3>Rival Sect: ${escapeHtml(HERETIC_FACTION_NAME)}</h3>
            <div class="heretic-box" id="chronicle-heretic-box"></div>
          </section>

          <section class="grimoire-section">
            <h3>Consequence Schematic</h3>
            ${renderConsequenceSchematicHtml()}
          </section>

          <section class="grimoire-section">
            <h3>Cured Patrons, Heretic Encounters &amp; Incident Ledger</h3>
            <div class="chronicle-log-list" id="chronicle-log"></div>
          </section>
        </div>
      </div>
    `;
    this.chronicleChapterEl = this.chronicleModal.querySelector('#chronicle-chapter')!;
    this.chronicleStatusBox = this.chronicleModal.querySelector('#chronicle-status-box')!;
    this.chronicleProgressFill = this.chronicleModal.querySelector('#chronicle-progress-fill')!;
    this.chronicleProgressLabel = this.chronicleModal.querySelector('#chronicle-progress-label')!;
    this.chroniclePatientBox = this.chronicleModal.querySelector('#chronicle-patient')!;
    this.chronicleHereticBox = this.chronicleModal.querySelector('#chronicle-heretic-box')!;
    this.chronicleLogList = this.chronicleModal.querySelector('#chronicle-log')!;

    const chronicleCloseBtn = this.chronicleModal.querySelector('.chronicle-close') as HTMLButtonElement;
    chronicleCloseBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.callbacks.onToggleChronicle(false);
    });
    this.chronicleModal.addEventListener('click', (event) => {
      if (event.target === this.chronicleModal && performance.now() - this.chronicleOpenedAt > 150) {
        event.stopPropagation();
        this.callbacks.onToggleChronicle(false);
      }
    });

    // 4. Story Climax Celebration Modal
    this.victoryModal = document.createElement('div');
    this.victoryModal.id = 'story-victory-modal';
    this.victoryModal.className = 'grimoire-backdrop is-hidden';
    this.victoryModal.setAttribute('role', 'dialog');
    this.victoryModal.setAttribute('aria-modal', 'true');
    this.victoryModal.setAttribute('aria-labelledby', 'victory-title');
    this.isolateInteractiveSurface(this.victoryModal, true);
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
            The Starfall Miasma lifts above the floating rock island! Through your multi-tier culinary alchemy and Palmo's tireless wings, your tavern's reputation shines across the skies. Ten wandering travelers keep arriving with exotic cosmic maladies—continue crafting all ${RECIPES.length} recipes in Endless Apothecary Mode!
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
    victoryChronicleBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.setVictoryOpen(false);
      this.callbacks.onToggleChronicle(true);
    });
    this.victoryModal.addEventListener('click', (event) => {
      if (event.target === this.victoryModal) {
        event.stopPropagation();
        this.setVictoryOpen(false);
      }
    });

    // 5. Clickable Astroneer Grimoire Instructions Guide Modal
    this.guideModal = document.createElement('div');
    this.guideModal.id = 'grimoire-modal';
    this.guideModal.dataset.testid = 'grimoire-modal';
    this.guideModal.className = 'grimoire-backdrop is-hidden';
    this.guideModal.setAttribute('role', 'dialog');
    this.guideModal.setAttribute('aria-modal', 'true');
    this.guideModal.setAttribute('aria-labelledby', 'grimoire-title');
    this.isolateInteractiveSurface(this.guideModal, true);
    this.guideModal.innerHTML = `
      <div class="grimoire-panel">
        <div class="grimoire-header">
          <div>
            <p class="grimoire-kicker">FLOATING ROCK ISLAND CODEX · ${RECIPES.length} RECIPES &amp; ${TAVERN_PATRONS.length} TRAVELERS</p>
            <h2 id="grimoire-title">Alchemist's Healing &amp; Cooking Guide</h2>
          </div>
          <button type="button" class="grimoire-close" aria-label="Close Cooking Guide">✕ Close</button>
        </div>

        <div class="grimoire-body">
          <div class="grimoire-story-callout">
            <strong>Your Mission as the Hearth Alchemist:</strong> Random travelers from a roster of <strong>${TAVERN_PATRONS.length} unique patrons</strong> arrive at your 6 oak tavern stools afflicted by whimsical Starfall ailments. Match both the <strong>ingredients</strong> and the <strong>required Ignis, Swirl, and Glaze tiers</strong>—serving the wrong meal costs <strong>Gold Crowns, Tavern Reputation, and Alchemist Skill</strong>!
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
            <h3>2. Multi-Tier Spell Mastery (Ignis, Swirl &amp; Glaze)</h3>
            <div class="spell-grid">
              <div class="spell-card">
                <strong>Ignis Hearth (2 Active Tiers)</strong>
                <p><em>Warm (0)</em> → <em>Simmer ×1 (+15%)</em> → <em>Dragonfire ×2 (+35%)</em>. Unlocks seared roasts, bisques, confits, and fiery skillets.</p>
              </div>
              <div class="spell-card">
                <strong>Arcane Swirl (3 Active Tiers)</strong>
                <p><em>Swirl ×1 (+18%)</em> → <em>Swirl ×2 (+36%)</em> → <em>Swirl ×3 (+54%)</em>. Required for whipped soufflés, ambrosias, and chowders.</p>
              </div>
              <div class="spell-card">
                <strong>Rune Glaze (3 Active Tiers)</strong>
                <p><em>Shimmer ×1 (+30%)</em> → <em>Astral ×2 (+50%)</em> → <em>Sovereign ×3 (+70%)</em>. Seals high-tier remedies like Sovereign Gratin &amp; Starfall Panacea.</p>
              </div>
            </div>
          </section>

          <section class="grimoire-section">
            <h3>3. Consequence Schematic &amp; Tavern Status Ranks</h3>
            ${renderConsequenceSchematicHtml()}
            <div class="rank-ladder-strip">
              ${TAVERN_STATUS_RANKS.map(
                (rank) => `
                <span class="rank-ladder-item" style="border-color:${rank.colorHex};color:${rank.colorHex}" title="${escapeHtml(rank.boonName)}: ${escapeHtml(rank.boonDescription)}">
                  ${escapeHtml(rank.label)} (${rank.minRep}–${rank.maxRep}) · ${escapeHtml(rank.boonName)}
                </span>
              `,
              ).join('')}
            </div>
          </section>

          <section class="grimoire-section">
            <h3>4. Drag-and-Drop, VR Pinch &amp; Cooktop Schematic</h3>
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
            <h3>5. How to Unlock Rare Panacea Ingredients</h3>
            <div class="rare-grid" id="grimoire-rare-list"></div>
          </section>

          <section class="grimoire-section">
            <h3>6. Curative Recipe &amp; Ailment Compendium (${RECIPES.length} Recipes)</h3>
            <div class="recipe-grid" id="grimoire-recipe-list"></div>
          </section>
        </div>
      </div>
    `;
    this.guideRareList = this.guideModal.querySelector('#grimoire-rare-list')!;
    this.guideRecipeList = this.guideModal.querySelector('#grimoire-recipe-list')!;

    const closeBtn = this.guideModal.querySelector('.grimoire-close') as HTMLButtonElement;
    closeBtn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.callbacks.onToggleGuide(false);
    });
    this.guideModal.addEventListener('click', (event) => {
      if (event.target === this.guideModal && performance.now() - this.guideOpenedAt > 150) {
        event.stopPropagation();
        this.callbacks.onToggleGuide(false);
      }
    });
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle('is-hidden', !visible);
  }

  setGuideOpen(open: boolean): void {
    this.guideOpen = open;
    if (open) {
      this.guideOpenedAt = performance.now();
    }
    this.guideModal.classList.toggle('is-hidden', !open);
    this.guideBtn.setAttribute('aria-expanded', String(open));
    document.body.dataset.guide = open ? 'open' : 'closed';
  }

  isGuideOpen(): boolean {
    return this.guideOpen;
  }

  setChronicleOpen(open: boolean): void {
    this.chronicleOpen = open;
    if (open) {
      this.chronicleOpenedAt = performance.now();
    }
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
        <span class="stat-kicker">TAVERN STATUS</span>
        <strong class="victory-stat-val" style="font-size:1.05rem;color:${escapeHtml(snapshot.tavernRank.colorHex)}">${escapeHtml(snapshot.tavernRank.label)}</strong>
      </div>
      <div class="victory-stat-tile">
        <span class="stat-kicker">GOLD CROWNS</span>
        <strong class="victory-stat-val">${snapshot.crowns}</strong>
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
        off: 'Mic',
        starting: 'Mic…',
        listening: mode === 'mic-vad' ? 'Mic ON' : 'Listening',
        blocked: 'Allow Mic',
        unsupported: 'No Mic',
      };
      label.textContent = labels[status];
    }
    this.micBtn.title =
      detail ??
      (status === 'listening'
        ? 'Say "Hands" aloud to summon Palmo'
        : 'Enable voice for "Hands" command');
    document.body.dataset.mic = status;
    document.body.dataset.micMode = mode ?? '';
  }

  private updateStatusAlert(message: string): void {
    const isPenalty =
      message.startsWith('✗') || message.includes('MALPRACTICE') || message.includes('Wrong Remedy') || message.includes('Under-Infused');
    const isCure = message.startsWith('✓') || message.startsWith('★');
    this.statusToastEl.textContent = message;
    this.statusToastEl.classList.remove('is-empty');
    this.statusToastEl.classList.toggle('is-penalty', isPenalty);
    this.statusToastEl.classList.toggle('is-cure', isCure);
    this.statusToastEl.classList.add('is-alert');
    this.unifiedBarEl.classList.toggle('is-penalty', isPenalty);
    this.unifiedBarEl.classList.toggle('is-cure', isCure);

    if (message !== this.lastShownStatus) {
      this.lastShownStatus = message;
      this.statusToastEl.classList.add('is-updated');
      if (this.statusFlashTimer !== null) {
        window.clearTimeout(this.statusFlashTimer);
      }
      this.statusFlashTimer = window.setTimeout(() => {
        this.statusToastEl.classList.remove('is-updated');
        this.statusFlashTimer = null;
      }, 900);
    }
  }

  setTransientStatus(message: string, durationMs = 4200): void {
    this.transientStatus = message;
    this.transientStatusUntil = performance.now() + durationMs;
    this.updateStatusAlert(message);
  }

  clearTransientStatus(): void {
    this.transientStatus = null;
    this.transientStatusUntil = 0;
    this.lastShownStatus = '';
    this.statusToastEl.textContent = '';
    this.statusToastEl.classList.add('is-empty');
    this.statusToastEl.classList.remove('is-penalty', 'is-cure', 'is-alert', 'is-updated');
    this.unifiedBarEl.classList.remove('is-penalty', 'is-cure');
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
    const brief = buildCompactHudBrief(snapshot);

    this.curedEl.textContent = snapshot.storyCompleted
      ? `${snapshot.ailmentsCured}★`
      : `${snapshot.ailmentsCured}/${snapshot.storyGoalCures}`;
    this.crownsEl.textContent = String(snapshot.crowns);
    const repIsMax = snapshot.nextTavernRank === null;
    const repPct = repIsMax
      ? 100
      : Math.min(100, Math.round((snapshot.repRankProgress / snapshot.repRankGoal) * 100));
    this.repEl.textContent = repIsMax
      ? 'MAX'
      : `${snapshot.repRankProgress}/${snapshot.repRankGoal}`;
    this.repEl.style.color = snapshot.tavernRank.colorHex;
    this.repBarEl.style.width = `${repPct}%`;
    this.repBarEl.style.backgroundColor = snapshot.tavernRank.colorHex;
    this.rankBadgeEl.textContent = brief.shortRankLabel;
    this.rankBadgeEl.style.color = snapshot.tavernRank.colorHex;
    this.repBlockEl.title = `${snapshot.tavernRank.label} (${snapshot.repRankProgress}/${snapshot.repRankGoal}) · Boon: ${snapshot.tavernRank.boonName} (${snapshot.tavernRank.boonShortEffect})`;

    const skillIsMax = snapshot.skillLevel >= snapshot.maxSkillLevel;
    const skillPct = skillIsMax
      ? 100
      : Math.min(100, Math.round((snapshot.skillProgress / snapshot.skillProgressGoal) * 100));
    this.skillEl.textContent = `Lv.${snapshot.skillLevel}`;
    this.skillStepEl.textContent = skillIsMax
      ? 'MAX'
      : `${snapshot.skillProgress}/${snapshot.skillProgressGoal}`;
    this.skillBarEl.style.width = `${skillPct}%`;
    const activeBoonList = snapshot.activeSkillBoons
      .map((b) => `Lv.${b.level} ${b.boonName} (${b.shortEffect})`)
      .join(' · ');
    const nextBoonHint = snapshot.nextSkillBoon
      ? ` | Next Lv.${snapshot.nextSkillBoon.level}: ${snapshot.nextSkillBoon.boonName}`
      : ' | Max Level Reached!';
    this.skillBlockEl.title = `${snapshot.skillTitle} · Active Boons: ${activeBoonList}${nextBoonHint}`;

    const order = snapshot.currentOrder;
    const desired = getRecipeById(order.desiredRecipeId);
    const enc = snapshot.activeHereticEncounter;
    const targetRecipe = enc ? getRecipeById(enc.demandedRecipeId) : desired;

    // Highlight top HUD bar & show compact Pay Tithe / Defy buttons ONLY during active Heretic visits
    this.unifiedBarEl.classList.toggle(
      'is-heretic-hostile',
      Boolean(enc && enc.disposition === 'hostile_ultimatum'),
    );
    this.unifiedBarEl.classList.toggle(
      'is-heretic-secret',
      Boolean(enc && enc.disposition === 'secret_convert'),
    );
    this.hereticActionsEl.classList.toggle('is-hidden', !enc);
    if (enc) {
      this.hereticPayBtn.textContent = `Pay ${enc.titheCrowns} Cr`;
      this.hereticPayBtn.disabled = snapshot.crowns < enc.titheCrowns;
      this.hereticPayBtn.title =
        snapshot.crowns < enc.titheCrowns
          ? `Need ${enc.titheCrowns} Crowns (have ${snapshot.crowns}) to pay Ashen Tithe`
          : `Pay ${enc.titheCrowns} Crowns to dismiss ${enc.envoy.name} with 0 Reputation loss`;
      this.hereticDefyBtn.textContent = `Defy −${enc.defyRepSteps}`;
      this.hereticDefyBtn.title = `Defy ${enc.envoy.name}: keep Crowns, lose ${enc.defyRepSteps}/10 Reputation`;
    }

    // Always keep Patron Name, Ailment, Meal Wanted & prioritized Ingredients visible
    this.patronNameEl.textContent = brief.patronName;
    this.ailmentEl.textContent = brief.ailmentShort;
    this.ailmentEl.style.color = brief.ailmentColor;
    this.mealWantedEl.textContent = brief.cureName;

    const doneCount = brief.ingredientChecks.filter((item) => item.done).length;
    const totalCount = brief.ingredientChecks.length;
    this.ingredientsProgressEl.textContent = brief.dishPlated
      ? 'PLATED'
      : brief.cureReadyInPot
        ? 'READY'
        : `${doneCount}/${totalCount}`;
    this.ingredientsProgressEl.classList.toggle(
      'is-complete',
      brief.dishPlated || brief.cureReadyInPot || (totalCount > 0 && doneCount === totalCount),
    );

    const ingHtml = brief.ingredientChecks
      .map(
        (item) =>
          `<span class="hud-ing-item${item.done ? ' is-done' : ''}">${item.done ? '✓' : '○'} ${escapeHtml(item.label)}</span>`,
      )
      .join('<span class="check-sep">+</span>');
    this.ingredientsEl.innerHTML = ingHtml;

    if (brief.dishPlated) {
      this.spellsSublineEl.innerHTML =
        `<span class="check-item is-ready">✓ ${escapeHtml(brief.formulaLine)}</span>`;
    } else {
      const spellHtml = brief.spellChecks
        .map(
          (item) =>
            `<span class="check-item${item.done ? ' is-done' : item.required ? ' is-req' : ' is-opt'}">${item.done ? '✓' : item.required ? '○' : '★'} ${escapeHtml(item.label)}</span>`,
        )
        .join('<span class="check-sep">·</span>');
      const readySuffix = brief.cureReadyInPot
        ? '<span class="check-sep">·</span><span class="check-item is-ready">Ready to Brew!</span>'
        : '';
      this.spellsSublineEl.innerHTML = spellHtml
        ? `<span class="hud-spells-tag">Spells:</span> ${spellHtml}${readySuffix}`
        : readySuffix || '<span class="hud-spells-tag">No required spells</span>';
    }

    if (this.transientStatus && performance.now() < this.transientStatusUntil) {
      this.updateStatusAlert(this.transientStatus);
    } else {
      this.transientStatus = null;
      this.lastShownStatus = '';
      this.statusToastEl.textContent = '';
      this.statusToastEl.classList.add('is-empty');
      this.statusToastEl.classList.remove('is-penalty', 'is-cure', 'is-alert');
      this.unifiedBarEl.classList.remove('is-penalty', 'is-cure');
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

    // Update multi-tier spell buttons + highlight required unmet spell tiers for active patient or Heretic Trial!
    const needIgnite = Boolean(
      targetRecipe?.requiredHeat &&
        heatLevelRank(snapshot.heatLevel) < heatLevelRank(targetRecipe.requiredHeat),
    );
    const needSwirl = Boolean(
      targetRecipe?.minStirStacks && snapshot.stirStacks < targetRecipe.minStirStacks,
    );
    const needGlaze = Boolean(
      targetRecipe?.minGlazeStacks && snapshot.glazeStacks < targetRecipe.minGlazeStacks,
    );

    for (const [spellId, btn] of this.spellBtns.entries()) {
      const active = snapshot.activeSpells.includes(spellId);
      btn.classList.toggle('is-active', active);
      if (spellId === 'ignite') {
        btn.classList.toggle('is-required', needIgnite);
        btn.textContent =
          snapshot.heatLevel === 'dragonfire'
            ? 'Ignis ×2 Dragonfire'
            : snapshot.heatLevel === 'simmer'
              ? 'Ignis ×1 Simmer'
              : 'Ignis';
      } else if (spellId === 'stir') {
        btn.classList.toggle('is-required', needSwirl);
        btn.textContent = snapshot.stirStacks > 0 ? `Swirl ×${snapshot.stirStacks}` : 'Swirl';
      } else if (spellId === 'enchant') {
        btn.classList.toggle('is-required', needGlaze);
        btn.textContent =
          snapshot.glazeStacks > 0
            ? `Glaze ×${snapshot.glazeStacks} ${GLAZE_TIER_LABELS[snapshot.glazeStacks]}`
            : 'Glaze';
      }
    }

    // Brew & Call Server buttons with live cure/trial preview!
    const canBrew = snapshot.selectedIngredients.length >= 2 && !snapshot.readyDish;
    const preview = previewCauldronRecipe(snapshot);
    this.brewBtn.disabled = !canBrew;
    this.brewBtn.classList.toggle('is-cure-ready', canBrew && preview.curesActivePatient);
    this.brewBtn.textContent = snapshot.readyDish
      ? enc
        ? 'Trial Dish Ready'
        : 'Remedy Ready'
      : canBrew && preview.curesActivePatient
        ? enc
          ? `Brew Trial (${snapshot.selectedIngredients.length}/3)`
          : `Brew Cure (${snapshot.selectedIngredients.length}/3)`
        : `Brew (${snapshot.selectedIngredients.length}/3)`;

    this.callWaiterBtn.disabled = waiterBusy;
    this.callWaiterBtn.classList.toggle('is-ready', Boolean(snapshot.readyDish) && !waiterBusy);
    this.callWaiterBtn.textContent = waiterBusy
      ? 'Palmo En Route…'
      : snapshot.readyDish
        ? enc
          ? 'Say "Hands!" (Serve Envoy)'
          : 'Say "Hands!" (Serve)'
        : 'Say "Hands!"';

    // Sync Story Chronicle modal content only when chronicle-relevant state changes
    // (prevents scroll resets or detaching buttons mid-click while Chronicle is open)
    const chronicleKey = [
      chapter.chapterNumber,
      snapshot.ailmentsCured,
      snapshot.storyCompleted,
      snapshot.crowns,
      snapshot.reputation,
      snapshot.skillLevel,
      snapshot.skillProgress,
      snapshot.cureStreak,
      snapshot.mistakesMade,
      snapshot.seatedPatrons.join(','),
      order.patronName,
      order.ailmentId,
      order.desiredRecipeId,
      enc?.id ?? '',
      enc?.disposition ?? '',
      enc?.attemptsFailed ?? 0,
      snapshot.patientsServedSinceHeretic,
      snapshot.nextHereticVisitAt,
      snapshot.hereticVisitsCount,
      snapshot.hereticTrialsWon,
      snapshot.hereticHistory.length,
      snapshot.consequenceHistory.length,
      snapshot.cureHistory.length,
    ].join('|');

    if (chronicleKey !== this.lastChronicleKey) {
      this.lastChronicleKey = chronicleKey;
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

    const repRankPct = snapshot.nextTavernRank
      ? Math.min(100, Math.round((snapshot.repRankProgress / snapshot.repRankGoal) * 100))
      : 100;
    const skillStepPct =
      snapshot.skillLevel >= snapshot.maxSkillLevel
        ? 100
        : Math.min(100, Math.round((snapshot.skillProgress / snapshot.skillProgressGoal) * 100));

    const rankBoonsHtml = TAVERN_STATUS_RANKS.map((rank) => {
      const isCurrent = rank.id === snapshot.tavernRank.id;
      const isReached = snapshot.reputation >= rank.minRep;
      const isNext = snapshot.nextTavernRank?.id === rank.id;
      const stateClass = isCurrent
        ? 'is-current'
        : isNext
          ? 'is-next'
          : isReached
            ? 'is-passed'
            : 'is-locked';
      const badge = isCurrent ? 'ACTIVE' : isNext ? 'NEXT' : isReached ? 'PASSED' : 'LOCKED';
      return `
        <div class="boon-card ${stateClass}" style="${isCurrent ? `border-color:${escapeHtml(rank.colorHex)}` : ''}">
          <div class="boon-card-top">
            <strong style="color:${escapeHtml(rank.colorHex)}">R${rank.rankIndex} · ${escapeHtml(rank.label)}</strong>
            <span class="boon-state-badge ${stateClass}">${badge}</span>
          </div>
          <div class="boon-name">${escapeHtml(rank.boonName)} <span class="boon-effect">(${escapeHtml(rank.boonShortEffect)})</span></div>
          <p class="boon-desc">${escapeHtml(rank.boonDescription)}</p>
        </div>
      `;
    }).join('');

    const skillBoonsHtml = SKILL_LEVEL_BOONS.map((boon) => {
      const isUnlocked = boon.level <= snapshot.skillLevel;
      const isNext = snapshot.nextSkillBoon?.level === boon.level;
      const stateClass = isUnlocked ? 'is-unlocked' : isNext ? 'is-next' : 'is-locked';
      const badge = isUnlocked ? '✓ ACTIVE' : isNext ? 'NEXT' : `LV.${boon.level}`;
      return `
        <div class="boon-card ${stateClass}">
          <div class="boon-card-top">
            <strong>Lv.${boon.level} · ${escapeHtml(boon.boonName)}</strong>
            <span class="boon-state-badge ${stateClass}">${badge}</span>
          </div>
          <div class="boon-effect-line">${escapeHtml(boon.shortEffect)}</div>
          <p class="boon-desc">${escapeHtml(boon.description)}</p>
        </div>
      `;
    }).join('');

    this.chronicleStatusBox.innerHTML = `
      <div class="status-metrics-row">
        <div class="status-metric-tile">
          <span class="stat-kicker">TAVERN RANK (${snapshot.tavernRank.rankIndex}/${TAVERN_STATUS_RANKS.length})</span>
          <strong style="color:${escapeHtml(snapshot.tavernRank.colorHex)}">${escapeHtml(snapshot.tavernRank.label)}</strong>
          <div class="prog-bar-row">
            <div class="prog-bar-track"><div class="prog-bar-fill" style="width:${repRankPct}%;background:${escapeHtml(snapshot.tavernRank.colorHex)}"></div></div>
            <span class="prog-bar-count">${snapshot.nextTavernRank ? `${snapshot.repRankProgress}/${snapshot.repRankGoal} → ${escapeHtml(snapshot.nextTavernRank.label.split(' ')[0])}` : 'MAX RANK'}</span>
          </div>
          <div class="active-boon-callout">★ Active Boon: <strong>${escapeHtml(snapshot.tavernRank.boonName)}</strong> — ${escapeHtml(snapshot.tavernRank.boonShortEffect)}</div>
        </div>
        <div class="status-metric-tile">
          <span class="stat-kicker">ALCHEMIST SKILL (LV.${snapshot.skillLevel}/${snapshot.maxSkillLevel})</span>
          <strong style="color:#c084fc">Lv.${snapshot.skillLevel} · ${escapeHtml(snapshot.skillTitle)}</strong>
          <div class="prog-bar-row">
            <div class="prog-bar-track"><div class="prog-bar-fill is-skill-fill" style="width:${skillStepPct}%"></div></div>
            <span class="prog-bar-count">${snapshot.nextSkillBoon ? `${snapshot.skillProgress}/${snapshot.skillProgressGoal} → Lv.${snapshot.nextSkillBoon.level}` : 'MAX LEVEL'}</span>
          </div>
          <div class="active-boon-callout">★ ${snapshot.activeSkillBoons.length} Skill Boons Active${snapshot.nextSkillBoon ? ` · Next: <strong>${escapeHtml(snapshot.nextSkillBoon.boonName)}</strong>` : ''}</div>
        </div>
        <div class="status-metric-tile">
          <span class="stat-kicker">STREAK / MISTAKES</span>
          <strong><span style="color:#34d399">${snapshot.cureStreak}</span> / <span style="color:#f87171">${snapshot.mistakesMade}</span></strong>
          <span class="seated-roster-mini">Seated: ${snapshot.seatedPatrons.length}/${TAVERN_PATRONS.length} Travelers</span>
        </div>
      </div>

      <div class="boons-section-block">
        <div class="boons-subhead">Tavern Reputation Rank Boons (10 Steps per Rank)</div>
        <div class="boons-grid">${rankBoonsHtml}</div>
      </div>

      <div class="boons-section-block">
        <div class="boons-subhead">Alchemist Skill Level Boons (10 Steps per Level — Cumulative!)</div>
        <div class="boons-grid">${skillBoonsHtml}</div>
      </div>

      <div class="seated-roster-line">
        <strong>Currently Seated (${snapshot.seatedPatrons.length} of ${TAVERN_PATRONS.length} Travelers):</strong>
        ${snapshot.seatedPatrons.map((n) => escapeHtml(n)).join(' · ')}
      </div>
    `;

    const desiredName = desired?.name ?? 'Alchemical Cure';
    const spellTags = desired ? getRecipeSpellRequirementTags(desired) : [];
    const reqIngs = desired
      ? desired.required.map((id) => getIngredientById(id).shortName).join(' + ')
      : '2–3 Ingredients';
    const tierNote =
      spellTags.length > 0
        ? ` · Required Spells: ${spellTags.join(' + ')}`
        : desired?.preferredSpell
          ? ` · Best Spell: ${desired.preferredSpell}`
          : '';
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
        <strong>Prescribed Remedy:</strong> ${escapeHtml(desiredName)} (${escapeHtml(reqIngs)}${escapeHtml(tierNote)})
        <span class="chronicle-bonus">+${order.bonusCrowns} Cr Cure Bonus</span>
      </p>
    `;

    // Render Rival Heretic Faction Section (The Ashen Orthodoxy) + Scalable 6-Tier Reputation Ladder
    const remainingForVisit = Math.max(
      1,
      snapshot.nextHereticVisitAt - snapshot.patientsServedSinceHeretic,
    );
    const encRecipe = enc ? getRecipeById(enc.demandedRecipeId) : null;
    const encIngs = encRecipe
      ? encRecipe.required.map((id) => getIngredientById(id).shortName).join(' + ')
      : '';
    const encSpells = encRecipe ? getRecipeSpellRequirementTags(encRecipe) : [];
    const encFormulaNote = encRecipe
      ? `${encIngs}${encSpells.length > 0 ? ` · ${encSpells.join(' + ')}` : ''}`
      : '';

    const activeBannerHtml = enc
      ? `
        <div class="heretic-active-banner ${enc.disposition === 'hostile_ultimatum' ? 'is-hostile' : 'is-secret'}">
          <div class="heretic-banner-head">
            <div>
              <strong>${escapeHtml(enc.envoy.name)}</strong>
              <span class="chronicle-patron-role">${escapeHtml(enc.envoy.title)}</span>
            </div>
            <span class="heretic-disposition-badge ${enc.disposition === 'hostile_ultimatum' ? 'is-hostile' : 'is-secret'}">
              ${enc.disposition === 'hostile_ultimatum' ? '⚠ HOSTILE EMBARGO' : '✦ SECRET CONVERT'} · ${escapeHtml(enc.tier.tierLabel)}
            </span>
          </div>
          <p class="chronicle-quote">${escapeHtml(enc.quote)}</p>
          <p class="heretic-demand-line">
            <strong>Demanded Trial Dish:</strong> ${escapeHtml(enc.demandedRecipeName)} (${escapeHtml(encFormulaNote)})
          </p>
          <div class="heretic-stakes-row">
            <span class="heretic-stake is-win">Pass Trial: +${enc.rewardCrowns} Cr, +${enc.rewardRepSteps}/10 Rep, +${enc.rewardSkillSteps}/10 Skill</span>
            <span class="heretic-stake is-fail">Botch: −${enc.failCrownsFine} Cr, −${enc.failRepSteps}/10 Rep (Envoy Stays!)</span>
          </div>
          <div class="heretic-modal-actions">
            <button type="button" class="hud-btn hud-btn-tithe chronicle-heretic-pay" ${snapshot.crowns < enc.titheCrowns ? 'disabled' : ''}>
              Pay ${enc.titheCrowns} Cr Tithe (0 Rep Loss)
            </button>
            <button type="button" class="hud-btn hud-btn-defy chronicle-heretic-defy">
              Defy Orthodoxy (−${enc.defyRepSteps}/10 Rep)
            </button>
          </div>
        </div>
      `
      : `
        <div class="heretic-status-strip">
          <span><strong>Next Visit:</strong> in ≤ ${remainingForVisit} patient${remainingForVisit === 1 ? '' : 's'} served (random every ${HERETIC_MIN_VISIT_INTERVAL}–${HERETIC_MAX_VISIT_INTERVAL})</span>
          <span><strong>Visits:</strong> ${snapshot.hereticVisitsCount} · <strong>Trials Won:</strong> ${snapshot.hereticTrialsWon}</span>
        </div>
      `;

    const tierCardsHtml = HERETIC_DEMAND_TIERS.map((tier) => {
      const isCurrent = tier.rankIndex === snapshot.tavernRank.rankIndex;
      const complexityLabel =
        tier.minRecipeWeight <= 0
          ? 'Any Remedy'
          : tier.minRecipeWeight <= 2
            ? 'Tier-1 Spell'
            : tier.minRecipeWeight <= 3
              ? 'Tier-2 Spell'
              : tier.minRecipeWeight <= 5
                ? 'Multi-Tier Spell'
                : 'Master / Sovereign';
      return `
        <div class="heretic-tier-card ${isCurrent ? 'is-current' : ''}">
          <div class="heretic-tier-top">
            <strong>${escapeHtml(tier.tierLabel)}</strong>
            ${isCurrent ? '<span class="boon-state-badge is-current">CURRENT TIER</span>' : `<span class="boon-state-badge">R${tier.rankIndex}</span>`}
          </div>
          <div class="heretic-tier-stats">
            <span>Tithe: <strong>${tier.titheCrowns} Cr</strong></span>
            <span>Dish: <strong>${complexityLabel}</strong></span>
            <span>Win: <strong>+${tier.rewardCrowns} Cr / +${tier.rewardRepSteps} Rep</strong></span>
            <span>Fail: <strong>−${tier.failCrownsFine} Cr / −${tier.failRepSteps} Rep</strong></span>
          </div>
        </div>
      `;
    }).join('');

    this.chronicleHereticBox.innerHTML = `
      <p class="heretic-lore-text">${escapeHtml(HERETIC_FACTION_LORE)}</p>
      ${activeBannerHtml}
      <div class="boons-subhead" style="margin-top:4px">Scalable Reputation Demand Ladder (Higher Standing = Higher Stakes)</div>
      <div class="heretic-tier-grid">${tierCardsHtml}</div>
    `;

    const modalPayBtn = this.chronicleHereticBox.querySelector('.chronicle-heretic-pay') as HTMLButtonElement | null;
    if (modalPayBtn) {
      modalPayBtn.addEventListener('click', () => {
        this.callbacks.onPayHereticTithe();
      });
    }
    const modalDefyBtn = this.chronicleHereticBox.querySelector('.chronicle-heretic-defy') as HTMLButtonElement | null;
    if (modalDefyBtn) {
      modalDefyBtn.addEventListener('click', () => {
        this.callbacks.onDefyHeretic();
      });
    }

    // Render combined Heretic Encounters + Malpractice Incidents + Cures Ledger
    const hereticLogHtml = snapshot.hereticHistory
      .map((entry) => {
        const isNegative = entry.outcome === 'trial_failed' || entry.outcome === 'defied';
        const isNeutral = entry.outcome === 'tithe_paid';
        const badgeText =
          entry.outcome === 'trial_passed'
            ? '✦ TRIAL PASSED'
            : entry.outcome === 'convert_healed'
              ? '✦ CONVERT HEALED'
              : entry.outcome === 'tithe_paid'
                ? '⚖ TITHE PAID'
                : entry.outcome === 'defied'
                  ? '⚡ DEFIED'
                  : '✗ BACKLASH';
        const entryClass = isNegative ? 'is-incident' : isNeutral ? 'is-heretic-tithe' : '';
        const pillClass = isNegative
          ? 'chronicle-incident-pill'
          : isNeutral
            ? 'chronicle-tithe-pill'
            : 'chronicle-cured-pill';
        return `
          <div class="chronicle-log-entry ${entryClass}">
            <div class="chronicle-log-top">
              <div>
                <strong>${escapeHtml(entry.envoyName)}</strong>
                <span class="chronicle-patron-role">(${escapeHtml(HERETIC_FACTION_NAME)} · ${escapeHtml(entry.tierLabel)})</span>
              </div>
              <span class="${pillClass}">${badgeText}</span>
            </div>
            <div class="chronicle-log-meta ${isNegative ? 'is-incident-meta' : ''}">
              ${escapeHtml(entry.summary)}
            </div>
          </div>
        `;
      })
      .join('');

    const incidentHtml = snapshot.consequenceHistory
      .map(
        (inc) => `
        <div class="chronicle-log-entry is-incident">
          <div class="chronicle-log-top">
            <div>
              <strong>${escapeHtml(inc.patronName)}</strong>
              <span class="chronicle-patron-role">(${escapeHtml(inc.ailmentName)})</span>
            </div>
            <span class="chronicle-incident-pill">✗ ${inc.kind === 'under_infused' ? 'UNDER-INFUSED' : 'MALPRACTICE'}</span>
          </div>
          <div class="chronicle-log-meta is-incident-meta">
            ${escapeHtml(inc.summary)}
          </div>
        </div>
      `,
      )
      .join('');

    const cureHtml = snapshot.cureHistory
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

    if (!hereticLogHtml && !incidentHtml && !cureHtml) {
      this.chronicleLogList.innerHTML = `
        <div class="chronicle-empty">
          No remedies delivered yet. Match the patient's ingredients and spell tiers, brew the remedy, and say "Hands!" to send Palmo!
        </div>
      `;
    } else {
      this.chronicleLogList.innerHTML = hereticLogHtml + incidentHtml + cureHtml;
    }
    }

    // Sync Grimoire Rare Unlocks & 18-Recipe Compendium only when unlocked/discovered state changes
    const guideKey = `${snapshot.unlockedRare.join(',')}|${snapshot.discoveredRecipes.join(',')}`;
    if (guideKey !== this.lastGuideKey) {
      this.lastGuideKey = guideKey;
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
        const tags = getRecipeSpellRequirementTags(recipe);
        const tierLine =
          tags.length > 0
            ? `<div class="recipe-tiers">${tags
                .map((t) => `<span class="recipe-tier-badge">${escapeHtml(t)}</span>`)
                .join('')}</div>`
            : recipe.preferredSpell
              ? `<div class="recipe-tiers"><span class="recipe-tier-badge is-optional">Bonus: ${escapeHtml(recipe.preferredSpell)}</span></div>`
              : '';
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
          <p class="recipe-req">${escapeHtml(reqNames)}</p>
          ${tierLine}
          ${cureLine}
        </div>
      `;
      }).join('');
    }

    document.body.dataset.baseIngredients = String(BASE_INGREDIENTS.length);
  }

  dispose(): void {
    if (this.statusFlashTimer !== null) {
      window.clearTimeout(this.statusFlashTimer);
      this.statusFlashTimer = null;
    }
    this.chronicleModal.remove();
    this.victoryModal.remove();
    this.guideModal.remove();
    this.root.remove();
  }
}
