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

  // Composed like the v3 product tags, on white: a punched hole, a frame whose top and bottom rules run past it,
  // R / T / R down both margins, a bold title with a light line under it, the items as the "drawing" with
  // dimension lines, and a spec block (labels top-left, values right) beside a BRAND cell holding the logo.
  // Laid out on a 32px grid (28 cells wide, the same cell as the cart and checkout panels) and drawn at 3x,
  // so the saved PNG stays sharp when zoomed or printed. Rules sit on grid lines; text hangs its cap from a line
  // or stands its baseline on one (TWK Burns cap height .72em).
  const G = 32, W = 28 * G, lineH = 5 * G, TH = 3 * G, S = 3, CAP = 0.72;
  const FL = 2 * G, FR = W - 2 * G; // the frame
  const CL = 3 * G, CR = W - 3 * G; // title and subtitle, one cell inside it
  const IL = 4 * G; // items, one cell further in for the vertical dimension line
  const name = [ship.first, ship.last].filter(Boolean).join(" ");
  const place = [ship.city, ship.region].filter(Boolean).join(", ");
  const now = new Date();
  const no = `RTR-RCT-${now.getFullYear() % 100}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const specs: [string, string][] = [
    ["RECEIPT", no],
    ["DATE", now.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })],
    ["OBJECTS", pad(rows.length)],
    ["ITEMS", pad(rows.reduce((n, r) => n + r.qty, 0))],
    ["DELIVERY", DELIVERY.find((d) => d.id === delivery)?.label ?? "Standard"],
    ...(name || place ? ([["SHIP TO", [name, place].filter(Boolean).join(" / ")]] as [string, string][]) : []),
    ["PAID", "NOTHING"],
  ];

  // the subtitle under the title: the thank-you line in blue, then the offer with its code in blue, wrapped to the content width
  const sub = 22;
  const measure = document.createElement("canvas").getContext("2d")!;
  measure.font = F(35, sub);
  const words: { w: string; blue: boolean }[][] = [
    "We hope you enjoy your idioms!".toUpperCase().split(" ").map((w) => ({ w, blue: true })),
    "As our thank you, please enjoy 15% off your next order with us:".toUpperCase().split(" ").map((w) => ({ w, blue: false })).concat({ w: "XJWELV34", blue: true }),
  ];
  const subLines: { w: string; blue: boolean }[][] = [];
  for (const para of words) {
    let line: typeof para = [];
    for (const word of para) {
      const t = [...line, word].map((p) => p.w).join(" ");
      if (line.length && measure.measureText(t).width > CR - CL) { subLines.push(line); line = [word]; }
      else line.push(word);
    }
    subLines.push(line);
  }

  // rows of cells: 2 margin, title 3 (cap hangs from line 3, stands on 5), subtitle one line each,
  // a clear line, column heads, the items at 5 cells each, the horizontal dimension (2), a clear line,
  // the spec block at 2 cells a row, and 2 below the frame
  const itemsTop = (6 + subLines.length + 2) * G;
  const itemsEnd = itemsTop + rows.length * lineH;
  const tableTop = itemsEnd + 3 * G;
  const FB = tableTop + specs.length * 2 * G; // frame bottom
  const H = FB + 2 * G;

  const c = document.createElement("canvas");
  c.width = W * S;
  c.height = H * S;
  const x = c.getContext("2d")!;
  x.scale(S, S);
  x.imageSmoothingQuality = "high";
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, W, H);
  // the tag grid, inside the frame
  x.strokeStyle = "rgba(51,51,51,.09)";
  x.lineWidth = 0.6;
  for (let i = FL; i <= FR; i += G) { x.beginPath(); x.moveTo(i, 2 * G); x.lineTo(i, FB); x.stroke(); }
  for (let j = 2 * G; j <= FB; j += G) { x.beginPath(); x.moveTo(FL, j); x.lineTo(FR, j); x.stroke(); }

  const hline = (y: number, x0: number, x1: number, w = 1) => { x.fillStyle = ink; x.fillRect(x0, y, x1 - x0, w); };
  const vline = (xx: number, y0: number, y1: number, w = 1) => { x.fillStyle = ink; x.fillRect(xx, y0, w, y1 - y0); };
  // `at` is the left edge for left-aligned text, the right edge for right-aligned, the middle for centred
  const text = (s: string, px: number, y: number, w = 55, align: CanvasTextAlign = "left", col = ink, at = align === "right" ? CR : CL) => {
    x.font = F(w, px);
    x.fillStyle = col;
    x.textAlign = align;
    x.fillText(s.toUpperCase(), at, y); // every line on the receipt is set in capitals
  };
  // the largest size up to `px` at which the line fits in `max`
  const fit = (s: string, px: number, w: number, max: number) => {
    let p = px;
    x.font = F(w, p);
    while (p > 8 && x.measureText(s.toUpperCase()).width > max) { p -= 1; x.font = F(w, p); }
    return p;
  };
  const load = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => {});
    return img.naturalWidth ? img : null;
  };

  // frame: the top and bottom rules run a cell past the sides, as on the tags
  hline(2 * G, G, W - G);
  hline(FB, G, W - G);
  vline(FL, 2 * G, FB);
  vline(FR, 2 * G, FB + 1);
  // R / T / R down both margins, one letter to each third of the frame, ticks between them
  {
    const len = (FB - 2 * G) / G;
    const a = 2 * G + Math.round(len / 3) * G, b = 2 * G + Math.round((2 * len) / 3) * G;
    [a, b].forEach((y) => { hline(y, G, FL); hline(y, FR, W - G); });
    const lp = 56;
    [[2 * G, a, "R"], [a, b, "T"], [b, FB, "R"]].forEach(([y0, y1, l]) => {
      const mid = ((y0 as number) + (y1 as number)) / 2 + (CAP * lp) / 2;
      text(l as string, lp, mid, 170, "center", ink, G);
      text(l as string, lp, mid, 170, "center", ink, W - G);
    });
  }
  // the punched hole, cut through the paper over the top rule
  x.save();
  x.globalCompositeOperation = "destination-out";
  x.beginPath(); x.arc(W / 2, 1.5 * G, G, 0, Math.PI * 2); x.fill();
  x.restore();
  x.strokeStyle = "rgba(51,51,51,.35)";
  x.lineWidth = 0.6;
  x.beginPath(); x.arc(W / 2, 1.5 * G, G - 0.3, 0, Math.PI * 2); x.stroke();

  // title: two cells of cap height, hanging from line 3 and standing on line 5; the subtitle stands one line each below
  text("THANK YOU", (2 * G) / CAP, 5 * G, 170);
  subLines.forEach((line, i) => {
    let at = CL;
    const y = (6 + i) * G;
    line.forEach((p, k) => {
      const s = (k ? " " : "") + p.w;
      text(s, sub, y, 35, "left", p.blue ? blue : ink, at);
      x.font = F(35, sub);
      at += x.measureText(s).width;
    });
  });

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

  // a QR code per item, linking back to its product tab: ink modules on a white square, 3 cells like the picture.
  // Modules snap to whole device pixels at the 3x export so they stay crisp and scannable.
  // Always the live site, wherever the receipt is made, so the codes match the printed ones in qr-codes/.
  const qr = (id: string, qx: number, qy: number) => {
    const code = QRCode.create(`${SITE}#${id}`, { errorCorrectionLevel: "M" });
    const n = code.modules.size, quiet = 2;
    const cell = Math.floor((TH * S) / (n + 2 * quiet)) / S;
    const off = (TH - cell * n) / 2;
    x.fillStyle = "#ffffff";
    x.fillRect(qx, qy, TH, TH);
    x.strokeStyle = ink;
    x.lineWidth = 1;
    x.strokeRect(qx + 0.5, qy + 0.5, TH - 1, TH - 1);
    x.fillStyle = ink;
    for (let r = 0; r < n; r++)
      for (let k = 0; k < n; k++)
        if (code.modules.get(r, k)) x.fillRect(qx + off + k * cell, qy + off + r * cell, cell, cell);
  };

  // a dimension line from (x0,y0) to (x1,y1) with the tags' slashed ends and short extension lines
  const dim = (x0: number, y0: number, x1: number, y1: number) => {
    x.strokeStyle = ink;
    x.lineWidth = 0.75;
    const vert = x0 === x1, e = G / 3, t = G / 5;
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    [[x0, y0], [x1, y1]].forEach(([px, py]) => {
      x.beginPath();
      if (vert) { x.moveTo(px - e, py); x.lineTo(px + e, py); } else { x.moveTo(px, py - e); x.lineTo(px, py + e); }
      x.moveTo(px - t, py + t); x.lineTo(px + t, py - t);
      x.stroke();
    });
  };

  // items: column heads stand on the line above the first item, then 5-cell rows with a 3-cell picture one cell in.
  // The QR column is the last 3 cells; quantity right-aligns one cell to its left.
  const qrX = CR - TH, qtyR = qrX - G;
  text("ITEM", 12, itemsTop - G, 90, "left", ink, IL);
  text("QTY", 12, itemsTop - G, 90, "right", ink, qtyR);
  text("SCAN", 12, itemsTop - G, 90, "right");
  rows.forEach(({ item, qty }, i) => {
    const y = itemsTop + i * lineH;
    hline(y, IL, CR);
    thumb(thumbs[i], item.no, IL, y + G);
    const tx = IL + TH + G;
    const np = fit(item.label, 26, 150, qtyR - 2 * G - tx);
    text(item.label, np, y + G + CAP * np, 150, "left", ink, tx); // hangs from the picture's top line
    text(item.kind, 17, y + 3 * G, 35, "left", ink, tx);
    text(item.no, 13, y + 4 * G, 70, "left", blue, tx); // stands on the picture's bottom line
    text(pad(qty), 40, y + G + CAP * 40, 25, "right", ink, qtyR);
    qr(item.id, qrX, y + G);
  });
  hline(itemsEnd, IL, CR);
  // dimension lines, as on the tags: objects down the left of the list, items under it
  if (rows.length) {
    dim(CL, itemsTop, CL, itemsEnd);
    x.save();
    x.translate(CL - G / 2 + (CAP * 12) / 2, (itemsTop + itemsEnd) / 2);
    x.rotate(-Math.PI / 2);
    text(`${pad(rows.length)} OBJECTS`, 12, 0, 55, "center", ink, 0);
    x.restore();
    dim(IL, itemsEnd + G, CR, itemsEnd + G);
    text(`${specs[3][1]} ITEMS`, 12, itemsEnd + 2 * G, 55, "center", ink, (IL + CR) / 2);
  }

  // spec block: 2-cell rows across the left 15 cells, labels hang from each row's top line, values stand on its bottom line;
  // the BRAND cell beside it takes the rest of the frame, the logo standing on the frame's bottom line
  const BX = FL + 15 * G;
  hline(tableTop, FL, FR);
  vline(BX, tableTop, FB);
  specs.forEach(([k, v], i) => {
    const y = tableTop + i * 2 * G;
    if (i) hline(y, FL, BX);
    text(k, 12, y + CAP * 12 + 5, 70, "left", ink, FL + 6);
    const vp = fit(v, 30, 30, BX - FL - 2 * G);
    text(v, vp, y + 2 * G - 6, 30, "right", ink, BX - 8);
  });
  text("BRAND", 12, tableTop + CAP * 12 + 5, 70, "left", ink, BX + 6);
  // logo: the site header's logo (R mark and wordmark), rasterised large so it stays crisp at 3x
  // (rendered from the Logo component itself, since the header is not on the page during checkout)
  {
    const markup = renderToStaticMarkup(<Logo />);
    const vb = (markup.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 300 120").split(/[\s,]+/).map(Number);
    const src = markup
      .replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="${Math.round((2400 * vb[3]) / vb[2])}"`)
      .replace(/currentColor/g, ink);
    const logo = await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(src));
    if (logo) {
      const lw = FR - BX - 2 * G, lh = (logo.naturalHeight / logo.naturalWidth) * lw;
      x.drawImage(logo, BX + G, FB - G - lh, lw, lh);
    }
  }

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
