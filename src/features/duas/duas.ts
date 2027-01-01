import type { ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import { createArabicMatcher, searchableArabic } from '@/features/quran-reader/utils/search';
import data from './hisn-duas.json';

/** The duas of Hisn al-Muslim by situation, as built by scripts/adhkar/build-duas.mjs. */
export const GROUP_IDS = ['home', 'prayer', 'need', 'illness', 'travel', 'food', 'sky', 'people', 'hajj', 'dhikr'] as const;
export type GroupId = typeof GROUP_IDS[number];
export interface Dua {
  /** Unique within its situation. */
  key: string;
  text: string;
  /** What to do, not words to say. */
  guide?: boolean;
  /** Times it is said, when more than once. */
  count?: number;
  /** When or how it is said. */
  note?: string;
  /** The books of hadith it is from. */
  from: string;
  /** Recording id on hisnmuslim.com; absent when no recording has these words alone. */
  audio?: number;
}
export interface Situation { id: string; title: string; items: Dua[] }
interface Group { id: GroupId; title: string; situations: Situation[] }

export const groups = data.groups as Group[];
export const groupIcons: Record<GroupId, ReaderIconName> = {
  home: 'home', prayer: 'mosque', need: 'hand-heart', illness: 'illness', travel: 'travel', food: 'food', sky: 'rain', people: 'users', hajj: 'kaaba', dhikr: 'beads',
};

export function situationOf(id: unknown): { group: Group; situation: Situation } | undefined {
  for (const group of groups) { const situation = group.situations.find((s) => s.id === id); if (situation) return { group, situation }; }
}

/** The situations a search finds: those named so first, then those whose duas have the words. Null while nothing is searched. */
export function searchDuas(query: string): Situation[] | null {
  const matcher = createArabicMatcher(query);
  if (!matcher) return null;
  const matches = (text: string) => matcher(searchableArabic(text));
  const all = groups.flatMap((group) => group.situations), named = all.filter((s) => matches(s.title));
  return [...named, ...all.filter((s) => !named.includes(s) && s.items.some((i) => matches(i.text) || matches(i.note ?? '')))];
}

/** The first words of a situation's dua, without their marks, to know it by in a list. */
export function opening({ items }: Situation): string {
  return (items.find((i) => !i.guide) ?? items[0]).text.normalize('NFC').replace(/[\u064b-\u0655\u0670]/g, '');
}
