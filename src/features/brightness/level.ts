/**
 * How bright the screen is in the app alone: a share of the rail (0 the dimmest, 1 the brightest),
 * or null, as bright as the phone, until it is first set. Pure; tested in `tests/brightness.test.js`.
 */
export type Level = number | null;
export const BRIGHTNESS_KEY = 'brightness:v1';

/** Never quite off: some screens go black at nothing. */
const LEAST = 0.01;
/** The eye tells the dark shades apart better than the light ones: the rail gives them more of its length. */
const CURVE = 2.2;
/** The window's brightness for a place on the rail. */
export const screenOf = (level: number) => Math.max(LEAST, Math.min(1, level) ** CURVE);
/** The place on the rail of a brightness of the screen. */
export const railOf = (screen: number) => Math.max(0, Math.min(1, screen)) ** (1 / CURVE);

export function decodeLevel(raw: string | null): Level {
  const value = raw === null ? NaN : Number(raw || NaN);
  return value >= 0 && value <= 1 ? value : null;
}
export const encodeLevel = (level: Level) => level === null ? '' : String(Math.round(level * 1000) / 1000);
