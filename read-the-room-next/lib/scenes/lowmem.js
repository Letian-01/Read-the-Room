// Phones and tablets (iPhone Safari above all) give a page far less graphics memory than a desktop.
// With every product viewer alive at once (each its own WebGL canvas), the full desktop settings came
// to over 1 GB of GPU memory, and iOS kills the page ("A problem repeatedly occurred").
// On these devices the viewers run lighter: no multisampling, a smaller shadow map, textures at most
// 1024 px, and the shop cards' off-screen canvases at 1.5x (the product on stage keeps up to 2x).
export const LOWMEM = typeof navigator !== 'undefined' && (
  /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||   // iPadOS reports itself as a Mac
  (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) ||
  (navigator.deviceMemory || 8) <= 4
);
export const SHADOW_SIZE = LOWMEM ? 1024 : 2048;
export const MAX_TEXTURE = 1024;
