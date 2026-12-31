import type { Riwayah } from '@/features/quran-reader/riwayat';
import { lessonOfRule, type ChapterId, type Lesson, type LessonId, type PartId, type PracticeSurah, type Question } from './lessons';
import { practiceOf, ruleKey } from './practice';
import { knowledge, type TajweedState } from './progress';

/**
 * The questions of a test («اختبر نفسك»): those written for the sections, and rules to look for in the
 * short surahs, each on the section that teaches it. Pure; tested in `tests/tajweed-lessons.test.js`.
 */
/** What one is tested on: everything, the sections whose last answers were wrong, a chapter, a lesson, or a surah. */
export type Scope = 'all' | 'weak' | `chapter-${ChapterId}` | LessonId;
export interface TestItem { part: PartId; lesson: LessonId; asks: Question | { kind: 'surah'; surah: PracticeSurah; /** By its place among the surah's. */ find: number } }

/** Long enough to tell, short enough to be taken to its end. */
const MOST = { all: 20, some: 10 };

function pool(scope: Scope, lessons: readonly Lesson[], state: TajweedState, riwayah: Riwayah): TestItem[] {
  const surah = lessons.find((l) => l.id === scope)?.surah;
  const finds = lessons.flatMap((l) => l.surah && (!surah || l.surah === surah) ? practiceOf(l.surah, riwayah, 'maghribi').finds.flatMap(({ rule }, find): TestItem[] => {
    const at = lessonOfRule(ruleKey(rule));
    return at ? [{ ...at, asks: { kind: 'surah', surah: l.surah!, find } }] : [];
  }) : []);
  if (surah) return finds;
  const written = lessons.flatMap((l) => l.parts.flatMap((part) => (part.questions ?? []).map((asks): TestItem => ({ part: part.id, lesson: l.id, asks }))));
  const taught = new Map(lessons.map((l) => [l.id, l]));
  // A lesson is asked its own questions alone, so that its test is the same length each time.
  if (taught.has(scope as LessonId)) return written.filter((x) => x.lesson === scope);
  return [...written, ...finds].filter((x) => scope === 'all' || (scope === 'weak' ? knowledge(state, x.part) === 'weak' : `chapter-${taught.get(x.lesson)?.chapter}` === scope));
}
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** The questions of a new test: one on each section before a second on any, those answered wrongly first, then those never asked of. */
export function newTest(scope: Scope, lessons: readonly Lesson[], state: TajweedState, riwayah: Riwayah, random: () => number = Math.random): TestItem[] {
  const all = pool(scope, lessons, state, riwayah), whole = lessons.some((l) => l.id === scope);
  if (whole) return shuffled(all, random);
  const rank = (part: PartId) => ({ weak: 0, known: 2 })[knowledge(state, part) as string] ?? 1;
  const parts = shuffled([...new Set(all.map((x) => x.part))], random).sort((a, b) => rank(a) - rank(b));
  const queues = parts.map((part) => shuffled(all.filter((x) => x.part === part), random)), out: TestItem[] = [];
  const count = Math.min(all.length, scope === 'all' ? MOST.all : MOST.some);
  for (let round = 0; out.length < count; round++) for (const queue of queues) if (queue[round] && out.length < count) out.push(queue[round]);
  return shuffled(out, random);
}
/** How many questions a test on this would have. */
export const testLength = (scope: Scope, lessons: readonly Lesson[], state: TajweedState, riwayah: Riwayah) => newTest(scope, lessons, state, riwayah, () => 0).length;
