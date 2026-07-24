"use client";
import { useEffect, useMemo, useRef } from "react";
import { GAITS, LEG_NAMES, bodyVelocity, cyclePeriod } from "../lib/hexapod";

const deg = (r) => ((r * 180) / Math.PI).toFixed(1).padStart(6) + "°";

function Slider({ label, value, min, max, step, unit, onChange }) {
  return (
    <div className="slider">
      <label>
        <span>{label}</span>
        <b>
          {value.toFixed(2)} {unit}
        </b>
      </label>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

// Phase bars are pure CSS animations, re-synced to the sim clock whenever
// gait or speed changes (keyed remount reads the live cycle count once).
function PhaseBars({ params, telemetry }) {
  const g = GAITS[params.gait];
  const Tc = cyclePeriod(params);
  const c0 = telemetry.current.cycles;
  return (
    <div>
      {g.offsets.map((off, i) => {
        const delay = -((((c0 + off) % 1) + 1) % 1) * Tc;
        return (
          <div className="phaseRow" key={i}>
            <span className="lbl">{LEG_NAMES[i]}</span>
            <div className="track">
              <span
                className="swing"
                style={{ left: `${g.duty * 100}%`, width: `${(1 - g.duty) * 100}%` }}
              />
              <span
                className="dot"
                style={{ animationDuration: `${Tc}s`, animationDelay: `${delay}s` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function HUD({ params, setParams, telemetry }) {
  const set = (k) => (v) => setParams((p) => ({ ...p, [k]: v }));
  const spark = useRef(null);
  const out = useRef({});
  const trace = useRef([]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const t = telemetry.current;
      const o = out.current;
      if (t.angles && o.coxa) {
        o.coxa.textContent = deg(t.angles.coxa);
        o.femur.textContent = deg(t.angles.femur);
        o.tibia.textContent = deg(t.angles.tibia);
        o.dist.textContent = t.dist.toFixed(2) + " m";
        o.vel.textContent = t.v.toFixed(2) + " m/s";
      }
      const c = spark.current;
      if (c) {
        trace.current.push(t.footY || 0);
        if (trace.current.length > 150) trace.current.shift();
        const ctx = c.getContext("2d");
        const { width: w, height: h } = c;
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = "#ff5c1f";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        trace.current.forEach((v, i) => {
          const x = (i / 149) * w;
          const y = h - 4 - (v / 1.0) * (h - 8);
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.stroke();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [telemetry]);

  const phaseKey = useMemo(
    () => `${params.gait}-${params.speed}`,
    [params.gait, params.speed]
  );

  return (
    <>
      <div className="hud topbar">
        <div>
          <div className="title">
            HEXA<span>POD</span>
          </div>
          <div className="sub">IK · GAIT · SIMULATOR</div>
        </div>
        <div className="status">
          <span>
            STATE <b>WALKING</b>
          </span>
          <span>
            GAIT <b>{params.gait.toUpperCase()}</b>
          </span>
          <span>
            SOLVER <b>ANALYTIC 3-DOF</b>
          </span>
        </div>
      </div>

      <div className="hud left">
        <div className="panel">
          <h3>FOOT HEIGHT — L1</h3>
          <canvas ref={spark} className="spark" width={186} height={46} />
        </div>
        <div className="panel">
          <h3>JOINT ANGLES — L1</h3>
          <div className="readout"><span>COXA</span><span className="val" ref={(e) => (out.current.coxa = e)} /></div>
          <div className="readout"><span>FEMUR</span><span className="val" ref={(e) => (out.current.femur = e)} /></div>
          <div className="readout"><span>TIBIA</span><span className="val" ref={(e) => (out.current.tibia = e)} /></div>
        </div>
        <div className="panel">
          <h3>ODOMETRY</h3>
          <div className="readout"><span>DISTANCE</span><span className="val" ref={(e) => (out.current.dist = e)} /></div>
          <div className="readout"><span>VELOCITY</span><span className="val" ref={(e) => (out.current.vel = e)} /></div>
        </div>
      </div>

      <div className="hud right">
        <div className="panel">
          <h3>GAIT PATTERN</h3>
          <div className="gaitBtns">
            {Object.keys(GAITS).map((gt) => (
              <button
                key={gt}
                className={params.gait === gt ? "on" : ""}
                onClick={() => set("gait")(gt)}
              >
                {gt.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3>PHASE DIAGRAM</h3>
          <PhaseBars key={phaseKey} params={params} telemetry={telemetry} />
        </div>
        <div className="panel">
          <h3>PARAMETERS</h3>
          <Slider label="GAIT SPEED" value={params.speed} min={0.3} max={2.5} step={0.05} unit="×" onChange={set("speed")} />
          <Slider label="STRIDE" value={params.stride} min={0.4} max={1.3} step={0.05} unit="m" onChange={set("stride")} />
          <Slider label="STEP HEIGHT" value={params.stepHeight} min={0.1} max={0.85} step={0.05} unit="m" onChange={set("stepHeight")} />
          <Slider label="BODY HEIGHT" value={params.bodyHeight} min={0.65} max={1.4} step={0.05} unit="m" onChange={set("bodyHeight")} />
          <Slider label="STANCE WIDTH" value={params.stanceWidth} min={0.9} max={1.9} step={0.05} unit="m" onChange={set("stanceWidth")} />
        </div>
      </div>

      <div className="foot">
        <span>ANALYTIC IK — LAW OF COSINES · NO LIBRARIES</span>
        <span>DRAG TO ORBIT · SCROLL TO ZOOM</span>
      </div>
    </>
  );
}
