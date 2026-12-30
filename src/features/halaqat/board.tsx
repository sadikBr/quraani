import { router } from 'expo-router';
import { usePlans } from '@/features/plans/provider';
import { weekdayDateLabel } from '@/features/plans/presentation';
import { BoardClasp } from '@/features/practice/pieces';
import { useReadingPreferences } from '@/features/quran-reader/state/reading-preferences-provider';
import { formatList, t } from '@/i18n';
import type { JoinedHalaqa } from './membership';
import { absent, activeStudents, entryOf, heard, nextMeeting, sessionOn, type Halaqa } from './model';
import { BoardCount, HalaqaBoard, seatsOf, type Seat } from './ring';

/** How a halaqa stands today: whether it meets or has begun, how many were heard and how many are away, and that in words. */
export function dayOf(halaqa: Halaqa, today: string) {
  const students = activeStudents(halaqa), session = sessionOn(halaqa, today), meets = nextMeeting(halaqa, today);
  const done = students.filter((s) => heard(entryOf(session, s.id))).length, away = students.filter((s) => absent(entryOf(session, s.id))).length;
  const status = session ? formatList([t('halaqat.list.todayProgress', { done, total: students.length }), ...(away ? [t('halaqat.detail.away', { count: away })] : [])])
    : meets === today ? t('halaqat.list.meetsToday') : meets ? t('halaqat.list.nextMeeting', { date: weekdayDateLabel(meets) }) : t('halaqat.list.noDays');
  return { students, session, meets, done, away, status, live: !!session || meets === today };
}
/** The way into today's session, or to those to invite first. */
export const openSession = (halaqa: Halaqa, today: string) => activeStudents(halaqa).length ? router.push({ pathname: '/halaqat/session', params: { halaqa: halaqa.id, date: today } })
  : router.push({ pathname: '/halaqat/members', params: { halaqa: halaqa.id } });

/** A halaqa the user supervises, on its board: its circle as it stands today, and the clasp into the session. `named`: under its name, where the page has not said it (the clasp then opens the halaqa on a day it does not meet). */
export function SupervisedBoard({ halaqa, named = false }: { halaqa: Halaqa; named?: boolean }) {
  const { palette: p } = useReadingPreferences(), { today } = usePlans();
  const { students, session, meets, done, status, live } = dayOf(halaqa, today);
  const open = () => router.push({ pathname: '/halaqat/[id]', params: { id: halaqa.id } });
  const title = named ? halaqa.name : session ? t('halaqat.detail.todaySession') : meets === today ? t('halaqat.list.meetsToday') : t('halaqat.detail.noSessionToday');
  return <>
    <HalaqaBoard seats={seatsOf(halaqa, session)} value={session && students.length ? done / students.length : 0} palette={p} onPress={named ? open : undefined} label={formatList([title, status])}>
      <BoardCount title={title} value={session ? done : students.length} caption={session ? t('halaqat.detail.ofTotal', { total: students.length }) : t('halaqat.detail.inCircle')} palette={p} />
    </HalaqaBoard>
    {named && !live && students.length > 0 ? <BoardClasp label={t('halaqat.sharing.open')} onPress={open} palette={p} />
      : <BoardClasp label={!students.length ? t('halaqat.detail.addStudent') : session ? t('halaqat.detail.continue') : t('halaqat.detail.start')} onPress={() => openSession(halaqa, today)} palette={p} />}
  </>;
}

/** A halaqa the user joined, on its board: their own seat gilded among the others, by the month's points, and theirs in the middle. */
export function JoinedBoard({ joined, named = false }: { joined: JoinedHalaqa; named?: boolean }) {
  const { palette: p } = useReadingPreferences(), { mine, rank, total } = placeOf(joined);
  const seats = [...joined.roster].sort((a, b) => b.recent - a.recent).map((r): Seat => r.me ? 'me' : 'waiting');
  const open = () => router.push({ pathname: '/halaqat/[id]', params: { id: joined.halaqa.id } });
  return <>
    <HalaqaBoard seats={seats} palette={p} onPress={named ? open : undefined} label={formatList([joined.halaqa.name, t('halaqat.list.myPoints', { count: mine }), ...(rank ? [t('halaqat.list.myRank', { rank, total })] : [])])}>
      <BoardCount title={joined.halaqa.name} value={mine} caption={t('halaqat.sharing.myPointsShort')} palette={p} />
    </HalaqaBoard>
    {named && <BoardClasp label={t('halaqat.sharing.open')} onPress={open} palette={p} />}
  </>;
}
/** A member's points this month and their place among the others. */
export function placeOf({ roster }: JoinedHalaqa) {
  const me = roster.find((r) => r.me);
  return { mine: me?.recent ?? 0, rank: me && 1 + roster.filter((r) => r.recent > me.recent).length, total: roster.length };
}
