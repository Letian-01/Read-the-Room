// What comes in each product's box, for the "What's included" section on its page:
// the folded shipping box (from the die cut in the library's Packaging folder), the product tag
// (Product tags/product-tag-v3_RTR-*.png), the room's small tag (front and back), and the product,
// drawn as the line art on its tag. Box numbers are measured from each die cut's dieline and skin
// layers (points, 72 to the inch); `art` is where the drawing sits on the tag PNG, in its pixels.
import type { BoxSpec } from "./scenes/blindbox";

export type Included = {
  tag: string;          // product tag number, public/included/tag-<tag>.png
  room: string;         // small tags: public/included/<room>-small-front.png / -back.png
  product: string;      // the product's caption line
  boxLine: string;      // the box's caption line
  art: [number, number, number, number] | null;   // line art crop on the tag; null: drawn by hand (the blind)
  box: BoxSpec;
};

export const INCLUDED: Record<string, Included> = {
  blind: {
    tag: "RTR-BED-02", room: "bedroom", product: "Vinyl blind, 40″ x 60″", boxLine: "Folded board, 41″ x 6″ x 3″",
    art: null,
    box: { print: "/included/box-blind.svg", vb: [7093.86, 1075.31], X: [206.06, 3158.06, 3590.06, 6542.06, 6974.06], Y: [429.65, 645.65], flap: [253.52, 253.53], inset: 7.78 },
  },
  pillow: {
    tag: "RTR-BED-01", room: "bedroom", product: "Silk pillowcase, 20″ x 30″", boxLine: "Folded board, 10.5″ x 10.5″ x 1.5″",
    art: [100, 360, 750, 1240],
    box: { print: "/included/box-pillow.svg", vb: [3861.87, 1426.78], X: [462.07, 1218.07, 1974.07, 2730.54, 3486.07], Y: [659.39, 767.39], flap: [396.0, 396.0], inset: 7.3 },
  },
  scales: {
    tag: "RTR-BED-03", room: "bedroom", product: "Silk pillowcase, 20″ x 30″", boxLine: "Folded board, 10.5″ x 10.5″ x 1.5″",
    art: [100, 360, 750, 1240],
    box: { print: "/included/box-scales.svg", vb: [3861.87, 1426.78], X: [462.07, 1218.07, 1974.07, 2730.54, 3486.07], Y: [659.39, 767.39], flap: [396.0, 396.0], inset: 7.3 },
  },
  coaster: {
    tag: "RTR-LIV-02", room: "living", product: "Vinyl coaster and glass, 4″ x 4″ x 3.75″", boxLine: "Folded board, 11.5″ x 7″ x 9.5″",
    art: [100, 555, 745, 1165],
    box: { print: "/included/box-coaster.svg", vb: [3288.48, 1426.78], X: [359.73, 1187.73, 1691.73, 2519.73, 3023.73], Y: [371.39, 1055.39], flap: [240.86, 240.86], inset: 18.51 },
  },
  switch: {
    tag: "RTR-LIV-01", room: "living", product: "Nylon switch plate, 4″ x 6″", boxLine: "Folded board, 7″ x 5″ x 4″",
    art: [135, 470, 450, 845],
    box: { print: "/included/box-switch.svg", vb: [2109.57, 893.75], X: [215.33, 719.33, 1079.33, 1583.33, 1943.33], Y: [302.88, 590.88], flap: [146.61, 146.61], inset: 11.27 },
  },
  rotary: {
    tag: "RTR-LIV-03", room: "living", product: "Plastic rotary phone, 6″ x 6″ x 9″", boxLine: "Folded board, 11″ x 8″ x 8″",
    art: [105, 500, 750, 1115],
    box: { print: "/included/box-rotary.svg", vb: [3148.15, 1206.67], X: [255.17, 1047.17, 1623.17, 2415.17, 2991.17], Y: [315.33, 891.33], flap: [230.38, 230.39], inset: 17.71 },
  },
  terms: {
    tag: "RTR-ENT-01", room: "entry", product: "Polyester doormat, 24″ x 36″", boxLine: "Folded board, 25″ x 7″ x 7″",
    art: [150, 435, 935, 1600],
    box: { print: "/included/box-terms.svg", vb: [5309.54, 1426.78], X: [393.43, 2193.43, 2697.43, 4497.73, 5001.43], Y: [461.58, 965.58], flap: [253.41, 253.42], inset: 18.51 },
  },
  doormat: {
    tag: "RTR-ENT-03", room: "entry", product: "Polyester doormat, 24″ x 36″", boxLine: "Folded board, 25″ x 7″ x 7″",
    art: [150, 435, 935, 1600],
    box: { print: "/included/box-doormat.svg", vb: [5309.54, 1426.78], X: [393.43, 2193.43, 2697.43, 4497.73, 5001.43], Y: [461.58, 965.58], flap: [253.41, 253.42], inset: 18.51 },
  },
  mailbox: {
    tag: "RTR-ENT-02", room: "entry", product: "Steel and wood mailbox, 17″ x 7″ x 33″", boxLine: "Folded board, 59″ x 19″ x 9″",
    art: [110, 400, 950, 1565],
    box: { print: "/included/box-mailbox.svg", vb: [12206.08, 2752.63], X: [542.27, 4790.27, 6158.27, 10405.8, 11774.7], Y: [1053.7, 1694.9], flap: [600.83, 604.86], inset: 43.68 },
  },
  cookiejar: {
    tag: "RTR-KIT-01", room: "kitchen", product: "Glass cookie jar, 6″ x 9″", boxLine: "Folded board, 8″ x 8″ x 11″",
    art: [140, 495, 705, 1075],
    box: { print: "/included/box-cookiejar.svg", vb: [2878.27, 1860.2], X: [354.64, 930.64, 1506.64, 2082.64, 2658.64], Y: [534.1, 1326.1], flap: [276.94, 276.94], inset: 12.88 },
  },
  mug: {
    tag: "RTR-KIT-02", room: "kitchen", product: "Ceramic mug, 4″ x 5″", boxLine: "Folded board, 6″ x 6″ x 7″",
    art: [95, 400, 545, 845],
    box: { print: "/included/box-mug.svg", vb: [2287.45, 1426.78], X: [302.7, 734.7, 1166.7, 1598.7, 2030.7], Y: [461.39, 965.39], flap: [193.57, 193.58], inset: 9.66 },
  },
  pods: {
    tag: "RTR-OBJ-01", room: "object", product: "Earphones and case, 2″ x 2″", boxLine: "Folded board, 2.25″ x 2.25″ x 1.25″",
    art: [110, 445, 525, 845],
    box: { print: "/included/box-pods.svg", vb: [762.45, 417.26], X: [64.9, 226.9, 388.9, 550.9, 712.9], Y: [163.63, 253.63], flap: [81.24, 81.25], inset: 3.62 },
  },
  gum: {
    tag: "RTR-OBJ-02", room: "object", product: "Gum advent calendar, 5″ x 1″ x 3.3″", boxLine: "Folded board, 2.25″ x 2.25″ x 1.25″",
    art: [135, 305, 475, 845],
    box: { print: "/included/box-gum.svg", vb: [762.45, 417.26], X: [64.9, 226.9, 388.9, 550.9, 712.9], Y: [163.63, 253.63], flap: [81.24, 81.25], inset: 3.62 },
  },
  umbrella: {
    tag: "RTR-OBJ-03", room: "object", product: "Stick umbrella, 37″", boxLine: "Folded board, 38.5″ x 5″ x 4″",
    art: [350, 395, 755, 1725],
    box: { print: "/included/box-umbrella.svg", vb: [7093.86, 1426.78], X: [458.06, 3230.06, 3590.06, 6362.06, 6722.06], Y: [569.39, 857.39], flap: [253.52, 253.52], inset: 7.78 },
  },
};
