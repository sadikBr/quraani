/** What the user writes on ayahs, and the groups of marked ayahs. */
export default {
  /** The button in the ayah sheet, and the page it opens. */
  title: 'ملاحظة ومجموعات',
  open: 'ملاحظة',
  openLabel: 'كتابة ملاحظة على الآية ووضعها في مجموعة',
  note: {
    title: 'ملاحظتك',
    placeholder: 'اكتب ما تريد أن تتذكره عند هذه الآية',
    saved: 'تُحفظ الملاحظة أثناء الكتابة.',
  },
  groups: {
    title: 'المجموعات',
    detail: 'وضع الآية في مجموعة يضيفها إلى علاماتك.',
    /** Suggested to a user without groups. */
    suggestions: { memorize: 'للحفظ', reflect: 'للتدبّر', dua: 'أدعية' },
    new: 'مجموعة جديدة',
    placeholder: 'اسم المجموعة',
    add: 'إضافة',
    manage: 'تعديل المجموعات',
    full: 'بلغت عشرين مجموعة. احذف واحدة لإضافة غيرها.',
    empty: 'لا مجموعات',
    emptyDetail: 'اجمع علاماتك تحت أسماء تختارها، مثل «للحفظ» و«للتدبّر».',
    nameLabel: 'اسم المجموعة',
    deleteLabel: 'حذف مجموعة {{name}}',
    deleteTitle: 'حذف مجموعة «{{name}}»؟',
    deleteBody: 'تبقى آياتها ضمن علاماتك.',
    delete: 'حذف المجموعة',
  },
  /** On the bookmarks page: what the list shows. */
  filter: { label: 'عرض العلامات حسب المجموعة', all: 'الكل', noted: 'الملاحظات' },
  emptyFilter: { title: 'لا آيات هنا بعد', groupDetail: 'اضغط مطولًا على آية في المصحف، ثم «ملاحظة»، لتضعها في هذه المجموعة.', notedDetail: 'اضغط مطولًا على آية في المصحف، ثم «ملاحظة»، لتكتب عليها.' },
  edit: 'تعديل الملاحظة والمجموعات',
  storageError: 'تعذّر حفظ ملاحظاتك على جهازك. ستُعاد المحاولة تلقائيًا.',
  ayahMissing: 'تعذّر العثور على الآية',
  ayahMissingDetail: 'ارجع إلى المصحف واختر الآية من جديد.',
} as const;
