/** «الرقية الشرعية»: what the Sunnah reports, one after another. The words said, their notes and sources are in `features/ruqya/ruqya.json`. */
export default {
  title: 'الرقية الشرعية',
  /** On «الأذكار», under the title. */
  link: 'ما ورد في السنة، لك ولطفلك ولمن مرض',
  /** At the head of the page. */
  intro: 'آيات وأدعية وردت في السنة، تُقرأ واحدة بعد أخرى، ومع كل منها مصدرها.',
  who: 'على من تقرأ؟',
  for: {
    self: { title: 'على نفسك', detail: 'عند المرض أو الألم، وقبل النوم' },
    child: { title: 'على طفل', detail: 'لتعويذه، ولمرضه أو فزعه في نومه' },
    ill: { title: 'على مريض', detail: 'تقرؤها عنده وتدعو له' },
  },
  /** The head of a ruqya being said. */
  session: { self: 'الرقية لنفسك', child: 'الرقية لطفل', ill: 'الرقية لمريض' },
  back: 'العودة إلى الرقية',
  done: 'أتممت الرقية',
  /** On the closing page; a dua, without «الله» as the speaker. */
  finished: 'نسأل الله العظيم الشفاء والعافية.',
  /** What to know before it, each a paragraph. */
  before: 'قبل أن تبدأ',
  notes: {
    faith: 'الشفاء من الله وحده، والرقية سبب. اقرأ بيقين وحضور قلب.',
    words: 'تكون الرقية بكلام الله وبالدعاء المفهوم. قال النبي ﷺ: «لا بأس بالرقى ما لم يكن فيه شرك». رواه مسلم.',
    doctor: 'لا تغني الرقية عن الطبيب والدواء. إذا اشتد المرض أو طال فراجع الطبيب.',
    envy: 'إذا أعجبك شيء عند أخيك فادعُ له بالبركة، كما أمر النبي ﷺ. رواه ابن ماجه.',
  },
} as const;
