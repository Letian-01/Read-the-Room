"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// The original scenes were written against the global THREE build with
// OrbitControls attached, so hand them the same shape.
const T = { ...THREE, OrbitControls };

const started = new Set<string>();

// Each scene binds its own listeners and render loop, so start it exactly
// once per page load (guards against React re-running effects).
export function useThree(key: string, init: (t: typeof T) => void) {
  useEffect(() => {
    if (started.has(key)) return;
    started.add(key);
    init(T);
  }, [key, init]);
}
