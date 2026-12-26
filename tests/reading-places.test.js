import { expect, test } from 'bun:test';
import { applyPlaces, decodePlaces, defaultPlacesState, mergePlaces, placeElsewhere } from '../src/features/quran-reader/state/reading-places';

const at = (state, device, surah, ayah, time) => applyPlaces(state, { riwayah: 'warsh', device, surah, ayah, at: time });

test('a later place on another phone is offered once, even after a page was turned here', () => {
  const mine = at(defaultPlacesState, 'phoneaa', 2, 10, 100);
  const other = at(defaultPlacesState, 'phonebb', 3, 20, 200);
  let s = mergePlaces(mine, other);
  expect(placeElsewhere(s, 'warsh', 'phoneaa', 100)).toMatchObject({ surah: 3, ayah: 20 });
  // A page turned here before the account answered does not hide it.
  s = at(s, 'phoneaa', 2, 15, 300);
  expect(placeElsewhere(s, 'warsh', 'phoneaa', 100)).toMatchObject({ surah: 3 });
  s = applyPlaces(s, { riwayah: 'warsh', device: 'phoneaa', seen: 200 });
  expect(placeElsewhere(s, 'warsh', 'phoneaa', 100)).toBeNull();
  // Next time it opens here, this phone's own is the later one.
  expect(placeElsewhere(s, 'warsh', 'phoneaa', 300)).toBeNull();
  // The other phone is offered this one's in turn; the other riwayah has nothing.
  expect(placeElsewhere(s, 'warsh', 'phonebb', 200)).toMatchObject({ surah: 2, ayah: 15 });
  expect(placeElsewhere(s, 'hafs', 'phoneaa', 0)).toBeNull();
});

test('an older place, or the same one, is not offered', () => {
  const s = mergePlaces(at(defaultPlacesState, 'phoneaa', 2, 10, 300), at(defaultPlacesState, 'phonebb', 3, 20, 200));
  expect(placeElsewhere(s, 'warsh', 'phoneaa', 300)).toBeNull();
  expect(placeElsewhere(at(s, 'phonebb', 2, 10, 900), 'warsh', 'phoneaa', 300)).toBeNull();
});

test('merging keeps each phone\'s latest and reads back whole', () => {
  const a = at(at(defaultPlacesState, 'phoneaa', 2, 10, 100), 'phonebb', 5, 5, 50), b = at(defaultPlacesState, 'phonebb', 6, 6, 60);
  expect(mergePlaces(a, b)).toEqual(mergePlaces(b, a));
  expect(mergePlaces(a, b).riwayat.warsh.phonebb.surah).toBe(6);
  expect(decodePlaces(JSON.stringify(a))).toEqual(a);
  let many = defaultPlacesState;
  for (let i = 0; i < 9; i++) many = at(many, `device${i}`, 1, 1, i);
  expect(Object.keys(many.riwayat.warsh)).toHaveLength(6);
});
