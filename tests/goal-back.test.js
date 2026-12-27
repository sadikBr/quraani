import { expect, test } from 'bun:test';
import { pagesBack } from '../src/features/plans/way-back';

const page = (name, params) => ({ name, params });
const back = (...pages) => { const n = pagesBack(pages, pages.length - 1); return n ? pages[pages.length - 1 - n].name : null; };

test('back from choosing a new goal is the page it was opened from', () => {
  expect(back(page('index'), page('home'), page('plans/new'))).toBe('home');
  expect(back(page('index'), page('plans/index'), page('plans/new'))).toBe('plans/index');
  expect(back(page('index'), page('memorization-map'), page('plans/new'))).toBe('memorization-map');
  expect(back(page('plans/new'))).toBeNull();
});
test('back from a goal is the page it was opened from, choosing included', () => {
  expect(back(page('index'), page('home'), page('plans/[id]', { id: 'a' }))).toBe('home');
  expect(back(page('home'), page('plans/new'), page('plans/[id]', { id: 'a' }))).toBe('plans/new');
  expect(back(page('plans/[id]', { id: 'a' }))).toBeNull();
});
test('back from a goal just made passes over the pages it was made on', () => {
  expect(back(page('home'), page('plans/new'), page('plans/[id]', { id: 'a', made: '1' }))).toBe('home');
  expect(back(page('plans/new'), page('plans/[id]', { id: 'a', made: '1' }))).toBeNull();
});
test('back from a goal after reading from it does not show the same goal again', () => {
  expect(back(page('home'), page('plans/[id]', { id: 'a' }), page('plans/[id]', { id: 'a' }))).toBe('home');
  expect(back(page('home'), page('plans/new'), page('plans/[id]', { id: 'a', made: '1' }), page('plans/[id]', { id: 'a' }))).toBe('home');
  expect(back(page('home'), page('plans/[id]', { id: 'b' }), page('plans/[id]', { id: 'a' }))).toBe('plans/[id]');
});
