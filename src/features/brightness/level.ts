/**
 * How bright the app is: a share of the rail, 1 with nothing over it, which is how it starts, down
 * to 0, under the darkest shade. Pure; tested in `tests/brightness.test.js`.
 */
export const BRIGHTNESS_KEY = 'shade:v1';
export const BRIGHTEST = 1;

/** Dark, and never black: the page can still be read, and the rail found again. */
const DARKEST = 0.8;
/** How black the shade is at a place on the rail. */
export const shadeOf = (level: number) => DARKEST * (1 - Math.max(0, Math.min(1, level)));

export function decodeLevel(raw: string | null): number {
  const value = Number(raw || NaN);
  return value >= 0 && value <= 1 ? value : BRIGHTEST;
}
export const encodeLevel = (level: number) => String(Math.round(level * 1000) / 1000);
