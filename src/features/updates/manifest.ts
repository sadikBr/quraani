/**
 * What the release workflow says of the latest version (`update.json`, beside the APK in the
 * GitHub release; made by `scripts/release-manifest.mjs`). Pure, tested in `tests/updates.test.js`.
 */
export const CHANGE_KINDS = ['new', 'better', 'fixed'] as const;
export type ChangeKind = typeof CHANGE_KINDS[number];
export interface Change { kind: ChangeKind; title: string; detail?: string }
export interface VersionChanges { version: string; date: string; changes: readonly Change[] }
export interface UpdateManifest {
  version: string;
  /** Android's version code: what says which of two is newer. */
  build: number;
  url: string;
  size: number;
  md5: string;
  /** What changed, the latest version first, several versions back. */
  changes: VersionChanges[];
}

export const MANIFEST_URL = 'https://github.com/sadikBr/quraani/releases/latest/download/update.json';
const APK_URL = /^https:\/\/github\.com\/sadikBr\/quraani\/releases\/download\/[\w.-]+\/[\w.-]+\.apk$/;
const isVersion = (value: unknown): value is string => typeof value === 'string' && /^\d+\.\d+\.\d+$/.test(value);
const text = (value: unknown, limit: number) => typeof value === 'string' ? value.trim().slice(0, limit) : '';

function decodeVersion(value: unknown): VersionChanges | null {
  const v = value as Partial<VersionChanges> | null;
  if (!v || !isVersion(v.version) || typeof v.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.date) || !Array.isArray(v.changes)) return null;
  const changes = v.changes.flatMap((c: Partial<Change> | null) => {
    const title = text(c?.title, 120), detail = text(c?.detail, 400);
    return title && CHANGE_KINDS.includes(c?.kind as ChangeKind) ? [{ kind: c!.kind as ChangeKind, title, ...(detail ? { detail } : {}) }] : [];
  });
  return { version: v.version, date: v.date, changes: changes.slice(0, 30) };
}

/** Reads the manifest; null when it isn't one (or its APK isn't this app's release). */
export function decodeManifest(value: unknown): UpdateManifest | null {
  const m = value as Partial<UpdateManifest> | null;
  if (!m || !isVersion(m.version) || !Number.isSafeInteger(m.build) || m.build! < 1 || typeof m.url !== 'string' || !APK_URL.test(m.url) ||
    !Number.isSafeInteger(m.size) || m.size! < 1 || typeof m.md5 !== 'string' || !/^[0-9a-f]{32}$/.test(m.md5)) return null;
  return { version: m.version, build: m.build!, url: m.url, size: m.size!, md5: m.md5,
    changes: (Array.isArray(m.changes) ? m.changes : []).map(decodeVersion).filter((v): v is VersionChanges => !!v).slice(0, 20) };
}

/** -1, 0 or 1, as `a` is older than, the same as, or newer than `b`. */
export function compareVersions(a: string, b: string): number {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0) ? -1 : 1;
  return 0;
}
/** An offer put off: the build offered, and when. */
export interface Later { build: number; at: number }
/** How long "later" puts an offer off. */
export const LATER_MS = 24 * 3600_000;
/** Whether to offer `manifest` when the app opens: it is newer than what runs, and was not put off within the day. A newer one still is offered at once. */
export function toOffer(manifest: UpdateManifest | undefined, installed: number, later: Later | undefined, now: number): boolean {
  if (!manifest || manifest.build <= installed) return false;
  // A clock set back since then puts nothing off.
  return !later || later.build !== manifest.build || now - later.at >= LATER_MS || now < later.at;
}
/** What changed after version `from`, up to `to`: what someone on `from` gets. */
export const changesBetween = (all: readonly VersionChanges[], from: string, to: string) =>
  all.filter((v) => compareVersions(v.version, from) > 0 && compareVersions(v.version, to) <= 0 && v.changes.length);
