/**
 * Single source of truth for the open-air floating-island tavern spatial layout.
 *
 * Ensures every seated NPC has generous personal seating space around the two
 * oak dining tables and an unobstructed sightline from the player's camera
 * (both desktop simulator and standing VR) with zero poles, pillars, or other
 * patrons blocking them.
 */

export interface XZPoint {
  readonly x: number;
  readonly z: number;
}

export interface XYZPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface TavernPoleSpec {
  readonly id: string;
  readonly kind: 'pergola_pillar' | 'lantern_post';
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
}

export interface TavernSeatSpec {
  readonly seatIndex: number;
  readonly tableSide: 'right' | 'left';
  readonly seatPos: XYZPoint;
  readonly tableCenter: XYZPoint;
  readonly platePos: XYZPoint;
  readonly standPos: XYZPoint;
  readonly arrivalStartPos: XYZPoint;
  readonly badgeY: number;
  readonly phase: number;
}

export const TAVERN_CAMERA_EYE: XYZPoint = { x: 0, y: 1.58, z: 0.52 };
export const TAVERN_VR_EYE: XYZPoint = { x: 0, y: 1.6, z: 0.0 };

export const TAVERN_RIGHT_TABLE_POS: XYZPoint = { x: 2.42, y: 0.024, z: -2.85 };
export const TAVERN_LEFT_TABLE_POS: XYZPoint = { x: -2.42, y: 0.024, z: -2.85 };

export const TAVERN_HERETIC_STAND_POS: XYZPoint = { x: 0.0, y: 0.024, z: -3.22 };
export const TAVERN_HERETIC_START_POS: XYZPoint = { x: 0.0, y: 0.024, z: -5.35 };
export const TAVERN_DRAKE_POS: XYZPoint = { x: 0.0, y: 0.024, z: -4.42 };

// Palmo hovers in the open center-right vista behind the pass, well clear of Seat 0 & Heretic Envoy
export const TAVERN_WAITER_SPAWN_POS: XYZPoint = { x: 0.68, y: 0, z: -3.42 };
export const TAVERN_WAITER_STOP_POS: XYZPoint = { x: 1.62, y: 0, z: -1.18 };

// Wide open-air pergola pillars stand far outside both dining tables;
// cliff-edge lantern posts sit behind and outside every seat.
export const TAVERN_POLES: readonly TavernPoleSpec[] = [
  { id: 'pergola_left', kind: 'pergola_pillar', x: -4.75, z: -1.95, radius: 0.16, height: 3.22 },
  { id: 'pergola_right', kind: 'pergola_pillar', x: 4.75, z: -1.95, radius: 0.16, height: 3.22 },
  { id: 'lantern_outer_left', kind: 'lantern_post', x: -5.05, z: -3.2, radius: 0.09, height: 1.54 },
  { id: 'lantern_outer_right', kind: 'lantern_post', x: 5.05, z: -3.2, radius: 0.09, height: 1.54 },
  { id: 'lantern_back_left', kind: 'lantern_post', x: -1.55, z: -5.05, radius: 0.09, height: 1.54 },
  { id: 'lantern_back_right', kind: 'lantern_post', x: 1.55, z: -5.05, radius: 0.09, height: 1.54 },
];

export const TAVERN_BARREL_POSITIONS: readonly { pos: XYZPoint; draped: boolean }[] = [
  { pos: { x: -2.22, y: 0.02, z: -0.42 }, draped: false },
  { pos: { x: 2.22, y: 0.02, z: -0.42 }, draped: true },
];

/**
 * Six generous wooden-stool seats arranged in an open semicircular amphitheater
 * around the Right Round Feast Table (seats 0-2) and Left Square Cloth Table (seats 3-5).
 * Every patron sits on the inner/back/outer arcs facing inward & visible to the user,
 * with >= 1.09m personal space between stools and >= 10.9° azimuth separation!
 */
export const TAVERN_SEATS: readonly TavernSeatSpec[] = [
  // Right Round Oak Feast Table (center: 2.42, -2.85; radius 0.62m)
  {
    seatIndex: 0,
    tableSide: 'right',
    seatPos: { x: 1.54, y: 0.024, z: -3.16 },
    tableCenter: TAVERN_RIGHT_TABLE_POS,
    platePos: { x: 2.04, y: 0.808, z: -2.98 },
    standPos: { x: 1.56, y: 0, z: -2.26 },
    arrivalStartPos: { x: 1.35, y: 0.024, z: -4.95 },
    badgeY: 1.82,
    phase: 0.0,
  },
  {
    seatIndex: 1,
    tableSide: 'right',
    seatPos: { x: 2.8, y: 0.024, z: -3.7 },
    tableCenter: TAVERN_RIGHT_TABLE_POS,
    platePos: { x: 2.58, y: 0.808, z: -3.22 },
    standPos: { x: 1.84, y: 0, z: -2.32 },
    arrivalStartPos: { x: 2.95, y: 0.024, z: -5.05 },
    badgeY: 1.94,
    phase: 1.4,
  },
  {
    seatIndex: 2,
    tableSide: 'right',
    seatPos: { x: 3.36, y: 0.024, z: -2.76 },
    tableCenter: TAVERN_RIGHT_TABLE_POS,
    platePos: { x: 2.82, y: 0.808, z: -2.81 },
    standPos: { x: 2.84, y: 0, z: -1.96 },
    arrivalStartPos: { x: 4.35, y: 0.024, z: -4.45 },
    badgeY: 1.82,
    phase: 2.3,
  },
  // Left Square Cloth-Draped Tavern Table (center: -2.42, -2.85; 0.94m x 0.94m)
  {
    seatIndex: 3,
    tableSide: 'left',
    seatPos: { x: -3.36, y: 0.024, z: -2.76 },
    tableCenter: TAVERN_LEFT_TABLE_POS,
    platePos: { x: -2.76, y: 0.808, z: -2.81 },
    standPos: { x: -2.84, y: 0, z: -1.96 },
    arrivalStartPos: { x: -4.35, y: 0.024, z: -4.45 },
    badgeY: 1.82,
    phase: 3.1,
  },
  {
    seatIndex: 4,
    tableSide: 'left',
    seatPos: { x: -2.8, y: 0.024, z: -3.7 },
    tableCenter: TAVERN_LEFT_TABLE_POS,
    platePos: { x: -2.56, y: 0.808, z: -3.2 },
    standPos: { x: -1.84, y: 0, z: -2.32 },
    arrivalStartPos: { x: -2.95, y: 0.024, z: -5.05 },
    badgeY: 1.94,
    phase: 4.5,
  },
  {
    seatIndex: 5,
    tableSide: 'left',
    seatPos: { x: -1.54, y: 0.024, z: -3.16 },
    tableCenter: TAVERN_LEFT_TABLE_POS,
    platePos: { x: -2.08, y: 0.808, z: -2.98 },
    standPos: { x: -1.56, y: 0, z: -2.26 },
    arrivalStartPos: { x: -1.35, y: 0.024, z: -4.95 },
    badgeY: 1.82,
    phase: 5.4,
  },
];

export interface SightlineAuditResult {
  ok: boolean;
  minPoleToSeatDist: number;
  minPoleToSightlineClearance: number;
  minInterSeatDist: number;
  minInterSeatAzimuthDeg: number;
  issues: string[];
}

/**
 * Shortest distance in the XZ plane from point P to segment AB, along with
 * normalized projection parameter t in [0, 1].
 */
function pointToSegmentXZ(
  p: XZPoint,
  a: XZPoint,
  b: XZPoint,
): { dist: number; t: number } {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-8) {
    return { dist: Math.hypot(p.x - a.x, p.z - a.z), t: 0 };
  }
  const rawT = ((p.x - a.x) * abx + (p.z - a.z) * abz) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const cx = a.x + abx * t;
  const cz = a.z + abz * t;
  return { dist: Math.hypot(p.x - cx, p.z - cz), t };
}

/**
 * Pure geometric audit guaranteeing no pole blocks any NPC sightline and all
 * seated patrons have generous space to sit and be seen freely from the user's vantage.
 */
export function auditTavernSeatingLayout(
  eyePositions: readonly XZPoint[] = [
    { x: TAVERN_CAMERA_EYE.x, z: TAVERN_CAMERA_EYE.z },
    { x: TAVERN_VR_EYE.x, z: TAVERN_VR_EYE.z },
    { x: -0.35, z: TAVERN_CAMERA_EYE.z },
    { x: 0.35, z: TAVERN_CAMERA_EYE.z },
  ],
): SightlineAuditResult {
  const issues: string[] = [];
  let minPoleToSeatDist = Infinity;
  let minPoleToSightlineClearance = Infinity;
  let minInterSeatDist = Infinity;
  let minInterSeatAzimuthDeg = Infinity;

  // 1. Check pole-to-seat clearance and pole-to-sightline clearance for all seats + envoy
  const npcTargets: Array<{ label: string; x: number; z: number }> = [
    ...TAVERN_SEATS.map((s) => ({
      label: `Seat ${s.seatIndex}`,
      x: s.seatPos.x,
      z: s.seatPos.z,
    })),
    {
      label: 'Heretic Envoy',
      x: TAVERN_HERETIC_STAND_POS.x,
      z: TAVERN_HERETIC_STAND_POS.z,
    },
  ];

  for (const target of npcTargets) {
    for (const pole of TAVERN_POLES) {
      const dist = Math.hypot(target.x - pole.x, target.z - pole.z);
      minPoleToSeatDist = Math.min(minPoleToSeatDist, dist);
      if (dist < 1.2) {
        issues.push(`${target.label} is too close to pole ${pole.id} (${dist.toFixed(2)}m)`);
      }

      for (const eye of eyePositions) {
        const { dist: segDist, t } = pointToSegmentXZ(pole, eye, target);
        // Only poles between the camera and the target (t < 0.99) can occlude the sightline
        if (t > 0.02 && t < 0.99) {
          const clearance = segDist - pole.radius;
          minPoleToSightlineClearance = Math.min(minPoleToSightlineClearance, clearance);
          if (clearance < 0.55) {
            issues.push(
              `Pole ${pole.id} intrudes on sightline to ${target.label} from (${eye.x},${eye.z}): clearance ${clearance.toFixed(2)}m`,
            );
          }
        }
      }
    }
  }

  // 2. Check inter-seat spacing & table seating comfort
  for (let i = 0; i < TAVERN_SEATS.length; i++) {
    const a = TAVERN_SEATS[i];
    const tableDist = Math.hypot(
      a.seatPos.x - a.tableCenter.x,
      a.seatPos.z - a.tableCenter.z,
    );
    if (tableDist < 0.82 || tableDist > 1.05) {
      issues.push(
        `Seat ${a.seatIndex} table distance out of comfortable range (${tableDist.toFixed(2)}m)`,
      );
    }

    for (let j = i + 1; j < TAVERN_SEATS.length; j++) {
      const b = TAVERN_SEATS[j];
      const pairDist = Math.hypot(a.seatPos.x - b.seatPos.x, a.seatPos.z - b.seatPos.z);
      minInterSeatDist = Math.min(minInterSeatDist, pairDist);
      if (pairDist < 1.05) {
        issues.push(
          `Seats ${a.seatIndex} and ${b.seatIndex} are too close (${pairDist.toFixed(2)}m)`,
        );
      }

      const azA =
        (Math.atan2(a.seatPos.x - TAVERN_CAMERA_EYE.x, TAVERN_CAMERA_EYE.z - a.seatPos.z) * 180) /
        Math.PI;
      const azB =
        (Math.atan2(b.seatPos.x - TAVERN_CAMERA_EYE.x, TAVERN_CAMERA_EYE.z - b.seatPos.z) * 180) /
        Math.PI;
      const azDiff = Math.abs(azA - azB);
      minInterSeatAzimuthDeg = Math.min(minInterSeatAzimuthDeg, azDiff);
      if (azDiff < 9.5) {
        issues.push(
          `Seats ${a.seatIndex} (${azA.toFixed(1)}°) and ${b.seatIndex} (${azB.toFixed(1)}°) overlap in camera azimuth (Δ=${azDiff.toFixed(1)}°)`,
        );
      }
    }

    // Ensure Palmo's standby hover perch never overlaps any seated patron's sightline
    const waiterAz =
      (Math.atan2(
        TAVERN_WAITER_SPAWN_POS.x - TAVERN_CAMERA_EYE.x,
        TAVERN_CAMERA_EYE.z - TAVERN_WAITER_SPAWN_POS.z,
      ) *
        180) /
      Math.PI;
    const seatAz =
      (Math.atan2(a.seatPos.x - TAVERN_CAMERA_EYE.x, TAVERN_CAMERA_EYE.z - a.seatPos.z) * 180) /
      Math.PI;
    if (Math.abs(waiterAz - seatAz) < 10) {
      issues.push(
        `Waiter standby perch (${waiterAz.toFixed(1)}°) overlaps Seat ${a.seatIndex} (${seatAz.toFixed(1)}°)`,
      );
    }
  }

  return {
    ok: issues.length === 0,
    minPoleToSeatDist,
    minPoleToSightlineClearance,
    minInterSeatDist,
    minInterSeatAzimuthDeg,
    issues,
  };
}
