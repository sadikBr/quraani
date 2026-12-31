import type { Riwayah } from '@/features/quran-reader/riwayat';
import { t, type Messages } from '@/i18n';

/**
 * The lessons of «تعلّم التجويد», in order. Their words are in the catalog (`i18n/locales/ar/tajweed.ts`),
 * their examples in `assets/tajweed/lessons-v1.json` (from `scripts/tajweed-lessons.source.json`).
 * Every rule was read in the books each part names, two of them for each riwayah: pages are those
 * printed on the page. `tests/tajweed-lessons.test.js` holds the whole together.
 */
type Catalog = Messages['tajweed'];
type TaughtId = keyof Catalog['lessons'];
/** A short surah to practise on is a lesson too, after the others. */
export type LessonId = TaughtId | `surah-${keyof Catalog['practice']['surahs']}`;
export type PartId = keyof Catalog['parts'];
type BookId = keyof Catalog['books'];
type AskId = keyof Catalog['asks'];
type FindId = keyof Catalog['finds'];
export type PlaceId = keyof Catalog['places'];
export type ChapterId = keyof Catalog['chapters'];
export type RulingId = Exclude<keyof Catalog['rulings'], 'naql'>;
type LettersId = keyof Catalog['letters'];

/** One question: chosen from three answers, looked for in an ayah, or the ruling of a pair of words. */
export type Question =
  | { kind: 'ask'; id: AskId; /** The words it is about. */ words?: string }
  | { kind: 'find'; id: FindId; /** The colour of what answers. */ mark?: MarkId }
  | { kind: 'which'; words: string; ruling: RulingId };
/** A colour the mushaf has for a rule: a ruling's own, or a rule of the coloured text by its id. */
export type MarkId = RulingId | 'qlq' | 'warsh_madd_stop' | 'warsh_badal' | 'warsh_leen' | 'warsh_naql' | 'warsh_ibdal' | 'warsh_tashil' | 'warsh_taqlil' | 'warsh_ra' | 'warsh_lam';
export type Source = readonly [BookId, string];
/** The drawings: the head cut down its middle, the same at the front teeth, and the tongue from above. */
export type FigureId = 'head' | 'front' | 'tongue';
export interface Part {
  id: PartId;
  figure?: FigureId; places?: readonly PlaceId[];
  /** The letters that call for the ruling, over the examples. */
  letters?: LettersId;
  /** The colour the marks take: a ruling's own in the mushaf, or gold. */
  mark?: MarkId;
  examples?: readonly string[];
  sources: readonly Source[];
  questions?: readonly Question[];
}
/** `by`: a part as it is in each riwayah, where they differ. `only`: what one of them has and the other has not. */
interface PartSpec extends Part { by?: { [r in Riwayah]?: Partial<Part> }; only?: Riwayah }
interface LessonSpec { id: TaughtId; chapter: ChapterId; only?: Riwayah; parts: readonly PartSpec[] }
export interface Lesson { id: LessonId; chapter: ChapterId; /** From 1. */ number: number; parts: readonly Part[]; /** A short surah in the colours of its rules: it has no parts, but its ayahs and the questions on them (`practice.ts`). */ surah?: PracticeSurah }

const ask = (id: AskId, words?: string): Question => ({ kind: 'ask', id, ...(words ? { words } : {}) });
const find = (id: FindId, mark?: MarkId): Question => ({ kind: 'find', id, ...(mark ? { mark } : {}) });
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
      by: { warsh: { sources: [['nujum', '22, 25–27'], ['mudhakkira', '7']], questions: [ask('warshBetween'), ask('between')] } } },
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
    { id: 'izhar', letters: 'izhar', mark: 'izhar', examples: ['izharHamza', 'izharHamzaIn', 'izharHa', 'izharAyn', 'izharHha', 'izharGhayn', 'izharKha'], sources: [['muyassar', '46'], ['nihaya', '118–119']], questions: [find('findIzhar', 'izhar')],
      by: { warsh: { letters: 'izharWarsh', examples: ['izharHamzaIn', 'izharHa', 'izharAyn', 'izharHha', 'izharGhayn', 'izharKha', 'naqlNun', 'naqlTanwin', 'naqlTanwin2'], sources: [['nujum', '67–68, 84–85'], ['nihaya', '118–119']], questions: [find('findIzhar', 'izhar'), ask('naql', 'naqlNun')] } } },
    { id: 'idghamGhunna', letters: 'idghamGhunna', mark: 'idghamGhunna', examples: ['idghamYa', 'idghamNun', 'idghamMim', 'idghamWaw', 'dunya', 'bunyan', 'qinwan', 'sinwan'], sources: [['muyassar', '47–48'], ['nihaya', '119–121']], questions: [find('findIdgham', 'idghamGhunna'), ask('dunya', 'dunya')],
      by: { warsh: { sources: [['nujum', '85–86, 89'], ['nihaya', '119–121']] } } },
    { id: 'idghamPlain', letters: 'idghamPlain', mark: 'idghamPlain', examples: ['idghamLam', 'idghamLam2', 'idghamRa', 'manRaq'], sources: [['muyassar', '48–49, 88–89'], ['nihaya', '117, 121–122']], questions: [find('findPlain', 'idghamPlain')],
      by: { warsh: { examples: ['idghamLam', 'idghamLam2', 'idghamRa', 'yasin', 'nunQalam'], sources: [['nujum', '82–83, 85–86'], ['nihaya', '117, 121']] } } },
    { id: 'iqlab', letters: 'iqlab', mark: 'iqlab', examples: ['iqlabIn', 'iqlabTwo', 'iqlabTanwin'], sources: [['muyassar', '49–50'], ['nihaya', '122–123']], questions: [find('findIqlab', 'iqlab')], by: { warsh: { sources: [['nujum', '87–88'], ['nihaya', '122–123']] } } },
    { id: 'ikhfa', letters: 'ikhfa', mark: 'ikhfa', examples: ['ikhfaSad', 'ikhfaDhal', 'ikhfaTha', 'ikhfaKaf', 'ikhfaJim', 'ikhfaShin', 'ikhfaQaf', 'ikhfaSin', 'ikhfaDal', 'ikhfaTah', 'ikhfaZay', 'ikhfaFa', 'ikhfaTa', 'ikhfaDad', 'ikhfaZah'],
      sources: [['muyassar', '50–51'], ['nihaya', '123–125'], ['nujum', '88']], questions: [find('findIkhfa', 'ikhfa')], by: { warsh: { sources: [['nujum', '87–88'], ['nihaya', '123–125']] } } },
    { id: 'review', sources: [['muyassar', '46–51'], ['nihaya', '117–125']], by: { warsh: { sources: [['nujum', '83–89'], ['nihaya', '117–125']] } },
      questions: [which('reviewIzhar', 'izhar'), which('reviewIkhfa', 'ikhfa'), which('reviewPlain', 'idghamPlain'), which('reviewIqlab', 'iqlab'), which('reviewIdgham', 'idghamGhunna'), find('findReview', 'iqlab')] },
  ] },
  { id: 'mim', chapter: 'nun', parts: [
    { id: 'mimIkhfa', letters: 'iqlab', mark: 'mimIkhfa', examples: ['mimTarmihim', 'mimRabbahum', 'mimYatasim'], sources: [['muyassar', '53'], ['nihaya', '126–128'], ['hidaya', '195–196']], questions: [find('findMimIkhfa', 'mimIkhfa')], by: { warsh: { sources: [['mudhakkira', '10'], ['nihaya', '126–128']] } } },
    { id: 'mimIdgham', letters: 'mim', mark: 'mimIdgham', examples: ['mimAtamahum', 'mimQulubihim'], sources: [['muyassar', '53–54'], ['nihaya', '126–128']], questions: [find('findMimIdgham', 'mimIdgham')], by: { warsh: { sources: [['mudhakkira', '10'], ['nihaya', '126–128']] } } },
    { id: 'mimIzhar', mark: 'mimIzhar', examples: ['mimDin', 'mimKayd', 'mimAlayhim', 'mimAlam'], sources: [['muyassar', '54'], ['nihaya', '126–128'], ['hidaya', '199–200']], by: { warsh: { sources: [['mudhakkira', '10'], ['nihaya', '126–128']] } },
      questions: [ask('mimLips'), which('mimReviewB', 'mimIkhfa'), which('mimReviewZ', 'mimIzhar'), which('mimReviewM', 'mimIdgham')] },
    { id: 'mimSilah', only: 'warsh', mark: 'munfasil', examples: ['mimAjr', 'mimAndhar'], sources: [['nujum', '28'], ['hidaya', '283, 285']], questions: [ask('mimSilah', 'mimAjr')] },
  ] },
  { id: 'lam', chapter: 'nun', parts: [
    { id: 'lamQamari', letters: 'qamari', examples: ['alHamd', 'alQadr', 'alFalaq', 'alBayt', 'alArd'], sources: [['muyassar', '55'], ['nihaya', '77']], questions: [find('findQamari')],
      by: { warsh: { letters: 'qamariWarsh', examples: ['alHamd', 'alQadr', 'alFalaq', 'alBayt'], sources: [['nujum', '68'], ['nihaya', '77']] } } },
    { id: 'lamShamsi', letters: 'shamsi', examples: ['ashShams', 'adDuha', 'anNas', 'arRahim'], sources: [['muyassar', '56'], ['nihaya', '77']], questions: [find('findShamsi'), which('lamReviewQ', 'qamari'), which('lamReviewS', 'shamsi')], by: { warsh: { sources: [['mudhakkira', '12'], ['nihaya', '77']] } } },
    { id: 'lamOther', examples: ['lamQulHuwa', 'lamJaalna', 'lamBalLa', 'lamQulRabb'], sources: [['muyassar', '57'], ['nihaya', '77–78, 116']], questions: [ask('lamOther', 'lamQulRabb')], by: { warsh: { sources: [['nujum', '79–80'], ['nihaya', '77–78, 116']] } } },
  ] },
  { id: 'sifat', chapter: 'sifat', parts: [
    { id: 'hams', letters: 'hams', examples: ['sin', 'hha', 'shin', 'kha'], sources: [['muyassar', '36'], ['nihaya', '47']], questions: [ask('hams')], by: { warsh: { sources: [['nujum', '167'], ['mudhakkira', '35']] } } },
    { id: 'shidda', letters: 'shidda', examples: ['ba', 'dal', 'qaf', 'jim'], sources: [['muyassar', '36–37'], ['nihaya', '49']], questions: [ask('shidda')], by: { warsh: { sources: [['nujum', '167–168'], ['nihaya', '49']] } } },
    { id: 'istila', letters: 'istila', examples: ['sad', 'dad', 'tah', 'zah', 'qaf', 'ghayn', 'kha'], sources: [['muyassar', '37–38'], ['nihaya', '51']], questions: [find('findIstila'), ask('itbaq')], by: { warsh: { sources: [['nujum', '168–169'], ['mudhakkira', '35']] } } },
    { id: 'single', examples: ['sad', 'linWaw', 'lam', 'ra', 'shin', 'dad'], sources: [['muyassar', '39–41'], ['nihaya', '54, 56–58']], questions: [ask('takrir')], by: { warsh: { sources: [['nujum', '170–171'], ['mudhakkira', '36']] } } },
    { id: 'qalqala', letters: 'qalqala', mark: 'qlq', examples: ['qTabb', 'qFalaq', 'qYalid', 'qYajal', 'tah', 'dal'], sources: [['muyassar', '39'], ['nihaya', '54–56'], ['hidaya', '83–85']], questions: [find('findQalqala', 'qlq'), ask('qalqala')], by: { warsh: { sources: [['mudhakkira', '36'], ['nihaya', '54–56']] } } },
  ] },
  { id: 'weight', chapter: 'sifat', parts: [
    { id: 'heavy', letters: 'istila', examples: ['heavyTab', 'heavyKhalaq', 'heavyQul', 'tah', 'heavyQila', 'lightKan'], sources: [['muyassar', '59–61'], ['nihaya', '94, 101']], questions: [ask('alifFollows')], by: { warsh: { sources: [['nujum', '169'], ['nihaya', '94, 101']] } } },
    { id: 'allah', examples: ['allahNasr', 'allahHuwa', 'allahDin', 'allahBi'], sources: [['muyassar', '62'], ['nihaya', '99–100']], questions: [ask('allahLight', 'allahDin'), ask('allahHeavy', 'allahNasr')], by: { warsh: { sources: [['nujum', '120'], ['nihaya', '99–100']] } } },
    { id: 'raLight', examples: ['raRijal', 'raFirawn', 'raShira', 'raFirdaws'], sources: [['muyassar', '62'], ['nihaya', '94–96']], questions: [ask('raLight', 'raMirya')], by: { warsh: { sources: [['nujum', '111–114'], ['nihaya', '94–96']] } } },
    { id: 'raHeavy', examples: ['raRabb', 'raRuh', 'raArd', 'raIrji', 'raQirtas', 'raFirqa', 'raFirq'], sources: [['muyassar', '63–64'], ['nihaya', '94–96']], questions: [ask('raHeavy', 'raMirsad')], by: { warsh: { sources: [['nujum', '111–113'], ['nihaya', '94–96']] } } },
    { id: 'raStop', examples: ['stopKhabir', 'stopMuqtadir', 'stopHijr', 'stopAsr', 'stopKawthar', 'stopSudur'], sources: [['muyassar', '64–65'], ['nihaya', '98–99']], questions: [ask('stopLight', 'stopSihr'), ask('stopHeavy', 'stopFajr')], by: { warsh: { sources: [['nujum', '115'], ['nihaya', '98–99']] } } },
  ] },
  { id: 'merging', chapter: 'sifat', parts: [
    { id: 'mithlan', examples: ['mithRabihat', 'mithDakhalu', 'mithYudrik', 'lamBalLa'], sources: [['muyassar', '67–68'], ['nihaya', '111–113']], questions: [ask('mithlan', 'mithAlladhi')], by: { warsh: { sources: [['nujum', '80–81'], ['nihaya', '111–113']] } } },
    { id: 'mutajanisan', examples: ['janisQad', 'janisAbad', 'janisQalat', 'janisUjibat', 'janisIdh', 'janisBasat', 'janisYalhath', 'janisIrkab'], sources: [['muyassar', '70–72'], ['nihaya', '81, 113']], questions: [ask('janis', 'janisQad'), ask('basat', 'janisBasat')],
      by: { warsh: { examples: ['janisQad', 'janisAbad', 'janisQalat', 'janisUjibat', 'janisIdh', 'janisBasat'], sources: [['nujum', '79–82'], ['nihaya', '81, 113']], questions: [ask('janis', 'janisQad'), ask('irkab', 'janisIrkab')] } } },
    { id: 'mutaqariban', examples: ['lamQulRabb', 'qaribRafa', 'qaribNakhluq'], sources: [['muyassar', '69'], ['nihaya', '116'], ['hidaya', '577']], questions: [ask('qarib', 'qaribRafa')],
      by: { warsh: { examples: ['lamQulRabb', 'qaribRafa', 'balRan', 'qaribNakhluq'], sources: [['nujum', '79–80'], ['mudhakkira', '32']] } } },
    { id: 'idghamWarsh', only: 'warsh', examples: ['wQadDalla', 'wQadZalama', 'wHurrimat', 'wKanat', 'wIttakhadh'], sources: [['nujum', '77–78'], ['nihaya', '113, 115']], questions: [ask('idghamWarsh', 'wQadZalama')] },
  ] },
  { id: 'madd', chapter: 'madd', parts: [
    { id: 'maddNatural', mark: 'natural', examples: ['maddQal', 'maddYaqul', 'maddQila'], sources: [['muyassar', '75'], ['nihaya', '144–146']], questions: [ask('maddNatural')], by: { warsh: { sources: [['nujum', '37'], ['mudhakkira', '17']] } } },
    { id: 'muttasil', mark: 'muttasil', examples: ['mJaa', 'mSu', 'mJia', 'mSama'], sources: [['muyassar', '76'], ['nihaya', '132']], questions: [find('findMuttasil', 'muttasil')], by: { warsh: { sources: [['nujum', '39'], ['mudhakkira', '18']] } } },
    { id: 'munfasil', mark: 'munfasil', examples: ['fInna', 'fMa', 'fQu', 'fFi'], sources: [['muyassar', '77'], ['nihaya', '133'], ['hidaya', '285']], questions: [ask('munfasil', 'fLa'), ask('munfasilStop')], by: { warsh: { sources: [['nujum', '39'], ['mudhakkira', '18']] } } },
    { id: 'silah', examples: ['sMalah', 'sRabbah', 'sAkhlad', 'sYarah'], sources: [['muyassar', '84–86'], ['hidaya', '359–361']], questions: [ask('silah', 'sAkhlad')], by: { warsh: { sources: [['nujum', '32–33'], ['mudhakkira', '17']] } } },
  ] },
  { id: 'maddSukun', chapter: 'madd', parts: [
    { id: 'lazim', mark: 'lazim', examples: ['lDallin', 'lSakhkha', 'lHaqqa', 'lAlan'], sources: [['muyassar', '78–79'], ['nihaya', '136–139'], ['hidaya', '341']], questions: [find('findLazim', 'lazim')], by: { warsh: { examples: ['lDallin', 'lSakhkha', 'lHaqqa'], sources: [['nujum', '38'], ['mudhakkira', '19']] } } },
    { id: 'openings', mark: 'lazim', examples: ['fAlm', 'fQaf', 'fKaf', 'fTaha'], sources: [['muyassar', '81'], ['hidaya', '343']], questions: [ask('openings', 'fQaf')], by: { warsh: { sources: [['nujum', '49–50'], ['nihaya', '136–139']] } } },
    { id: 'arid', mark: 'warsh_madd_stop', examples: ['aAlamin', 'aNastain', 'aTalamun', 'ya', 'linWaw', 'aAfwaj'], sources: [['muyassar', '80'], ['nihaya', '140–141'], ['hidaya', '271, 330–331']], questions: [ask('arid', 'aNastain')], by: { warsh: { sources: [['nujum', '41, 50–51'], ['mudhakkira', '17, 19']] } } },
    { id: 'badal', only: 'hafs', mark: 'natural', examples: ['bAmanu', 'bUtu', 'bIman', 'bAdam'], sources: [['muyassar', '77'], ['hidaya', '334']], questions: [ask('badal', 'bAdam')] },
    { id: 'maddReview', sources: [['muyassar', '75–81'], ['nihaya', '132–146']], questions: [which('lDabba', 'lazim'), which('fLa', 'munfasil'), which('mAudhu', 'natural'), which('mJia', 'muttasil')], by: { warsh: { sources: [['nujum', '37–43'], ['mudhakkira', '17–19']] } } },
  ] },
  { id: 'warshBadal', chapter: 'warsh', only: 'warsh', parts: [
    { id: 'badalWarsh', mark: 'warsh_badal', examples: ['bAmanu', 'bUtu', 'bIman', 'bAdam'], sources: [['nujum', '42'], ['mudhakkira', '18']], questions: [find('findBadal', 'warsh_badal'), ask('badalWarsh', 'bUtu')] },
    { id: 'badalNot', examples: ['bnQuran', 'bnMasul', 'bnIsrail', 'bnYuakhidh', 'bnDua'], sources: [['nujum', '44–46'], ['mudhakkira', '18']], questions: [ask('badalNot', 'bnQuran')] },
    { id: 'leen', mark: 'warsh_leen', examples: ['liShay', 'liSaw', 'liTayasu', 'liMawil', 'liMawuda'], sources: [['nujum', '46–48'], ['mudhakkira', '18']], questions: [ask('leen', 'liShay')] },
  ] },
  { id: 'warshNaql', chapter: 'warsh', only: 'warsh', parts: [
    { id: 'naqlWords', mark: 'warsh_naql', examples: ['naqlQad', 'naqlQul', 'naqlNun', 'naqlTanwin'], sources: [['nujum', '67–68'], ['mudhakkira', '26']], questions: [find('findNaql', 'warsh_naql'), ask('naqlNot', 'fMa')] },
    { id: 'naqlAl', mark: 'warsh_naql', examples: ['naqlArd', 'naqlInsan', 'naqlAkhira'], sources: [['nujum', '68–69'], ['mudhakkira', '26']], questions: [ask('naqlAl', 'naqlArd')] },
  ] },
  { id: 'warshHamza', chapter: 'warsh', only: 'warsh', parts: [
    { id: 'ibdal', mark: 'warsh_ibdal', examples: ['ibYumin', 'ibYati', 'ibMuajjal', 'ibBis', 'ibDhib', 'ibMawa'], sources: [['nujum', '63–66'], ['mudhakkira', '25–26']], questions: [ask('ibdal', 'ibYati')] },
    { id: 'hamzaWord', mark: 'warsh_tashil', examples: ['twAndhar', 'twAlid', 'twAidha', 'twAunabbi'], sources: [['nujum', '52–53'], ['mudhakkira', '24–25']], questions: [ask('hamzaWord', 'twAidha')] },
    { id: 'hamzaSame', mark: 'warsh_ibdal', examples: ['tsJaa', 'tsSama', 'tsAwliya'], sources: [['nujum', '56–59'], ['mudhakkira', '24–25']], questions: [ask('hamzaSame', 'tsJaa')] },
    { id: 'hamzaDiffer', mark: 'warsh_tashil', examples: ['tdShuhada', 'tdJaa', 'tdSufaha', 'tdNisa', 'tdYasha'], sources: [['nujum', '60–61'], ['mudhakkira', '24–25']], questions: [ask('hamzaDiffer', 'tdSufaha')] },
  ] },
  { id: 'warshTaqlil', chapter: 'warsh', only: 'warsh', parts: [
    { id: 'taqlilRa', mark: 'warsh_taqlil', examples: ['tqBushra', 'tqQura', 'tqNasara', 'tqYara'], sources: [['nujum', '90–92'], ['mudhakkira', '28']], questions: [ask('taqlil', 'tqQura')] },
    { id: 'taqlilYa', mark: 'warsh_taqlil', examples: ['tqHuda', 'tqMusa', 'tqBala', 'tqMata'], sources: [['nujum', '92–94'], ['mudhakkira', '28']], questions: [ask('taqlilYa')] },
    { id: 'taqlilHeads', mark: 'warsh_taqlil', examples: ['tqDuha', 'tqSaja', 'tqAla', 'tqDuhaha'], sources: [['nujum', '95–96'], ['mudhakkira', '28']], questions: [find('findTaqlil', 'warsh_taqlil')] },
    { id: 'taqlilDar', mark: 'warsh_taqlil', examples: ['tqDar', 'tqNahar', 'tqAbrar', 'tqKafirin'], sources: [['nujum', '98–100'], ['mudhakkira', '28–29']], questions: [ask('taqlilDar', 'tqDar')] },
    { id: 'taqlilOpenings', mark: 'warsh_taqlil', examples: ['tqRa', 'tqMaryam', 'tqHaMim', 'tqTaha'], sources: [['nujum', '100–101'], ['mudhakkira', '28–29']], questions: [ask('imala', 'tqTaha')] },
  ] },
  { id: 'warshRa', chapter: 'warsh', only: 'warsh', parts: [
    { id: 'raWarsh', mark: 'warsh_ra', examples: ['rKhabir', 'rKhayr', 'rKiram', 'rAkhira', 'rDhikr', 'rSihr', 'rIkhraj', 'rSharar'], sources: [['nujum', '106–108, 111'], ['mudhakkira', '20–21']], questions: [find('findRaLight', 'warsh_ra'), ask('raPrefix', 'rBirabb')] },
    { id: 'raWarshHeavy', examples: ['rMisr', 'rIbrahim', 'rIram', 'rFirar', 'rSirat'], sources: [['nujum', '108–110'], ['mudhakkira', '20–21']], questions: [ask('raWarshHeavy', 'rSirat')] },
    { id: 'raWarshBoth', examples: ['rDhikran', 'rHayran', 'rIshraq'], sources: [['nujum', '108–110'], ['mudhakkira', '20–21']], questions: [ask('raWarshBoth', 'rDhikran')] },
  ] },
  { id: 'warshLam', chapter: 'warsh', only: 'warsh', parts: [
    { id: 'lamWarsh', mark: 'warsh_lam', examples: ['lmSalah', 'lmMatla', 'lmZalamu', 'lmAzlam'], sources: [['nujum', '117–118'], ['nihaya', '100–101'], ['mudhakkira', '12–15']], questions: [find('findLamHeavy', 'warsh_lam'), ask('lamWarsh')] },
    { id: 'lamWarshBoth', examples: ['lmTala', 'lmFisal', 'lmYusal', 'lmYasla', 'lmSalla', 'lmFasalla'], sources: [['nujum', '119–120'], ['mudhakkira', '12–15']], questions: [ask('lamWarshHead', 'lmFasalla')] },
  ] },
  { id: 'warshYaa', chapter: 'warsh', only: 'warsh', parts: [
    { id: 'yaaOpen', examples: ['yOpenA', 'yOpenI', 'yOpenU', 'yStill'], sources: [['nujum', '134–136'], ['nashr2', '161–170']], questions: [ask('yaaOpen', 'yIbadi'), ask('yaaStill', 'yStill')] },
    { id: 'yaaRest', examples: ['yrAhd', 'yrQawm', 'yrSirat', 'yrBayti', 'yrMahya'], sources: [['nujum', '134–137'], ['nashr2', '170–176']], questions: [ask('yaaRest', 'yrDin'), ask('mahya', 'yrMahya')] },
    { id: 'yaaExtra', examples: ['yzDai', 'yzAkraman', 'yzMuhtad', 'yzAtani'], sources: [['nujum', '137–142'], ['nashr2', '179–192']], questions: [find('findZaid'), ask('yaaStop', 'yzYasr')] },
  ] },
  { id: 'hafsWords', chapter: 'hafs', only: 'hafs', parts: [
    { id: 'sakt', examples: ['sktIwaj', 'sktMarqad', 'manRaq', 'balRan'], sources: [['muyassar', '88'], ['nihaya', '179–180'], ['hidaya', '409']], questions: [ask('sakt', 'balRan')] },
    { id: 'hafsHeard', examples: ['hwAjami', 'hwMajra', 'hwTaman'], sources: [['muyassar', '72–73, 140–141'], ['hidaya', '260–261, 578–579']], questions: [ask('majra', 'hwMajra'), ask('ajami', 'hwAjami')] },
    { id: 'sinSad', examples: ['hwYabsut', 'hwBasta', 'hwMusaytirun', 'hwMusaytir'], sources: [['muyassar', '140–141'], ['hidaya', '577, 579–580']], questions: [ask('sin', 'hwYabsut'), ask('sad', 'hwMusaytir')] },
    { id: 'daf', examples: ['hwDuf'], sources: [['muyassar', '140–141'], ['hidaya', '577–578']], questions: [ask('daf', 'hwDuf')] },
  ] },
  { id: 'waqf', chapter: 'waqf', parts: [
    { id: 'waqfKinds', examples: ['kTam', 'kKafi', 'kHasan', 'kQabih'], sources: [['muyassar', '89–92'], ['hidaya', '368–374, 382–384'], ['nihaya', '153–155']], questions: [ask('waqfHasan', 'kHasan'), ask('waqfQabih', 'kQabih')] },
    { id: 'waqfHeads', examples: ['hAlamin', 'hRahim'], sources: [['muyassar', '91–92'], ['hidaya', '368, 374–375']], questions: [ask('waqfHeads'), ask('waqfBreath')] },
    { id: 'waqfSigns', examples: ['sgLazim', 'sgQla', 'sgJaiz', 'sgSila', 'sgTaanuq'], sources: [['rumuz', '66–68'], ['mujam', '14']], questions: [find('findStop'), ask('signSila', 'sgSila')],
      by: { warsh: { examples: ['sgLazim', 'sgJaiz', 'sgSila'], sources: [['rumuz', '70'], ['hidaya', '791']], questions: [ask('signWarsh', 'sgJaiz')] } } },
  ] },
  { id: 'ending', chapter: 'waqf', parts: [
    { id: 'endSukun', examples: ['eNastain', 'eKarim', 'eRabbah'], sources: [['muyassar', '94'], ['hidaya', '509–510, 516–517']], questions: [ask('endTanwin', 'eAhad')], by: { warsh: { examples: ['eNastain', 'eKarim', 'eRabbah', 'mimAjr'], sources: [['nujum', '121–122'], ['hidaya', '509–510, 516–517']] } } },
    { id: 'endTa', examples: ['aAfwaj', 'taRahma', 'taRahmat'], sources: [['muyassar', '124'], ['hidaya', '461–462, 517–518']], questions: [ask('endTa', 'taHutama'), ask('endOpenTa', 'taRahmat')], by: { warsh: { sources: [['nujum', '122, 126'], ['hidaya', '461–462, 517–518']] } } },
    { id: 'openTa', examples: ['otNimat', 'otImraat', 'otSunnat', 'otBaqiyyat'], sources: [['muyassar', '124–131'], ['hidaya', '462–471']], questions: [ask('openTa', 'otShajarat'), ask('closedTa', 'otRahmaBound')], by: { warsh: { sources: [['nujum', '131'], ['hidaya', '462–471']] } } },
    { id: 'joined', examples: ['jnAnla', 'jnAlla', 'jnMal', 'jnYawm'], sources: [['muyassar', '105–106, 120–121'], ['hidaya', '415–418, 443–446']], questions: [ask('joined', 'jnAlla'), ask('cut', 'jnAnla')], by: { warsh: { sources: [['nujum', '131–133'], ['hidaya', '415–418, 443–446']] } } },
    { id: 'endRawm', examples: ['eNastain', 'hRahim'], sources: [['muyassar', '94–96'], ['hidaya', '510–516']], questions: [ask('rawm'), ask('ishmam', 'hRahim')], by: { warsh: { sources: [['nujum', '123–128'], ['hidaya', '510–516']] } } },
  ] },
  { id: 'start', chapter: 'waqf', parts: [
    { id: 'startWhere', examples: ['stWamali'], sources: [['muyassar', '93'], ['hidaya', '392–394'], ['nihaya', '181']], questions: [ask('startWhere', 'stWamali')] },
    { id: 'wasl', examples: ['wHamd', 'wUdu', 'wUnzur', 'wIqra', 'wIhdina'], sources: [['muyassar', '133–136'], ['hidaya', '478–485'], ['nihaya', '182–184']], questions: [ask('waslDamm', 'wUbudu'), ask('waslKasr', 'wIdhhab')] },
    { id: 'waslMore', examples: ['wIbn', 'wIsm', 'wImru', 'wIthnan', 'wIqdu'], sources: [['muyassar', '133–136'], ['hidaya', '482, 486–488'], ['nihaya', '182–184']], questions: [ask('waslArid', 'wImshu')] },
    { id: 'startSpecial', examples: ['spItuni', 'spIdhan', 'spUtumin', 'spIsm', 'spDhakarayn'], sources: [['muyassar', '137–139'], ['hidaya', '498–503'], ['nashr1', '377, 381, 416']], questions: [ask('startItuni', 'spItuni'), ask('startIsm', 'spIsm')], by: { warsh: { sources: [['hidaya', '498–503'], ['nashr1', '377, 381, 416']] } } },
  ] },
];

/** The surahs practised on: the Fatiha, then from the last of the Quran back to «الضحى», as they are learnt. */
export const PRACTICE_SURAHS = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105, 104, 103, 102, 101, 100, 99, 98, 97, 96, 95, 94, 93] as const;
export type PracticeSurah = typeof PRACTICE_SURAHS[number];

/** The lessons as they are in a riwayah, and the surahs to practise on after them. */
export function lessonsFor(riwayah: Riwayah): readonly Lesson[] {
  const its = (x: { only?: Riwayah }) => !x.only || x.only === riwayah;
  const taught = LESSONS.filter(its).map(({ id, chapter, parts }, i): Lesson => ({ id, chapter, number: i + 1, parts: parts.filter(its).map(({ by, only: _, ...part }) => ({ ...part, ...by?.[riwayah] })) }));
  return [...taught, ...PRACTICE_SURAHS.map((surah, i): Lesson => ({ id: `surah-${surah}`, chapter: 'surahs', number: taught.length + i + 1, parts: [], surah }))];
}
export const surahName = (surah: PracticeSurah) => t(`tajweed.practice.surahs.${surah}`);
export const lessonTitle = (lesson: Lesson) => lesson.surah ? t('tajweed.practice.title', { surah: surahName(lesson.surah) }) : t(`tajweed.lessons.${lesson.id as TaughtId}`);
const LESSON_IDS: readonly LessonId[] = [...LESSONS.map((l) => l.id), ...PRACTICE_SURAHS.map((surah) => `surah-${surah}` as const)];
export const isLessonId = (value: unknown): value is LessonId => LESSON_IDS.includes(value as LessonId);
const PARTS = new Set<string>(LESSONS.flatMap((l) => l.parts.map((part) => part.id)));
export const isPartId = (value: string): value is PartId => PARTS.has(value);
/** Every section of a lesson in either riwayah, by its id. */
export const partsOf = (id: LessonId): readonly string[] => LESSONS.find((l) => l.id === id)?.parts.map((part) => part.id) ?? [SURAH_READ];
/** A surah is read whole. */
export const SURAH_READ = 'surah';

/** The parts whose text differs in Warsh's way: they have a wording of their own for it (`warsh`). */
const TOLD_FOR_WARSH = ['between', 'izhar', 'idghamPlain', 'review', 'mimIzhar', 'lamQamari', 'lamOther', 'allah', 'raLight', 'raHeavy', 'raStop', 'mutajanisan', 'mutaqariban',
  'muttasil', 'munfasil', 'silah', 'lazim', 'openings', 'arid', 'maddReview', 'waqfSigns', 'endSukun', 'openTa', 'startSpecial'] as const;
export const toldForWarsh = (id: PartId): id is typeof TOLD_FOR_WARSH[number] => TOLD_FOR_WARSH.includes(id as never);

/** Where a coloured letter's rule is taught (by the rule's message key, see `tajweed-rules.ts`). */
const TAUGHT: Partial<Record<string, { lesson: LessonId; part: PartId }>> = {
  ghunna: { lesson: 'lips', part: 'ghunna' }, idghamGhunna: { lesson: 'nun', part: 'idghamGhunna' }, idghamNoGhunna: { lesson: 'nun', part: 'idghamPlain' },
  iqlab: { lesson: 'nun', part: 'iqlab' }, ikhfa: { lesson: 'nun', part: 'ikhfa' }, ikhfaShafawi: { lesson: 'mim', part: 'mimIkhfa' }, idghamShafawi: { lesson: 'mim', part: 'mimIdgham' },
  qalqala: { lesson: 'sifat', part: 'qalqala' }, idghamLetters: { lesson: 'merging', part: 'mutajanisan' },
  maddNatural: { lesson: 'madd', part: 'maddNatural' }, maddConnected: { lesson: 'madd', part: 'muttasil' }, maddSeparate: { lesson: 'madd', part: 'munfasil' }, maddNecessary: { lesson: 'maddSukun', part: 'lazim' }, maddStop: { lesson: 'maddSukun', part: 'arid' },
  maddBadal: { lesson: 'warshBadal', part: 'badalWarsh' }, maddLeen: { lesson: 'warshBadal', part: 'leen' }, naql: { lesson: 'warshNaql', part: 'naqlWords' }, ibdal: { lesson: 'warshHamza', part: 'ibdal' }, tashil: { lesson: 'warshHamza', part: 'hamzaWord' },
  taqlil: { lesson: 'warshTaqlil', part: 'taqlilRa' }, imala: { lesson: 'warshTaqlil', part: 'taqlilOpenings' }, raTarqiq: { lesson: 'warshRa', part: 'raWarsh' }, lamTaghliz: { lesson: 'warshLam', part: 'lamWarsh' },
};
export const lessonOfRule = (key: string) => TAUGHT[key];
