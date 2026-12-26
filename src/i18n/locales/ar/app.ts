/** Startup and the last-resort error screen. */
export default {
  error: {
    title: 'حدث خطأ غير متوقع',
    /** Above the technical error text, which the reader can copy and send. */
    message: 'بياناتك وأهدافك محفوظة. أعد المحاولة. إذا تكرّر الخطأ، فأرسل إلينا تفاصيله أدناه.',
  },
  /** A notification a day before the scheduled reminders end (they are set some days ahead). */
  renewal: { title: 'افتح «قرآني» لتستمر تذكيراتك', body: 'تنتهي التذكيرات المجدولة غدًا، ويجدّدها فتح التطبيق.' },
} as const;
