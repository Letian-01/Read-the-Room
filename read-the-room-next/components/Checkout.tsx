"use client";

// Checkout: a real shipping form beside a summary of the cart, drawn like a product tag.
// Continuing to payment opens a note instead, where the cart can be kept as a receipt.
// Nothing typed here leaves the browser.

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import QRCode from "qrcode";
import { renderToStaticMarkup } from "react-dom/server";
import Logo from "./Logo";
import { cart, useCart } from "./cartStore";
import type { CartItem } from "./Cart";

// The public address the receipt's QR codes link to (one per product tab, e.g. SITE + "#mug").
const SITE = "https://read-the-room-chi.vercel.app/";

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

// ---------- the receipt: drawn on a canvas in the house style, previewed, then saved as a PNG ----------
type Receipt = { url: string; file: string };
async function drawReceipt(rows: { item: CartItem; qty: number }[], ship: Ship, delivery: string): Promise<Receipt> {
  await document.fonts.load("40px 'TWK Burns'").catch(() => {});
  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue("--c-ink").trim() || "#333333";
  const paper = css.getPropertyValue("--c-paper").trim() || "#f7f7f7";
  const blue = css.getPropertyValue("--c-blue").trim() || "#3a69a3";
  const F = (w: number, px: number) => `${w} ${px}px 'TWK Burns', Helvetica, Arial, sans-serif`;

  // laid out on a 32px grid (28 cells wide, the same cell as the cart and checkout panels) and drawn at 3x,
  // so the saved PNG stays sharp when zoomed or printed. Rules sit on grid lines and text baselines stand on them.
  const G = 32, W = 28 * G, M = 2 * G, lineH = 5 * G, TH = 3 * G, S = 3;
  const name = [ship.first, ship.last].filter(Boolean).join(" ");
  const place = [ship.city, ship.region].filter(Boolean).join(", ");
  const specs = name || place ? 5 : 4;
  // header 12 cells, items 5 cells each, spec rows 2 cells each, the thank-you lines and a bottom margin 6 cells
  const H = 12 * G + rows.length * lineH + specs * 2 * G + 6 * G;
  const c = document.createElement("canvas");
  c.width = W * S;
  c.height = H * S;
  const x = c.getContext("2d")!;
  x.scale(S, S);
  x.imageSmoothingQuality = "high";
  x.fillStyle = paper;
  x.fillRect(0, 0, W, H);
  // tag grid
  x.strokeStyle = "rgba(51,51,51,.09)";
  x.lineWidth = 0.6;
  for (let i = 0; i <= W; i += G) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += G) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }

  const rule = (y: number, w = 1) => { x.fillStyle = ink; x.fillRect(M, y, W - 2 * M, w); };
  // `at` is the left edge for left-aligned text and the right edge for right-aligned text
  const text = (s: string, px: number, y: number, w = 55, align: CanvasTextAlign = "left", col = ink, at = align === "right" ? W - M : M) => {
    x.font = F(w, px);
    x.fillStyle = col;
    x.textAlign = align;
    x.fillText(s.toUpperCase(), at, y); // every line on the receipt is set in capitals
  };
  const load = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => {});
    return img.naturalWidth ? img : null;
  };
  // each product's picture, on its tag colour and grid as in the shop
  const thumbs = await Promise.all(rows.map((r) => load(`/thumbs/${r.item.id}.webp`)));
  const TAG: Record<string, [string, string]> = { BED: ["--c-ink", "--c-paper"], LIV: ["--c-blue", "--c-paper"], ENT: ["--c-sky", "--c-paper"], OBJ: ["--c-grey", "--c-ink"], KIT: ["--c-paper", "--c-blue"] };
  const thumb = (img: HTMLImageElement | null, no: string, tx: number, ty: number) => {
    const [bg, line] = TAG[no.split("-")[1] ?? ""] ?? TAG.LIV;
    x.fillStyle = css.getPropertyValue(bg).trim() || blue;
    x.fillRect(tx, ty, TH, TH);
    x.save();
    x.globalAlpha = 0.32;
    x.strokeStyle = css.getPropertyValue(line).trim() || paper;
    x.lineWidth = 0.6;
    for (let k = 0; k <= TH; k += TH / 8) {
      x.beginPath(); x.moveTo(tx + k, ty); x.lineTo(tx + k, ty + TH); x.stroke();
      x.beginPath(); x.moveTo(tx, ty + k); x.lineTo(tx + TH, ty + k); x.stroke();
    }
    x.restore();
    if (img) x.drawImage(img, tx + TH * 0.06, ty + TH * 0.06, TH * 0.88, TH * 0.88);
  };

  // a QR code per item, linking back to its product tab: ink modules on a paper square, 3 cells like the picture.
  // Modules snap to whole device pixels at the 3x export so they stay crisp and scannable.
  // Always the live site, wherever the receipt is made, so the codes match the printed ones in qr-codes/.
  const qr = (id: string, qx: number, qy: number) => {
    const code = QRCode.create(`${SITE}#${id}`, { errorCorrectionLevel: "M" });
    const n = code.modules.size, quiet = 2;
    const cell = Math.floor((TH * S) / (n + 2 * quiet)) / S;
    const off = (TH - cell * n) / 2;
    x.fillStyle = paper;
    x.fillRect(qx, qy, TH, TH);
    x.strokeStyle = ink;
    x.lineWidth = 1;
    x.strokeRect(qx + 0.5, qy + 0.5, TH - 1, TH - 1);
    x.fillStyle = ink;
    for (let r = 0; r < n; r++)
      for (let k = 0; k < n; k++)
        if (code.modules.get(r, k)) x.fillRect(qx + off + k * cell, qy + off + r * cell, cell, cell);
  };

  // logo: the site header's logo (R mark and wordmark), rasterised large so it stays crisp at 3x;
  // four cells tall, hanging from the first line and standing on the fifth, the line the date stands on
  // (rendered from the Logo component itself, since the header is not on the page during checkout)
  {
    const markup = renderToStaticMarkup(<Logo />);
    const vb = (markup.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 300 120").split(/[\s,]+/).map(Number);
    const src = markup
      .replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="${Math.round((2400 * vb[3]) / vb[2])}"`)
      .replace(/currentColor/g, ink);
    const logo = await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(src));
    if (logo) { const h = 4 * G; x.drawImage(logo, M, G, (logo.naturalWidth / logo.naturalHeight) * h, h); }
  }
  const now = new Date();
  const no = `RTR-RCT-${now.getFullYear() % 100}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  // one line each, standing on the logo's three rows
  text("RECEIPT", 13, 3 * G, 90, "right");
  text(no, 13, 4 * G, 55, "right");
  text(now.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }).toUpperCase(), 13, 5 * G, 55, "right");

  let y = 6 * G;
  rule(y, 2);
  text("RECEIPT", 96, y + 3 * G, 30);
  y += 4 * G;
  rule(y, 2);

  // items: column heads on the next line, then 5-cell rows with a 3-cell picture one cell in.
  // The QR column is the last 3 cells; quantity right-aligns one cell to its left.
  const qrX = W - M - TH, qtyR = qrX - G;
  y += G;
  text("ITEM", 12, y, 90);
  text("QTY", 12, y, 90, "right", ink, qtyR);
  text("SCAN", 12, y, 90, "right");
  y += G;
  rows.forEach(({ item, qty }, i) => {
    rule(y);
    thumb(thumbs[i], item.no, M, y + G);
    const tx = M + TH + G;
    text(item.label.toUpperCase(), 30, y + 2 * G, 40, "left", ink, tx);
    text(item.kind, 17, y + 3 * G, 45, "left", ink, tx);
    text(item.no, 13, y + 4 * G, 70, "left", blue, tx);
    text(pad(qty), 30, y + 2 * G, 40, "right", ink, qtyR);
    qr(item.id, qrX, y + G);
    y += lineH;
  });
  rule(y, 2);

  // totals, as 2-cell spec rows: label and value stand on the middle line
  const spec = (k: string, v: string) => {
    text(k, 12, y + G, 90);
    text(v, 22, y + G, 35, "right");
    y += 2 * G;
    rule(y);
  };
  spec("OBJECTS", pad(rows.length));
  spec("ITEMS", pad(rows.reduce((n, r) => n + r.qty, 0)));
  spec("DELIVERY", (DELIVERY.find((d) => d.id === delivery)?.label ?? "Standard").toUpperCase());
  if (name || place) spec("SHIP TO", [name, place].filter(Boolean).join(" / ").toUpperCase());
  spec("PAID", "NOTHING");

  // thank-you: two large lines, then the offer with its code in blue, each standing on a line
  y += 2 * G;
  text("THANK YOU", 26, y, 40);
  text("We hope you enjoy your idioms!", 26, y + G, 40, "left", blue);
  const offer = "As our thank you, please enjoy 15% off your next order with us: ";
  text(offer, 13, y + 2 * G, 55);
  x.font = F(55, 13);
  text("XJWELV34", 13, y + 2 * G, 90, "left", blue, M + x.measureText(offer.toUpperCase()).width);

  return { url: c.toDataURL("image/png"), file: `read-the-room-receipt-${no.slice(8)}.png` };
}

export default function Checkout({ items, active }: { items: readonly CartItem[]; active: boolean }) {
  const { lines, count } = useCart();
  const [delivery, setDelivery] = useState("standard");
  const [ship, setShip] = useState<Ship>({});
  const [note, setNote] = useState(false);
  const [saved, setSaved] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const pre = useRef<HTMLDialogElement>(null);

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
  // the receipt preview opens over the note; closing the note closes it too
  useEffect(() => {
    const d = pre.current;
    if (!d) return;
    if (receipt && !d.open) d.showModal();
    if (!receipt && d.open) d.close();
  }, [receipt]);
  useEffect(() => {
    if (!note) setReceipt(null);
  }, [note]);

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
              onClick={async () => setReceipt(await drawReceipt(rows, ship, delivery))}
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

      <dialog ref={pre} className="co-note co-rcpt" aria-label="Receipt preview" onClose={() => setReceipt(null)} onClick={(e) => e.target === e.currentTarget && setReceipt(null)}>
        {receipt && (
          <>
            <div className="co-rcpt-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={receipt.url} alt="Your receipt" width={896} />
            </div>
            <div className="co-note-act">
              <button
                type="button"
                className="co-save"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = receipt.url;
                  a.download = receipt.file;
                  a.click();
                  setSaved(true);
                }}
              >
                Download
              </button>
              <button type="button" onClick={() => setReceipt(null)}>
                Back
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
