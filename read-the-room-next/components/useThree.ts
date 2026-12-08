"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Turntable rules for every product viewer:
// - it is on whenever a product page is opened;
// - the first drag, click or scroll on the model turns it off.
// Both go through each scene's own Turntable button, so its state and label stay in step.
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const spinButtons = (scope: ParentNode, pressed: string) =>
  scope.querySelectorAll<HTMLButtonElement>(`button[id$="-spin"][aria-pressed="${pressed}"]`);

class ProductControls extends OrbitControls {
  constructor(...args: ConstructorParameters<typeof OrbitControls>) {
    super(...args);
    this.addEventListener("start", () => {
      const el = this.domElement;
      const page = el instanceof HTMLElement ? el.closest(".prod") : null;
      if (page) spinButtons(page, "true").forEach((b) => b.click());
    });
  }
}

if (typeof window !== "undefined") {
  // after Products has shown the new tab, switch every turntable back on
  window.addEventListener("hashchange", () =>
    requestAnimationFrame(() => {
      if (!reduceMotion()) spinButtons(document, "false").forEach((b) => b.click());
    }),
  );
}

// The original scenes were written against the global THREE build with
// OrbitControls attached, so hand them the same shape.
const T = { ...THREE, OrbitControls: ProductControls };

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
