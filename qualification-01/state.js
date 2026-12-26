/**
 * منطق الحالة النقي (Pure State Machine) — خالٍ من أي اعتماد على DOM
 * لسهولة اختباره مباشرة عبر Node.js (`node --test`).
 */

import {
  CATEGORIES,
  SOURCES,
  SECTIONS,
  buildSourceIndex,
  buildCategoryIndex,
  buildCitationIndex,
} from './data.js';

export const DEFAULT_READING_MODE = 'full';
export const DEFAULT_CATEGORY = 'all';

export function createCatalog(
  { categories = CATEGORIES, sources = SOURCES, sections = SECTIONS } = {}
) {
  return {
    categories,
    sources,
    sections,
    sourceIndex: buildSourceIndex(sources),
    categoryIndex: buildCategoryIndex(categories),
    citationIndex: buildCitationIndex(sections),
    validSectionIds: new Set(sections.map((s) => s.id)),
  };
}

export function createInitialState() {
  return {
    readingMode: DEFAULT_READING_MODE, // 'full' | sectionId
    activeCategory: DEFAULT_CATEGORY,  // 'all' | categoryId
    searchQuery: '',
    selectedSourceId: null,
    highlightedSourceId: null,
    highlightedCitationId: null,
    highlightedParagraphId: null,
    returnTarget: null, // { citationId, paragraphId, sectionId, sourceId, label }
    statusNotice: null, // { kind: 'info' | 'warning', text: string }
    drawerOpen: false,
  };
}

export function sanitizeSource(source) {
  if (!source || typeof source !== 'object') {
    return null;
  }
  const safeUrl =
    typeof source.url === 'string' && /^https?:\/\//i.test(source.url.trim())
      ? source.url.trim()
      : null;

  return {
    id: String(source.id ?? ''),
    symbol: source.symbol ? String(source.symbol) : '؟',
    category: source.category ? String(source.category) : 'uncategorized',
    title: source.title?.trim() || 'مصدر بدون عنوان',
    authors: source.authors?.trim() || 'مؤلف غير محدد في البيانات التجريبية',
    year: Number.isFinite(source.year) ? source.year : 'سنة غير محددة',
    venue: source.venue?.trim() || 'جهة نشر غير مذكورة',
    identifier: source.identifier?.trim() || 'بدون معرّف',
    url: safeUrl,
    summary: source.summary?.trim() || 'لا يتوفر ملخص لهذا المصدر التجريبي.',
    note: source.note?.trim() || 'لا توجد ملاحظة إضافية مرفقة.',
  };
}

export function getVisibleSections(state, catalog) {
  if (state.readingMode === DEFAULT_READING_MODE) {
    return catalog.sections;
  }
  const match = catalog.sections.find((s) => s.id === state.readingMode);
  return match ? [match] : catalog.sections;
}

export function getVisibleSources(state, catalog) {
  const query = normalizeSearch(state.searchQuery);
  return catalog.sources.filter((source) => {
    const categoryMatches =
      state.activeCategory === DEFAULT_CATEGORY ||
      source.category === state.activeCategory;
    if (!categoryMatches) return false;
    if (!query) return true;
    const haystack = normalizeSearch(
      [source.title, source.authors, source.venue, source.identifier, source.summary, source.symbol]
        .filter(Boolean)
        .join(' ')
    );
    return haystack.includes(query);
  });
}

export function normalizeSearch(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // إزالة التشكيل لتحسين البحث العربي
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function setReadingMode(state, mode, catalog) {
  if (mode === DEFAULT_READING_MODE || catalog.validSectionIds.has(mode)) {
    return {
      ...state,
      readingMode: mode,
      statusNotice: null,
    };
  }
  return {
    ...state,
    statusNotice: {
      kind: 'warning',
      text: 'وضع القراءة المطلوب غير معروف؛ تم الاحتفاظ بوضع القراءة الحالي.',
    },
  };
}

export function setCategory(state, categoryId, catalog) {
  if (categoryId === DEFAULT_CATEGORY || catalog.categoryIndex.has(categoryId)) {
    return {
      ...state,
      activeCategory: categoryId,
      statusNotice: null,
    };
  }
  return {
    ...state,
    activeCategory: DEFAULT_CATEGORY,
    statusNotice: {
      kind: 'warning',
      text: 'الفئة المطلوبة غير موجودة؛ تم عرض جميع الفئات دون تعطيل التصفح.',
    },
  };
}

export function setSearchQuery(state, rawQuery) {
  const safeQuery = typeof rawQuery === 'string' ? rawQuery.slice(0, 80) : '';
  return {
    ...state,
    searchQuery: safeQuery,
  };
}

export function clearFilters(state) {
  return {
    ...state,
    activeCategory: DEFAULT_CATEGORY,
    searchQuery: '',
    statusNotice: {
      kind: 'info',
      text: 'تم مسح التصفية وعرض جميع المصادر الستة مع الحفاظ على وضع القراءة.',
    },
  };
}

export function openSourceFromCitation(state, payload, catalog) {
  if (!payload || typeof payload !== 'object') {
    return {
      ...state,
      statusNotice: {
        kind: 'warning',
        text: 'تعذّر قراءة بيانات الرمز المرجعي؛ استمرت بقية الوظائف بشكل طبيعي.',
      },
    };
  }

  const { citationId, sourceId, paragraphId, sectionId, label } = payload;
  const source = catalog.sourceIndex.get(sourceId);

  if (!source) {
    const shownLabel = label ? `[${label}]` : 'المختار';
    return {
      ...state,
      statusNotice: {
        kind: 'warning',
        text: `الرمز المرجعي ${shownLabel} لا يشير إلى مصدر متاح في المكتبة الحالية. يمكنك متابعة القراءة وتصفح بقية المصادر بشكل طبيعي.`,
      },
    };
  }

  const knownOccurrence = catalog.citationIndex.byCitationId.get(citationId);
  const returnTarget = knownOccurrence
    ? {
        citationId: knownOccurrence.citationId,
        paragraphId: knownOccurrence.paragraphId,
        sectionId: knownOccurrence.sectionId,
        sourceId: knownOccurrence.sourceId,
        label: knownOccurrence.label,
      }
    : paragraphId && sectionId && catalog.validSectionIds.has(sectionId)
      ? {
          citationId: citationId ?? null,
          paragraphId,
          sectionId,
          sourceId,
          label: label ?? source.symbol,
        }
      : null;

  const filterWasCategoryHidden =
    state.activeCategory !== DEFAULT_CATEGORY &&
    state.activeCategory !== source.category;
  const queryNormalized = normalizeSearch(state.searchQuery);
  const filterWasQueryHidden =
    Boolean(queryNormalized) &&
    !getVisibleSources(
      { ...state, activeCategory: DEFAULT_CATEGORY },
      catalog
    ).some((item) => item.id === source.id);

  let notice = null;
  if (filterWasCategoryHidden && filterWasQueryHidden) {
    notice = {
      kind: 'info',
      text: `تم إظهار جميع الفئات ومسح البحث مؤقتًا لعرض المصدر [${source.symbol}] مع الحفاظ على وضع القراءة الحالي.`,
    };
  } else if (filterWasCategoryHidden) {
    notice = {
      kind: 'info',
      text: `كان المصدر [${source.symbol}] مخفيًا ضمن تصفية أخرى؛ تم عرض جميع الفئات لإبرازه مع الحفاظ على وضع القراءة الحالي.`,
    };
  } else if (filterWasQueryHidden) {
    notice = {
      kind: 'info',
      text: `تم مسح نص البحث لإظهار المصدر [${source.symbol}] مع الحفاظ على وضع القراءة الحالي.`,
    };
  }

  return {
    ...state,
    // الحفاظ الصارم على readingMode كما هو!
    activeCategory: filterWasCategoryHidden ? DEFAULT_CATEGORY : state.activeCategory,
    searchQuery: filterWasQueryHidden ? '' : state.searchQuery,
    selectedSourceId: source.id,
    highlightedSourceId: source.id,
    highlightedCitationId: returnTarget?.citationId ?? null,
    highlightedParagraphId: null,
    returnTarget,
    drawerOpen: true,
    statusNotice: notice,
  };
}

export function openSourceDirect(state, sourceId, catalog) {
  const source = catalog.sourceIndex.get(sourceId);
  if (!source) {
    return {
      ...state,
      statusNotice: {
        kind: 'warning',
        text: 'المصدر المطلوب غير موجود ضمن الفهرس الحالي.',
      },
    };
  }

  const preserveReturn =
    state.returnTarget && state.returnTarget.sourceId === source.id
      ? state.returnTarget
      : null;

  return {
    ...state,
    selectedSourceId: source.id,
    highlightedSourceId: source.id,
    highlightedCitationId: preserveReturn ? preserveReturn.citationId : null,
    highlightedParagraphId: null,
    returnTarget: preserveReturn,
    drawerOpen: true,
    statusNotice: null,
  };
}

export function returnToParagraph(state, explicitSourceId, catalog) {
  const targetSourceId = explicitSourceId ?? state.returnTarget?.sourceId ?? state.selectedSourceId;

  if (
    state.returnTarget &&
    (!explicitSourceId || state.returnTarget.sourceId === explicitSourceId) &&
    catalog.validSectionIds.has(state.returnTarget.sectionId)
  ) {
    const switchingSection =
      state.readingMode !== DEFAULT_READING_MODE &&
      state.readingMode !== state.returnTarget.sectionId;
    const sectionObj = catalog.sections.find((s) => s.id === state.returnTarget.sectionId);

    return {
      state: {
        ...state,
        readingMode: switchingSection ? state.returnTarget.sectionId : state.readingMode,
        highlightedCitationId: state.returnTarget.citationId,
        highlightedParagraphId: state.returnTarget.paragraphId,
        drawerOpen: false,
        statusNotice: switchingSection
          ? {
              kind: 'info',
              text: `تم إعادة فتح القسم ${sectionObj?.number ?? ''} للعودة إلى الفقرة الأصلية دون تغيير نمط عرض القسم المفرد.`,
            }
          : null,
      },
      scrollTarget: {
        citationId: state.returnTarget.citationId,
        paragraphId: state.returnTarget.paragraphId,
        sectionId: state.returnTarget.sectionId,
        isFallback: false,
      },
    };
  }

  // حالة احتياطية عندما يُفتح المصدر مباشرة من المكتبة أو من رابط مباشر
  if (targetSourceId) {
    const occurrences = catalog.citationIndex.bySourceId.get(targetSourceId) ?? [];
    if (occurrences.length > 0) {
      const preferred =
        state.readingMode === DEFAULT_READING_MODE
          ? occurrences[0]
          : occurrences.find((o) => o.sectionId === state.readingMode) ?? occurrences[0];
      const switchingSection =
        state.readingMode !== DEFAULT_READING_MODE &&
        state.readingMode !== preferred.sectionId;

      return {
        state: {
          ...state,
          readingMode: switchingSection ? preferred.sectionId : state.readingMode,
          highlightedCitationId: preferred.citationId,
          highlightedParagraphId: preferred.paragraphId,
          returnTarget: preferred,
          drawerOpen: false,
          statusNotice: {
            kind: 'info',
            text: switchingSection
              ? `لا يوجد موضع عودة سابق؛ تم فتح القسم ${preferred.sectionNumber} عند أقرب ورود لهذا المصدر.`
              : `لا يوجد موضع عودة سابق؛ تم الانتقال إلى أول ورود لهذا المصدر داخل القسم ${preferred.sectionNumber}.`,
          },
        },
        scrollTarget: {
          citationId: preferred.citationId,
          paragraphId: preferred.paragraphId,
          sectionId: preferred.sectionId,
          isFallback: true,
        },
      };
    }
  }

  return {
    state: {
      ...state,
      drawerOpen: false,
      statusNotice: {
        kind: 'warning',
        text: 'لا توجد فقرة مرجعية مرتبطة بهذا المصدر للعودة إليها.',
      },
    },
    scrollTarget: null,
  };
}

export function dismissHighlightOrDrawer(state) {
  return {
    ...state,
    drawerOpen: false,
    highlightedSourceId: null,
    highlightedParagraphId: null,
  };
}

export function clearNotice(state) {
  return {
    ...state,
    statusNotice: null,
  };
}

export function parseHash(rawHash, catalog) {
  const result = {
    readingMode: null,
    sourceId: null,
    category: null,
    warning: null,
  };

  if (typeof rawHash !== 'string' || !rawHash || rawHash === '#') {
    return result;
  }

  const trimmed = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  if (!trimmed) return result;

  let decoded;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    result.warning = 'تم تجاهل رابط جزئي غير صالح في العنوان دون التأثير على الصفحة.';
    return result;
  }

  const params = new URLSearchParams(decoded);
  const hasKnownKey = params.has('source') || params.has('mode') || params.has('cat');
  if (!hasKnownKey) {
    result.warning = 'تم تجاهل معامل غير معروف في عنوان الصفحة.';
    return result;
  }

  if (params.has('mode')) {
    const mode = params.get('mode')?.trim() ?? '';
    if (mode === DEFAULT_READING_MODE || catalog.validSectionIds.has(mode)) {
      result.readingMode = mode;
    } else if (mode) {
      result.warning = 'وضع القراءة الوارد في الرابط غير صالح؛ تم استخدام الوضع الافتراضي.';
    }
  }

  if (params.has('cat')) {
    const cat = params.get('cat')?.trim() ?? '';
    if (cat === DEFAULT_CATEGORY || catalog.categoryIndex.has(cat)) {
      result.category = cat;
    } else if (cat) {
      result.warning = 'الفئة الواردة في الرابط غير متاحة؛ تم عرض جميع الفئات.';
    }
  }

  if (params.has('source')) {
    const sourceId = params.get('source')?.trim() ?? '';
    if (catalog.sourceIndex.has(sourceId)) {
      result.sourceId = sourceId;
    } else {
      result.warning = `المصدر المطلوب في الرابط (${sourceId || 'فارغ'}) غير موجود ضمن الفهرس التجريبي.`;
    }
  }

  return result;
}

export function buildHash(state) {
  const params = new URLSearchParams();
  if (state.readingMode && state.readingMode !== DEFAULT_READING_MODE) {
    params.set('mode', state.readingMode);
  }
  if (state.activeCategory && state.activeCategory !== DEFAULT_CATEGORY) {
    params.set('cat', state.activeCategory);
  }
  if (state.selectedSourceId) {
    params.set('source', state.selectedSourceId);
  }
  const str = params.toString();
  return str ? `#${str}` : '';
}

export function safeLoadPrefs(storage, catalog) {
  try {
    if (!storage || typeof storage.getItem !== 'function') return {};
    const raw = storage.getItem('wathiqa_qual01_prefs');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const next = {};
    if (
      parsed.readingMode === DEFAULT_READING_MODE ||
      catalog.validSectionIds.has(parsed.readingMode)
    ) {
      next.readingMode = parsed.readingMode;
    }
    if (
      parsed.activeCategory === DEFAULT_CATEGORY ||
      catalog.categoryIndex.has(parsed.activeCategory)
    ) {
      next.activeCategory = parsed.activeCategory;
    }
    return next;
  } catch {
    return {};
  }
}

export function safeSavePrefs(storage, state) {
  try {
    if (!storage || typeof storage.setItem !== 'function') return false;
    storage.setItem(
      'wathiqa_qual01_prefs',
      JSON.stringify({
        readingMode: state.readingMode,
        activeCategory: state.activeCategory,
      })
    );
    return true;
  } catch {
    return false;
  }
}
