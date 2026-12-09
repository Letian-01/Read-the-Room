"use client";

// Checkout: a real shipping form beside a summary of the cart, drawn like a product tag.
// Continuing to payment opens a note instead, where the cart can be kept as a receipt.
// Nothing typed here leaves the browser.

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { cart, useCart } from "./cartStore";
import type { CartItem } from "./Cart";

const pad = (n: number) => String(n).padStart(2, "0");

const ROOM: Record<string, string> = { BED: "ink", LIV: "blue", ENT: "sky", OBJ: "grey", KIT: "paper" };
function tagStyle(no: string): CSSProperties {
  const c = ROOM[no.split("-")[1] ?? ""] ?? "blue";
  const rule = c === "paper" ? "blue" : c === "grey" ? "ink" : "paper";
  return { "--tag": `var(--c-${c})`, "--tag-rule": `var(--c-${rule})` } as CSSProperties;
}

type Ship = Record<string, string>;
const DELIVERY = [
  { id: "standard", label: "Standard", note: "5 to 7 days" },
  { id: "express", label: "Express", note: "1 to 3 days" },
] as const;

function Field({ name, label, wide, ...rest }: { name: string; label: string; wide?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={wide ? "fld wide" : "fld"}>
      <span>{label}</span>
      <input name={name} placeholder=" " {...rest} />
    </label>
  );
}

// ---------- the receipt: drawn on a canvas in the house style and saved as a PNG ----------
async function saveReceipt(rows: { item: CartItem; qty: number }[], ship: Ship, delivery: string) {
  await document.fonts.load("40px 'TWK Burns'").catch(() => {});
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue("--c-ink").trim() || "#333333";
  const paper = css.getPropertyValue("--c-paper").trim() || "#f7f7f7";
  const blue = css.getPropertyValue("--c-blue").trim() || "#3a69a3";
  const F = (w: number, px: number) => `${w} ${px}px 'TWK Burns', Helvetica, Arial, sans-serif`;

  const W = 900, M = 64, lineH = 116;
  const name = [ship.first, ship.last].filter(Boolean).join(" ");
  const place = [ship.city, ship.region].filter(Boolean).join(", ");
  const specs = name || place ? 5 : 4;
  // header 394, items, spec rows, the closing lines and a bottom margin
  const H = 394 + rows.length * lineH + specs * 58 + 98 + 72;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  x.fillStyle = paper;
  x.fillRect(0, 0, W, H);
  // tag grid
  x.strokeStyle = "rgba(51,51,51,.09)";
  x.lineWidth = 1;
  for (let i = 0; i <= W; i += 45) { x.beginPath(); x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, H); x.stroke(); }
  for (let j = 0; j <= H; j += 45) { x.beginPath(); x.moveTo(0, j + 0.5); x.lineTo(W, j + 0.5); x.stroke(); }

  const rule = (y: number, w = 1) => { x.fillStyle = ink; x.fillRect(M, y, W - 2 * M, w); };
  const text = (s: string, px: number, y: number, w = 55, align: CanvasTextAlign = "left", col = ink) => {
    x.font = F(w, px);
    x.fillStyle = col;
    x.textAlign = align;
    x.fillText(s, align === "right" ? W - M : M, y);
  };

  // logo, then the title block
  const svg = document.querySelector(".shop-logo svg");
  if (svg) {
    const src = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, ink);
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src.includes("xmlns=") ? src : src.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));
    await img.decode().catch(() => {});
    if (img.width) { const h = 84; x.drawImage(img, M, 56, (img.width / img.height) * h, h); }
  }
  const now = new Date();
  const no = `RTR-RCT-${now.getFullYear() % 100}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  text("RECEIPT", 13, 80, 90, "right");
  text(no, 13, 102, 55, "right");
  text(now.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }).toUpperCase(), 13, 124, 55, "right");

  let y = 196;
  rule(y, 2);
  text("RECEIPT", 96, y + 96, 30);
  y += 136;
  rule(y, 2);

  // items
  y += 30;
  text("ITEM", 12, y, 90);
  text("QTY", 12, y, 90, "right");
  y += 16;
  rows.forEach(({ item, qty }) => {
    rule(y);
    text(item.label.toUpperCase(), 30, y + 46, 40);
    text(item.kind, 17, y + 74, 45);
    text(item.no, 13, y + 96, 70, "left", blue);
    text(pad(qty), 30, y + 46, 40, "right");
    y += lineH;
  });
  rule(y, 2);

  // totals, as spec rows
  const spec = (k: string, v: string) => {
    text(k, 12, y + 24, 90);
    text(v, 22, y + 46, 35, "right");
    y += 58;
    rule(y);
  };
  spec("OBJECTS", pad(rows.length));
  spec("ITEMS", pad(rows.reduce((n, r) => n + r.qty, 0)));
  spec("DELIVERY", (DELIVERY.find((d) => d.id === delivery)?.label ?? "Standard").toUpperCase());
  if (name || place) spec("SHIP TO", [name, place].filter(Boolean).join(" / ").toUpperCase());
  spec("PAID", "NOTHING");

  y += 64;
  text("You really didn’t need this.", 26, y, 40);
  text("But you kept the receipt.", 26, y + 34, 40, "left", blue);

  const a = document.createElement("a");
  a.download = `read-the-room-receipt-${no.slice(8)}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}

export default function Checkout({ items, active }: { items: readonly CartItem[]; active: boolean }) {
  const { lines, count } = useCart();
  const [delivery, setDelivery] = useState("standard");
  const [ship, setShip] = useState<Ship>({});
  const [note, setNote] = useState(false);
  const [saved, setSaved] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);

  const rows = lines.map((l) => ({ ...l, item: items.find((i) => i.id === l.id)! })).filter((r) => r.item);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (note && !d.open) d.showModal();
    if (!note && d.open) d.close();
  }, [note]);
  useEffect(() => {
    if (!active) setNote(false);
  }, [active]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setShip(Object.fromEntries(new FormData(e.currentTarget)) as Ship);
    setSaved(false);
    setNote(true);
  };

  return (
    <div className="co">
      <div className="co-main">
        <a className="back" href="#shop">
          All objects
        </a>
        <h1 className="co-title">Checkout</h1>

        <form className="co-form" onSubmit={submit} autoComplete="on">
          <section>
            <h2>
              <span>01</span> Shipping
            </h2>
            <div className="co-fields">
              <Field name="first" label="First name" autoComplete="given-name" required />
              <Field name="last" label="Last name" autoComplete="family-name" required />
              <Field name="email" label="Email" type="email" autoComplete="email" required />
              <Field name="phone" label="Phone" type="tel" autoComplete="tel" />
              <Field name="address" label="Address" autoComplete="address-line1" required wide />
              <Field name="apt" label="Apt, suite (optional)" autoComplete="address-line2" wide />
              <Field name="city" label="City" autoComplete="address-level2" required />
              <Field name="region" label="State / Region" autoComplete="address-level1" />
              <Field name="zip" label="Postcode" autoComplete="postal-code" required />
              <Field name="country" label="Country" autoComplete="country-name" required />
            </div>
          </section>

          <section>
            <h2>
              <span>02</span> Delivery
            </h2>
            <div className="co-opts" role="radiogroup" aria-label="Delivery">
              {DELIVERY.map((d) => (
                <label key={d.id} className="co-opt">
                  <input type="radio" name="delivery" value={d.id} checked={delivery === d.id} onChange={() => setDelivery(d.id)} />
                  <b>{d.label}</b>
                  <span>{d.note}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="co-next">
            <h2>
              <span>03</span> Payment
            </h2>
            <button type="submit" className="co-pay" disabled={!count}>
              Continue to payment
            </button>
          </section>
        </form>
      </div>

      <aside className="co-side" aria-label="In your cart">
        <div className="eyebrow">
          <span>{pad(count)}</span>
          <span>Items</span>
        </div>
        <h2>In your cart</h2>
        {rows.length === 0 ? (
          <p className="cart-empty">
            Your cart is empty. <a href="#shop">Pick an object</a> and add it from its page.
          </p>
        ) : (
          <ul className="cart-list">
            {rows.map(({ id, qty, item }) => (
              <li key={id}>
                <a className="cart-thumb" href={`#${id}`} style={tagStyle(item.no)} aria-label={`Open ${item.label}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/thumbs/${id}.webp`} alt="" width={160} height={160} />
                </a>
                <div className="cart-line">
                  <strong>{item.label}</strong>
                  <small>{item.kind}</small>
                  <dl className="spec">
                    <div>
                      <dt>No.</dt>
                      <dd>{item.no}</dd>
                    </div>
                    <div>
                      <dt>Qty</dt>
                      <dd>{pad(qty)}</dd>
                    </div>
                  </dl>
                </div>
              </li>
            ))}
          </ul>
        )}
        <dl className="spec co-total">
          <div>
            <dt>Objects</dt>
            <dd>{pad(rows.length)}</dd>
          </div>
          <div>
            <dt>Items</dt>
            <dd>{pad(count)}</dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd>{DELIVERY.find((d) => d.id === delivery)!.label}</dd>
          </div>
        </dl>
      </aside>

      <dialog ref={dlg} className="co-note" aria-labelledby="co-note-t" onClose={() => setNote(false)} onClick={(e) => e.target === e.currentTarget && setNote(false)}>
        <div className="co-note-in">
          <h2 id="co-note-t">You really don&rsquo;t need this.</h2>
          <p>But you can keep the receipt.</p>
          <div className="co-note-act">
            <button
              type="button"
              className="co-save"
              onClick={async () => {
                await saveReceipt(rows, ship, delivery);
                setSaved(true);
              }}
            >
              {saved ? "Receipt saved" : "Save receipt"}
            </button>
            <button
              type="button"
              onClick={() => {
                setNote(false);
                cart.open(false);
                window.location.hash = "shop";
              }}
            >
              Back to home
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
