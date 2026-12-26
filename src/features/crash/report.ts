/**
 * A crash report: what went wrong, in which version, on what kind of phone and on which screen.
 * Nothing in it says whose phone it is: no account, no location, nothing the user wrote. Pure
 * (tested in `tests/crash.test.js`); see `reporter.ts` for catching and sending.
 */
export interface CrashReport {
  /** When (ms). */
  at: number;
  /** A random id made for these reports alone, to tell one phone failing often from many failing once. */
  install: string;
  version: string; build: string; platform: string; os: string; device: string;
  screen: string;
  /** The app closed, or a screen couldn't be shown; otherwise something failed quietly. */
  fatal: boolean;
  name: string; message: string; stack: string;
}

export const CRASH_KEY = 'crash:v1';
/** Reports waiting to be sent, at most (the oldest go first). */
export const QUEUE_LIMIT = 10;
const MESSAGE = 1000, STACK = 8000;

/** Takes out what could tell something of the user: addresses, links' contents, coordinates, codes, tokens. */
export function scrub(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<email>')
    // Files on the phone keep their name alone; a link, its host.
    .replace(/\b(?:file|content):\/\/[^\s)'"]*\/([^\s/)'"]+)/g, '<file>/$1')
    .replace(/\b(https?:\/\/[^\s/?#)'"]+)[^\s)'"]*/g, '$1/…')
    .replace(/\beyJ[\w-]+(?:\.[\w-]+)*/g, '<token>')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<id>')
    .replace(/-?\b\d{1,3}\.\d{3,}\b/g, '<number>')
    .replace(/\b(plan|halaqa|student|session)-[a-z0-9-]+/g, '$1-<id>')
    .replace(/\b[\w-]{32,}\b/g, '<token>')
    // What the user writes or is called is in Arabic; the app's own words tell nothing either.
    .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\s\u060C]*/g, '<text>');
}

export function describeError(error: unknown): Pick<CrashReport, 'name' | 'message' | 'stack'> {
  const e = error as { name?: unknown; message?: unknown; stack?: unknown } | null | undefined;
  const isObject = !!e && typeof e === 'object';
  const message = scrub(String(isObject ? e.message ?? '' : error)).slice(0, MESSAGE);
  // The stack opens with the message in Hermes; its lines are what matters.
  const stack = isObject && typeof e.stack === 'string' ? e.stack.split('\n').filter((line) => /^\s*at |@/.test(line)).join('\n') : '';
  return { name: isObject && typeof e.name === 'string' && e.name ? e.name.slice(0, 80) : 'Error', message, stack: scrub(stack).slice(0, STACK) };
}

/** Failures that are no fault of the app's: no connection, or something the user or the app gave up. */
export function expected(error: unknown): boolean {
  const e = error as { name?: string; message?: string; kind?: string } | null | undefined;
  return e?.name === 'AbortError' || e?.kind === 'network' || /network request failed|failed to fetch|aborted|timed? ?out/i.test(String(e?.message ?? ''));
}

export interface CrashState { version: 1; install: string; enabled: boolean; queue: CrashReport[] }

export function decodeCrash(raw: string | null, newId: () => string): CrashState {
  try {
    const saved = JSON.parse(raw ?? 'null') as CrashState | null;
    if (saved?.version === 1 && typeof saved.install === 'string' && /^[a-z0-9-]{8,64}$/.test(saved.install)) {
      return { version: 1, install: saved.install, enabled: saved.enabled !== false, queue: Array.isArray(saved.queue) ? saved.queue.slice(-QUEUE_LIMIT) : [] };
    }
  } catch { /* Started afresh below. */ }
  return { version: 1, install: newId(), enabled: true, queue: [] };
}

/** Adds a report to those waiting; the same failure again within a minute counts once. */
export function enqueue(state: CrashState, report: CrashReport): CrashState {
  if (!state.enabled) return state;
  const last = state.queue.at(-1);
  if (last && last.message === report.message && last.stack === report.stack && report.at - last.at < 60_000) {
    // Fatal says more than quiet.
    return report.fatal && !last.fatal ? { ...state, queue: [...state.queue.slice(0, -1), report] } : state;
  }
  return { ...state, queue: [...state.queue, report].slice(-QUEUE_LIMIT) };
}
