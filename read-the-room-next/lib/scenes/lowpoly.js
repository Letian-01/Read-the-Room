// Realistic style: the old painted-pixel look is replaced by physically based materials (see real.js).
// pixelMat() and matte() keep their signatures so the scenes don't change; the material's kind is
// given as `kind`, or worked out from its name. The pixel-grid options (tex, cell, levels, lo, hi,
// mid, grad, noise, seed) no longer apply and are ignored.
import { realMat, smooth } from './real';

export function nearest(T, t){ return smooth(T, t); }

const BY_NAME = {
  Embroidery: 'silk', Cotton: 'silk', Silhouette: 'clay',
  BlackTrim: 'paint', GreySteel: 'paint', GreyTrim: 'paint', Flag: 'enamel', AdhesivePad: 'foam', Gasket: 'rubber',
  ClearTub: 'clearplastic', ClearLid: 'frosted', Label: 'paper', LogSheet: 'paper', Pencil: 'wood', Lead: 'graphite',
  CanopyTop: 'nylon', CanopyPrint: 'nylon', Shaft: 'metal', Rib: 'darkmetal', WhitePlastic: 'plastic',
};

export function pixelMat(T, { kind, name, ...rest } = {}){
  return realMat(T, kind || BY_NAME[name] || 'plastic', { name, ...rest });
}

// shorthand used by the models: a solid colour (opts was the pixel size; now only `kind` is read from it)
export const matte = (T, color, opts = {}, extra = {})=>pixelMat(T, { color, ...(typeof opts === 'number' ? {} : opts), ...extra });
