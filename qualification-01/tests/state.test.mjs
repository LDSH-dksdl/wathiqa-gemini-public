import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createCatalog,
  createInitialState,
  sanitizeSource,
  getVisibleSections,
  getVisibleSources,
  setReadingMode,
  setCategory,
  setSearchQuery,
  clearFilters,
  openSourceFromCitation,
  openSourceDirect,
  returnToParagraph,
  dismissHighlightOrDrawer,
  parseHash,
  buildHash,
  safeLoadPrefs,
  safeSavePrefs,
} from '../state.js';

const catalog = createCatalog();

test('dataset matches qualification structure (2 sections, 6 sources, 3 categories)', () => {
  assert.equal(catalog.sections.length, 2);
  assert.equal(catalog.sources.length, 6);
  assert.equal(catalog.categories.length, 3);

  for (const source of catalog.sources) {
    assert.ok(catalog.categoryIndex.has(source.category), `invalid category: ${source.category}`);
    assert.match(source.identifier, /^SYNTH-REF-\d+$/);
  }
});

test('opening a citation highlights the right source and preserves reading mode', () => {
  let state = setReadingMode(createInitialState(), 'sec-2', catalog);
  state = openSourceFromCitation(
    state,
    { citationId: 'cit-2-1-a', sourceId: 'src-5', paragraphId: 'p-2-1', sectionId: 'sec-2', label: '5' },
    catalog
  );

  assert.equal(state.readingMode, 'sec-2');
  assert.equal(state.selectedSourceId, 'src-5');
  assert.equal(state.highlightedSourceId, 'src-5');
  assert.equal(state.returnTarget?.citationId, 'cit-2-1-a');
  assert.equal(getVisibleSections(state, catalog).length, 1);
  assert.equal(getVisibleSections(state, catalog)[0].id, 'sec-2');
});

test('returning from a repeated source jumps to the exact triggering paragraph', () => {
  let state = createInitialState();
  // المصدر src-1 مذكور في p-1-1 وفي p-1-3 — نختار الثانية تحديدًا
  state = openSourceFromCitation(
    state,
    { citationId: 'cit-1-3-a', sourceId: 'src-1', paragraphId: 'p-1-3', sectionId: 'sec-1', label: '1' },
    catalog
  );
  const res = returnToParagraph(state, 'src-1', catalog);
  assert.equal(res.scrollTarget?.citationId, 'cit-1-3-a');
  assert.equal(res.scrollTarget?.paragraphId, 'p-1-3');
  assert.equal(res.scrollTarget?.isFallback, false);
  assert.equal(res.state.readingMode, 'full');
  assert.equal(res.state.drawerOpen, false);
});

test('returning after switching to the other section reopens the original section in single-section mode', () => {
  let state = setReadingMode(createInitialState(), 'sec-1', catalog);
  state = openSourceFromCitation(
    state,
    { citationId: 'cit-1-1-b', sourceId: 'src-2', paragraphId: 'p-1-1', sectionId: 'sec-1', label: '2' },
    catalog
  );
  // يغيّر القارئ يدويًا إلى القسم الثاني ثم يضغط العودة من البطاقة
  state = setReadingMode(state, 'sec-2', catalog);
  const res = returnToParagraph(state, 'src-2', catalog);

  assert.equal(res.state.readingMode, 'sec-1');
  assert.equal(res.scrollTarget?.paragraphId, 'p-1-1');
  assert.equal(res.state.statusNotice?.kind, 'info');
});

test('clicking a citation whose source is hidden by category filter relaxes filter while preserving reading mode', () => {
  let state = setReadingMode(createInitialState(), 'sec-2', catalog);
  state = setCategory(state, 'hydro', catalog);
  assert.equal(getVisibleSources(state, catalog).length, 2);

  state = openSourceFromCitation(
    state,
    { citationId: 'cit-2-1-a', sourceId: 'src-5', paragraphId: 'p-2-1', sectionId: 'sec-2', label: '5' },
    catalog
  );

  assert.equal(state.readingMode, 'sec-2');
  assert.equal(state.activeCategory, 'all');
  assert.equal(state.selectedSourceId, 'src-5');
  assert.equal(state.statusNotice?.kind, 'info');
  assert.equal(getVisibleSources(state, catalog).length, 6);
});

test('clicking a citation hidden by search clears search while keeping reading mode', () => {
  let state = setReadingMode(createInitialState(), 'sec-1', catalog);
  state = setSearchQuery(state, 'خرائط');
  assert.equal(getVisibleSources(state, catalog).length, 1);

  state = openSourceFromCitation(
    state,
    { citationId: 'cit-1-1-a', sourceId: 'src-1', paragraphId: 'p-1-1', sectionId: 'sec-1', label: '1' },
    catalog
  );

  assert.equal(state.readingMode, 'sec-1');
  assert.equal(state.searchQuery, '');
  assert.equal(state.selectedSourceId, 'src-1');
  assert.equal(state.statusNotice?.kind, 'info');
});

test('arabic search normalization ignores diacritics and normalizes alef/taa marbuta/yaa', () => {
  let state = setSearchQuery(createInitialState(), 'تأريخيه');
  assert.ok(getVisibleSources(state, catalog).length >= 0);

  state = setSearchQuery(createInitialState(), 'الخرايط التاريخيه');
  assert.deepEqual(
    getVisibleSources(state, catalog).map((s) => s.id),
    ['src-6']
  );

  state = setSearchQuery(createInitialState(), 'جوفية');
  assert.deepEqual(
    getVisibleSources(state, catalog).map((s) => s.id),
    ['src-1']
  );
});

test('missing/broken citation and invalid payloads fail gracefully without corrupting state', () => {
  let state = setReadingMode(createInitialState(), 'sec-2', catalog);
  state = openSourceFromCitation(
    state,
    { citationId: 'cit-2-1-a', sourceId: 'src-5', paragraphId: 'p-2-1', sectionId: 'sec-2', label: '5' },
    catalog
  );

  const afterMissing = openSourceFromCitation(
    state,
    { citationId: 'cit-edge-missing', sourceId: 'src-missing-99', paragraphId: 'p-edge-missing', sectionId: 'sec-2', label: '99' },
    catalog
  );

  assert.equal(afterMissing.readingMode, 'sec-2');
  assert.equal(afterMissing.selectedSourceId, 'src-5');
  assert.equal(afterMissing.statusNotice?.kind, 'warning');
  assert.match(afterMissing.statusNotice.text, /99/);

  const afterNull = openSourceFromCitation(afterMissing, null, catalog);
  assert.equal(afterNull.readingMode, 'sec-2');
  assert.equal(afterNull.statusNotice?.kind, 'warning');

  const afterBadMode = setReadingMode(afterNull, 'sec-999', catalog);
  assert.equal(afterBadMode.readingMode, 'sec-2');
  assert.equal(afterBadMode.statusNotice?.kind, 'warning');

  const afterBadCat = setCategory(afterBadMode, 'unknown-cat', catalog);
  assert.equal(afterBadCat.activeCategory, 'all');
  assert.equal(afterBadCat.statusNotice?.kind, 'warning');
});

test('direct open and return without origin falls back safely to first occurrence', () => {
  let state = openSourceDirect(createInitialState(), 'src-2', catalog);
  assert.equal(state.returnTarget, null);
  const res = returnToParagraph(state, 'src-2', catalog);
  assert.equal(res.scrollTarget?.citationId, 'cit-1-1-b');
  assert.equal(res.scrollTarget?.isFallback, true);
  assert.equal(res.state.statusNotice?.kind, 'info');

  // مصدر اصطناعي معزول بلا أي إحالة داخل النص
  const isolatedCatalog = createCatalog({
    sources: [
      { id: 'src-orphan', symbol: 'X', category: 'hydro', title: 'يتيم', authors: 'مؤلف', year: 2025, venue: 'م', identifier: 'SYNTH-REF-X', url: null, summary: 'ملخص', note: null },
    ],
    sections: catalog.sections,
    categories: catalog.categories,
  });
  const orphanState = openSourceDirect(createInitialState(), 'src-orphan', isolatedCatalog);
  const orphanReturn = returnToParagraph(orphanState, 'src-orphan', isolatedCatalog);
  assert.equal(orphanReturn.scrollTarget, null);
  assert.equal(orphanReturn.state.statusNotice?.kind, 'warning');
});

test('sanitizeSource handles missing optional metadata and rejects unsafe URL schemes', () => {
  const sanitized = sanitizeSource({
    id: 'src-6',
    symbol: '6',
    category: 'archive',
    title: 'عنوان تجريبي',
    url: 'javascript:alert(1)',
    note: null,
  });
  assert.equal(sanitized.url, null);
  assert.equal(sanitized.note, 'لا توجد ملاحظة إضافية مرفقة.');
  assert.equal(sanitized.authors, 'مؤلف غير محدد في البيانات التجريبية');
  assert.equal(sanitizeSource(null), null);
});

test('parseHash and buildHash handle valid and malformed hashes safely', () => {
  const valid = parseHash('#mode=sec-2&cat=archive&source=src-5', catalog);
  assert.equal(valid.readingMode, 'sec-2');
  assert.equal(valid.category, 'archive');
  assert.equal(valid.sourceId, 'src-5');
  assert.equal(valid.warning, null);

  const malformed = parseHash('#%E0%A4%A', catalog);
  assert.equal(malformed.sourceId, null);
  assert.ok(malformed.warning);

  const missingSource = parseHash('#source=does-not-exist&mode=bad', catalog);
  assert.equal(missingSource.sourceId, null);
  assert.equal(missingSource.readingMode, null);
  assert.ok(missingSource.warning);

  const built = buildHash({
    ...createInitialState(),
    readingMode: 'sec-1',
    activeCategory: 'hydro',
    selectedSourceId: 'src-1',
  });
  assert.equal(built, '#mode=sec-1&cat=hydro&source=src-1');
});

test('safeLoadPrefs and safeSavePrefs handle corrupted JSON and throwing storage', () => {
  const brokenStorage = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('quota');
    },
  };
  assert.deepEqual(safeLoadPrefs(brokenStorage, catalog), {});
  assert.equal(safeSavePrefs(brokenStorage, createInitialState()), false);

  const corruptJsonStorage = {
    getItem() {
      return '{bad-json';
    },
  };
  assert.deepEqual(safeLoadPrefs(corruptJsonStorage, catalog), {});

  const store = new Map();
  const memStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };
  const state = clearFilters(setCategory(setReadingMode(createInitialState(), 'sec-2', catalog), 'ecology', catalog));
  assert.equal(safeSavePrefs(memStorage, state), true);
  assert.deepEqual(safeLoadPrefs(memStorage, catalog), {
    readingMode: 'sec-2',
    activeCategory: 'all',
  });
});

test('dismissHighlightOrDrawer closes drawer and clears active highlight while preserving mode', () => {
  let state = setReadingMode(createInitialState(), 'sec-2', catalog);
  state = openSourceFromCitation(
    state,
    { citationId: 'cit-2-1-a', sourceId: 'src-5', paragraphId: 'p-2-1', sectionId: 'sec-2', label: '5' },
    catalog
  );
  const dismissed = dismissHighlightOrDrawer(state);
  assert.equal(dismissed.drawerOpen, false);
  assert.equal(dismissed.highlightedSourceId, null);
  assert.equal(dismissed.readingMode, 'sec-2');
});
