import type { AccountApi } from '@/features/account/api';
import type { CacheStorage } from '@/lib/quranpedia/cache';

/**
 * The khatma a halaqa reads together: its thirty juz', each taken by someone in it. It lives in the
 * account (two people can't take the same juz'), and the phone remembers how it last stood.
 */
export const JUZS = 30;
export interface KhatmaPart {
  juz: number;
  /** The participant who has it (none: a supervisor who isn't one). */
  student?: string;
  name: string;
  avatar?: string;
  mine: boolean;
  done: boolean;
}
export interface Khatma { id: string; number: number; startedAt: string; completedAt?: string; parts: KhatmaPart[] }
export interface KhatmaView {
  /** Whether the user supervises the halaqa: they start it, and give juz' to participants. */
  supervisor: boolean;
  /** The khatmas the halaqa has finished. */
  finished: number;
  khatma?: Khatma;
}

type Row = Record<string, unknown>;
const text = (value: unknown) => typeof value === 'string' ? value : '';

export function khatmaFrom(value: unknown): KhatmaView {
  const v = value as Row | null;
  if (!v || typeof v !== 'object' || !('khatma' in v)) throw new Error('Unreadable khatma');
  const k = v.khatma as Row | null;
  const view: KhatmaView = { supervisor: v.role === 'teacher', finished: Number(v.finished) || 0 };
  if (!k) return view;
  if (typeof k.id !== 'string') throw new Error('Unreadable khatma');
  const seen = new Set<number>();
  const parts = (Array.isArray(k.parts) ? k.parts as Row[] : []).flatMap((p): KhatmaPart[] => {
    const juz = Number(p.juz);
    if (!Number.isInteger(juz) || juz < 1 || juz > JUZS || seen.has(juz)) return [];
    seen.add(juz);
    return [{ juz, ...(text(p.student) ? { student: text(p.student) } : {}), name: text(p.name), ...(text(p.avatar) ? { avatar: text(p.avatar) } : {}), mine: p.mine === true, done: p.done === true }];
  }).sort((a, b) => a.juz - b.juz);
  return { ...view, khatma: { id: k.id, number: Number(k.number) || 1, startedAt: text(k.started_at), ...(text(k.completed_at) ? { completedAt: text(k.completed_at) } : {}), parts } };
}

export const readCount = (khatma: Khatma) => khatma.parts.filter((p) => p.done).length;
/** Each juz' as a part of a medallion: whole when read. */
export const sharesOf = (khatma: Khatma) => Array.from({ length: JUZS }, (_, i) => khatma.parts.some((p) => p.juz === i + 1 && p.done) ? 1 : 0);
export const freeCount = (khatma: Khatma) => JUZS - khatma.parts.length;

/** Why something couldn't be done, from what the account answered. */
export type KhatmaProblem = 'network' | 'taken' | 'closed' | 'unsynced' | 'failed';
export function khatmaProblem(error: unknown): KhatmaProblem {
  const e = error as { kind?: string; message?: string } | null;
  if (e?.kind === 'network') return 'network';
  const message = e?.message ?? '';
  if (/juz_taken|juz_free|not_yours/.test(message)) return 'taken';
  if (/khatma_closed/.test(message)) return 'closed';
  // A halaqa just made hasn't reached the account yet.
  if (/not_in_halaqa/.test(message)) return 'unsynced';
  return 'failed';
}

export interface KhatmaState { view?: KhatmaView; loading: boolean; busy: boolean; problem?: KhatmaProblem }
type Api = Pick<AccountApi, 'halaqaKhatma' | 'startKhatma' | 'stopKhatma' | 'takeJuz' | 'leaveJuz' | 'finishJuz'>;

/** One halaqa's khatma for one user: what the phone remembers, then what the account says; one change at a time. */
export function createKhatmaStore({ user, halaqa, api, storage }: { user: string; halaqa: string; api: Api; storage: Pick<CacheStorage, 'getItem' | 'setItem'> }) {
  const key = `halaqat:khatma:v1:${user}:${halaqa}`;
  let state: KhatmaState = { loading: true, busy: false };
  const listeners = new Set<() => void>();
  const publish = (next: Partial<KhatmaState>) => { state = { ...state, ...next }; listeners.forEach((l) => l()); };
  // Answers land in the order they were asked for: an older one never goes over a newer.
  let asked = 0, landed = 0;
  let read: Promise<void> | undefined;
  const remember = () => read ??= storage.getItem(key).then((raw) => {
    if (raw && !state.view) publish({ view: JSON.parse(raw) as KhatmaView });
  }).catch(() => {});
  async function ask(request: () => Promise<unknown>) {
    const turn = ++asked;
    const view = khatmaFrom(await request());
    if (turn < landed) return;
    landed = turn;
    publish({ view, problem: undefined });
    await storage.setItem(key, JSON.stringify(view)).catch(() => {});
  }
  const store = {
    getState: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    async refresh() {
      await remember();
      publish({ loading: true });
      try { await ask(() => api.halaqaKhatma(halaqa)); } catch (error) { publish({ problem: khatmaProblem(error) }); } finally { publish({ loading: false }); }
    },
    /** Makes a change; false when it couldn't be made (the khatma is then read again, if someone else changed it). */
    async change(action: (khatma: string) => Promise<unknown>): Promise<boolean> {
      if (state.busy) return false;
      publish({ busy: true, problem: undefined });
      try {
        await ask(() => action(state.view?.khatma?.id ?? ''));
        return true;
      } catch (error) {
        const problem = khatmaProblem(error);
        if (problem === 'taken' || problem === 'closed') await ask(() => api.halaqaKhatma(halaqa)).catch(() => {});
        publish({ problem });
        return false;
      } finally { publish({ busy: false }); }
    },
    start: () => store.change(() => api.startKhatma(halaqa)),
    stop: () => store.change((khatma) => api.stopKhatma(halaqa, khatma)),
    take: (juz: number, student?: string) => store.change((khatma) => api.takeJuz(halaqa, khatma, juz, student)),
    leave: (juz: number) => store.change((khatma) => api.leaveJuz(halaqa, khatma, juz)),
    finish: (juz: number, done: boolean) => store.change((khatma) => api.finishJuz(halaqa, khatma, juz, done)),
  };
  return store;
}
export type KhatmaStore = ReturnType<typeof createKhatmaStore>;
