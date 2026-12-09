"use client";

// The cart: a button for the shop bar, an Add to cart block for each product
// page, and the overlay panel that slides over the page, drawn like a product tag.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cart, useCart } from "./cartStore";

export type CartItem = { id: string; label: string; kind: string; no: string };

const pad = (n: number) => String(n).padStart(2, "0");

// tag colour from the room code in the catalogue number, as on the printed tags
const ROOM: Record<string, string> = { BED: "ink", LIV: "blue", ENT: "sky", OBJ: "grey", KIT: "paper" };
function tagStyle(no: string): CSSProperties {
  const c = ROOM[no.split("-")[1] ?? ""] ?? "blue";
  const fg = c === "paper" ? "ink" : "paper";
  const rule = c === "paper" ? "blue" : c === "grey" ? "ink" : "paper";
  return { "--tag": `var(--c-${c})`, "--tag-fg": `var(--c-${fg})`, "--tag-rule": `var(--c-${rule})` } as CSSProperties;
}

export function CartButton() {
  const { count } = useCart();
  return (
    <button type="button" className="cart-btn" onClick={() => cart.open(true)} aria-haspopup="dialog">
      Cart <span aria-label={`${count} items`}>{pad(count)}</span>
    </button>
  );
}

export function AddToCart({ id }: { id: string }) {
  const { lines, count } = useCart();
  const [added, setAdded] = useState(false);
  const inCart = lines.find((l) => l.id === id)?.qty ?? 0;
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1600);
    return () => clearTimeout(t);
  }, [added]);
  return (
    <section className="buy" aria-label="Buy">
      <button
        type="button"
        className="buy-add"
        aria-pressed={added}
        onClick={() => {
          cart.add(id);
          setAdded(true);
        }}
      >
        {added ? "Added to cart" : "Add to cart"}
      </button>
      <button type="button" className="buy-view" onClick={() => cart.open(true)} aria-haspopup="dialog">
        <span>{inCart ? `${pad(inCart)} in cart` : "Cart"}</span>
        <span>{pad(count)} items</span>
      </button>
    </section>
  );
}

export function CartPanel({ items }: { items: readonly CartItem[] }) {
  const { lines, open, count } = useCart();
  const close = useRef<HTMLButtonElement>(null);
  const back = useRef<Element | null>(null);

  // focus the panel while it is open, Escape closes it, and the page under it stays put
  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement;
    close.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && cart.open(false);
    window.addEventListener("keydown", key);
    document.documentElement.classList.add("cart-on");
    return () => {
      window.removeEventListener("keydown", key);
      document.documentElement.classList.remove("cart-on");
      (back.current as HTMLElement | null)?.focus?.();
    };
  }, [open]);

  // opening a product from the cart closes it
  useEffect(() => {
    const shut = () => cart.open(false);
    window.addEventListener("hashchange", shut);
    return () => window.removeEventListener("hashchange", shut);
  }, []);

  const rows = lines.map((l) => ({ ...l, item: items.find((i) => i.id === l.id) })).filter((r) => r.item);

  return (
    <div className="cart-layer" data-open={open || undefined} aria-hidden={!open}>
      <div className="cart-scrim" onClick={() => cart.open(false)} />
      <aside className="cart" role="dialog" aria-modal="true" aria-labelledby="cart-title" inert={!open}>
        <header className="cart-head">
          <div className="eyebrow">
            <span>{pad(count)}</span>
            <span>Items</span>
          </div>
          <h2 id="cart-title">Cart</h2>
          <button type="button" className="cart-close" ref={close} onClick={() => cart.open(false)}>
            Close
          </button>
        </header>

        {rows.length === 0 ? (
          <p className="cart-empty">Your cart is empty. Pick an object and add it from its page.</p>
        ) : (
          <ul className="cart-list">
            {rows.map(({ id, qty, item }) => (
              <li key={id}>
                <a className="cart-thumb" href={`#${id}`} style={tagStyle(item!.no)} aria-label={`Open ${item!.label}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/thumbs/${id}.webp`} alt="" width={160} height={160} />
                </a>
                <div className="cart-line">
                  <strong>{item!.label}</strong>
                  <small>{item!.kind}</small>
                  <dl className="spec">
                    <div>
                      <dt>No.</dt>
                      <dd>{item!.no}</dd>
                    </div>
                  </dl>
                  <div className="cart-qty">
                    <button type="button" onClick={() => cart.setQty(id, qty - 1)} aria-label={`One fewer ${item!.label}`}>
                      &minus;
                    </button>
                    <output aria-label="Quantity">{pad(qty)}</output>
                    <button type="button" onClick={() => cart.setQty(id, qty + 1)} aria-label={`One more ${item!.label}`}>
                      +
                    </button>
                    <button type="button" className="cart-remove" onClick={() => cart.setQty(id, 0)}>
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <footer className="cart-foot">
          <dl className="spec">
            <div>
              <dt>Objects</dt>
              <dd>{pad(rows.length)}</dd>
            </div>
            <div>
              <dt>Items</dt>
              <dd>{pad(count)}</dd>
            </div>
          </dl>
          <div className="cart-actions">
            <button type="button" onClick={() => cart.clear()} disabled={!count}>
              Clear cart
            </button>
            <a className={count ? "cart-keep" : "cart-keep off"} href="#checkout" aria-disabled={!count} onClick={(e) => (count ? cart.open(false) : e.preventDefault())}>
              Checkout
            </a>
          </div>
        </footer>
      </aside>
    </div>
  );
}
