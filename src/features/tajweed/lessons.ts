import type { Riwayah } from '@/features/quran-reader/riwayat';
import type { Messages } from '@/i18n';

/**
 * The lessons of «تعلّم التجويد», in order. Their words are in the catalog (`i18n/locales/ar/tajweed.ts`),
 * their examples in `assets/tajweed/lessons-v1.json` (from `scripts/tajweed-lessons.source.json`).
 * Every rule was read in the books each part names, two of them for each riwayah: pages are those
 * printed on the page. `tests/tajweed-lessons.test.js` holds the whole together.
 */
type Catalog = Messages['tajweed'];
export type LessonId = keyof Catalog['lessons'];
export type PartId = keyof Catalog['parts'];
type BookId = keyof Catalog['books'];
type AskId = keyof Catalog['asks'];
type FindId = keyof Catalog['finds'];
export type PlaceId = keyof Catalog['places'];
export type RulingId = Exclude<keyof Catalog['rulings'], 'naql'>;
type LettersId = keyof Catalog['letters'];

/** One question: chosen from three answers, looked for in an ayah, or the ruling of a pair of words. */
export type Question =
  | { kind: 'ask'; id: AskId; /** The words it is about. */ words?: string }
  | { kind: 'find'; id: FindId }
  | { kind: 'which'; words: string; ruling: RulingId };
export type Source = readonly [BookId, string];
/** The drawings: the head cut down its middle, the same at the front teeth, and the tongue from above. */
export type FigureId = 'head' | 'front' | 'tongue';
export interface Part {
  id: PartId;
  figure?: FigureId; places?: readonly PlaceId[];
  /** The letters that call for the ruling, over the examples. */
  letters?: LettersId;
  /** The colour the marks take: a ruling's own in the mushaf, or gold. */
  ruling?: RulingId;
  examples?: readonly string[];
  sources: readonly Source[];
  questions?: readonly Question[];
}
/** A part as it is in each riwayah, where they differ. */
type ByRiwayah<T> = { [r in Riwayah]?: Partial<T> };
interface PartSpec extends Part { by?: ByRiwayah<Part> }
interface LessonSpec { id: LessonId; chapter: keyof Catalog['chapters']; parts: readonly PartSpec[] }
export interface Lesson { id: LessonId; chapter: keyof Catalog['chapters']; /** From 1. */ number: number; parts: readonly Part[] }

const ask = (id: AskId, words?: string): Question => ({ kind: 'ask', id, ...(words ? { words } : {}) });
const find = (id: FindId): Question => ({ kind: 'find', id });
const which = (words: string, ruling: RulingId): Question => ({ kind: 'which', words, ruling });

const LESSONS: readonly LessonSpec[] = [
  { id: 'intro', chapter: 'base', parts: [
    { id: 'meaning', examples: ['asa', 'mahzur'], sources: [['muyassar', '13'], ['nihaya', '14–15']], questions: [ask('due')] },
    { id: 'why', sources: [['muyassar', '14, 17'], ['nihaya', '11–17']], questions: [ask('aim')] },
    { id: 'lahn', examples: ['anamta'], sources: [['muyassar', '20–21'], ['nihaya', '24–25']], questions: [ask('lahnClear', 'anamta'), ask('lahnHidden')] },
    { id: 'speeds', sources: [['muyassar', '18–19'], ['nihaya', '17–19']], questions: [ask('speed'), ask('hadr')] },
  ] },
  { id: 'opening', chapter: 'base', parts: [
    { id: 'istiadha', examples: ['istiadha'], sources: [['muyassar', '22–24'], ['nujum', '18–20']], questions: [ask('istiadha')] },
    { id: 'basmala', sources: [['muyassar', '25'], ['nujum', '24–25']], questions: [ask('basmala'), ask('middle')] },
    { id: 'between', sources: [['muyassar', '25–26'], ['nujum', '25–27']], questions: [ask('between')],
      by: { warsh: { sources: [['nujum', '22, 25–27'], ['mudhakkira', '5–6']], questions: [ask('warshBetween'), ask('between')] } } },
  ] },
  { id: 'makharij', chapter: 'base', parts: [
    { id: 'makhraj', sources: [['muyassar', '27–28'], ['nihaya', '31, 35']], questions: [ask('makhraj')], by: { warsh: { sources: [['nujum', '157'], ['nihaya', '31, 35']] } } },
    { id: 'areas', figure: 'head', places: ['jawf', 'halq', 'lisan', 'shafatan', 'khayshum'], sources: [['muyassar', '28–31'], ['nihaya', '35']], questions: [ask('areas')], by: { warsh: { sources: [['nujum', '157–158, 164'], ['nihaya', '35']] } } },
  ] },
  { id: 'throat', chapter: 'base', parts: [
    { id: 'jawf', figure: 'head', places: ['jawf'], examples: ['maddAlif', 'maddWaw', 'maddYa'], sources: [['muyassar', '28–29'], ['nihaya', '35–36']], questions: [ask('madd')], by: { warsh: { sources: [['nujum', '157, 159'], ['nihaya', '35–36']] } } },
    { id: 'halq', figure: 'head', places: ['aqsaHalq', 'wasatHalq', 'adnaHalq'], examples: ['hamza', 'ha', 'ayn', 'hha', 'ghayn', 'kha'], sources: [['muyassar', '29'], ['nihaya', '36–37']], questions: [ask('halq'), find('findThroat')], by: { warsh: { sources: [['nujum', '158–159'], ['nihaya', '36–37']] } } },
  ] },
  { id: 'tongue', chapter: 'base', parts: [
    { id: 'tongueBack', figure: 'head', places: ['qaf', 'kaf', 'wasatLisan'], examples: ['qaf', 'kaf', 'jim', 'shin', 'ya'], sources: [['muyassar', '29–30'], ['nihaya', '37']], questions: [ask('qafKaf')], by: { warsh: { sources: [['nujum', '159–160'], ['nihaya', '37']] } } },
    { id: 'tongueEdge', figure: 'tongue', places: ['dad', 'lam'], examples: ['dad', 'dallin', 'lam'], sources: [['muyassar', '30'], ['nihaya', '37–38'], ['nujum', '161–162']], questions: [ask('dad')] },
    { id: 'tongueTip', figure: 'front', places: ['nun', 'ra', 'tah'], examples: ['nun', 'ra', 'tah', 'dal', 'ta'], sources: [['muyassar', '30'], ['nihaya', '38–39']], questions: [ask('lisanTip')], by: { warsh: { sources: [['nujum', '162–164'], ['nihaya', '38–39']] } } },
    { id: 'tongueTeeth', figure: 'front', places: ['sad', 'zah'], examples: ['sad', 'sin', 'zay', 'zah', 'dhal', 'tha'], sources: [['muyassar', '30'], ['nihaya', '39']], questions: [ask('teeth')], by: { warsh: { sources: [['nujum', '164'], ['nihaya', '39']] } } },
  ] },
  { id: 'lips', chapter: 'base', parts: [
    { id: 'lips', figure: 'front', places: ['fa', 'ba'], examples: ['fa', 'ba', 'mim', 'waw'], sources: [['muyassar', '31'], ['nihaya', '39–40']], questions: [ask('lips')], by: { warsh: { sources: [['nujum', '164–165'], ['nihaya', '39–40']] } } },
    { id: 'ghunna', figure: 'head', places: ['khayshum'], examples: ['ghunnaNun', 'ghunnaMim'], sources: [['muyassar', '31, 42'], ['nihaya', '40'], ['nujum', '88']], questions: [ask('ghunna'), find('findGhunna')] },
  ] },
  { id: 'nun', chapter: 'nun', parts: [
    { id: 'nun', examples: ['nunSakin', 'tanwin'], sources: [['muyassar', '46'], ['nihaya', '117–118']], questions: [ask('tanwin', 'tanwin')], by: { warsh: { sources: [['nujum', '84'], ['nihaya', '117–118']] } } },
    { id: 'izhar', letters: 'izhar', ruling: 'izhar', examples: ['izharHamza', 'izharHamzaIn', 'izharHa', 'izharAyn', 'izharHha', 'izharGhayn', 'izharKha'], sources: [['muyassar', '46'], ['nihaya', '118–119']], questions: [find('findIzhar')],
      by: { warsh: { letters: 'izharWarsh', examples: ['izharHamzaIn', 'izharHa', 'izharAyn', 'izharHha', 'izharGhayn', 'izharKha', 'naqlNun', 'naqlTanwin', 'naqlTanwin2'], sources: [['nujum', '67–68, 84–85'], ['nihaya', '118–119']], questions: [find('findIzhar'), ask('naql', 'naqlNun')] } } },
    { id: 'idghamGhunna', letters: 'idghamGhunna', ruling: 'idghamGhunna', examples: ['idghamYa', 'idghamNun', 'idghamMim', 'idghamWaw', 'dunya', 'bunyan', 'qinwan', 'sinwan'], sources: [['muyassar', '47–48'], ['nihaya', '119–121']], questions: [find('findIdgham'), ask('dunya', 'dunya')],
      by: { warsh: { sources: [['nujum', '85–86, 89'], ['nihaya', '119–121']] } } },
    { id: 'idghamPlain', letters: 'idghamPlain', ruling: 'idghamPlain', examples: ['idghamLam', 'idghamLam2', 'idghamRa', 'manRaq'], sources: [['muyassar', '48–49, 88–89'], ['nihaya', '117, 121–122']], questions: [find('findPlain')],
      by: { warsh: { examples: ['idghamLam', 'idghamLam2', 'idghamRa', 'yasin', 'nunQalam'], sources: [['nujum', '82–83, 85–86'], ['nihaya', '117, 121']] } } },
    { id: 'iqlab', letters: 'iqlab', ruling: 'iqlab', examples: ['iqlabIn', 'iqlabTwo', 'iqlabTanwin'], sources: [['muyassar', '49–50'], ['nihaya', '122–123']], questions: [find('findIqlab')], by: { warsh: { sources: [['nujum', '87–88'], ['nihaya', '122–123']] } } },
    { id: 'ikhfa', letters: 'ikhfa', ruling: 'ikhfa', examples: ['ikhfaSad', 'ikhfaDhal', 'ikhfaTha', 'ikhfaKaf', 'ikhfaJim', 'ikhfaShin', 'ikhfaQaf', 'ikhfaSin', 'ikhfaDal', 'ikhfaTah', 'ikhfaZay', 'ikhfaFa', 'ikhfaTa', 'ikhfaDad', 'ikhfaZah'],
      sources: [['muyassar', '50–51'], ['nihaya', '123–125'], ['nujum', '88']], questions: [find('findIkhfa')], by: { warsh: { sources: [['nujum', '87–88'], ['nihaya', '123–125']] } } },
    { id: 'review', sources: [['muyassar', '46–51'], ['nihaya', '117–125']], by: { warsh: { sources: [['nujum', '83–89'], ['nihaya', '117–125']] } },
      questions: [which('reviewIzhar', 'izhar'), which('reviewIkhfa', 'ikhfa'), which('reviewPlain', 'idghamPlain'), which('reviewIqlab', 'iqlab'), which('reviewIdgham', 'idghamGhunna'), find('findReview')] },
  ] },
];

/** The lessons as they are in a riwayah. */
export function lessonsFor(riwayah: Riwayah): readonly Lesson[] {
  return LESSONS.map(({ id, chapter, parts }, i) => ({ id, chapter, number: i + 1, parts: parts.map(({ by, ...part }) => ({ ...part, ...by?.[riwayah] })) }));
}
export const LESSON_IDS: readonly LessonId[] = LESSONS.map((l) => l.id);
export const isLessonId = (value: unknown): value is LessonId => LESSON_IDS.includes(value as LessonId);
export const questionsOf = (lesson: Lesson) => lesson.parts.reduce((n, part) => n + (part.questions?.length ?? 0), 0);

/** The parts whose text differs in Warsh's way: they have a wording of their own for it (`warsh`). */
const TOLD_FOR_WARSH = ['between', 'izhar', 'idghamPlain', 'review'] as const;
export const toldForWarsh = (id: PartId): id is typeof TOLD_FOR_WARSH[number] => TOLD_FOR_WARSH.includes(id as never);

/** Where a coloured letter's rule is taught (by the rule's message key, see `tajweed-rules.ts`). */
const TAUGHT: Partial<Record<string, { lesson: LessonId; part: PartId }>> = {
  ghunna: { lesson: 'lips', part: 'ghunna' }, idghamGhunna: { lesson: 'nun', part: 'idghamGhunna' }, idghamNoGhunna: { lesson: 'nun', part: 'idghamPlain' },
  iqlab: { lesson: 'nun', part: 'iqlab' }, ikhfa: { lesson: 'nun', part: 'ikhfa' },
};
export const lessonOfRule = (key: string) => TAUGHT[key];
