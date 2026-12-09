"use client";

import { useSyncExternalStore } from "react";

// A small cart kept in the browser (localStorage), shared by the shop bar,
// the overlay and every product's Add to cart button.
export type CartLine = { id: string; qty: number };
type State = { lines: CartLine[]; open: boolean };

const KEY = "rtr-cart";
const empty: State = { lines: [], open: false };
let state: State = empty;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const lines = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(lines)) state = { ...state, lines: lines.filter((l) => l && typeof l.id === "string" && l.qty > 0) };
  } catch {
    /* a broken saved cart starts empty */
  }
}

function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state.lines));
  } catch {
    /* private mode: keep it in memory only */
  }
  subs.forEach((f) => f());
}

export const cart = {
  add(id: string) {
    load();
    const has = state.lines.some((l) => l.id === id);
    set({ ...state, lines: has ? state.lines.map((l) => (l.id === id ? { ...l, qty: l.qty + 1 } : l)) : [...state.lines, { id, qty: 1 }] });
  },
  setQty(id: string, qty: number) {
    load();
    set({ ...state, lines: qty > 0 ? state.lines.map((l) => (l.id === id ? { ...l, qty } : l)) : state.lines.filter((l) => l.id !== id) });
  },
  clear() {
    set({ ...state, lines: [] });
  },
  open(open: boolean) {
    load();
    set({ ...state, open });
  },
};

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function useCart() {
  const s = useSyncExternalStore(
    subscribe,
    () => (load(), state),
    () => empty,
  );
  return { ...s, count: s.lines.reduce((n, l) => n + l.qty, 0) };
}
