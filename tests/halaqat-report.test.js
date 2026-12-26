import { expect, test } from 'bun:test';
import { monthReport, reportMonths } from '../src/features/halaqat/report';

const shape = { counts: [7, 20, 10] };
const portion = (surah, from, to) => ({ from: { surah, ayah: from }, to: { surah, ayah: to } });
const recite = (kind, p, grade, marks = []) => ({ kind, portion: p, grade, marks });
const session = (date, attendance, recitations = []) => ({ id: `session-${date}`, date, entries: [{ student: 'student-a', attendance, recitations }, { student: 'student-b', attendance: 'present', recitations: [] }] });
const student = { id: 'student-a', name: 'أ', joinedOn: '2026-10-01', direction: 'forward', known: [portion(1, 1, 7)] };
const halaqa = { id: 'halaqa-x', name: 'ح', riwayah: 'warsh', weekdays: [], createdOn: '2026-10-01', students: [student], sessions: [
  session('2026-11-20', 'present', [recite('new', portion(2, 1, 5), 'good')]),
  session('2026-12-04', 'present', [recite('new', portion(2, 6, 10), 'excellent', [{ kind: 'hesitation' }]), recite('revision', portion(1, 1, 7), 'fair')]),
  session('2026-12-11', 'late', [recite('new', portion(2, 11, 15), 'repeat', [{ kind: 'mistake' }, { kind: 'mistake' }])]),
  session('2026-12-18', 'absent'),
  session('2027-01-01', 'present', [recite('new', portion(3, 1, 10), 'good')]),
] };

test('a month: attendance, what was newly memorized, revision, grades and points', () => {
  expect(reportMonths(halaqa, 'student-a')).toEqual(['2027-01', '2026-12', '2026-11']);
  expect(monthReport(shape, halaqa, student, '2026-12')).toEqual({
    month: '2026-12', sessions: 3, attendance: { present: 1, late: 1, excused: 0, absent: 1 },
    // What is to be repeated is not memorized; January's comes in its own month.
    fresh: [portion(2, 6, 10)], freshAyahs: 5, revisedAyahs: 7,
    grades: { excellent: 1, good: 0, fair: 1, repeat: 1 }, recited: 3, mistakes: 2, hesitations: 1,
    points: 2 + 6 + 1 + 1, memorized: 17,
  });
});

test('what was known before is not counted as new', () => {
  const again = { ...halaqa, sessions: [session('2026-12-04', 'present', [recite('new', portion(1, 3, 7), 'good')])] };
  expect(monthReport(shape, again, student, '2026-12')).toMatchObject({ fresh: [], freshAyahs: 0, memorized: 7 });
});
