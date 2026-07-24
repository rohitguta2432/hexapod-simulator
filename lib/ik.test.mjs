// Self-check: IK followed by FK must land back on the target for every leg.
import { solveIK, forwardK, homePos, DEFAULTS } from "./hexapod.js";

let worst = 0;
for (let i = 0; i < 6; i++) {
  const home = homePos(i, DEFAULTS);
  for (const [ox, oy, oz] of [[0, 0, 0], [0.4, 0.2, 0.2], [-0.4, 0.3, -0.2]]) {
    const target = { x: home.x + ox, y: home.y + oy, z: home.z + oz };
    const p = forwardK(i, solveIK(i, target));
    const err = Math.hypot(p.x - target.x, p.y - target.y, p.z - target.z);
    worst = Math.max(worst, err);
    console.assert(err < 1e-9, `leg ${i} err=${err}`);
  }
}
console.log(`IK<->FK round-trip OK, worst error ${worst.toExponential(2)}`);
