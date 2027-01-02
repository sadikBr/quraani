#!/usr/bin/env python3
"""Builds the texts of «المتون» (src/features/mutun/data/*.json). See README.md beside it.

    python3 -I scripts/mutun/build.py <hifz-al-mutun clone> <ara-nawawi.json>

The readings settled by hand are below, each with what settled it, so that a new copy of a source
is built the same way or fails loudly.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'src' / 'features' / 'mutun' / 'data'
MARKS = '\u064b-\u0652'


def plain(text):
    """Without its marks, as titles are set."""
    return re.sub('[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]', '', text).strip()


def swap(verse, old, new, where):
    assert verse.count(old) == 1, f'{where}: «{old}» in «{verse}»'
    return verse.replace(old, new)


# A tanwin that meets a dropped hamza is printed with the vowel it takes and a small nun over it
# (هَاءٌََۨ اصْلُهَا). Phones stack the three marks badly, so the vowel goes on the alif (هَاءٌ اَصْلُهَا);
# before an alif that is only joined through (الـ, اسم, and the imperatives) it needs none.
DROPPED = re.compile('ا(?!لَّا|دْغ|ذْ|نْ )')  # What is not dropped after a kasra: «إلا، إدغام، إذ، إن».


def nun(text):
    def put(m):
        ending, vowel, alif, rest = m[1], m[2], m[3], m[4]
        ending = re.sub('(?<=[\u064c\u064d])[\u064e-\u0650]', '', ending)  # Printed twice in a few places.
        if vowel == '\u0650' and DROPPED.match(f'ا{rest} '):
            return f'{ending} ا{rest}'
        return f'{ending} ا{vowel}{rest}'
    return re.sub('([\u064b-\u0651ا]+)\u06e8([\u064e-\u0650]) ([اأ])\u064e?(\\S*)', put, text)


# ---------------------------------------------------------------- the two short ones

# Both printed editions in OpenITI (JK, Shamela 9632) against the vowelled copy; metre where the marks alone differ.
TUHFA = {
    23: [('وَالِاتِّحَادِ', 'وَلِاتِّحَادٍ')],
    40: [('أَلِفٍ', 'أَلْفٍ')],
    54: [('وَعَيْنُ ثَلِّثْ لَكِنِ الطُّولُ', 'وَعَيْنُ ذُو وَجْهَيْنِ وَالطُّولُ')],
    57: [('الْأَرْبَعَ عَشَرْ', 'الْأَرْبَعْ عَشَرْ')],
}
# The same, against Shamela 12093 and two vowelled copies made apart.
JAZARIYYA = {
    14: [('لِأَضْرَاسَ', 'لَاضْرَاسَ')],
    15: [('أَدْخَلُوا', 'أَدْخَلُ')],
    23: [('ضَادُ', 'ضَادٌ'), ('ظَاءُ', 'ظَاءٌ'), ('لُبٍّ', 'لُبِّ')],
    27: [('الْقُرْآنَ', 'الْقُرَانَ')],
    31: [('وَرُدَّ كُلُّ', 'وَرَدُّ كُلِّ')],
    38: [('كَحُبٍّ', 'كَحُبِّ'), ('وَحَجٍّ', 'وَحَجِّ')],
    40: [('مُسْتَقِيمٍ', 'مُسْتَقِيمِ')],
    49: [('وَيَتَا', 'وَبِتَا'), ('فِتْنَةَ', 'فِتْنَتَا')],
    51: [('يَوْمٍ مَعْ', 'يَوْمِ مَعْ')],
    54: [('أَغْلُظْ', 'أُغْلُظْ'), ('ظَلَامٌ', 'ظَلَامَ')],
    68: [('لَاخْفَا', 'لِاخْفَا')],
    83: [('أَسَّسَ', 'أَسَّسَا')],
    84: [('لَّمْ الْمَفْتُوحَ', 'لَّمِ الْمَفْتُوحَ')],
    85: [('لِأَنْعَامَ', 'لَانْعَامَ'), ('الْأَنْفَالِ', 'الَانْفَالِ')],
    87: [('أَفَضْتُمْ', 'أَفَضْتُمُ')],
    94: [('لِأَعْرَافِ', 'لَاعْرَافِ')],
    96: [('لَعْنَتُ يِهَا', 'لَعْنَتٌ بِهَا')],
    97: [('وَامْرَأَتُ', 'وَامْرَأَتٌ')],
    98: [('وَالْأَنْفَالِ', 'وَالَانْفَالِ'), ('وَأُخْرَى', 'وَحَرْفَ')],
    99: [('جَنَّتْ', 'جَنَّتٌ'), ('وَابْنَتْ', 'وَابْنَتٌ')],
    100: [('الْأَعْرَافِ', 'الَاعْرَافِ')],
    102: [('لَأَسْمَاءَ', 'لَاسْمَاءِ')],
    103: [('ابْنَةٍ', 'ابْنَةِ')],
    105: [('يَنْصَبِ', 'بِنَصْبٍ')],
}
# al-Qasim's and az-Zu'bi's editions agree against the copy, where it is a slip and not its editor's choice.
SHATIBIYYA = {
    785: [('بَأَرْبَعٍ', 'بِأَرْبَعٍ')],
    859: [('بَأَرْبَعٍ', 'بِأَرْبَعٍ')],
    918: [('مَعْ الْكَسْرِ', 'مَعَ الْكَسْرِ')],
    930: [('وَارْفَعْ ايَةً', 'وَارْفَعَ ايَةً')],
}


def mend(number, halves, fixes, name):
    joined = ' * '.join(halves)
    for old, new in fixes.get(number, ()):
        joined = swap(joined, old, new, f'{name} {number}')
    return [re.sub(' +', ' ', nun(h)).strip() for h in joined.split(' * ')]


def short(source, fixes):
    data = json.loads(source.read_text('utf-8'))
    verses = [mend(b['number'], (b['sadr'], b['ajuz']), fixes, source.stem) for b in data['bayts']]
    return {'chapters': [{'title': plain(b['title']).replace('"أل"', '«أل»'), 'from': b['startBayt']} for b in data['babs']], 'verses': verses}


def shatibiyya(source):
    data, chapters, verses = json.loads(source.read_text('utf-8')), [], []
    for item in (i for p in data['pages'] for i in p['items']):
        if item['type'] == 'bayt':
            assert item['n'] == len(verses) + 1
            verses.append(mend(item['n'], (item['sadr']['text'], item['ajuz']['text']), SHATIBIYYA, 'shatibiyya'))
        elif len(verses) < data['baytCount']:
            title = plain(item['text']).replace('ﷺ', '').replace('عليهم السلام', '').replace('عز وجل', '')
            chapters.append({'title': re.sub(' +', ' ', title).strip(), 'from': len(verses) + 1})
    # «باب فرش الحروف» heads all the surahs and stands over the first of them.
    chapters = [c for c in chapters if c['title'] != 'باب فرش الحروف']
    return {'chapters': chapters, 'verses': verses}


DURAR_CHAPTERS = {
    1: 'المقدمة', 33: 'التعوذ', 36: 'البسملة', 46: 'ميم الجمع', 52: 'هاء الضمير', 63: 'المد والقصر', 85: 'الهمزتان', 109: 'إبدال الهمز المفرد',
    116: 'نقل الحركة', 124: 'الإظهار والإدغام', 140: 'النون الساكنة والتنوين', 146: 'الفتح والإمالة', 167: 'الراءات', 186: 'اللامات',
    193: 'الوقف بالإشمام والروم', 206: 'ياءات الإضافة', 211: 'الياءات الزوائد', 227: 'فرش الحروف', 242: 'الخاتمة',
}


def durar():
    lines = [line for line in (HERE / 'sources' / 'durar.txt').read_text('utf-8').splitlines() if line]
    return {'chapters': [{'title': title, 'from': n} for n, title in DURAR_CHAPTERS.items()], 'verses': [line.split(' | ') for line in lines]}


# ---------------------------------------------------------------- the forty hadiths

BM, M, B = 'رَوَاهُ الْبُخَارِيُّ وَمُسْلِمٌ', 'رَوَاهُ مُسْلِمٌ', 'رَوَاهُ الْبُخَارِيُّ'
# What each is known by, and who reported it, in an-Nawawi's words as printed (Shamela 12836).
ARBAEEN = [
    ('إنما الأعمال بالنيات', 'رَوَاهُ إِمَامَا الْمُحَدِّثِينَ: أَبُو عَبْدِ اللَّهِ مُحَمَّدُ بْنُ إِسْمَاعِيلَ بْنِ إِبْرَاهِيمَ بْنِ الْمُغِيرَةِ بْنِ بَرْدِزْبَهْ الْبُخَارِيُّ، وَأَبُو الْحُسَيْنِ مُسْلِمُ بْنُ الْحَجَّاجِ بْنِ مُسْلِمٍ الْقُشَيْرِيُّ النَّيْسَابُورِيُّ، فِي صَحِيحَيْهِمَا اللَّذَيْنِ هُمَا أَصَحُّ الْكُتُبِ الْمُصَنَّفَةِ.'),
    ('الإسلام والإيمان والإحسان', M), ('أركان الإسلام', BM), ('مراحل الخلق وخواتيم الأعمال', BM), ('النهي عن البدع', BM), ('الحلال بيّن والحرام بيّن', BM),
    ('الدين النصيحة', M), ('حرمة دم المسلم وماله', BM), ('ما نهيتكم عنه فاجتنبوه', BM), ('إن الله طيب لا يقبل إلا طيبًا', M),
    ('دع ما يريبك', 'رَوَاهُ التِّرْمِذِيُّ وَالنَّسَائِيُّ، وَقَالَ التِّرْمِذِيُّ: حَدِيثٌ حَسَنٌ صَحِيحٌ.'),
    ('ترك ما لا يعني', 'حَدِيثٌ حَسَنٌ، رَوَاهُ التِّرْمِذِيُّ وَغَيْرُهُ هَكَذَا.'), ('أن تحب لأخيك ما تحب لنفسك', BM), ('متى يحل دم المسلم', BM),
    ('قول الخير وإكرام الجار والضيف', BM), ('لا تغضب', B), ('الإحسان في كل شيء', M),
    ('التقوى وحسن الخلق', 'رَوَاهُ التِّرْمِذِيُّ وَقَالَ: حَدِيثٌ حَسَنٌ، وَفِي بَعْضِ النُّسَخِ: حَسَنٌ صَحِيحٌ.'),
    ('احفظ الله يحفظك', 'رَوَاهُ التِّرْمِذِيُّ وَقَالَ: حَدِيثٌ حَسَنٌ صَحِيحٌ.'), ('إذا لم تستح فاصنع ما شئت', B), ('قل آمنت بالله ثم استقم', M),
    ('الاقتصار على الفرائض', 'رَوَاهُ مُسْلِمٌ. وَمَعْنَى حَرَّمْتُ الْحَرَامَ: اجْتَنَبْتُهُ، وَمَعْنَى أَحْلَلْتُ الْحَلَالَ: فَعَلْتُهُ مُعْتَقِدًا حِلَّهُ.'),
    ('الطهور شطر الإيمان', M), ('تحريم الظلم', M), ('ذهب أهل الدثور بالأجور', M), ('كل سلامى من الناس عليه صدقة', BM), ('البر حسن الخلق', M),
    ('السمع والطاعة ولزوم السنة', 'رَوَاهُ أَبُو دَاوُدَ وَالتِّرْمِذِيُّ وَقَالَ: حَدِيثٌ حَسَنٌ صَحِيحٌ.'),
    ('عمل يدخل الجنة', 'رَوَاهُ التِّرْمِذِيُّ وَقَالَ: حَدِيثٌ حَسَنٌ صَحِيحٌ.'), ('حدود الله وفرائضه', 'حَدِيثٌ حَسَنٌ، رَوَاهُ الدَّارَقُطْنِيُّ وَغَيْرُهُ.'),
    ('الزهد في الدنيا', 'حَدِيثٌ حَسَنٌ، رَوَاهُ ابْنُ مَاجَهْ وَغَيْرُهُ بِأَسَانِيدَ حَسَنَةٍ.'),
    ('لا ضرر ولا ضرار', 'حَدِيثٌ حَسَنٌ، رَوَاهُ ابْنُ مَاجَهْ وَالدَّارَقُطْنِيُّ وَغَيْرُهُمَا مُسْنَدًا، وَرَوَاهُ مَالِكٌ فِي الْمُوَطَّإِ عَنْ عَمْرِو بْنِ يَحْيَى عَنْ أَبِيهِ عَنِ النَّبِيِّ ﷺ مُرْسَلًا، فَأَسْقَطَ أَبَا سَعِيدٍ، وَلَهُ طُرُقٌ يُقَوِّي بَعْضُهَا بَعْضًا.'),
    ('البينة على المدعي', 'حَدِيثٌ حَسَنٌ، رَوَاهُ الْبَيْهَقِيُّ وَغَيْرُهُ هَكَذَا، وَبَعْضُهُ فِي الصَّحِيحَيْنِ.'), ('تغيير المنكر', M), ('المسلم أخو المسلم', M),
    ('تفريج الكرب وطلب العلم', 'رَوَاهُ مُسْلِمٌ بِهَذَا اللَّفْظِ.'), ('كتابة الحسنات والسيئات', 'رَوَاهُ الْبُخَارِيُّ وَمُسْلِمٌ فِي صَحِيحَيْهِمَا بِهَذِهِ الْحُرُوفِ.'), ('من عادى لي وليًا', B),
    ('التجاوز عن الخطأ والنسيان', 'حَدِيثٌ حَسَنٌ، رَوَاهُ ابْنُ مَاجَهْ وَالْبَيْهَقِيُّ وَغَيْرُهُمَا.'), ('كن في الدنيا كأنك غريب', B),
    ('اتباع ما جاء به النبي ﷺ', 'حَدِيثٌ حَسَنٌ صَحِيحٌ، رَوَيْنَاهُ فِي كِتَابِ الْحُجَّةِ بِإِسْنَادٍ صَحِيحٍ.'),
    ('سعة مغفرة الله', 'رَوَاهُ التِّرْمِذِيُّ وَقَالَ: حَدِيثٌ حَسَنٌ صَحِيحٌ.'),
]

# The source leaves the last letter of some words bare (سَمِعْت). Each was given the mark its speaker calls for; «*» is every hadith.
ENDINGS = {
    '*': {'سَمِعْت': 'سَمِعْتُ', 'صَدَقْت': 'صَدَقْتَ', 'قُلْت': 'قُلْتُ', 'فقُلْت': 'فَقُلْتُ', 'بن': 'بْنِ', 'فَقْد': 'فَقَدِ', 'فقَالَ': 'فَقَالَ', 'وإذَا': 'وَإِذَا'},
    2: {'اسْتَطَعْت': 'اسْتَطَعْتَ', 'فَلَبِثْتُ': 'فَلَبِثْتُ'},
    11: {'حَفِظْت': 'حَفِظْتُ'}, 18: {'كُنْت': 'كُنْتَ'},
    19: {'كُنْت': 'كُنْتُ', 'سَأَلْت': 'سَأَلْتَ', 'اسْتَعَنْت': 'اسْتَعَنْتَ', 'أمامك': 'أَمَامَكَ', 'غُلَامِ': 'غُلَامُ', 'وَأَنْ الْفَرَجَ': 'وَأَنَّ الْفَرَجَ'},
    20: {'شِئْت': 'شِئْتَ'}, 21: {'آمَنْت': 'آمَنْتُ'},
    22: {'أَرَأَيْت': 'أَرَأَيْتَ', 'صَلَّيْت': 'صَلَّيْتُ', 'وَصُمْت': 'وَصُمْتُ', 'وَأَحْلَلْت': 'وَأَحْلَلْتُ', 'وَحَرَّمْت': 'وَحَرَّمْتُ'},
    24: {'حَرَّمْت': 'حَرَّمْتُ', 'وَجَعَلْته': 'وَجَعَلْتُهُ', 'هَدَيْته': 'هَدَيْتُهُ', 'أَطْعَمْته': 'أَطْعَمْتُهُ', 'كَسَوْته': 'كَسَوْتُهُ', 'فَأَعْطَيْت': 'فَأَعْطَيْتُ', 'مَسْأَلَته': 'مَسْأَلَتَهُ', 'يَلُومَن': 'يَلُومَنَّ'},
    27: {'صَدْرِك': 'صَدْرِكَ', 'وَكَرِهْت': 'وَكَرِهْتَ', 'أَتَيْت': 'أَتَيْتُ', 'استفت': 'اسْتَفْتِ', 'قلبك': 'قَلْبَكَ'},
    28: {'الْمَهْدِيينَ': 'الْمَهْدِيِّينَ'}, 29: {'سَأَلْت': 'سَأَلْتَ', 'وَيُبَاعِدْنِي': 'وَيُبَاعِدُنِي'},
    30: {'نَاشِر': 'نَاشِرٍ', 'قَال': 'قَالَ'}, 31: {'السَّاعِدِيّ': 'السَّاعِدِيِّ'}, 32: {'الْخُدْرِيّ': 'الْخُدْرِيِّ'}, 34: {'الْخُدْرِيّ': 'الْخُدْرِيِّ'},
    36: {'مُسْلِما': 'مُسْلِمًا', 'حَفَّتهُمُ': 'حَفَّتْهُمُ', 'المَلاَئِكَة': 'الْمَلَائِكَةُ', 'أَبَطْأَ': 'أَبْطَأَ'},
    38: {'هُرَيْرَة': 'هُرَيْرَةَ', 'رَسُول': 'رَسُولُ', 'آذَنْتهُ': 'آذَنْتُهُ', 'كُنْت': 'كُنْتُ', 'فَقْد': 'فَقَدْ'},
    40: {'ابْن': 'ابْنِ', 'صِحَّتِك': 'صِحَّتِكَ', 'لِمَرَضِك': 'لِمَرَضِكَ', 'حَيَاتِك': 'حَيَاتِكَ', 'لِمَوْتِك': 'لِمَوْتِكَ'},
    42: {'دَعَوْتنِي': 'دَعَوْتَنِي', 'وَرَجَوْتنِي': 'وَرَجَوْتَنِي', 'اسْتَغْفَرْتنِي': 'اسْتَغْفَرْتَنِي', 'أتَيْتنِي': 'أَتَيْتَنِي', 'لَقِيتنِي': 'لَقِيتَنِي'},
}
# The ayahs quoted, between the ornate brackets.
AYAHS = [
    ('"يَا أَيُّهَا الرُّسُلُ كُلُوا مِنَ الطَّيِّبَاتِ وَاعْمَلُوا صَالِحًا"', '﴿يَا أَيُّهَا الرُّسُلُ كُلُوا مِنَ الطَّيِّبَاتِ وَاعْمَلُوا صَالِحًا﴾'),
    ('"يَا أَيُّهَا الَّذِينَ آمَنُوا كُلُوا مِنْ طَيِّبَاتِ مَا رَزَقْنَاكُمْ"', '﴿يَا أَيُّهَا الَّذِينَ آمَنُوا كُلُوا مِنْ طَيِّبَاتِ مَا رَزَقْنَاكُمْ﴾'),
]
# Where speech begins or ends with no mark of it in the source.
SPOKEN = [
    ('فَقَالَ رَسُولُ اللَّهِ ﷺ الْإِسْلَامُ', 'فَقَالَ رَسُولُ اللَّهِ ﷺ: الْإِسْلَامُ'), ('لِلنَّبِيِّ ﷺ أَوْصِنِي', 'لِلنَّبِيِّ ﷺ: أَوْصِنِي'), ('لِلنَّبِيِّ ﷺ يَا', 'لِلنَّبِيِّ ﷺ: يَا'),
    ('يَسْأَلُهُ وَيُصَدِّقُهُ!', 'يَسْأَلُهُ وَيُصَدِّقُهُ.'), ('يَا رَبِّ! يَا رَبِّ!', 'يَا رَبِّ، يَا رَبِّ،'), ('يَا عِبَادِي:', 'يَا عِبَادِي،'),
]


def clean(text, number):
    text = re.sub('<br>|\n|[\u200e\u200f\u202a-\u202e]', ' ', text)
    text = re.sub('صلى الله عليه و ?سلم', 'ﷺ', text)
    text = re.sub(r'\[ ?رقم ?:[^\]]*\]|\[2/246\]', '', text)
    text = text.replace('[ يشهد أن لا إله إلا الله، وأني رسول الله]', '')  # Not in the printed editions of the Forty.
    text = re.sub(r'\[ ?([^\]]*?) ?\]', r'\1', text)
    text = re.sub(f'إ(?![{MARKS}])', 'إِ', text).replace('اَل', 'ال').replace('اللهِ', 'اللَّهِ').replace('اللهُ', 'اللَّهُ')
    text = re.sub(' +', ' ', text)
    words = {**ENDINGS['*'], **ENDINGS.get(number, {})}
    for old, new in words.items():
        text = re.sub(f'(?<![\u0621-\u0652]){old}(?![\u0621-\u0652])', new, text)
    text = re.sub(f'(?<=[{MARKS}اوي])ك(?![\u0621-\u0652])', 'كَ', text)  # The address is to a man throughout.
    # Joined through an alif: «عَنِ الْإِيمَانِ», not «عَنْ الْإِيمَانِ».
    text = re.sub('مِنْ (?=ا)', 'مِنَ ', text)
    text = re.sub('([كه])ُمْ (?=ا)', r'\1ُمُ ', text)
    text = re.sub(f'\u0652 (?=ا(?![{MARKS}]))', '\u0650 ', text)
    for old, new in AYAHS:
        text = text.replace(old, new)
    for old, new in SPOKEN:
        text = text.replace(old, new)
    text = re.sub('"? ?تَتَجَافَى جُنُوبُهُمْ .*? ثُمَّ', '﴿تَتَجَافَى جُنُوبُهُمْ عَنِ الْمَضَاجِعِ﴾ حَتَّى بَلَغَ ﴿يَعْمَلُونَ﴾، ثُمَّ', text)
    text = re.sub(r'\s*"\s*', ' ', text).replace('!', '،').replace(' وَ حَ', ' وَحَ').replace('عَلَيْهِمِ', 'عَلَيْهِمُ').replace('قَالَ سَمِعْتُ', 'قَالَ: سَمِعْتُ')
    text = text.replace('ﷺ دَعْ', 'ﷺ: دَعْ').replace(' -وَهُوَ الصَّادِقُ الْمَصْدُوقُ-:', '، وَهُوَ الصَّادِقُ الْمَصْدُوقُ:')
    text = re.sub('-(أَوْ.*?)-', r'(\1)', text)
    text = re.sub(r'\s+([.،؛:؟!﴾])', r'\1', text).replace('؟!', '؟').replace('؟.', '؟')
    return re.sub(r'\s+', ' ', text).strip()


# Where the words of the hadith begin, when it is not after «ﷺ» or the first «قال».
BEGINS = {4: 'الْمَصْدُوقُ:', 16: 'رَضِيَ اللَّهُ عَنْهُ', 22: 'رَضِيَ اللَّهُ عَنْهُمَا:', 25: 'أَيْضًا،', 24: 'أَنَّهُ قَالَ:', 9: 'يَقُولُ:', 2: 'قَالَ:', 19: 'قَالَ:'}
ENDS = re.compile('[.،؛]? ?(?:رَوَاهُ |حَدِيثٌ حَسَنٌ|حديث حسن)')


def part(text, number, by):
    """Who told it, what was said, and who reported it."""
    if number in BEGINS:
        at = text.index(BEGINS[number]) + len(BEGINS[number])
    else:
        # With «قال رسول الله ﷺ» or «سمعته يقول» when they come next, or up to the first «قال».
        found = re.search('قَالَ(?:تْ)?:?(?: قَالَ رَسُولُ اللَّهِ ﷺ:?| سَمِعْتُ رَسُولَ اللَّهِ ﷺ يَقُولُ:)|قَالَ: حَفِظْتُ مِنْ رَسُولِ اللَّهِ ﷺ:|قَالَ(?:تْ)?:', text)
        at = found.end()
    told, said = text[:at].strip(), text[at:].strip()
    end = ENDS.search(said)
    said = said[:end.start()] if end else said
    said = said.strip(' .،') + ('' if said.strip(' .،')[-1] in '؟﴾' else '.')
    told = re.sub(r'(ﷺ|عَنْهُ|أَيْضًا)،?$', r'\1:', told) if number not in (16, 25) else told.rstrip('،') + ':'
    return {'from': told, 'text': said, 'by': by if by.endswith('.') else by + '.'}


def arbaeen(source):
    texts = [h['text'] for h in json.loads(source.read_text('utf-8'))['hadiths']]
    assert len(texts) == len(ARBAEEN) == 42
    hadiths = []
    for n, (text, (title, by)) in enumerate(zip(texts, ARBAEEN), 1):
        text = clean(text, n)
        if n == 5:
            first, second = text.split('وَفِي رِوَايَةٍ لِمُسْلِمٍ:')
            parts = [part(first.replace('قَالَ: رَسُولُ', 'قَالَ رَسُولُ'), n, by), {'from': 'وَفِي رِوَايَةٍ لِمُسْلِمٍ:', 'text': second.strip(' .') + '.'}]
        elif n == 19:
            first, second = text.split('وَفِي رِوَايَةِ غَيْرِ التِّرْمِذِيِّ:')
            parts = [part(first, n, by), {'from': 'وَفِي رِوَايَةِ غَيْرِ التِّرْمِذِيِّ:', 'text': second.strip(' .') + '.'}]
        elif n == 27:
            first, second = text.split('وَعَنْ وَابِصَةَ')
            parts = [part(first, n, by), part('وَعَنْ وَابِصَةَ' + second, n, 'حَدِيثٌ حَسَنٌ، رَوَيْنَاهُ فِي مُسْنَدَيِ الْإِمَامَيْنِ أَحْمَدَ بْنِ حَنْبَلٍ وَالدَّارِمِيِّ بِإِسْنَادٍ حَسَنٍ.')]
        elif n == 40:
            first, second = text.split('وَكَانَ ابْنُ عُمَرَ')
            parts = [part(first, n, by), {'from': 'وَكَانَ ابْنُ عُمَرَ رَضِيَ اللَّهُ عَنْهُمَا يَقُولُ:', 'text': second.split('يَقُولُ:')[1].split('رَوَاهُ')[0].strip(' .') + '.', 'by': B + '.'}]
            del parts[0]['by']
        else:
            parts = [part(text, n, by)]
        hadiths.append({'title': title, 'parts': parts})
    return {'hadiths': hadiths}


def write(name, data):
    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    for key, items in data.items():
        rows.append(f'  {json.dumps(key)}: [\n' + ',\n'.join('    ' + json.dumps(i, ensure_ascii=False) for i in items) + '\n  ]')
    (OUT / f'{name}.json').write_text('{\n' + ',\n'.join(rows) + '\n}\n', 'utf-8')
    print(name, {k: len(v) for k, v in data.items()})


if __name__ == '__main__':
    clone, hadiths = Path(sys.argv[1]) / 'Resources' / 'Content', Path(sys.argv[2])
    write('tuhfa', short(clone / 'tuhfa.json', TUHFA))
    write('jazariyya', short(clone / 'jazariyya.json', JAZARIYYA))
    write('durar', durar())
    write('shatibiyya', shatibiyya(clone / 'shatibiyya.json'))
    write('arbaeen', arbaeen(hadiths))
