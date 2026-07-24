"use client";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import HUD from "../components/HUD";
import { DEFAULTS } from "../lib/hexapod";

const Scene = dynamic(() => import("../components/Scene"), { ssr: false });

export default function Page() {
  const [params, setParams] = useState(DEFAULTS);
  // Written by the render loop every frame, read by the HUD's own rAF —
  // keeps 60fps telemetry out of React state.
  const telemetry = useRef({ cycles: 0, dist: 0, angles: null, footY: 0, v: 0 });
  return (
    <>
      <Scene params={params} telemetry={telemetry} />
      <HUD params={params} setParams={setParams} telemetry={telemetry} />
    </>
  );
}
