"use client";
import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  LEG, mountPos, solveIK, footTarget, bodyVelocity, cyclePeriod,
} from "../lib/hexapod";

const ACCENT = "#ff5c1f";

function Segment({ len, w, color = "#e8e8ea" }) {
  return (
    <>
      <mesh position={[len / 2, 0, 0]} castShadow>
        <boxGeometry args={[len, w, w]} />
        <meshStandardMaterial color={color} metalness={0.15} roughness={0.55} />
      </mesh>
      <mesh castShadow>
        <sphereGeometry args={[w * 0.85, 16, 16]} />
        <meshStandardMaterial color={ACCENT} metalness={0.3} roughness={0.4} />
      </mesh>
    </>
  );
}

function Leg({ i, refs }) {
  const m = mountPos(i);
  return (
    <group position={[m.x, 0, m.z]} ref={(el) => (refs.current[i].root = el)}>
      <Segment len={LEG.coxa} w={0.13} />
      <group position={[LEG.coxa, 0, 0]} ref={(el) => (refs.current[i].femur = el)}>
        <Segment len={LEG.femur} w={0.11} />
        <group position={[LEG.femur, 0, 0]} ref={(el) => (refs.current[i].tibia = el)}>
          <Segment len={LEG.tibia} w={0.085} />
          <mesh position={[LEG.tibia, 0, 0]} ref={(el) => (refs.current[i].foot = el)} castShadow>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshStandardMaterial color="#cfcfd4" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Robot({ paramsRef, telemetry, gridRef, rocksRef }) {
  const body = useRef();
  const legRefs = useRef(
    Array.from({ length: 6 }, () => ({ root: null, femur: null, tibia: null, foot: null }))
  );
  const clock = useRef({ cycles: 0, dist: 0 });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const p = paramsRef.current;
    const s = clock.current;
    const Tc = cyclePeriod(p);
    s.cycles += dt / Tc;
    const v = bodyVelocity(p);
    s.dist += v * dt;

    let l1Angles = null;
    let l1FootY = 0;
    for (let i = 0; i < 6; i++) {
      const r = legRefs.current[i];
      if (!r.root) continue;
      const ft = footTarget(i, s.cycles, p);
      const ang = solveIK(i, ft);
      r.root.rotation.y = mountPos(i).a + ang.coxa;
      r.femur.rotation.z = ang.femur;
      r.tibia.rotation.z = ang.tibia;
      r.foot.material.color.set(ft.swing ? ACCENT : "#cfcfd4");
      if (i === 0) {
        l1Angles = ang;
        l1FootY = p.bodyHeight + ft.y; // height above ground
      }
    }
    if (body.current) {
      body.current.position.y =
        p.bodyHeight + 0.025 * Math.sin((s.cycles % 1) * Math.PI * 4);
    }
    // treadmill: grid + scatter scroll backward at body velocity
    if (gridRef.current) gridRef.current.position.x = -(s.dist % 0.5);
    if (rocksRef.current) {
      rocksRef.current.children.forEach((rock) => {
        const x0 = rock.userData.x0;
        rock.position.x = ((((x0 - s.dist) % 30) + 30) % 30) - 15;
      });
    }
    telemetry.current = {
      cycles: s.cycles, dist: s.dist, angles: l1Angles, footY: l1FootY, v,
    };
  });

  return (
    <group ref={body}>
      <mesh castShadow>
        <cylinderGeometry args={[1.15, 1.15, 0.32, 6]} />
        <meshStandardMaterial color="#ececef" flatShading metalness={0.2} roughness={0.45} />
      </mesh>
      <mesh position={[0, -0.2, 0]} castShadow>
        <cylinderGeometry args={[0.9, 0.8, 0.14, 6]} />
        <meshStandardMaterial color="#1c1c22" flatShading />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={1.4} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <Leg key={i} i={i} refs={legRefs} />
      ))}
    </group>
  );
}

export default function Scene({ params, telemetry }) {
  // params flow into the render loop through a ref so useFrame never re-binds
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const gridRef = useRef();
  const rocksRef = useRef();

  const rocks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x0: (i * 4.7) % 30,
        z: (i % 2 ? 1 : -1) * (2.6 + ((i * 1.3) % 3.2)),
        s: 0.12 + ((i * 0.37) % 0.3),
      })),
    []
  );

  return (
    <div className="stage">
      <Canvas shadows camera={{ position: [4.6, 3.1, 5.4], fov: 42 }} dpr={[1, 2]}>
        <color attach="background" args={["#0a0a0c"]} />
        <fog attach="fog" args={["#0a0a0c", 9, 26]} />
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[6, 9, 4]} intensity={1.6} castShadow
          shadow-mapSize={[2048, 2048]}
        />
        <pointLight position={[-5, 3, -4]} intensity={12} color={ACCENT} />
        <gridHelper ref={gridRef} args={[44, 88, "#33333b", "#1a1a20"]} />
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]} receiveShadow>
          <planeGeometry args={[80, 80]} />
          <shadowMaterial opacity={0.35} />
        </mesh>
        <group ref={rocksRef}>
          {rocks.map((r, i) => (
            <mesh key={i} position={[r.x0 - 15, r.s / 2, r.z]} userData={{ x0: r.x0 }} castShadow>
              <boxGeometry args={[r.s, r.s, r.s]} />
              <meshStandardMaterial color="#232329" />
            </mesh>
          ))}
        </group>
        <Robot paramsRef={paramsRef} telemetry={telemetry} gridRef={gridRef} rocksRef={rocksRef} />
        <OrbitControls
          target={[0, 0.85, 0]} autoRotate autoRotateSpeed={0.6}
          minDistance={3} maxDistance={14} maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
    </div>
  );
}
