/**
 * What the app reads to update itself (`update.json`, beside the APK in the GitHub release), and
 * the release's notes. Run by .github/workflows/android-apk.yml:
 *   bun scripts/release-manifest.mjs <apk> <build number> <output folder>
 */
import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import changelog from '../src/i18n/locales/ar/changelog.ts';
import { decodeManifest } from '../src/features/updates/manifest.ts';

const [apk, build, out] = process.argv.slice(2);
if (!apk || !build || !out) throw new Error('Usage: release-manifest.mjs <apk> <build> <output folder>');
const { version } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
if (changelog[0].version !== version) throw new Error(`app.json is ${version}, but the changelog starts at ${changelog[0].version}: say what changed in src/i18n/locales/ar/changelog.ts`);

const manifest = {
  version, build: Number(build),
  url: `https://github.com/sadikBr/quraani/releases/download/v${version}/${basename(apk)}`,
  size: statSync(apk).size, md5: createHash('md5').update(readFileSync(apk)).digest('hex'),
  changes: changelog.slice(0, 20),
};
// Read back as the app will read it: a manifest it can't use must not be published.
const read = decodeManifest(JSON.parse(JSON.stringify(manifest)));
if (!read || read.changes.length !== manifest.changes.length) throw new Error('The app could not read this manifest');
writeFileSync(join(out, 'update.json'), `${JSON.stringify(manifest, null, 2)}\n`);

const kinds = { new: 'جديد', better: 'تحسين', fixed: 'إصلاح' };
writeFileSync(join(out, 'notes.md'), `${changelog[0].changes.map((c) => `- **${c.title}** (${kinds[c.kind]})${c.detail ? `: ${c.detail}` : ''}`).join('\n')}\n\n` +
  'ملف تثبيت «قرآني» لأندرويد. يُثبَّت فوق الإصدار السابق، وتبقى بياناتك كما هي. ومن الإصدار 1.1.0 يحدّث التطبيق نفسه.\n');
console.log(`${version} (${build}): ${manifest.size} bytes`);
