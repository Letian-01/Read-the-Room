"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { hiPoly } from "../lib/scenes/real";

// Turntable rules for every product viewer:
// - it is on, at the default view, whenever the shop or a product page is opened;
// - the first drag, click or scroll on the model turns it off.
// Both go through each scene's own Turntable button, so its state and label stay in step.
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const spinButtons = (scope: ParentNode, pressed: string) =>
  scope.querySelectorAll<HTMLButtonElement>(`button[id$="-spin"][aria-pressed="${pressed}"]`);

// While a scene renders off screen for the shop cards, its camera pulls back by
// this factor so the model has room around it at every turntable angle. The shop
// crops in by the same factor, so the model shows at the same size, uncut.
export const OFFSTAGE_ZOOM = 0.7;

class ProductControls extends OrbitControls {
  constructor(...args: ConstructorParameters<typeof OrbitControls>) {
    super(...args);
    const update = this.update;
    this.update = () => {
      const cam = this.object as THREE.PerspectiveCamera;
      const el = this.domElement;
      const off = el instanceof HTMLElement && !!el.closest(".prod.offstage");
      const zoom = off ? OFFSTAGE_ZOOM : 1;
      if (cam.isPerspectiveCamera && cam.zoom !== zoom) {
        cam.zoom = zoom;
        cam.updateProjectionMatrix();
      }
      return update.call(this);
    };
    this.addEventListener("start", () => {
      const el = this.domElement;
      const page = el instanceof HTMLElement ? el.closest(".prod") : null;
      if (page) spinButtons(page, "true").forEach((b) => b.click());
    });
  }
}

// Fired after every tab change: each scene puts its own model back to its default
// state (blind tilt, lid, flag, martini, mat print, sleeper, umbrella...), so whatever
// was done on a product page never shows on the shop cards or on the next visit.
// detail.shop is true when the shop (home) is showing.
export const RESET_EVENT = "rtr-reset";

if (typeof window !== "undefined") {
  // after Products has shown the new tab, put every viewer back to its default
  // view (the first View button, which undoes any zoom or preset), reset each model,
  // and switch its turntable back on, so the shop cards and a freshly opened page always start there
  window.addEventListener("hashchange", () =>
    requestAnimationFrame(() => {
      document.querySelectorAll(".prod").forEach((page) => {
        page.querySelector<HTMLButtonElement>("button[data-v]")?.click();
      });
      const shop = !!document.querySelector(".prod.offstage");
      window.dispatchEvent(new CustomEvent(RESET_EVENT, { detail: { shop } }));
      if (!reduceMotion()) spinButtons(document, "false").forEach((b) => b.click());
    }),
  );
}

// The original scenes were written against the global THREE build with
// OrbitControls attached, so hand them the same shape.
// studio-real style: every curved primitive is built smooth (see hiPoly in real.js)
const T = { ...hiPoly(THREE), OrbitControls: ProductControls } as typeof THREE & { OrbitControls: typeof ProductControls };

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
