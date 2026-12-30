/** Pure colour helpers (no React Native import, so tests and theme code can use them). */
/** Colour with alpha, from a #RRGGBB palette value. */
export function withAlpha(color: string, alpha: number) {
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')}` : color;
}

export function isDarkColor(color: string) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (!m) return false;
  const [r, g, b] = m.slice(1).map(x => parseInt(x, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

/** Blend `b` into `a` by `amount` (0–1); both #RRGGBB. */
export function mixColor(a: string, b: string, amount: number) {
  const pa = /^#([0-9a-f]{6})$/i.exec(a)?.[1], pb = /^#([0-9a-f]{6})$/i.exec(b)?.[1];
  if (!pa || !pb) return a;
  return '#' + [0, 2, 4].map(i => Math.round(parseInt(pa.slice(i, i + 2), 16) * (1 - amount) + parseInt(pb.slice(i, i + 2), 16) * amount).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** WCAG contrast ratio of two #RRGGBB colours (1 to 21); 1 for anything else. */
export function contrastRatio(a: string, b: string) {
  const luminance = (color: string) => {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(color);
    if (!m) return null;
    const [r, g, bl] = m.slice(1).map((x) => { const c = parseInt(x, 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = luminance(a), lb = luminance(b);
  if (la === null || lb === null) return 1;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** A colour taken toward black or white until it reads on `ground`. */
export function legible(color: string, ground: string) {
  const toward = isDarkColor(ground) ? '#FFFFFF' : '#000000';
  let made = color;
  for (let share = 0.08; contrastRatio(made, ground) < 4.5 && share < 1; share += 0.08) made = mixColor(color, toward, share);
  return made;
}

// ---- OKLCH: steps of lightness and strength that look even whatever the hue.
const toLight = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const gamma = (v: number) => v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
function toLinear(L: number, C: number, hue: number): [number, number, number] {
  const a = C * Math.cos(hue * Math.PI / 180), b = C * Math.sin(hue * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** The strongest a hue can be at a lightness on a screen. */
export function strongest(L: number, hue: number) {
  let low = 0, high = 0.4;
  for (let i = 0; i < 14; i++) { const mid = (low + high) / 2; if (toLinear(L, mid, hue).every((v) => v > -0.0005 && v < 1.0005)) low = mid; else high = mid; }
  return low;
}
export function oklch(L: number, C: number, hue: number) {
  return `#${toLinear(L, Math.min(C, strongest(L, hue)), hue).map((v) => Math.round(gamma(Math.max(0, Math.min(1, v))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
export function fromHex(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => toLight(parseInt(color.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C: Math.hypot(A, B), hue: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
/** The reds, ambers and golds, which brown shades; the others are shaded by their own colour. */
export const isWarm = (hue: number) => hue > 330 || hue < 110;
