import type { VersionChanges } from '@/features/updates/manifest';

/**
 * What changed in each version, as users read it (before installing an update, and once after):
 * the latest first. Every version published has an entry here: `expo.version` in app.json is the
 * first one's (`tests/updates.test.js`), and pushing a new one to `main` publishes it. Write for
 * whoever uses the app: what they get, not how it was made.
 */
const changelog: readonly VersionChanges[] = [
  {
    version: '1.1.0', date: '2026-12-26',
    changes: [
      { kind: 'new', title: 'التحديث من داخل التطبيق', detail: 'يخبرك «قرآني» بكل إصدار جديد وبما تغيّر فيه، فتنزّله وتثبّته من مكانك، وتبقى بياناتك كما هي.' },
      { kind: 'new', title: 'ختمة الحلقة', detail: 'يبدأ المشرف ختمة للحلقة، ويختار كل مشارك جزءًا أو أكثر يقرؤه، ويرى الجميع ما قُرئ منها وما بقي.' },
      { kind: 'new', title: 'مراجعة تتبع أخطاءك', detail: 'المواضع التي أخطأت فيها أو تردّدت، في التسميع أو في الحلقة، تعود إليك مع ورد المراجعة حتى تتقنها.' },
      { kind: 'new', title: 'بداية أيسر', detail: 'عند أول استخدام تختار روايتك ومدينتك وتذكيراتك، ثم هدفك الأول.' },
      { kind: 'new', title: 'تقارير الأعطال', detail: 'إذا تعطّل التطبيق وصلنا تقرير لا يتضمّن اسمك ولا بياناتك، لنصلح الخلل. يمكنك إيقافها من صفحة «التطبيق والتحديثات».' },
      { kind: 'better', title: 'مزامنة أهدأ', detail: 'تُجمع الأذكار والآيات المعلَّمة من هاتفيك تلقائيًا، ويُسأل عن كل نوع آخر من البيانات على حدة.' },
      { kind: 'fixed', title: 'تسجيل الحصص دون اتصال', detail: 'ما يسجّله المشرف في موعده يصل إلى الحلقة وإن تأخّر الاتصال أكثر من أسبوع.' },
      { kind: 'fixed', title: 'التذكيرات لا تنقطع فجأة', detail: 'قبل أن تنتهي تذكيرات الأهداف أو الأذكار أو الحلقات يصلك تنبيه لتفتح التطبيق فتتجدّد.' },
    ],
  },
  {
    version: '1.0.0', date: '2026-11-13',
    changes: [{ kind: 'new', title: 'الإصدار الأول' }],
  },
];
export default changelog;
