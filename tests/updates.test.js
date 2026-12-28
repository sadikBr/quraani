import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import changelog from '../src/i18n/locales/ar/changelog';
import { changesBetween, compareVersions, decodeManifest, LATER_MS, toOffer } from '../src/features/updates/manifest';

const app = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
const manifest = { version: '1.2.0', build: 12, url: 'https://github.com/sadikBr/quraani/releases/download/v1.2.0/quraani-v1.2.0.apk', size: 1000, md5: 'a'.repeat(32), changes: changelog.slice(0, 20) };

test('the version to publish says what it changed', () => {
  expect(changelog[0].version).toBe(app.version);
  expect(changelog[0].changes.length).toBeGreaterThan(0);
  for (let i = 1; i < changelog.length; i++) expect(compareVersions(changelog[i].version, changelog[i - 1].version)).toBe(-1);
});
test('the app may ask Android to install its update', () => {
  expect(app.android.permissions).toContain('android.permission.REQUEST_INSTALL_PACKAGES');
});
test('versions are compared by number', () => {
  expect(compareVersions('1.10.0', '1.9.3')).toBe(1);
  expect(compareVersions('1.1.0', '1.1.0')).toBe(0);
  expect(compareVersions('0.9.9', '1.0.0')).toBe(-1);
});
test('whoever skipped versions is told what all of them brought', () => {
  const all = ['1.3.0', '1.2.0', '1.1.0', '1.0.0'].map((version) => ({ version, date: '2026-12-26', changes: [{ kind: 'new', title: version }] }));
  expect(changesBetween(all, '1.1.0', '1.3.0').map((v) => v.version)).toEqual(['1.3.0', '1.2.0']);
  expect(changesBetween(all, '1.3.0', '1.3.0')).toEqual([]);
});
test('a manifest is read whole, and only from this app\'s releases', () => {
  expect(decodeManifest(JSON.parse(JSON.stringify(manifest)))).toEqual(manifest);
  for (const bad of [null, 'x', {}, { ...manifest, url: 'https://example.com/a.apk' }, { ...manifest, url: `${manifest.url}?x=1` }, { ...manifest, url: 'https://github.com/sadikBr/quraani/releases/download/../../../../evil/x.apk' },
    { ...manifest, build: 0 }, { ...manifest, md5: 'z' }, { ...manifest, size: '10' }, { ...manifest, version: '1.2' }]) expect(decodeManifest(bad)).toBeNull();
  expect(decodeManifest({ ...manifest, changes: [{ version: 'x' }, { version: '1.2.0', date: '2026-01-01', changes: [{ kind: 'odd', title: 'x' }, { kind: 'new', title: ' ok ' }] }] }).changes)
    .toEqual([{ version: '1.2.0', date: '2026-01-01', changes: [{ kind: 'new', title: 'ok' }] }]);
});
test('a newer version is offered when the app opens, and put off for a day when asked', () => {
  const now = 1_800_000_000_000;
  expect(toOffer(manifest, 11, undefined, now)).toBe(true);
  expect(toOffer(manifest, 12, undefined, now)).toBe(false);
  expect(toOffer(undefined, 11, undefined, now)).toBe(false);
  const later = { build: 12, at: now };
  expect(toOffer(manifest, 11, later, now + 60_000)).toBe(false);
  expect(toOffer(manifest, 11, later, now + LATER_MS)).toBe(true);
  // A newer one still does not wait, nor does a clock set back.
  expect(toOffer({ ...manifest, build: 13 }, 11, later, now + 60_000)).toBe(true);
  expect(toOffer(manifest, 11, later, now - 60_000)).toBe(true);
});
test('a downloaded file is in its place before it is used', () => {
  // `File.move` answers later (SDK 57): what looks for the file at once would not find it.
  const src = new URL('../src/', import.meta.url);
  for (const name of readdirSync(src, { recursive: true })) if (/\.tsx?$/.test(name)) expect([name, /\bpart\.move\(/.test(readFileSync(new URL(name, src), 'utf8'))]).toEqual([name, false]);
});
