import { describe, expect, test } from 'bun:test';
import data from '../assets/tajweed/lessons-v1.json';
import practice from '../assets/tajweed/practice-v1.json';
import hafs from '../assets/quran/mushaf-2.json';
import warsh from '../assets/quran/mushaf-4.json';
import colours from '../assets/tajweed/warsh-azraq-v1.json';
import { expandBundledMushaf } from '../src/lib/quranpedia/bundled';
import { decodeQuran } from '../src/lib/quranpedia/validation';
import { decodeWarshTajweed } from '../src/features/quran-reader/utils/warsh-tajweed';
import { mashriqiLetters } from '../src/features/quran-reader/utils/quran-script';
import { tajweedRuleKey } from '../src/features/quran-reader/utils/tajweed-rules';
import { LESSON_IDS, lessonOfRule, lessonsFor, lessonTitle, PRACTICE_SURAHS, questionsOf, surahName, toldForWarsh } from '../src/features/tajweed/lessons';
import { example, findExample, wordPaths } from '../src/features/tajweed/examples';
import { practiceOf, ruleName, rulesOf, ruleText } from '../src/features/tajweed/practice';
import { applyTajweed, begun, decodeTajweed, defaultTajweedState, finishedOn, mergeTajweed, nextLesson, tajweedReminderQueue } from '../src/features/tajweed/progress';
import ar from '../src/i18n/locales/ar/tajweed';

const RIWAYAT = ['hafs', 'warsh'];
const quran = { hafs: decodeQuran(expandBundledMushaf(hafs), 2), warsh: decodeQuran(expandBundledMushaf(warsh), 4) };
const ayah = (riwayah, [surah, number]) => quran[riwayah].surahs[surah - 1].ayahs.find((a) => a.ayahNumber === number);
// Pause marks, and the sign of a new quarter, are left out of the examples.
const plain = (text) => text.replace(/[\u06D6-\u06DB\u06DE\u06E9]/g, '').split(/\s+/).filter(Boolean).join(' ');
const every = (riwayah) => lessonsFor(riwayah).flatMap((lesson) => lesson.parts.map((part) => ({ lesson, part })));

describe('the lessons', () => {
  test('the riwayat share their lessons but for what one of them has alone, told, with two books behind each part', () => {
    const of = Object.fromEntries(RIWAYAT.map((r) => [r, lessonsFor(r)])), ids = (r) => of[r].map((l) => l.id);
    expect(ids('hafs').filter((id) => !ids('warsh').includes(id))).toEqual(['hafsWords']);
    expect(ids('warsh').filter((id) => !ids('hafs').includes(id)).every((id) => of.warsh.find((l) => l.id === id).chapter === 'warsh')).toBe(true);
    for (const r of RIWAYAT) expect(of[r].map((l) => l.number)).toEqual(of[r].map((_, i) => i + 1));
    const parts = (r) => every(r).filter(({ lesson }) => ids('hafs').includes(lesson.id) && ids('warsh').includes(lesson.id)).map(({ part }) => part.id);
    expect(parts('hafs').filter((id) => !parts('warsh').includes(id))).toEqual(['badal']);
    expect(parts('warsh').filter((id) => !parts('hafs').includes(id))).toEqual(['mimSilah', 'idghamWarsh']);
    // A part with a wording for Warsh is shown it, and only such a part.
    for (const id of Object.keys(ar.parts)) expect(`${id} ${toldForWarsh(id)}`).toBe(`${id} ${'warsh' in ar.parts[id]}`);
    for (const riwayah of RIWAYAT) {
      for (const { part } of every(riwayah)) {
        expect(ar.parts[part.id].body.length).toBeGreaterThan(80);
        expect(new Set(part.sources.map(([book]) => book)).size).toBeGreaterThanOrEqual(2);
        for (const [book, pages] of part.sources) { expect(ar.books[book]).toBeTruthy(); expect(pages).toMatch(/^\d+(–\d+)?(, \d+(–\d+)?)*$/); }
        expect(part.questions?.length).toBeGreaterThan(0);
      }
    }
    // A part in Hafs is not told from the book of Warsh alone, nor the other way round.
    // The signs of the mushaf are read elsewhere: that book does not tell of them.
    for (const { part } of every('hafs')) expect(`${part.id} ${part.sources.some(([book]) => book === 'muyassar')}`).toBe(`${part.id} ${part.id !== 'waqfSigns'}`);
    expect(new Set(RIWAYAT.flatMap(every).map(({ part }) => part.id)).size).toBe(Object.keys(ar.parts).length);
  });

  test('every example and question is there in the riwayah that shows it, and none is left over', () => {
    const shown = { hafs: new Set(), warsh: new Set() }, asks = new Set(), finds = new Set();
    for (const riwayah of RIWAYAT) for (const { part } of every(riwayah)) {
      for (const id of part.examples ?? []) { example(id, riwayah, 'maghribi'); shown[riwayah].add(id); }
      for (const q of part.questions) {
        if (q.kind === 'find') { findExample(q.id, riwayah, 'maghribi'); finds.add(q.id); }
        if (q.words) { example(q.words, riwayah, 'maghribi'); shown[riwayah].add(q.words); }
        if (q.kind === 'ask') asks.add(q.id);
      }
    }
    expect([...asks].sort()).toEqual(Object.keys(ar.asks).sort());
    expect([...finds].sort()).toEqual(Object.keys(ar.finds).sort());
    for (const lesson of lessonsFor('hafs')) expect(lessonTitle(lesson)).toBeTruthy();
    for (const [id, by] of Object.entries(data.examples)) for (const riwayah of Object.keys(by)) expect(`${id} ${shown[riwayah].has(id)}`).toBe(`${id} true`);
  });

  test('the examples are words of the text the app reads, letter for letter', () => {
    for (const [id, by] of [...Object.entries(data.examples), ...Object.entries(data.finds)]) for (const [riwayah, drawn] of Object.entries(by)) {
      const text = plain(drawn.ayahs.map((place) => ayah(riwayah, place).text).join(' ')), signs = /^sg|^findStop$/.test(id), words = plain(drawn[riwayah].map((w) => w.text).join(' '));
      // The signs for stopping are kept where the lesson is on them.
      expect(`${id} ${drawn[riwayah].some((w) => /[\u06D6-\u06DB]/.test(w.text))}`).toBe(`${id} ${signs}`);
      expect(` ${text} `).toContain(` ${words} `);
      if (data.finds[id]) expect(words).toBe(text);
      if (riwayah === 'warsh') expect(drawn.mashriqi.map((w) => w.text)).toEqual(drawn.warsh.map((w) => mashriqiLetters(w.text)));
      // Drawn whole: something for each word, and what is marked in it apart.
      for (const word of drawn[riwayah]) expect(wordPaths(word, riwayah).ink.length + wordPaths(word, riwayah).marks.length).toBeGreaterThan(0);
    }
  });

  test('a ruling shown in Warsh is the one the coloured mushaf gives it', () => {
    const RULES = {
      idghamGhunna: ['idgh_ghn'], idghamPlain: ['idgh_w_ghn'], iqlab: ['iqlb'], ikhfa: ['ikhf'], mimIkhfa: ['ikhf_shfw'], mimIdgham: ['idghm_shfw'], qalqala: ['qlq'],
      muttasil: ['madda_obligatory'], munfasil: ['madda_permissible'], lazim: ['madda_necessary'], maddNatural: ['madda_normal'],
      badalWarsh: ['warsh_badal'], leen: ['warsh_leen'], naqlWords: ['warsh_naql'], naqlAl: ['warsh_naql'], ibdal: ['warsh_ibdal'], hamzaWord: ['warsh_ibdal', 'warsh_tashil'], hamzaSame: ['warsh_ibdal', 'warsh_tashil'],
      hamzaDiffer: ['warsh_ibdal', 'warsh_tashil'], taqlilRa: ['warsh_taqlil'], taqlilYa: ['warsh_taqlil'], taqlilHeads: ['warsh_taqlil'], taqlilDar: ['warsh_taqlil'], taqlilOpenings: ['warsh_taqlil', 'warsh_imala'], raWarsh: ['warsh_ra'], lamWarsh: ['warsh_lam'],
    };
    const surahs = new Map();
    const runsOf = ([surah, number]) => {
      if (!surahs.has(surah)) surahs.set(surah, decodeWarshTajweed(quran.warsh.surahs[surah - 1], colours));
      return surahs.get(surah)[number];
    };
    let checked = 0;
    for (const { part } of every('warsh')) if (RULES[part.id]) for (const id of part.examples) {
      if (['dunya', 'bunyan', 'qinwan', 'sinwan', 'yasin', 'nunQalam', /* told as what the rule leaves out */ 'liMawil', 'liMawuda', 'ibMawa', 'tqDuhaha'].includes(id)) continue;
      const drawn = data.examples[id].warsh, text = ayah('warsh', drawn.ayahs[0]).text;
      // A pause mark may stand between its words.
      const at = new RegExp(drawn.warsh.map((w) => w.text).join('[\\u06D6-\\u06DB]* ')).exec(text), from = at.index, to = from + at[0].length;
      let offset = 0;
      const rules = runsOf(drawn.ayahs[0]).filter((run) => { const start = offset; offset += run.text.length; return start < to && offset > from; }).map((run) => run.rule);
      expect(`${id} ${rules.some((r) => RULES[part.id].includes(r))}`).toBe(`${id} true`);
      checked++;
    }
    expect(checked).toBeGreaterThan(90);
  });

  test('the hamza that starts a word takes the vowel the Warsh mushaf marks it with', () => {
    // Its dot: in the middle for a damma, under it for a kasra, over it for a fatha.
    const DOTS = { wHamd: '\u06EC', wUdu: '\u06DF', wUnzur: '\u06DF', wUbudu: '\u06DF' };
    for (const id of Object.keys(data.examples).filter((x) => /^w[A-Z]/.test(x) && data.examples[x].warsh && lessonsFor('warsh').find((l) => l.id === 'start').parts.some((p) => p.examples.includes(x) || p.questions.some((q) => q.words === x)))) {
      expect(`${id} ${data.examples[id].warsh.warsh[0].text.includes(DOTS[id] ?? '\u06EA')}`).toBe(`${id} true`);
    }
  });

  test('a letter of each kind calls for one ruling, and the twenty-eight are all there', () => {
    const all = ['izhar', 'idghamGhunna', 'idghamPlain', 'iqlab', 'ikhfa'].flatMap((id) => ar.letters[id].split(' '));
    expect(all).toHaveLength(28);
    expect(new Set(all).size).toBe(28);
    expect(ar.letters.izharWarsh.split(' ')).toEqual(ar.letters.izhar.split(' ').slice(1));
    const places = ['aqsaHalq', 'wasatHalq', 'adnaHalq', 'qaf', 'kaf', 'wasatLisan', 'dad', 'lam', 'nun', 'ra', 'tah', 'sad', 'zah', 'fa', 'ba'].flatMap((id) => ar.places[id].letters.split(' '));
    expect(new Set(places)).toEqual(new Set(all));
    expect(places).toHaveLength(28);
    expect(ar.places.lisan.letters.split(' ')).toHaveLength(18);
  });

  test('the letters of the lam and of each quality are the ones their words gather', () => {
    const gathered = (words) => [...new Set(words.replaceAll(' ', '').replace('أ', 'ء').replaceAll('ة', 'ه'))].sort();
    const of = (id) => ar.letters[id].split(' ').sort();
    for (const [id, words] of [['qamari', 'ابغ حجك وخف عقيمه'.replace('ا', 'ء')], ['hams', 'فحثه شخص سكت'], ['shidda', 'أجد قط بكت'], ['istila', 'خص ضغط قظ'], ['qalqala', 'قطب جد']]) expect(of(id)).toEqual(gathered(words));
    expect([...of('qamari'), ...of('shamsi')].sort()).toEqual(['izhar', 'idghamGhunna', 'idghamPlain', 'iqlab', 'ikhfa'].flatMap(of).sort());
    expect(of('qamariWarsh')).toEqual(of('qamari').filter((c) => c !== 'ء'));
  });

  test('a coloured letter leads to the part that teaches its rule', () => {
    const HAFS = ['ghn', 'qlq', 'idgh_ghn', 'idgh_w_ghn', 'iqlb', 'ikhf', 'ikhf_shfw', 'idghm_shfw', 'idgh_mus', 'madda_normal', 'madda_permissible', 'madda_obligatory', 'madda_necessary'];
    const taught = (riwayah, rule) => { const at = lessonOfRule(tajweedRuleKey(rule)); return !!lessonsFor(riwayah).find((l) => l.id === at?.lesson)?.parts.some((p) => p.id === at.part); };
    for (const rule of HAFS) expect(`${rule} ${taught('hafs', rule)}`).toBe(`${rule} true`);
    // Every colour of the Warsh text, but for what is not said at all.
    for (const rule of colours.rules) expect(`${rule} ${taught('warsh', rule)}`).toBe(`${rule} ${!['slnt', 'ham_wasl'].includes(rule)}`);
    for (const silent of ['silent', 'hamzatWasl']) expect(lessonOfRule(silent)).toBeUndefined();
  });
});

describe('the surahs to practise on', () => {
  test('each is whole, as the app reads it, and named as the mushaf names it', () => {
    expect(Object.keys(practice.surahs).map(Number).sort((a, b) => a - b)).toEqual([...PRACTICE_SURAHS].sort((a, b) => a - b));
    for (const riwayah of RIWAYAT) {
      const lessons = lessonsFor(riwayah).filter((l) => l.surah);
      expect(lessons.map((l) => l.surah)).toEqual([...PRACTICE_SURAHS]);
      for (const { surah } of lessons) {
        expect(surahName(surah)).toBe(quran.hafs.surahs[surah - 1].name.replace(/^سورة /, ''));
        const shown = practiceOf(surah, riwayah, 'maghribi'), text = quran[riwayah].surahs[surah - 1].ayahs;
        expect(shown.ayahs.map((a) => a.number)).toEqual(text.map((a) => a.ayahNumber));
        shown.ayahs.forEach((a, i) => expect(a.words.map((w) => w.text).join(' ')).toBe(text[i].text.replace(/[\u06DE\u06E9]/g, '').split(/\s+/).filter(Boolean).join(' ')));
        if (riwayah === 'warsh') expect(practiceOf(surah, 'warsh', 'mashriqi').ayahs.map((a) => a.words.map((w) => w.text))).toEqual(shown.ayahs.map((a) => a.words.map((w) => mashriqiLetters(w.text))));
        for (const a of shown.ayahs) for (const w of a.words) for (const { mark } of wordPaths(w, riwayah).marks) expect(practice.rules[mark - 1]).toBeTruthy();
      }
    }
  });

  test('what is asked for is where the answer says, and nowhere else in the ayah', () => {
    for (const riwayah of RIWAYAT) for (const surah of PRACTICE_SURAHS) {
      const { ayahs, finds } = practiceOf(surah, riwayah, 'maghribi');
      expect(finds.length).toBeGreaterThanOrEqual(2);
      expect(finds.length).toBeLessThanOrEqual(5);
      expect(new Set(finds.map((f) => f.rule)).size).toBe(finds.length);
      for (const { ayah: at, rule, words } of finds) {
        expect(ruleName(rule).length + ruleText(rule, riwayah).length).toBeGreaterThan(20);
        const marked = ayahs[at].words.flatMap((w, i) => rulesOf(w).includes(rule) ? [i] : []);
        for (const i of marked) expect(`${riwayah} ${surah}:${ayahs[at].number} ${rule} ${words.includes(i)}`).toBe(`${riwayah} ${surah}:${ayahs[at].number} ${rule} true`);
        expect(marked.length).toBeGreaterThan(0);
        expect(words.length).toBeLessThan(ayahs[at].words.length);
      }
    }
  });

  test('the rules of a Warsh ayah are the ones the coloured mushaf gives it', () => {
    for (const surah of PRACTICE_SURAHS) {
      const runs = decodeWarshTajweed(quran.warsh.surahs[surah - 1], colours);
      for (const { number, words } of practiceOf(surah, 'warsh', 'maghribi').ayahs) {
        const has = new Set(runs[number].map((r) => r.rule).filter((r) => practice.rules.includes(r))), shown = new Set(words.flatMap((w) => rulesOf(w)).map((r) => practice.rules[r - 1]));
        // Merged letters have no colour there: they are read off the text.
        shown.delete('idgh_mus');
        expect(`${surah}:${number} ${[...shown].sort()}`).toBe(`${surah}:${number} ${[...has].sort()}`);
      }
    }
  });

  test('the rules of Hafs in ayahs known by heart', () => {
    const rules = (surah, number) => practiceOf(surah, 'hafs', 'maghribi').ayahs.find((a) => a.number === number).words.map((w) => rulesOf(w).map((r) => practice.rules[r - 1]).join('+') || '-').join(' ');
    // «لم يلد ولم يولد»
    expect(rules(112, 3)).toBe('- qlq - qlq');
    // «ولم يكن له كفوا أحد»
    expect(rules(112, 4)).toBe('- idgh_w_ghn idgh_w_ghn - qlq');
    // «فأما من ثقلت موازينه»
    expect(rules(101, 6)).toBe('ghn ikhf ikhf -');
    // «ترميهم بحجارة من سجيل»
    expect(rules(105, 4)).toBe('ikhf_shfw ikhf_shfw+idgh_ghn idgh_ghn+ikhf ikhf+warsh_madd_stop');
    // «وللآخرة خير لك من الأولى»: the maddah there only spells a hamza and its alif.
    expect(rules(93, 4)).toBe('- idgh_w_ghn idgh_w_ghn - -');
  });
});

describe('how far one is', () => {
  const lessons = lessonsFor('warsh'), first = lessons[0];
  const run = (...changes) => changes.reduce((state, change, i) => applyTajweed(state, { at: i + 1, ...change }), defaultTajweedState);

  test('it stays out of the way until a lesson is opened, then goes on from the first not finished', () => {
    expect(begun(defaultTajweedState)).toBe(false);
    const opened = run({ type: 'open', lesson: first.id, part: 2 });
    expect(begun(opened)).toBe(true);
    expect(nextLesson(opened, lessons).id).toBe(first.id);
    const done = applyTajweed(opened, { type: 'finish', lesson: first.id, date: '2026-12-31', good: 4, total: questionsOf(first), at: 9 });
    expect(nextLesson(done, lessons).id).toBe(LESSON_IDS[1]);
    expect(finishedOn(done, lessons, '2026-12-31').id).toBe(first.id);
    // Read again later: it stays finished on its day, with the best answers.
    const again = applyTajweed(applyTajweed(done, { type: 'open', lesson: first.id, part: 1, at: 10 }), { type: 'finish', lesson: first.id, date: '2027-01-02', good: 2, total: questionsOf(first), at: 11 });
    expect(again.lessons[first.id]).toMatchObject({ done: '2026-12-31', good: 4, part: 0 });
  });

  test('what was saved is read back whole, and what is not valid is left out', () => {
    const state = run({ type: 'open', lesson: 'nun', part: 3 }, { type: 'finish', lesson: 'intro', date: '2026-12-30', good: 6, total: 6 }, { type: 'days', weekdays: [6, 1], reminder: { enabled: true, hour: 21, minute: 30 } });
    expect(decodeTajweed(JSON.stringify(state))).toEqual(state);
    expect(state.days.weekdays).toEqual([1, 6]);
    const surah = run({ type: 'finish', lesson: 'surah-114', date: '2026-12-31', good: 3, total: 4 }, { type: 'open', lesson: 'surah-1', part: 0 });
    expect(decodeTajweed(JSON.stringify(surah))).toEqual(surah);
    expect(decodeTajweed(JSON.stringify({ version: 1, lessons: { 'surah-2': { part: 0, at: 1 } } })).lessons).toEqual({});
    expect(decodeTajweed('nonsense')).toEqual(defaultTajweedState);
    expect(decodeTajweed(JSON.stringify({ version: 1, lessons: { unknown: { part: 1, at: 1 }, nun: { part: -1, at: 1 }, intro: { part: 0, done: 'x', at: 1 } } })).lessons).toEqual({ intro: { part: 0, at: 1 } });
  });

  test('two phones: a lesson finished on either is finished, and the days last chosen stand', () => {
    const phone = run({ type: 'finish', lesson: 'intro', date: '2026-12-30', good: 3, total: 6 }, { type: 'days', weekdays: [5] });
    const other = run({ type: 'open', lesson: 'intro', part: 1 }, { type: 'open', lesson: 'intro', part: 2 }, { type: 'open', lesson: 'opening', part: 1 });
    for (const merged of [mergeTajweed(phone, other), mergeTajweed(other, phone)]) {
      expect(merged.lessons.intro).toMatchObject({ done: '2026-12-30', good: 3, part: 2 });
      expect(merged.lessons.opening.part).toBe(1);
      expect(merged.days.weekdays).toEqual([5]);
    }
  });

  test('it reminds on the days chosen, while there are lessons left', () => {
    const now = new Date('2026-12-31T10:00:00');
    const on = run({ type: 'open', lesson: 'intro', part: 1 }, { type: 'days', weekdays: [4, 5], reminder: { enabled: true, hour: 20, minute: 0 } });
    expect(tajweedReminderQueue(on, lessons, now, 8).map((r) => r.id)).toEqual(['quranni-tajweed:2026-12-31:2000', 'quranni-tajweed:2027-01-01:2000', 'quranni-tajweed:2027-01-07:2000']);
    expect(tajweedReminderQueue(applyTajweed(on, { type: 'finish', lesson: 'intro', date: '2026-12-31', good: 1, total: 1, at: 9 }), lessons, now, 8)).toHaveLength(2);
    expect(tajweedReminderQueue(applyTajweed(on, { type: 'days', reminder: { enabled: false, hour: 20, minute: 0 }, at: 9 }), lessons, now)).toEqual([]);
    const all = lessons.reduce((state, l) => applyTajweed(state, { type: 'finish', lesson: l.id, date: '2026-12-30', good: 1, total: 1, at: 9 }), on);
    expect(tajweedReminderQueue(all, lessons, now)).toEqual([]);
    expect(nextLesson(all, lessons)).toBeUndefined();
  });
});
