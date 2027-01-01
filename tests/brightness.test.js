import { expect, test } from 'bun:test';
import { decodeLevel, encodeLevel, railOf, screenOf } from '../src/features/brightness/level';

test('the rail goes from the dimmest the screen allows to the brightest, never to nothing', () => {
  expect(screenOf(0)).toBe(0.01);
  expect(screenOf(1)).toBe(1);
  let before = 0;
  for (let i = 0; i <= 100; i++) { const screen = screenOf(i / 100); expect(screen).toBeGreaterThanOrEqual(before); before = screen; }
  // Half of the rail is for the dim shades.
  expect(screenOf(0.5)).toBeLessThan(0.25);
});
test('the phone\'s brightness is shown at the place that gives it', () => {
  for (const screen of [0.02, 0.2, 0.5, 1]) expect(screenOf(railOf(screen))).toBeCloseTo(screen, 6);
  expect(railOf(-1)).toBe(0);
  expect(railOf(3)).toBe(1);
});
test('what is kept comes back; anything else follows the phone', () => {
  for (const level of [null, 0, 0.25, 1]) expect(decodeLevel(encodeLevel(level))).toBe(level);
  for (const raw of [null, '', 'x', '-1', '2', 'NaN']) expect(decodeLevel(raw)).toBeNull();
});
