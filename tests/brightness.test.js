import { expect, test } from 'bun:test';
import { decodeLevel, encodeLevel, shadeOf } from '../src/features/brightness/level';

test('the rail goes from nothing over the app to a dark shade, never to black', () => {
  expect(shadeOf(1)).toBe(0);
  expect(shadeOf(0.5)).toBeCloseTo(0.4, 6);
  expect(shadeOf(0)).toBe(0.8);
  expect(shadeOf(-1)).toBe(0.8);
  expect(shadeOf(3)).toBe(0);
});
test('what is kept comes back; anything else has nothing over the app', () => {
  for (const level of [0, 0.25, 1]) expect(decodeLevel(encodeLevel(level))).toBe(level);
  for (const raw of [null, '', 'x', '-1', '2', 'NaN']) expect(decodeLevel(raw)).toBe(1);
});
