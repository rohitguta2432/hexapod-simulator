# HEXAPOD — IK · Gait Simulator

A hexapod walking-robot simulator in the browser. The inverse kinematics and
gait engine are written from scratch — no robotics libraries — the same math
used to drive real 18-servo hexapod robots.

**Stack:** Next.js · React Three Fiber · Three.js

## The math (all in [`lib/hexapod.js`](lib/hexapod.js))

- **Analytic 3-DOF leg IK** — coxa yaw via `atan2`, femur/tibia as a planar
  two-link solved with the law of cosines. Solved 6 legs × 60 fps.
- **Gait engine** — tripod / ripple / wave patterns as phase offsets + duty
  factor per leg. During stance each foot moves backward in the body frame at
  exactly body velocity, so feet never slide on the ground.
- **Swing trajectory** — smoothstep forward return with a sinusoidal lift.
- Verified by an IK↔FK round-trip self-check: `npm test`.

## Run

```bash
npm install
npm run dev   # http://localhost:3000
```

Switch gaits and drag the sliders (speed, stride, step height, body height,
stance width) while it walks. Drag to orbit, scroll to zoom.

## Credit

UI/concept inspired by [Dilum Sanjaya](https://github.com/DilumSanjaya)'s
hexapod simulator — the IK, gait math, and this implementation are my own.

---

### 🤝 Work with me

I'm an **AI Consultant · Forward Deployed Engineer** — I embed with teams and ship AI to production: agents, MCP integrations, and LLM features, with evals proving they work.

**→ [rohitraj.tech/en/hire](https://rohitraj.tech/en/hire)**
