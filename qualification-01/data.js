/**
 * بيانات اصطناعية بالكامل لأغراض التأهيل الهندسي فقط.
 * لا تمثل هذه الأسماء أو الدراسات أو المعرّفات أي أشخاص أو مراجع حقيقية.
 */

export const CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'hydro',
    label: 'هندسة المياه',
    description: 'نماذج افتراضية للشبكات الجوفية وخزانات الجمع الموسمي.',
  }),
  Object.freeze({
    id: 'ecology',
    label: 'البيئة والزراعة',
    description: 'تقديرات اصطناعية لحفظ رطوبة التربة وتلطيف الحرارة الحضرية.',
  }),
  Object.freeze({
    id: 'archive',
    label: 'التاريخ والتوثيق',
    description: 'أمثلة تجريبية لفهرسة الدفاتر ومقارنة الخرائط.',
  }),
]);

export const SOURCES = Object.freeze([
  Object.freeze({
    id: 'src-1',
    symbol: '1',
    category: 'hydro',
    title: 'تنظيم القنوات الجوفية وتقليل الفاقد بالتبخر',
    authors: 'د. سليم المنصوري (اسم اصطناعي)',
    year: 2024,
    venue: 'مجلة دراسات المياه الاصطناعية — عدد تجريبي 12',
    identifier: 'SYNTH-REF-001',
    url: 'https://example.invalid/synth-ref-001',
    summary:
      'يعرض هذا المصدر الافتراضي مقارنة مبسطة بين القنوات السطحية المكشوفة والمسارات الجوفية المغطاة، مبيّنًا أثر التغطية والانحدار المعتدل في تقليل الفاقد الموسمي.',
    note: 'بيانات توضيحية مولّدة لهذا النموذج فقط؛ ليست دراسة محكّمة حقيقية.',
  }),
  Object.freeze({
    id: 'src-2',
    symbol: '2',
    category: 'hydro',
    title: 'خزانات الجمع الموسمية وأثر الانحدار الطبوغرافي',
    authors: 'أ. ندى الحسين وفريق المختبر الافتراضي',
    year: 2025,
    venue: 'نشرة الهيدرولوجيا التجريبية — إصدار اصطناعي 4',
    identifier: 'SYNTH-REF-002',
    url: 'https://example.invalid/synth-ref-002',
    summary:
      'يناقش النموذج كيف تساعد الأحواض المتدرجة على تهدئة الجريان السطحي بعد الأمطار وتخزين الفائض للاستخدام التدريجي خلال الأشهر الجافة.',
    note: 'نموذج تجريبي خيالي لأغراض اختبار الترابط داخل النص.',
  }),
  Object.freeze({
    id: 'src-3',
    symbol: '3',
    category: 'ecology',
    title: 'التكامل بين المدرّجات الزراعية ورطوبة التربة',
    authors: 'د. رامي الخطيب (اسم اصطناعي)',
    year: 2023,
    venue: 'دورية الزراعة الجافة الافتراضية — مجلد 7',
    identifier: 'SYNTH-REF-003',
    url: 'https://example.invalid/synth-ref-003',
    summary:
      'يوضّح هذا الملخص الاصطناعي دور الجدران الاستنادية النفاذة في إبطاء انجراف التربة وإتاحة وقت أطول لتسرب المياه إلى الطبقات الجذرية.',
    note: 'لا يتضمن هذا السجل أي قياسات ميدانية فعلية.',
  }),
  Object.freeze({
    id: 'src-4',
    symbol: '4',
    category: 'ecology',
    title: 'أحزمة التظليل النباتي وخفض الإجهاد الحراري الحضري',
    authors: 'م. ليلى العلي (اسم اصطناعي)',
    year: 2025,
    venue: 'حوليات البيئة الحضرية التجريبية — عدد 9',
    identifier: 'SYNTH-REF-004',
    url: 'https://example.invalid/synth-ref-004',
    summary:
      'يستعرض المثال أثر الممرات المشجّرة المحيطة بالساحات والسواقي في تحسين المناخ الموضعي وتقليل حاجة التربة المكشوفة للري المتكرر.',
    note: 'محتوى اصطناعي معدّ لعرض بطاقة مصدر متكاملة.',
  }),
  Object.freeze({
    id: 'src-5',
    symbol: '5',
    category: 'archive',
    title: 'قراءة دفاتر توزيع الحصص المائية وفق قواعد الفهرسة',
    authors: 'أ. طارق الزيدي (اسم اصطناعي)',
    year: 2022,
    venue: 'سجل الأرشيف التطبيقي الوهمي — ملف 18',
    identifier: 'SYNTH-REF-005',
    url: 'https://example.invalid/synth-ref-005',
    summary:
      'يقترح هذا السجل الافتراضي بنية بسيطة لترقيم الحصص والأزمنة في السجلات الورقية القديمة مما يسهّل مقارنتها بين المواسم المختلفة.',
    note: 'مرجع اصطناعي لا يحيل إلى أي مخطوطة أو أرشيف فعلي.',
  }),
  Object.freeze({
    id: 'src-6',
    symbol: '6',
    category: 'archive',
    title: 'منهجية مقارنة الخرائط التاريخية بالملاحظات الميدانية',
    authors: 'د. هالة الدرويش (اسم اصطناعي)',
    year: 2024,
    venue: 'مختارات التوثيق المقارن التجريبي — عدد 3',
    identifier: 'SYNTH-REF-006',
    url: null, // حالة اختبار مقصودة لغياب الرابط الاختياري
    summary:
      'يتناول الإطار التجريبي خطوات مطابقة المعالم الثابتة وتسجيل الفروق المحتملة في المقاييس مع توثيق درجة عدم اليقين بصورة صريحة.',
    note: null, // حالة اختبار مقصودة لغياب الملاحظة الاختيارية
  }),
]);

export const SECTIONS = Object.freeze([
  Object.freeze({
    id: 'sec-1',
    number: '01',
    title: 'الشبكات المائية والبيئة العمرانية',
    subtitle: 'كيف يتكامل تصميم القنوات مع الغطاء النباتي في بيئة افتراضية؟',
    paragraphs: Object.freeze([
      Object.freeze({
        id: 'p-1-1',
        segments: Object.freeze([
          {
            type: 'text',
            value:
              'في هذا النص التجريبي، تعتمد التجمعات الحضرية الصغيرة على شبكة مزدوجة من القنوات الجوفية التي تحمي المياه الجارية من التبخر المباشر خلال الصيف ',
          },
          { type: 'cite', citationId: 'cit-1-1-a', sourceId: 'src-1', label: '1' },
          {
            type: 'text',
            value:
              '، بالتوازي مع خزانات جمع موسمية تلتقط مياه الأمطار عند نقاط التحوّل الطبوغرافية لتغذية الطلب اليومي تدريجيًا ',
          },
          { type: 'cite', citationId: 'cit-1-1-b', sourceId: 'src-2', label: '2' },
          { type: 'text', value: '.' },
        ]),
      }),
      Object.freeze({
        id: 'p-1-2',
        segments: Object.freeze([
          {
            type: 'text',
            value:
              'ولا يتوقف أثر هذه المنظومة عند حدود النقل والتخزين؛ بل يمتد إلى الساحات والممرات المحيطة حيث تخفّض أحزمة التظليل النباتي الإجهاد الحراري وتقلّل فقدان الرطوبة من التربة المكشوفة ',
          },
          { type: 'cite', citationId: 'cit-1-2-a', sourceId: 'src-4', label: '4' },
          {
            type: 'text',
            value:
              '. أما على المنحدرات القريبة، فتساهم المدرّجات الزراعية ذات الحواف النفاذة في تهدئة الجريان وتوجيه المياه نحو الطبقات الجذرية بانتظام ',
          },
          { type: 'cite', citationId: 'cit-1-2-b', sourceId: 'src-3', label: '3' },
          { type: 'text', value: '.' },
        ]),
      }),
      Object.freeze({
        id: 'p-1-3',
        segments: Object.freeze([
          {
            type: 'text',
            value:
              'وتؤكد هذه الملاحظة الافتراضية مرة أخرى أن صيانة المسارات المغطاة وضبط انحدارها المعتدل يشكّلان شرطًا أساسيًا لاستقرار التزويد الموسمي قبل التفكير في أي توسّع عمراني إضافي ',
          },
          { type: 'cite', citationId: 'cit-1-3-a', sourceId: 'src-1', label: '1' },
          {
            type: 'text',
            value:
              ' (إحالة متكررة للمصدر الأول لاختبار العودة الدقيقة إلى هذه الفقرة بالتحديد).',
          },
        ]),
      }),
    ]),
  }),
  Object.freeze({
    id: 'sec-2',
    number: '02',
    title: 'التوثيق التاريخي وإدارة الموارد',
    subtitle: 'فهرسة السجلات ومطابقة الخرائط ضمن نموذج بيانات تجريبي',
    paragraphs: Object.freeze([
      Object.freeze({
        id: 'p-2-1',
        segments: Object.freeze([
          {
            type: 'text',
            value:
              'لتحويل المعرفة المتراكمة إلى مرجع قابل للمراجعة، يبدأ التوثيق بفهرسة دفاتر الحصص المائية وفق حقول موحدة للوقت والموضع ونوع الاستخدام ',
          },
          { type: 'cite', citationId: 'cit-2-1-a', sourceId: 'src-5', label: '5' },
          {
            type: 'text',
            value:
              '، ثم تُقابل تلك القيود بخرائط تاريخية مبسطة وملاحظات ميدانية مصنّفة مع الإفصاح الواضح عن حدود المطابقة ودرجة عدم اليقين ',
          },
          { type: 'cite', citationId: 'cit-2-1-b', sourceId: 'src-6', label: '6' },
          { type: 'text', value: '.' },
        ]),
      }),
      Object.freeze({
        id: 'p-2-2',
        segments: Object.freeze([
          {
            type: 'text',
            value:
              'وتتيح هذه المقارنة تتبّع كيفية ارتباط سعة خزانات الجمع الموسمية بتغيرات الهطول عبر السنوات ',
          },
          { type: 'cite', citationId: 'cit-2-2-a', sourceId: 'src-2', label: '2' },
          {
            type: 'text',
            value:
              '، وربط نتائجها باستمرارية المدرّجات الزراعية وقدرتها على استبقاء الرطوبة في الحقول المجاورة ',
          },
          { type: 'cite', citationId: 'cit-2-2-b', sourceId: 'src-3', label: '3' },
          { type: 'text', value: '.' },
        ]),
      }),
      Object.freeze({
        id: 'p-2-3',
        segments: Object.freeze([
          {
            type: 'text',
            value:
              'وعندما تجتمع مؤشرات التظليل الحضري ',
          },
          { type: 'cite', citationId: 'cit-2-3-a', sourceId: 'src-4', label: '4' },
          {
            type: 'text',
            value:
              ' مع سجلات التوزيع المفهرسة ',
          },
          { type: 'cite', citationId: 'cit-2-3-b', sourceId: 'src-5', label: '5' },
          {
            type: 'text',
            value:
              '، يصبح تقييم البدائل الهندسية والبيئية أكثر شفافية وقابلية للمراجعة المشتركة داخل الوثيقة الواحدة.',
          },
        ]),
      }),
    ]),
    edgeCaseNote: Object.freeze({
      id: 'p-edge-missing',
      prefix: 'مثال اختباري لمرونة الواجهة: يحاكي هذا الرمز مرجعًا غير متوفر في الفهرس ',
      citation: Object.freeze({
        type: 'cite',
        citationId: 'cit-edge-missing',
        sourceId: 'src-missing-99',
        label: '99',
        isEdgeDemo: true,
      }),
      suffix: ' للتحقق من المعالجة الهادئة دون تعطيل القراءة أو البطاقات الأخرى.',
    }),
  }),
]);

export function buildSourceIndex(sources = SOURCES) {
  return new Map(sources.map((source) => [source.id, source]));
}

export function buildCategoryIndex(categories = CATEGORIES) {
  return new Map(categories.map((category) => [category.id, category]));
}

export function buildCitationIndex(sections = SECTIONS) {
  const byCitationId = new Map();
  const bySourceId = new Map();

  for (const section of sections) {
    for (const paragraph of section.paragraphs) {
      for (const segment of paragraph.segments) {
        if (segment.type !== 'cite') continue;
        const occurrence = {
          citationId: segment.citationId,
          sourceId: segment.sourceId,
          label: segment.label,
          paragraphId: paragraph.id,
          sectionId: section.id,
          sectionNumber: section.number,
          sectionTitle: section.title,
        };
        byCitationId.set(segment.citationId, occurrence);
        const list = bySourceId.get(segment.sourceId) ?? [];
        list.push(occurrence);
        bySourceId.set(segment.sourceId, list);
      }
    }
  }

  return { byCitationId, bySourceId };
}
