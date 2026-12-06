import * as THREE from 'three';
import {
  TAVERN_PATRONS,
  type AilmentEffectKind,
  type HereticEncounterState,
  type PatronProfile,
} from '../game/cookingEngine';

export interface ActivePatientAilment {
  shortLabel: string;
  colorHex: string;
  effect: AilmentEffectKind;
}

export interface PatronDeliverySpot {
  /** World XZ position right next to the seated patron's dining table where Palmo hovers to serve */
  standPos: THREE.Vector3;
  /** World point on the dining table (or patron's eyes) Palmo faces while placing the dish */
  tableLookPos: THREE.Vector3;
  /** World point directly on top of the wooden dining table where the 3D plated dish lands */
  platePos: THREE.Vector3;
}

interface DiningSeat {
  seatPos: THREE.Vector3;
  tableCenter: THREE.Vector3;
  platePos: THREE.Vector3;
  standPos: THREE.Vector3;
  arrivalStartPos: THREE.Vector3;
  phase: number;
}

interface PlacedTableDish {
  mesh: THREE.Group;
  patronName: string;
  age: number;
  maxAge: number;
  baseY: number;
}

interface CustomerActor {
  profile: PatronProfile;
  seatIndex: number; // -1 when not currently seated in the tavern
  root: THREE.Group;
  upperBodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  beaconGroup: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  ailmentFxGroup: THREE.Group;
  ailmentOrbs: THREE.Mesh[];
  ailmentOrbMat: THREE.MeshStandardMaterial;
  ailmentHalo: THREE.Mesh;
  ailmentHaloMat: THREE.MeshBasicMaterial;
  badgeMesh: THREE.Mesh;
  badgeTex: THREE.CanvasTexture;
  badgeCtx: CanvasRenderingContext2D;
  badgeCanvas: HTMLCanvasElement;
  lastBadgeState: string;
  celebrateTimer: number;
  celebrateWasCure: boolean;
  wrongDishTimer: number;
  wrongDishLabel: string;
  arrivalTimer: number;
  arrivalBannerTimer: number;
}

/**
 * Medieval Fantasy Tavern Patrons SEATED across 6 wooden stools around two oak dining tables,
 * dynamically rotating from a roster of 10 unique Astroneer-styled fantasy characters!
 *
 * Features:
 *  - Right Round Oak Feast Table (3 active seats) & Left Square Cloth-Draped Table (3 active seats).
 *  - Dynamic random walk-in arrivals via syncSeatedPatrons() with smooth walking/hopping animation.
 *  - 3D whimsical ailment FX & symptoms for the active patient, joyful cure celebration,
 *    and crimson agitated malpractice feedback via triggerWrongDish()!
 */
export class CustomerNPCManager {
  readonly group = new THREE.Group();

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly seats: DiningSeat[] = [];
  private readonly actorsByName = new Map<string, CustomerActor>();
  private readonly actors: CustomerActor[] = [];
  private readonly tableCandleFlames: THREE.Mesh[] = [];
  private readonly placedDishes: PlacedTableDish[] = [];
  private activePatronName = TAVERN_PATRONS[0].name;
  private activeAilment: ActivePatientAilment = {
    shortLabel: 'FLOAT-HICCUPS',
    colorHex: '#a78bfa',
    effect: 'bubbles',
  };
  private seatedKey = '';
  private initializedSeating = false;

  // 3D Visiting Ashen Orthodoxy Heretic Envoy actor (stands in central tavern aisle when visiting)
  private hereticRoot!: THREE.Group;
  private hereticBodyGroup!: THREE.Group;
  private hereticHaloMesh!: THREE.Mesh;
  private hereticCenserGroup!: THREE.Group;
  private hereticRobeMat!: THREE.MeshStandardMaterial;
  private hereticTrimMat!: THREE.MeshStandardMaterial;
  private hereticGlowMat!: THREE.MeshStandardMaterial;
  private hereticBadgeMesh!: THREE.Mesh;
  private hereticBadgeCanvas!: HTMLCanvasElement;
  private hereticBadgeCtx!: CanvasRenderingContext2D;
  private hereticBadgeTex!: THREE.CanvasTexture;
  private activeHereticId = '';
  private activeHereticName = '';
  private hereticArrivalTimer = 0;
  private readonly hereticStandPos = new THREE.Vector3(0.0, 0.024, -3.38);
  private readonly hereticStartPos = new THREE.Vector3(0.0, 0.024, -5.35);

  constructor() {
    this.group.name = 'MedievalTavernPatrons';

    const oakWoodMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x87524c,
        roughness: 0.74,
        metalness: 0.05,
        flatShading: true,
      }),
    );
    const darkOakMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x5c3642,
        roughness: 0.8,
        metalness: 0.05,
        flatShading: true,
      }),
    );
    const cobaltClothMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x4361dc,
        roughness: 0.72,
        metalness: 0.04,
        flatShading: true,
        side: THREE.DoubleSide,
      }),
    );
    const goldTrimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf7c948,
        emissive: 0xd97706,
        emissiveIntensity: 0.2,
        roughness: 0.34,
        metalness: 0.55,
        flatShading: true,
      }),
    );
    const terracottaMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd96b52,
        roughness: 0.62,
        metalness: 0.05,
        flatShading: true,
      }),
    );
    const breadMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe3a857,
        roughness: 0.82,
        metalness: 0.02,
        flatShading: true,
      }),
    );
    const waxMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d6,
        roughness: 0.55,
        flatShading: true,
      }),
    );
    const flameMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffeb85,
        emissive: 0xff9f1c,
        emissiveIntensity: 2.2,
        roughness: 0.16,
        flatShading: true,
      }),
    );
    const leatherMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x4b2f3c,
        roughness: 0.76,
        metalness: 0.08,
        flatShading: true,
      }),
    );
    const eyeMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x1a1426,
      }),
    );

    // 1. Right Medieval Round Oak Feast Table
    const rightTablePos = new THREE.Vector3(2.62, 0.024, -1.92);
    this.buildRoundFeastTable(rightTablePos, {
      oakWoodMat,
      darkOakMat,
      goldTrimMat,
      terracottaMat,
      breadMat,
      waxMat,
      flameMat,
    });

    // 2. Left Square Cloth-Draped Tavern Table
    const leftTablePos = new THREE.Vector3(-2.55, 0.024, -2.18);
    this.buildSquareClothTable(leftTablePos, {
      oakWoodMat,
      darkOakMat,
      cobaltClothMat,
      goldTrimMat,
      terracottaMat,
      waxMat,
      flameMat,
    });

    // 3. Six Active Wooden-Stool Dining Seats (3 at Right Table, 3 at Left Table)
    this.seats.push(
      {
        seatPos: new THREE.Vector3(2.55, 0.024, -2.72),
        tableCenter: rightTablePos.clone(),
        platePos: new THREE.Vector3(2.58, 0.808, -2.28),
        standPos: new THREE.Vector3(1.86, 0, -2.42),
        arrivalStartPos: new THREE.Vector3(2.9, 0.024, -4.65),
        phase: 0.0,
      },
      {
        seatPos: new THREE.Vector3(3.38, 0.024, -1.78),
        tableCenter: rightTablePos.clone(),
        platePos: new THREE.Vector3(2.96, 0.808, -1.86),
        standPos: new THREE.Vector3(2.42, 0, -1.06),
        arrivalStartPos: new THREE.Vector3(3.95, 0.024, -4.2),
        phase: 1.4,
      },
      {
        seatPos: new THREE.Vector3(2.14, 0.024, -1.28),
        tableCenter: rightTablePos.clone(),
        platePos: new THREE.Vector3(2.38, 0.808, -1.56),
        standPos: new THREE.Vector3(1.66, 0, -1.16),
        arrivalStartPos: new THREE.Vector3(1.65, 0.024, -4.55),
        phase: 2.3,
      },
      {
        seatPos: new THREE.Vector3(-3.26, 0.024, -2.02),
        tableCenter: leftTablePos.clone(),
        platePos: new THREE.Vector3(-2.86, 0.808, -2.1),
        standPos: new THREE.Vector3(-2.18, 0, -1.32),
        arrivalStartPos: new THREE.Vector3(-3.85, 0.024, -4.3),
        phase: 3.1,
      },
      {
        seatPos: new THREE.Vector3(-2.42, 0.024, -2.92),
        tableCenter: leftTablePos.clone(),
        platePos: new THREE.Vector3(-2.48, 0.808, -2.48),
        standPos: new THREE.Vector3(-1.78, 0, -2.56),
        arrivalStartPos: new THREE.Vector3(-2.65, 0.024, -4.65),
        phase: 4.5,
      },
      {
        seatPos: new THREE.Vector3(-1.92, 0.024, -1.78),
        tableCenter: leftTablePos.clone(),
        platePos: new THREE.Vector3(-2.22, 0.808, -1.96),
        standPos: new THREE.Vector3(-1.42, 0, -1.46),
        arrivalStartPos: new THREE.Vector3(-1.55, 0.024, -4.5),
        phase: 5.4,
      },
    );

    for (const seat of this.seats) {
      this.buildWoodenStool(seat.seatPos, oakWoodMat, darkOakMat);
    }

    // 4. Pre-build all 10 unique Medieval Fantasy Tavern Patrons from TAVERN_PATRONS
    for (const profile of TAVERN_PATRONS) {
      const actor = this.buildSeatedPatron(profile, {
        leatherMat,
        eyeMat,
        goldTrimMat,
      });
      actor.root.visible = false;
      this.actors.push(actor);
      this.actorsByName.set(profile.name, actor);
      this.group.add(actor.root);
    }

    // Default initial seating of first 6 patrons (immediately overwritten by syncSeatedPatrons)
    this.syncSeatedPatrons(TAVERN_PATRONS.slice(0, 6).map((p) => p.name));
    this.setActivePatron(this.activePatronName);

    // 5. Build visiting Ashen Orthodoxy Heretic Envoy rig (hidden until a visit begins)
    this.buildHereticEnvoyRig(goldTrimMat);
  }

  private buildHereticEnvoyRig(goldTrimMat: THREE.MeshStandardMaterial): void {
    this.hereticRoot = new THREE.Group();
    this.hereticRoot.name = 'AshenOrthodoxyEnvoy';
    this.hereticRoot.position.copy(this.hereticStandPos);
    this.hereticRoot.visible = false;

    this.hereticRobeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b1224,
        roughness: 0.72,
        metalness: 0.08,
        flatShading: true,
      }),
    );
    this.hereticTrimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0x991b1b,
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.4,
        flatShading: true,
      }),
    );
    this.hereticGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xf43f5e,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        flatShading: true,
      }),
    );

    this.hereticBodyGroup = new THREE.Group();
    this.hereticRoot.add(this.hereticBodyGroup);

    // Tall sweeping inquisitor robe
    const robe = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.32, 1.18, 8)),
      this.hereticRobeMat,
    );
    robe.position.y = 0.6;
    robe.castShadow = true;
    this.hereticBodyGroup.add(robe);

    // Crimson ceremonial stole & shoulder mantle
    const mantle = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.24, 0.32, 0.22, 8)),
      this.hereticTrimMat,
    );
    mantle.position.y = 1.04;
    this.hereticBodyGroup.add(mantle);

    // Hooded head + shadowed glowing inquisitor eyes
    const hood = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.21, 0.38, 7)),
      this.hereticRobeMat,
    );
    hood.position.set(0, 1.38, -0.02);
    this.hereticBodyGroup.add(hood);

    const faceShadow = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.13, 8, 8)),
      this.track(new THREE.MeshBasicMaterial({ color: 0x140814 })),
    );
    faceShadow.position.set(0, 1.29, 0.04);
    this.hereticBodyGroup.add(faceShadow);

    const eyeGeo = this.track(new THREE.SphereGeometry(0.022, 6, 6));
    const leftEye = new THREE.Mesh(eyeGeo, this.hereticGlowMat);
    leftEye.position.set(-0.045, 1.3, 0.145);
    const rightEye = new THREE.Mesh(eyeGeo, this.hereticGlowMat);
    rightEye.position.set(0.045, 1.3, 0.145);
    this.hereticBodyGroup.add(leftEye, rightEye);

    // Ceremonial Ashen Staff & orbiting ember censer
    const staff = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.018, 0.022, 1.55, 6)),
      goldTrimMat,
    );
    staff.position.set(0.32, 0.82, 0.14);
    this.hereticBodyGroup.add(staff);

    this.hereticCenserGroup = new THREE.Group();
    this.hereticCenserGroup.position.set(0.32, 1.58, 0.14);
    const censerOrb = new THREE.Mesh(
      this.track(new THREE.OctahedronGeometry(0.085, 0)),
      this.hereticGlowMat,
    );
    this.hereticCenserGroup.add(censerOrb);
    this.hereticBodyGroup.add(this.hereticCenserGroup);

    // Ground/overhead glowing heretic halo ring
    this.hereticHaloMesh = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.36, 0.022, 6, 20)),
      this.hereticGlowMat,
    );
    this.hereticHaloMesh.rotation.x = Math.PI * 0.5;
    this.hereticHaloMesh.position.y = 1.66;
    this.hereticBodyGroup.add(this.hereticHaloMesh);

    // Overhead Envoy Badge
    this.hereticBadgeCanvas = document.createElement('canvas');
    this.hereticBadgeCanvas.width = 560;
    this.hereticBadgeCanvas.height = 136;
    this.hereticBadgeCtx = this.hereticBadgeCanvas.getContext('2d')!;
    this.hereticBadgeTex = this.track(new THREE.CanvasTexture(this.hereticBadgeCanvas));
    this.hereticBadgeTex.colorSpace = THREE.SRGBColorSpace;
    this.hereticBadgeMesh = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(1.18, 0.29)),
      this.track(
        new THREE.MeshBasicMaterial({
          map: this.hereticBadgeTex,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    this.hereticBadgeMesh.position.set(0, 2.02, 0);
    this.hereticRoot.add(this.hereticBadgeMesh);

    this.group.add(this.hereticRoot);
  }

  private redrawHereticBadge(encounter: HereticEncounterState): void {
    const ctx = this.hereticBadgeCtx;
    const W = this.hereticBadgeCanvas.width;
    const H = this.hereticBadgeCanvas.height;
    const isHostile = encounter.disposition === 'hostile_ultimatum';

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = isHostile ? 'rgba(56, 12, 24, 0.94)' : 'rgba(54, 34, 14, 0.94)';
    ctx.strokeStyle = isHostile ? '#f43f5e' : '#f59e0b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(6, 6, W - 12, H - 12, 24);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5f5';
    ctx.font = 'bold 34px "Cinzel", Georgia, serif';
    ctx.fillText(
      `${isHostile ? '⚠' : '✦'} ${encounter.envoy.name.toUpperCase()}`,
      W * 0.5,
      46,
    );

    ctx.fillStyle = isHostile ? '#fda4af' : '#fde68a';
    ctx.font = 'bold 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const sub = isHostile
      ? `ASHEN ORTHODOXY · ${encounter.tier.tierLabel.toUpperCase()}`
      : `SECRET ZEALOT PLEA · ${encounter.tier.tierLabel.toUpperCase()}`;
    ctx.fillText(sub, W * 0.5, 96);
    this.hereticBadgeTex.needsUpdate = true;
  }

  syncHereticEnvoy(encounter: HereticEncounterState | null): void {
    if (!this.hereticRoot) return;
    if (!encounter) {
      this.hereticRoot.visible = false;
      this.activeHereticId = '';
      this.activeHereticName = '';
      return;
    }

    const key = `${encounter.id}|${encounter.disposition}|${encounter.attemptsFailed}`;
    if (key !== this.activeHereticId) {
      const isNewVisit = !this.activeHereticId.startsWith(`${encounter.id}|`);
      this.activeHereticId = key;
      this.activeHereticName = encounter.envoy.name;
      this.hereticRobeMat.color.setHex(encounter.envoy.robeColor);
      const isHostile = encounter.disposition === 'hostile_ultimatum';
      this.hereticTrimMat.color.setHex(isHostile ? encounter.envoy.trimColor : 0xf59e0b);
      this.hereticGlowMat.color.setHex(isHostile ? encounter.envoy.accentColor : 0xfbbf24);
      this.hereticGlowMat.emissive.setHex(isHostile ? 0xf43f5e : 0xf59e0b);
      this.redrawHereticBadge(encounter);
      if (isNewVisit) {
        this.hereticArrivalTimer = 1.25;
        this.hereticRoot.position.copy(this.hereticStartPos);
      }
    }
    this.hereticRoot.visible = true;
  }

  getHereticDeliverySpot(): PatronDeliverySpot {
    return {
      standPos: new THREE.Vector3(0.0, 0, -2.52),
      tableLookPos: new THREE.Vector3(0.0, 1.05, -3.32),
      platePos: new THREE.Vector3(0.0, 1.02, -2.92),
    };
  }

  private track<T extends { dispose: () => void }>(res: T): T {
    this.disposables.push(res);
    return res;
  }

  private buildWoodenStool(
    pos: THREE.Vector3,
    seatMat: THREE.MeshStandardMaterial,
    legMat: THREE.MeshStandardMaterial,
  ): void {
    const stool = new THREE.Group();
    stool.position.copy(pos);

    const seat = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.185, 0.175, 0.048, 8)),
      seatMat,
    );
    seat.position.y = 0.456;
    seat.castShadow = true;
    seat.receiveShadow = true;
    stool.add(seat);

    const legGeo = this.track(new THREE.CylinderGeometry(0.026, 0.022, 0.46, 5));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.3;
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(Math.cos(a) * 0.125, 0.225, Math.sin(a) * 0.125);
      leg.rotation.z = -Math.cos(a) * 0.14;
      leg.rotation.x = Math.sin(a) * 0.14;
      stool.add(leg);
    }

    const rung = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.12, 0.012, 5, 8)),
      legMat,
    );
    rung.rotation.x = Math.PI / 2;
    rung.position.y = 0.16;
    stool.add(rung);

    this.group.add(stool);
  }

  private buildRoundFeastTable(
    pos: THREE.Vector3,
    mats: {
      oakWoodMat: THREE.MeshStandardMaterial;
      darkOakMat: THREE.MeshStandardMaterial;
      goldTrimMat: THREE.MeshStandardMaterial;
      terracottaMat: THREE.MeshStandardMaterial;
      breadMat: THREE.MeshStandardMaterial;
      waxMat: THREE.MeshStandardMaterial;
      flameMat: THREE.MeshStandardMaterial;
    },
  ): void {
    const table = new THREE.Group();
    table.position.copy(pos);

    const footGeo = this.track(new THREE.BoxGeometry(0.76, 0.08, 0.12));
    const footA = new THREE.Mesh(footGeo, mats.darkOakMat);
    footA.position.y = 0.04;
    const footB = new THREE.Mesh(footGeo, mats.darkOakMat);
    footB.position.y = 0.04;
    footB.rotation.y = Math.PI / 2;
    table.add(footA, footB);

    const pedestal = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.11, 0.14, 0.68, 7)),
      mats.darkOakMat,
    );
    pedestal.position.y = 0.4;
    pedestal.castShadow = true;
    table.add(pedestal);

    const tabletop = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.62, 0.6, 0.064, 12)),
      mats.oakWoodMat,
    );
    tabletop.position.y = 0.748;
    tabletop.castShadow = true;
    tabletop.receiveShadow = true;
    table.add(tabletop);

    const rim = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.612, 0.012, 5, 12)),
      mats.goldTrimMat,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.752;
    table.add(rim);

    const pitcher = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.05, 0.078, 0.21, 8)),
      mats.terracottaMat,
    );
    pitcher.position.set(-0.08, 0.885, -0.04);
    table.add(pitcher);

    const breadBoard = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.22, 0.016, 0.15)),
      mats.darkOakMat,
    );
    breadBoard.position.set(-0.2, 0.788, 0.08);
    breadBoard.rotation.y = 0.25;
    table.add(breadBoard);

    const breadLoaf = new THREE.Mesh(
      this.track(new THREE.IcosahedronGeometry(0.072, 0)),
      mats.breadMat,
    );
    breadLoaf.scale.set(1.2, 0.72, 0.88);
    breadLoaf.position.set(-0.2, 0.822, 0.08);
    table.add(breadLoaf);

    const mugGeo = this.track(new THREE.CylinderGeometry(0.036, 0.042, 0.1, 7));
    const mugA = new THREE.Mesh(mugGeo, mats.darkOakMat);
    mugA.position.set(0.14, 0.83, 0.24);
    const goblet = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.036, 0.022, 0.11, 7)),
      mats.goldTrimMat,
    );
    goblet.position.set(0.12, 0.835, -0.14);
    table.add(mugA, goblet);

    const candleDish = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.056, 0.046, 0.016, 7)),
      mats.goldTrimMat,
    );
    candleDish.position.set(0.05, 0.788, 0.04);
    const candle = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.028, 0.032, 0.13, 7)),
      mats.waxMat,
    );
    candle.position.set(0.05, 0.858, 0.04);
    const flame = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.02, 0.068, 5)),
      mats.flameMat,
    );
    flame.position.set(0.05, 0.955, 0.04);
    table.add(candleDish, candle, flame);
    this.tableCandleFlames.push(flame);

    this.group.add(table);
  }

  private buildSquareClothTable(
    pos: THREE.Vector3,
    mats: {
      oakWoodMat: THREE.MeshStandardMaterial;
      darkOakMat: THREE.MeshStandardMaterial;
      cobaltClothMat: THREE.MeshStandardMaterial;
      goldTrimMat: THREE.MeshStandardMaterial;
      terracottaMat: THREE.MeshStandardMaterial;
      waxMat: THREE.MeshStandardMaterial;
      flameMat: THREE.MeshStandardMaterial;
    },
  ): void {
    const table = new THREE.Group();
    table.position.copy(pos);

    const legGeo = this.track(new THREE.BoxGeometry(0.08, 0.74, 0.08));
    for (const [lx, lz] of [
      [-0.38, -0.38],
      [0.38, -0.38],
      [-0.38, 0.38],
      [0.38, 0.38],
    ] as const) {
      const leg = new THREE.Mesh(legGeo, mats.darkOakMat);
      leg.position.set(lx, 0.37, lz);
      leg.castShadow = true;
      table.add(leg);
    }

    const top = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.96, 0.064, 0.96)),
      mats.oakWoodMat,
    );
    top.position.y = 0.748;
    top.castShadow = true;
    top.receiveShadow = true;
    table.add(top);

    const clothTop = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.76, 0.012, 0.76)),
      mats.cobaltClothMat,
    );
    clothTop.position.y = 0.782;
    clothTop.rotation.y = Math.PI / 4;
    table.add(clothTop);

    const drapeGeo = this.track(new THREE.ConeGeometry(0.24, 0.34, 4));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const drape = new THREE.Mesh(drapeGeo, mats.cobaltClothMat);
      drape.rotation.x = Math.PI;
      drape.scale.set(1.0, 1.0, 0.18);
      drape.position.set(Math.sin(a) * 0.49, 0.62, Math.cos(a) * 0.49);
      drape.rotation.y = a;
      table.add(drape);
    }

    const clothBorder = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.32, 0.36, 4)),
      mats.goldTrimMat,
    );
    clothBorder.rotation.x = -Math.PI / 2;
    clothBorder.position.y = 0.79;
    table.add(clothBorder);

    const carafe = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.044, 0.072, 0.19, 8)),
      mats.terracottaMat,
    );
    carafe.position.set(0.14, 0.88, 0.02);
    table.add(carafe);

    const tankard = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.036, 0.042, 0.095, 7)),
      mats.darkOakMat,
    );
    tankard.position.set(-0.08, 0.832, 0.22);
    table.add(tankard);

    const candle = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.026, 0.03, 0.125, 7)),
      mats.waxMat,
    );
    candle.position.set(0.02, 0.848, -0.02);
    const flame = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.02, 0.066, 5)),
      mats.flameMat,
    );
    flame.position.set(0.02, 0.945, -0.02);
    table.add(candle, flame);
    this.tableCandleFlames.push(flame);

    this.group.add(table);
  }

  private buildSeatedPatron(
    profile: PatronProfile,
    shared: {
      leatherMat: THREE.MeshStandardMaterial;
      eyeMat: THREE.MeshBasicMaterial;
      goldTrimMat: THREE.MeshStandardMaterial;
    },
  ): CustomerActor {
    const root = new THREE.Group();
    root.name = `SeatedPatron: ${profile.name}`;

    const tunicMat = this.track(
      new THREE.MeshStandardMaterial({
        color: profile.tunicColor,
        roughness: 0.62,
        metalness: 0.08,
        flatShading: true,
      }),
    );
    const cloakMat = this.track(
      new THREE.MeshStandardMaterial({
        color: profile.cloakColor,
        roughness: 0.68,
        metalness: 0.06,
        flatShading: true,
      }),
    );
    const accentMat = this.track(
      new THREE.MeshStandardMaterial({
        color: profile.accentColor,
        roughness: 0.36,
        metalness: 0.38,
        flatShading: true,
      }),
    );
    const skinMat = this.track(
      new THREE.MeshStandardMaterial({
        color: profile.skinColor,
        roughness: 0.66,
        metalness: 0.02,
        flatShading: true,
      }),
    );
    const hairMat = this.track(
      new THREE.MeshStandardMaterial({
        color: profile.hairColor,
        roughness: 0.78,
        metalness: 0.04,
        flatShading: true,
      }),
    );

    // --- SEATED LOWER BODY ---
    const hips = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.32, 0.14, 0.24)),
      tunicMat,
    );
    hips.position.set(0, 0.53, 0.02);
    hips.castShadow = true;
    root.add(hips);

    const thighGeo = this.track(new THREE.CylinderGeometry(0.066, 0.058, 0.32, 6));
    const shinGeo = this.track(new THREE.CylinderGeometry(0.056, 0.048, 0.4, 6));
    const bootGeo = this.track(new THREE.BoxGeometry(0.11, 0.09, 0.19));

    for (const side of [-1, 1] as const) {
      const thigh = new THREE.Mesh(thighGeo, shared.leatherMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(side * 0.1, 0.51, 0.18);
      root.add(thigh);

      const shin = new THREE.Mesh(shinGeo, shared.leatherMat);
      shin.position.set(side * 0.1, 0.28, 0.31);
      root.add(shin);

      const boot = new THREE.Mesh(bootGeo, shared.leatherMat);
      boot.position.set(side * 0.1, 0.05, 0.35);
      root.add(boot);
    }

    // --- SEATED UPPER BODY ---
    const upperBodyGroup = new THREE.Group();
    upperBodyGroup.position.set(0, 0.56, 0);
    root.add(upperBodyGroup);

    const torso = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.185, 0.16, 0.48, 7)),
      tunicMat,
    );
    torso.position.y = 0.25;
    torso.castShadow = true;
    upperBodyGroup.add(torso);

    const belt = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.172, 0.172, 0.065, 7)),
      shared.leatherMat,
    );
    belt.position.y = 0.09;
    upperBodyGroup.add(belt);

    const buckle = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.065, 0.058, 0.04)),
      accentMat,
    );
    buckle.position.set(0, 0.09, 0.165);
    upperBodyGroup.add(buckle);

    const mantle = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.16, 0.25, 0.16, 8)),
      cloakMat,
    );
    mantle.position.y = 0.45;
    upperBodyGroup.add(mantle);

    const cape = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.36, 0.44, 0.05)),
      cloakMat,
    );
    cape.position.set(0, 0.22, -0.18);
    cape.rotation.x = 0.18;
    upperBodyGroup.add(cape);

    // --- ARTICULATED ARMS ---
    const upperArmGeo = this.track(new THREE.CylinderGeometry(0.052, 0.046, 0.32, 6));
    const handGeo = this.track(new THREE.IcosahedronGeometry(0.052, 0));

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.22, 0.44, 0.02);
    const leftArm = new THREE.Mesh(upperArmGeo, tunicMat);
    leftArm.position.y = -0.15;
    leftArmPivot.add(leftArm);
    const leftHand = new THREE.Mesh(handGeo, skinMat);
    leftHand.position.y = -0.32;
    leftArmPivot.add(leftHand);
    upperBodyGroup.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.22, 0.44, 0.02);
    const rightArm = new THREE.Mesh(upperArmGeo, tunicMat);
    rightArm.position.y = -0.15;
    rightArmPivot.add(rightArm);
    const rightHand = new THREE.Mesh(handGeo, skinMat);
    rightHand.position.y = -0.32;
    rightArmPivot.add(rightHand);
    upperBodyGroup.add(rightArmPivot);

    // --- FANTASY MEDIEVAL HEAD, HAIR & 8 DISTINCT HEADGEAR STYLES ---
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.66, 0.02);

    const head = new THREE.Mesh(
      this.track(new THREE.IcosahedronGeometry(0.155, 1)),
      skinMat,
    );
    head.castShadow = true;
    headGroup.add(head);

    const eyeGeo = this.track(new THREE.SphereGeometry(0.02, 6, 6));
    for (const side of [-1, 1] as const) {
      const eye = new THREE.Mesh(eyeGeo, shared.eyeMat);
      eye.position.set(side * 0.055, 0.015, 0.142);
      headGroup.add(eye);
    }

    const hairCap = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.166, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat,
    );
    hairCap.position.y = 0.02;
    hairCap.rotation.x = -0.18;
    headGroup.add(hairCap);

    if (profile.headgear === 'circlet') {
      const circlet = new THREE.Mesh(
        this.track(new THREE.TorusGeometry(0.156, 0.014, 5, 10)),
        shared.goldTrimMat,
      );
      circlet.rotation.x = Math.PI / 2;
      circlet.position.y = 0.065;
      headGroup.add(circlet);

      const bun = new THREE.Mesh(
        this.track(new THREE.IcosahedronGeometry(0.075, 0)),
        hairMat,
      );
      bun.position.set(0, 0.04, -0.16);
      headGroup.add(bun);
    } else if (profile.headgear === 'beard') {
      const beard = new THREE.Mesh(
        this.track(new THREE.ConeGeometry(0.115, 0.19, 6)),
        hairMat,
      );
      beard.rotation.x = Math.PI;
      beard.position.set(0, -0.12, 0.09);
      headGroup.add(beard);
    } else if (profile.headgear === 'hood') {
      const hood = new THREE.Mesh(
        this.track(new THREE.ConeGeometry(0.21, 0.34, 7)),
        cloakMat,
      );
      hood.position.set(0, 0.14, -0.04);
      hood.rotation.x = -0.35;
      headGroup.add(hood);
    } else if (profile.headgear === 'beret') {
      const beret = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.18, 0.15, 0.08, 8)),
        cloakMat,
      );
      beret.position.set(0.02, 0.14, -0.01);
      beret.rotation.z = -0.18;
      headGroup.add(beret);

      const feather = new THREE.Mesh(
        this.track(new THREE.ConeGeometry(0.032, 0.22, 4)),
        accentMat,
      );
      feather.position.set(0.14, 0.22, 0.02);
      feather.rotation.z = -0.58;
      headGroup.add(feather);
    } else if (profile.headgear === 'bandana') {
      const band = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.165, 0.165, 0.075, 9)),
        cloakMat,
      );
      band.position.set(0, 0.075, 0);
      headGroup.add(band);

      const knot = new THREE.Mesh(
        this.track(new THREE.ConeGeometry(0.045, 0.16, 4)),
        cloakMat,
      );
      knot.position.set(0.04, 0.05, -0.18);
      knot.rotation.x = -0.8;
      headGroup.add(knot);
    } else if (profile.headgear === 'crown') {
      const crownBase = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.155, 0.142, 0.085, 8)),
        shared.goldTrimMat,
      );
      crownBase.position.y = 0.145;
      headGroup.add(crownBase);

      const gem = new THREE.Mesh(
        this.track(new THREE.OctahedronGeometry(0.036, 0)),
        cloakMat,
      );
      gem.position.set(0, 0.155, 0.15);
      headGroup.add(gem);
    } else if (profile.headgear === 'helm') {
      const dome = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.172, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        cloakMat,
      );
      dome.position.y = 0.04;
      headGroup.add(dome);

      const crest = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.04, 0.12, 0.24)),
        accentMat,
      );
      crest.position.set(0, 0.19, 0);
      headGroup.add(crest);

      const beard = new THREE.Mesh(
        this.track(new THREE.ConeGeometry(0.105, 0.16, 6)),
        hairMat,
      );
      beard.rotation.x = Math.PI;
      beard.position.set(0, -0.11, 0.09);
      headGroup.add(beard);
    } else if (profile.headgear === 'wizard_hat') {
      const brim = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.25, 0.25, 0.025, 10)),
        tunicMat,
      );
      brim.position.y = 0.125;
      headGroup.add(brim);

      const cone = new THREE.Mesh(
        this.track(new THREE.ConeGeometry(0.145, 0.36, 8)),
        tunicMat,
      );
      cone.position.set(0, 0.3, -0.02);
      cone.rotation.x = -0.14;
      headGroup.add(cone);

      const band = new THREE.Mesh(
        this.track(new THREE.TorusGeometry(0.148, 0.016, 5, 10)),
        accentMat,
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.145;
      headGroup.add(band);
    }

    upperBodyGroup.add(headGroup);

    // --- FLOATING ORDER BEACON & MEDIEVAL NAME BANNER ---
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(0, 1.58, 0);

    const beaconMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf7c948,
        emissive: 0xf7c948,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        flatShading: true,
      }),
    );
    const diamond = new THREE.Mesh(
      this.track(new THREE.OctahedronGeometry(0.075, 0)),
      beaconMat,
    );
    diamond.scale.set(0.75, 1.35, 0.75);
    beaconGroup.add(diamond);
    root.add(beaconGroup);

    // --- 3D MAGICAL AILMENT / CURE / MALPRACTICE FX ---
    const ailmentFxGroup = new THREE.Group();
    ailmentFxGroup.position.set(0, 0.72, 0);
    ailmentFxGroup.visible = false;
    ailmentFxGroup.xb = { pointerEvents: 'none' };

    const ailmentOrbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xa78bfa,
        emissive: 0xa78bfa,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.1,
        flatShading: true,
        transparent: true,
        opacity: 0.92,
      }),
    );
    const orbGeo = this.track(new THREE.OctahedronGeometry(0.042, 0));
    const ailmentOrbs: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const orb = new THREE.Mesh(orbGeo, ailmentOrbMat);
      orb.xb = { pointerEvents: 'none' };
      ailmentFxGroup.add(orb);
      ailmentOrbs.push(orb);
    }

    const ailmentHaloMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xa78bfa,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      }),
    );
    const ailmentHalo = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.24, 0.014, 6, 18)),
      ailmentHaloMat,
    );
    ailmentHalo.rotation.x = Math.PI / 2;
    ailmentHalo.position.y = 0.22;
    ailmentHalo.xb = { pointerEvents: 'none' };
    ailmentFxGroup.add(ailmentHalo);
    upperBodyGroup.add(ailmentFxGroup);

    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 560;
    badgeCanvas.height = 148;
    const badgeCtx = badgeCanvas.getContext('2d')!;
    const badgeTex = this.track(new THREE.CanvasTexture(badgeCanvas));
    badgeTex.colorSpace = THREE.SRGBColorSpace;
    const badgeMat = this.track(
      new THREE.MeshBasicMaterial({
        map: badgeTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const badgeMesh = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(0.82, 0.22)),
      badgeMat,
    );
    badgeMesh.position.set(0, 1.85, 0);
    badgeMesh.xb = { pointerEvents: 'none' };
    root.add(badgeMesh);

    const actor: CustomerActor = {
      profile,
      seatIndex: -1,
      root,
      upperBodyGroup,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      beaconGroup,
      beaconMat,
      ailmentFxGroup,
      ailmentOrbs,
      ailmentOrbMat,
      ailmentHalo,
      ailmentHaloMat,
      badgeMesh,
      badgeTex,
      badgeCtx,
      badgeCanvas,
      lastBadgeState: '',
      celebrateTimer: 0,
      celebrateWasCure: false,
      wrongDishTimer: 0,
      wrongDishLabel: '',
      arrivalTimer: 0,
      arrivalBannerTimer: 0,
    };

    this.redrawBadge(actor, false);
    return actor;
  }

  /**
   * Synchronizes the 6 active stools with the currently seated patron names from CookingEngine.
   * Newly arriving random patrons smoothly walk in from the tavern entrance onto their stool!
   */
  syncSeatedPatrons(patronNames: string[]): void {
    const key = patronNames.join('|');
    if (key === this.seatedKey) return;
    this.seatedKey = key;

    const assignedNames = patronNames.slice(0, this.seats.length);
    const assignedSet = new Set(assignedNames);

    // Hide any unseated patrons cleanly
    for (const actor of this.actors) {
      if (!assignedSet.has(actor.profile.name)) {
        actor.seatIndex = -1;
        actor.root.visible = false;
        actor.arrivalTimer = 0;
        actor.arrivalBannerTimer = 0;
      }
    }

    // Seat each patron at their corresponding stool index
    for (let i = 0; i < assignedNames.length; i++) {
      const name = assignedNames[i];
      const actor = this.actorsByName.get(name);
      if (!actor) continue;

      const wasUnseated = actor.seatIndex === -1;
      const seat = this.seats[i];
      actor.seatIndex = i;
      actor.root.visible = true;

      if (wasUnseated && this.initializedSeating) {
        // Trigger smooth walk-in arrival animation from the rear entry!
        actor.arrivalTimer = 1.45;
        actor.arrivalBannerTimer = 3.2;
        actor.root.position.copy(seat.arrivalStartPos);
        actor.root.lookAt(seat.seatPos.x, seat.seatPos.y, seat.seatPos.z);
      } else {
        actor.arrivalTimer = 0;
        actor.root.position.copy(seat.seatPos);
        actor.root.lookAt(seat.tableCenter.x, seat.seatPos.y, seat.tableCenter.z);
      }
      this.redrawBadge(actor, actor.profile.name === this.activePatronName);
    }

    this.initializedSeating = true;
    this.setActivePatron(this.activePatronName);
  }

  private redrawBadge(actor: CustomerActor, isActive: boolean): void {
    const isWrong = actor.wrongDishTimer > 0;
    const isCelebrating = actor.celebrateTimer > 0;
    const isNewArrival = !isActive && !isCelebrating && !isWrong && actor.arrivalBannerTimer > 0;
    const ailmentKey = isActive
      ? `${this.activeAilment.shortLabel}|${this.activeAilment.colorHex}`
      : '';
    const key = `${isActive}|${isCelebrating}|${actor.celebrateWasCure}|${isWrong}|${actor.wrongDishLabel}|${isNewArrival}|${ailmentKey}`;
    if (key === actor.lastBadgeState) return;
    actor.lastBadgeState = key;

    const { badgeCtx: ctx, badgeCanvas: canvas } = actor;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const borderCol = isWrong
      ? '#ef4444'
      : isCelebrating
        ? actor.celebrateWasCure
          ? '#34d399'
          : '#f7c948'
        : isActive
          ? this.activeAilment.colorHex
          : isNewArrival
            ? '#38e8ff'
            : 'rgba(247, 201, 72, 0.45)';
    const bgCol = isWrong
      ? 'rgba(72, 14, 24, 0.96)'
      : isCelebrating
        ? actor.celebrateWasCure
          ? 'rgba(14, 58, 44, 0.95)'
          : 'rgba(44, 34, 62, 0.94)'
        : isActive
          ? 'rgba(34, 18, 56, 0.95)'
          : isNewArrival
            ? 'rgba(16, 46, 68, 0.94)'
            : 'rgba(24, 18, 44, 0.78)';

    ctx.fillStyle = bgCol;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = isActive || isCelebrating || isWrong || isNewArrival ? 7 : 4;
    ctx.beginPath();
    ctx.roundRect(8, 8, W - 16, H - 16, 26);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff9f0';
    ctx.font = 'bold 34px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(actor.profile.name, W * 0.5, 48);

    ctx.fillStyle = isWrong
      ? '#fca5a5'
      : isCelebrating
        ? actor.celebrateWasCure
          ? '#6ee7b7'
          : '#fde047'
        : isActive
          ? this.activeAilment.colorHex
          : isNewArrival
            ? '#7dd3fc'
            : '#f4b59c';
    ctx.font = 'bold 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const sub = isWrong
      ? actor.wrongDishLabel || '✗ WRONG REMEDY! FINE!'
      : isCelebrating
        ? actor.celebrateWasCure
          ? '✦ CURED! THANK YOU! ✦'
          : 'TASTY — STILL AFFLICTED!'
        : isActive
          ? `⚠ ${this.activeAilment.shortLabel}`
          : isNewArrival
            ? '✦ JUST ARRIVED!'
            : actor.profile.title.toUpperCase();
    ctx.fillText(sub, W * 0.5, 100);

    actor.badgeTex.needsUpdate = true;
  }

  setActivePatron(patronName: string, ailment?: ActivePatientAilment): void {
    this.activePatronName = patronName;
    if (ailment) {
      this.activeAilment = { ...ailment };
    }
    const ailmentCol = new THREE.Color(this.activeAilment.colorHex);
    for (const c of this.actors) {
      if (c.seatIndex < 0) continue;
      const isActive = c.profile.name === patronName;
      c.beaconGroup.visible = isActive || c.celebrateTimer > 0 || c.wrongDishTimer > 0;
      c.ailmentFxGroup.visible =
        isActive || (c.celebrateTimer > 0 && c.celebrateWasCure) || c.wrongDishTimer > 0;
      if (isActive && c.wrongDishTimer <= 0) {
        c.ailmentOrbMat.color.copy(ailmentCol);
        c.ailmentOrbMat.emissive.copy(ailmentCol);
        c.ailmentHaloMat.color.copy(ailmentCol);
      }
      this.redrawBadge(c, isActive);
    }
  }

  getDeliverySpotForPatron(patronName?: string): PatronDeliverySpot {
    const targetName = patronName || this.activePatronName;
    if (this.activeHereticName && targetName === this.activeHereticName) {
      return this.getHereticDeliverySpot();
    }
    const actor = this.actorsByName.get(targetName);
    const seatIdx = actor && actor.seatIndex >= 0 ? actor.seatIndex : 0;
    const seat = this.seats[seatIdx] ?? this.seats[0];
    return {
      standPos: seat.standPos.clone(),
      tableLookPos: seat.platePos.clone(),
      platePos: seat.platePos.clone(),
    };
  }

  getDeliveryTargetForPatron(patronName?: string): THREE.Vector3 {
    return this.getDeliverySpotForPatron(patronName).standPos;
  }

  placeServedDishOnTable(patronName: string, dishMesh: THREE.Group): THREE.Vector3 {
    const spot = this.getDeliverySpotForPatron(patronName);

    for (let i = this.placedDishes.length - 1; i >= 0; i--) {
      if (this.placedDishes[i].patronName === patronName) {
        this.group.remove(this.placedDishes[i].mesh);
        this.placedDishes.splice(i, 1);
      }
    }

    dishMesh.position.copy(spot.platePos);
    dishMesh.rotation.set(0, 0, 0);
    dishMesh.scale.setScalar(1.0);
    this.group.add(dishMesh);

    this.placedDishes.push({
      mesh: dishMesh,
      patronName,
      age: 0,
      maxAge: 10.5,
      baseY: spot.platePos.y,
    });

    return spot.platePos.clone();
  }

  triggerCelebrate(patronName?: string, wasCure = true): void {
    const targetName = patronName || this.activePatronName;
    for (const c of this.actors) {
      if (c.seatIndex < 0) continue;
      const isTarget = c.profile.name === targetName;
      if (!isTarget && !wasCure) continue;
      c.wrongDishTimer = 0;
      c.celebrateTimer = isTarget ? 4.0 : 1.8;
      c.celebrateWasCure = wasCure;
      c.beaconGroup.visible = true;
      c.ailmentFxGroup.visible = isTarget && wasCure;
      if (isTarget && wasCure) {
        c.ailmentOrbMat.color.setHex(0x34d399);
        c.ailmentOrbMat.emissive.setHex(0x6ee7b7);
        c.ailmentHaloMat.color.setHex(0x34d399);
      }
      this.redrawBadge(c, c.profile.name === this.activePatronName);
    }
  }

  /**
   * Triggers a vivid crimson 3D malpractice consequence animation on the aggrieved patron
   * when served the wrong meal or under-infused remedy.
   */
  triggerWrongDish(patronName: string, penaltyLabel = '✗ WRONG! FINE & REP LOSS'): void {
    const actor = this.actorsByName.get(patronName);
    if (!actor || actor.seatIndex < 0) return;

    actor.celebrateTimer = 0;
    actor.celebrateWasCure = false;
    actor.wrongDishTimer = 3.8;
    actor.wrongDishLabel = penaltyLabel;
    actor.beaconGroup.visible = true;
    actor.ailmentFxGroup.visible = true;
    actor.ailmentOrbMat.color.setHex(0xef4444);
    actor.ailmentOrbMat.emissive.setHex(0xdc2626);
    actor.ailmentHaloMat.color.setHex(0xef4444);
    this.redrawBadge(actor, actor.profile.name === this.activePatronName);
  }

  update(dt: number, elapsed: number): void {
    for (let i = 0; i < this.tableCandleFlames.length; i++) {
      const f = this.tableCandleFlames[i];
      f.scale.y = 0.88 + Math.sin(elapsed * 13 + i * 2.1) * 0.22;
      f.scale.x = 0.92 + Math.cos(elapsed * 9 + i) * 0.12;
    }

    for (let i = this.placedDishes.length - 1; i >= 0; i--) {
      const pd = this.placedDishes[i];
      pd.age += dt;
      if (pd.age < 0.35) {
        const t = pd.age / 0.35;
        pd.mesh.position.y = pd.baseY + Math.sin(t * Math.PI) * 0.06;
        pd.mesh.scale.setScalar(0.85 + Math.sin(t * Math.PI * 0.5) * 0.15);
      } else if (pd.age > pd.maxAge - 0.6) {
        const fade = Math.max(0, (pd.maxAge - pd.age) / 0.6);
        pd.mesh.scale.setScalar(fade);
      } else {
        pd.mesh.position.y = pd.baseY;
        pd.mesh.scale.setScalar(1.0);
      }

      if (pd.age >= pd.maxAge) {
        this.group.remove(pd.mesh);
        this.placedDishes.splice(i, 1);
      }
    }

    for (const c of this.actors) {
      if (c.seatIndex < 0) continue;
      const seat = this.seats[c.seatIndex];
      const phase = seat.phase;
      const isActive = c.profile.name === this.activePatronName;

      // Animate walk-in arrival from rear edge to stool!
      if (c.arrivalTimer > 0) {
        c.arrivalTimer = Math.max(0, c.arrivalTimer - dt);
        const progress = 1 - c.arrivalTimer / 1.45;
        const ease = 1 - Math.pow(1 - progress, 3);
        c.root.position.lerpVectors(seat.arrivalStartPos, seat.seatPos, ease);
        c.root.position.y = seat.seatPos.y + Math.abs(Math.sin(progress * Math.PI * 4)) * 0.09;
        if (c.arrivalTimer === 0) {
          c.root.position.copy(seat.seatPos);
          c.root.lookAt(seat.tableCenter.x, seat.seatPos.y, seat.tableCenter.z);
        }
      }

      if (c.arrivalBannerTimer > 0) {
        c.arrivalBannerTimer = Math.max(0, c.arrivalBannerTimer - dt);
        if (c.arrivalBannerTimer === 0) {
          this.redrawBadge(c, isActive);
        }
      }

      if (c.wrongDishTimer > 0) {
        c.wrongDishTimer = Math.max(0, c.wrongDishTimer - dt);
        if (c.wrongDishTimer === 0) {
          c.wrongDishLabel = '';
          c.beaconGroup.visible = isActive;
          c.ailmentFxGroup.visible = isActive;
          if (isActive) {
            const col = new THREE.Color(this.activeAilment.colorHex);
            c.ailmentOrbMat.color.copy(col);
            c.ailmentOrbMat.emissive.copy(col);
            c.ailmentHaloMat.color.copy(col);
          }
          this.redrawBadge(c, isActive);
        }
      }

      if (c.celebrateTimer > 0) {
        c.celebrateTimer = Math.max(0, c.celebrateTimer - dt);
        if (c.celebrateTimer === 0) {
          c.celebrateWasCure = false;
          c.beaconGroup.visible = isActive;
          c.ailmentFxGroup.visible = isActive;
          if (isActive) {
            const col = new THREE.Color(this.activeAilment.colorHex);
            c.ailmentOrbMat.color.copy(col);
            c.ailmentOrbMat.emissive.copy(col);
            c.ailmentHaloMat.color.copy(col);
          }
          this.redrawBadge(c, isActive);
        }
      }

      const celebrating = c.celebrateTimer > 0;
      const wrongDish = c.wrongDishTimer > 0;

      c.upperBodyGroup.position.x = 0;
      c.headGroup.rotation.x = 0;

      if (wrongDish) {
        // Agitated head-shake & disgusted recoil when served the wrong meal!
        c.upperBodyGroup.position.y = 0.54 + Math.sin(elapsed * 18) * 0.015;
        c.upperBodyGroup.rotation.x = -0.14;
        c.headGroup.rotation.y = Math.sin(elapsed * 22) * 0.42;
        c.headGroup.rotation.z = Math.cos(elapsed * 16) * 0.14;
      } else if (celebrating) {
        c.upperBodyGroup.position.y =
          0.56 + Math.abs(Math.sin(elapsed * 8.2 + phase)) * 0.068;
        c.upperBodyGroup.rotation.x = -0.06 + Math.sin(elapsed * 7 + phase) * 0.06;
        c.headGroup.rotation.y = Math.sin(elapsed * 2.2 + phase) * 0.24;
        c.headGroup.rotation.z = Math.sin(elapsed * 10 + phase) * 0.12;
      } else if (isActive) {
        const fx = this.activeAilment.effect;
        if (fx === 'bubbles') {
          const hic = Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 4);
          c.upperBodyGroup.position.y = 0.56 + hic * 0.16;
          c.upperBodyGroup.rotation.x = -hic * 0.12;
          c.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.2;
          c.headGroup.rotation.z = Math.sin(elapsed * 3.1) * 0.08;
        } else if (fx === 'frost') {
          c.upperBodyGroup.position.x = Math.sin(elapsed * 42) * 0.018;
          c.upperBodyGroup.position.y = 0.555 + Math.cos(elapsed * 34) * 0.008;
          c.upperBodyGroup.rotation.x = 0.14;
          c.headGroup.rotation.z = Math.sin(elapsed * 38) * 0.07;
          c.headGroup.rotation.y = Math.sin(elapsed * 2.1) * 0.14;
        } else if (fx === 'mist') {
          c.upperBodyGroup.position.y = 0.55 + Math.sin(elapsed * 1.1) * 0.014;
          c.upperBodyGroup.rotation.x = 0.16 + Math.sin(elapsed * 0.9) * 0.06;
          c.headGroup.rotation.x = 0.28 + Math.sin(elapsed * 1.3) * 0.14;
          c.headGroup.rotation.z = Math.sin(elapsed * 0.7) * 0.15;
          c.headGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.12;
        } else if (fx === 'smoke') {
          const cough = Math.pow(Math.max(0, Math.sin(elapsed * 2.6)), 6);
          c.upperBodyGroup.position.y = 0.56 - cough * 0.03;
          c.upperBodyGroup.rotation.x = 0.08 + cough * 0.26;
          c.headGroup.rotation.x = cough * 0.24;
          c.headGroup.rotation.y = Math.sin(elapsed * 1.2) * 0.18;
          c.headGroup.rotation.z = 0;
        } else if (fx === 'stars') {
          c.upperBodyGroup.position.x = Math.cos(elapsed * 2.4) * 0.04;
          c.upperBodyGroup.position.y = 0.56 + Math.sin(elapsed * 2.4) * 0.02;
          c.upperBodyGroup.rotation.x = 0.06 + Math.sin(elapsed * 2.4) * 0.1;
          c.headGroup.rotation.z = Math.cos(elapsed * 2.4) * 0.22;
          c.headGroup.rotation.y = Math.sin(elapsed * 1.9) * 0.34;
        } else {
          c.upperBodyGroup.position.y = 0.535 + Math.sin(elapsed * 1.2) * 0.01;
          c.upperBodyGroup.rotation.x = 0.22;
          c.headGroup.rotation.x = 0.2;
          c.headGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.08;
          c.headGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.14;
        }
      } else {
        c.upperBodyGroup.position.y = 0.56 + Math.sin(elapsed * 2.0 + phase) * 0.012;
        c.upperBodyGroup.rotation.x = 0.08 + Math.sin(elapsed * 1.4 + phase) * 0.03;
        c.headGroup.rotation.y = Math.sin(elapsed * 0.85 + phase) * 0.24;
        c.headGroup.rotation.z = Math.sin(elapsed * 1.3 + phase) * 0.04;
      }

      if (c.ailmentFxGroup.visible) {
        const isHealing = celebrating && c.celebrateWasCure;
        const fx = this.activeAilment.effect;
        c.ailmentHalo.rotation.z = elapsed * (wrongDish ? -6.5 : isHealing ? 4.2 : fx === 'stars' ? 4.8 : 1.8);
        c.ailmentHalo.position.y = isHealing
          ? 0.1 + ((elapsed * 0.65) % 0.45)
          : wrongDish
            ? 0.24 + Math.sin(elapsed * 14) * 0.04
            : fx === 'stars'
              ? 0.26
              : 0.14 + Math.sin(elapsed * 2.8) * 0.04;
        c.ailmentHaloMat.opacity = wrongDish || isHealing ? 0.9 : 0.62;

        for (let i = 0; i < c.ailmentOrbs.length; i++) {
          const orb = c.ailmentOrbs[i];
          const baseAngle = (i / c.ailmentOrbs.length) * Math.PI * 2;
          if (wrongDish) {
            const a = baseAngle - elapsed * 6.5;
            const pulse = 0.24 + Math.sin(elapsed * 12 + i) * 0.06;
            orb.position.set(Math.cos(a) * pulse, 0.14 + Math.sin(elapsed * 10 + i) * 0.08, Math.sin(a) * pulse);
            orb.scale.setScalar(1.15);
          } else if (isHealing) {
            const a = baseAngle + elapsed * 4.5;
            const rise = ((elapsed * 0.55 + i * 0.2) % 1) * 0.55;
            orb.position.set(Math.cos(a) * 0.28, -0.05 + rise, Math.sin(a) * 0.28);
            orb.scale.setScalar(1.0 - rise * 0.65);
          } else if (fx === 'bubbles' || fx === 'smoke') {
            const rise = ((elapsed * 0.48 + i * 0.2) % 1) * 0.52;
            const a = baseAngle + elapsed * 1.6;
            const rad = 0.16 + rise * 0.2;
            orb.position.set(Math.cos(a) * rad, -0.08 + rise, Math.sin(a) * rad);
            orb.scale.setScalar(0.7 + Math.sin(rise * Math.PI) * 0.55);
          } else if (fx === 'frost') {
            const a = baseAngle + elapsed * 2.2;
            orb.position.set(Math.cos(a) * 0.28, 0.02 + Math.sin(elapsed * 5 + i) * 0.05, Math.sin(a) * 0.28);
            orb.rotation.set(elapsed * 2, elapsed * 3, 0);
            orb.scale.set(0.65, 1.35, 0.65);
          } else if (fx === 'stars') {
            const a = baseAngle + elapsed * 4.6;
            orb.position.set(Math.cos(a) * 0.24, 0.28 + Math.sin(a * 2) * 0.025, Math.sin(a) * 0.24);
            orb.rotation.set(elapsed * 4, elapsed * 4, 0);
            orb.scale.setScalar(0.95);
          } else {
            const a = baseAngle + elapsed * 1.1;
            const drift = fx === 'drain' ? -((elapsed * 0.35 + i * 0.2) % 0.42) + 0.28 : Math.sin(elapsed * 1.8 + i) * 0.1;
            orb.position.set(Math.cos(a) * 0.3, drift, Math.sin(a) * 0.3);
            orb.scale.setScalar(0.85);
          }
        }
      }

      if (wrongDish) {
        // Arms thrown up/out in dismay!
        c.leftArmPivot.rotation.z = -1.45 + Math.sin(elapsed * 16) * 0.28;
        c.rightArmPivot.rotation.z = 1.45 - Math.sin(elapsed * 16) * 0.28;
        c.leftArmPivot.rotation.x = -0.5;
        c.rightArmPivot.rotation.x = -0.5;
      } else if (celebrating) {
        c.leftArmPivot.rotation.z = -2.45 + Math.sin(elapsed * 11 + phase) * 0.32;
        c.rightArmPivot.rotation.z = 2.45 - Math.sin(elapsed * 11 + phase) * 0.32;
        c.leftArmPivot.rotation.x = -0.35;
        c.rightArmPivot.rotation.x = -0.35;
      } else if (isActive) {
        c.rightArmPivot.rotation.z = 2.25 + Math.sin(elapsed * 6.2) * 0.34;
        c.rightArmPivot.rotation.x = -0.22;
        c.leftArmPivot.rotation.z = -0.15;
        c.leftArmPivot.rotation.x = -0.78 + Math.sin(elapsed * 1.8) * 0.06;
      } else {
        c.leftArmPivot.rotation.z = -0.14;
        c.rightArmPivot.rotation.z = 0.14;
        c.leftArmPivot.rotation.x = -0.72 + Math.sin(elapsed * 1.4 + phase) * 0.08;
        c.rightArmPivot.rotation.x = -0.68 - Math.sin(elapsed * 1.4 + phase) * 0.08;
      }

      if (c.beaconGroup.visible) {
        c.beaconGroup.rotation.y = elapsed * (wrongDish ? -6.0 : celebrating ? 4.5 : 2.1);
        c.beaconGroup.position.y = 1.58 + Math.sin(elapsed * 3.8 + phase) * 0.045;
        if (wrongDish) {
          c.beaconMat.color.setHex(0xef4444);
          c.beaconMat.emissive.setHex(0xdc2626);
        } else if (celebrating && c.celebrateWasCure) {
          c.beaconMat.color.setHex(0x34d399);
          c.beaconMat.emissive.setHex(0x10b981);
        } else if (isActive) {
          c.beaconMat.color.set(this.activeAilment.colorHex);
          c.beaconMat.emissive.set(this.activeAilment.colorHex);
        } else {
          c.beaconMat.color.setHex(0xf7c948);
          c.beaconMat.emissive.setHex(0xf59e0b);
        }
      }

      c.badgeMesh.lookAt(0, 1.55, 0.55);
    }

    if (this.hereticRoot && this.hereticRoot.visible) {
      if (this.hereticArrivalTimer > 0) {
        this.hereticArrivalTimer = Math.max(0, this.hereticArrivalTimer - dt);
        const progress = 1 - this.hereticArrivalTimer / 1.25;
        const ease = 1 - Math.pow(1 - progress, 3);
        this.hereticRoot.position.lerpVectors(this.hereticStartPos, this.hereticStandPos, ease);
        this.hereticRoot.position.y =
          this.hereticStandPos.y + Math.abs(Math.sin(progress * Math.PI * 3)) * 0.08;
      } else {
        this.hereticRoot.position.copy(this.hereticStandPos);
      }
      this.hereticBodyGroup.position.y = Math.sin(elapsed * 2.4) * 0.025;
      this.hereticHaloMesh.rotation.z = elapsed * 2.2;
      this.hereticCenserGroup.rotation.y = elapsed * 3.4;
      this.hereticCenserGroup.position.y = 1.58 + Math.sin(elapsed * 3.8) * 0.04;
      this.hereticBadgeMesh.lookAt(0, 1.55, 0.55);
    }
  }

  dispose(): void {
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
