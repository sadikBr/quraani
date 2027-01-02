import type { ReaderIconName } from '@/features/quran-reader/components/ui/reader-icon';
import type { Dhikr } from '@/features/adhkar/content';
import type { QuranReading } from '@/features/adhkar/quran';
import data from './ruqya.json';

/**
 * «الرقية الشرعية»: only what the Sunnah reports, in the order it is said, for oneself, a child,
 * someone ill, or against the evil eye and sorcery. Each has its
 * source, and a number only where one is reported. Its words are in `ruqya.json`;
 * `tests/ruqya.test.js` holds it together.
 */
export const WHO_IDS = ['self', 'child', 'ill', 'eye'] as const;
export type Who = typeof WHO_IDS[number];
export const isWho = (value: unknown): value is Who => WHO_IDS.includes(value as Who);
export const whoIcons: Record<Who, ReaderIconName> = { self: 'user', child: 'child', ill: 'illness', eye: 'eye' };

/** A surah, whole or from an ayah to an ayah (by Hafs numbers). */
type Passage = [surah: number] | [surah: number, from: number, to: number];
interface Item { key: string; /** What is said; of ayahs, their name. */ text: string; passages?: Passage[]; count: number; note?: string; from: string; audio?: number }

const reading = (passages: Passage[]): QuranReading => ({ passages: passages.map(([surah, from = 1, to = Infinity]) => ({ surah, from, to })) });
const items = new Map((data.items as unknown as Item[]).map(({ passages, ...item }): [string, Dhikr] => [item.key, { ...item, ...(passages ? { reading: reading(passages) } : {}) }]));

export const ruqya = Object.fromEntries(WHO_IDS.map((who) => [who, data.for[who].map((key) => items.get(key)!)])) as Record<Who, Dhikr[]>;
