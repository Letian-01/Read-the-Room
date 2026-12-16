"use client";

import { useSyncExternalStore } from "react";

// A small cart kept in the browser (localStorage), shared by the shop bar,
// the overlay and every product's Add to cart button.
// Each object can be in the cart once, and the cart holds at most MAX_ITEMS objects.
export const MAX_ITEMS = 5;
export type CartLine = { id: string };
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
    if (Array.isArray(lines)) {
      // older saved carts could hold several of one object: keep one of each, and no more than the limit
      const ids = [...new Set(lines.filter((l) => l && typeof l.id === "string").map((l) => l.id as string))];
      state = { ...state, lines: ids.slice(0, MAX_ITEMS).map((id) => ({ id })) };
    }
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
  // adds the object if it is not in the cart yet and there is room; says whether it did
  add(id: string) {
    load();
    if (state.lines.some((l) => l.id === id) || state.lines.length >= MAX_ITEMS) return false;
    set({ ...state, lines: [...state.lines, { id }] });
    return true;
  },
  remove(id: string) {
    load();
    set({ ...state, lines: state.lines.filter((l) => l.id !== id) });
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
  return { ...s, count: s.lines.length, full: s.lines.length >= MAX_ITEMS };
}
