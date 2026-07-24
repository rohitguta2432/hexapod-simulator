// Hexapod geometry + analytic 3-DOF IK + gait engine. All from scratch.
// Frames: three.js Y-up. Robot forward = +X. Left side = +Z? No — left = -Z,
// but symmetry makes naming irrelevant; legs are indexed by mount angle.

export const LEG = { coxa: 0.35, femur: 0.85, tibia: 1.25 };
export const BODY_RADIUS = 0.95;

// Mount angles (deg, CCW from +X in the ground plane).
// 0..2 left side (front/mid/rear), 3..5 right side.
export const MOUNT_DEG = [35, 90, 145, 215, 270, 325];
export const LEG_NAMES = ["L1", "L2", "L3", "R3", "R2", "R1"];

export const GAITS = {
  tripod: { duty: 0.5, offsets: [0, 0.5, 0, 0.5, 0, 0.5] },
  ripple: { duty: 4 / 6, offsets: [0, 4 / 6, 2 / 6, 5 / 6, 3 / 6, 1 / 6] },
  wave: { duty: 5 / 6, offsets: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6] },
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function mountPos(i) {
  const a = (MOUNT_DEG[i] * Math.PI) / 180;
  return { x: Math.cos(a) * BODY_RADIUS, z: -Math.sin(a) * BODY_RADIUS, a };
}

// Solve leg IK in the leg-local frame: X radially out from the coxa pivot,
// Y up, Z completing the frame. Target given in body frame (origin = body
// center, y measured down from body to ground is negative).
export function solveIK(i, target) {
  const m = mountPos(i);
  // body frame -> leg frame: translate to mount, rotate by -mountAngle about Y
  const dx = target.x - m.x;
  const dz = target.z - m.z;
  const lx = dx * Math.cos(m.a) - dz * Math.sin(m.a);
  const lz = dx * Math.sin(m.a) + dz * Math.cos(m.a);
  const ly = target.y;

  const coxa = Math.atan2(-lz, lx); // yaw about Y
  const r = Math.hypot(lx, lz) - LEG.coxa; // horizontal reach past coxa
  const D = Math.hypot(r, ly);
  const { femur: F, tibia: T } = LEG;
  const femur =
    Math.atan2(ly, r) +
    Math.acos(clamp((F * F + D * D - T * T) / (2 * F * D), -1, 1));
  const tibia =
    Math.acos(clamp((F * F + T * T - D * D) / (2 * F * T), -1, 1)) - Math.PI;
  return { coxa, femur, tibia };
}

// Forward kinematics (leg frame -> body frame). Used by the self-check.
export function forwardK(i, ang) {
  const m = mountPos(i);
  const r =
    LEG.coxa +
    LEG.femur * Math.cos(ang.femur) +
    LEG.tibia * Math.cos(ang.femur + ang.tibia);
  const y =
    LEG.femur * Math.sin(ang.femur) + LEG.tibia * Math.sin(ang.femur + ang.tibia);
  const lx = r * Math.cos(ang.coxa);
  const lz = -r * Math.sin(ang.coxa);
  // leg frame -> body frame
  return {
    x: m.x + lx * Math.cos(m.a) + lz * Math.sin(m.a),
    y,
    z: m.z - lx * Math.sin(m.a) + lz * Math.cos(m.a),
  };
}

export const cyclePeriod = (p) => 1.2 / p.speed; // seconds per gait cycle

// Gait engine: returns body-frame foot target for leg i given elapsed gait
// cycles (accumulate dt/cyclePeriod so speed changes stay smooth). During
// stance the foot moves backward at exactly body velocity, so feet never
// slide on the ground.
export function footTarget(i, cycles, p) {
  const g = GAITS[p.gait];
  const phase = (((cycles + g.offsets[i]) % 1) + 1) % 1;
  const home = homePos(i, p);
  if (phase < g.duty) {
    const s = phase / g.duty; // 0..1 through stance
    return { x: home.x + p.stride * (0.5 - s), y: home.y, z: home.z, swing: 0 };
  }
  const s = (phase - g.duty) / (1 - g.duty); // 0..1 through swing
  const e = s * s * (3 - 2 * s); // smoothstep
  return {
    x: home.x + p.stride * (e - 0.5),
    y: home.y + p.stepHeight * Math.sin(Math.PI * s),
    z: home.z,
    swing: 1,
  };
}

export function homePos(i, p) {
  const m = mountPos(i);
  const reach = BODY_RADIUS + p.stanceWidth;
  return {
    x: Math.cos(m.a) * reach,
    y: -p.bodyHeight,
    z: -Math.sin(m.a) * reach,
  };
}

export function bodyVelocity(p) {
  const g = GAITS[p.gait];
  return p.stride / (g.duty * cyclePeriod(p));
}

export const DEFAULTS = {
  gait: "tripod",
  speed: 1.0,
  stride: 0.9,
  stepHeight: 0.45,
  bodyHeight: 1.05,
  stanceWidth: 1.35,
};
