import { mergeSpans, spanCount, subtractSpans } from '@/features/plans/memorization';
import { ATTENDANCE, entryPoints, GRADES, historyOf, markCount, memorizedBy, spanOf, portionOf, validPortion, type Attendance, type Grade, type Halaqa, type Portion, type QuranShape, type Student } from './model';

/**
 * A participant's month, for their parents: how often they came, what they memorized and revised,
 * how it was graded, and their points. Pure; tested in `tests/halaqat-report.test.js`.
 */
export interface MonthReport {
  /** «2026-12». */
  month: string;
  sessions: number;
  attendance: Record<Attendance, number>;
  /** Newly memorized this month: its portions, joined where they follow on, and how many ayahs. */
  fresh: Portion[]; freshAyahs: number;
  /** Ayahs recited in revision (one recited twice counts twice). */
  revisedAyahs: number;
  grades: Record<Grade, number>;
  recited: number;
  mistakes: number; hesitations: number;
  points: number;
  /** Everything memorized by the end of the month. */
  memorized: number;
}

const inMonth = (date: string, month: string) => date.startsWith(`${month}-`);

/** The months a participant has sessions in, the latest first. */
export const reportMonths = (halaqa: Halaqa, student: string) => [...new Set(historyOf(halaqa, student).map(({ session }) => session.date.slice(0, 7)))];

export function monthReport(shape: QuranShape, halaqa: Halaqa, student: Student, month: string): MonthReport {
  const days = historyOf(halaqa, student.id).filter(({ session }) => inMonth(session.date, month));
  const attendance = Object.fromEntries(ATTENDANCE.map((a) => [a, 0])) as Record<Attendance, number>;
  const grades = Object.fromEntries(GRADES.map((g) => [g, 0])) as Record<Grade, number>;
  let points = 0, revisedAyahs = 0, recited = 0, mistakes = 0, hesitations = 0;
  for (const { entry } of days) {
    attendance[entry.attendance]++;
    points += entryPoints(entry);
    for (const r of entry.recitations) {
      recited++; grades[r.grade]++;
      mistakes += markCount(r.marks, 'mistake'); hesitations += markCount(r.marks, 'hesitation');
      if (r.kind === 'revision' && validPortion(shape, r.portion)) revisedAyahs += spanCount([spanOf(shape, r.portion)]);
    }
  }
  const until = (last: (date: string) => boolean) => mergeSpans(memorizedBy(shape, { ...halaqa, sessions: halaqa.sessions.filter((s) => last(s.date)) }, student));
  const before = until((date) => date.slice(0, 7) < month), after = until((date) => date.slice(0, 7) <= month);
  const fresh = subtractSpans(after, before);
  return { month, sessions: days.length, attendance, fresh: fresh.map((span) => portionOf(shape, span)), freshAyahs: spanCount(fresh), revisedAyahs, grades, recited, mistakes, hesitations, points, memorized: spanCount(after) };
}
