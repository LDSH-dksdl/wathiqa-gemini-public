import {
  createCatalog,
  createInitialState,
  DEFAULT_CATEGORY,
  DEFAULT_READING_MODE,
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
  clearNotice,
  parseHash,
  buildHash,
  safeLoadPrefs,
  safeSavePrefs,
} from './state.js';

const catalog = createCatalog();
let state = createInitialState();
let lastMobileScrollY = null;
let lastTriggerCitationId = null;

const el = {
  modeControls: document.getElementById('mode-controls'),
  readingModeLabel: document.getElementById('reading-mode-label'),
  readingStats: document.getElementById('reading-stats'),
  sectionsContainer: document.getElementById('sections-container'),
  categoryControls: document.getElementById('category-controls'),
  sourcesContainer: document.getElementById('sources-container'),
  librarySummary: document.getElementById('library-summary'),
  mobileLibraryToggle: document.getElementById('mobile-library-toggle'),
  mobileLibraryCount: document.getElementById('mobile-library-count'),
  drawer: document.getElementById('source-drawer'),
  drawerBackdrop: document.getElementById('drawer-backdrop'),
  drawerClose: document.getElementById('drawer-close'),
  searchInput: document.getElementById('source-search'),
  statusBanner: document.getElementById('status-banner'),
  statusText: document.getElementById('status-text'),
  statusDismiss: document.getElementById('status-dismiss'),
};

function isMobileViewport() {
  return window.matchMedia('(max-width: 960px)').matches;
}

function hydrateInitialState() {
  const saved = safeLoadPrefs(safeGetLocalStorage(), catalog);
  state = {
    ...state,
    ...saved,
  };

  const hashInfo = parseHash(window.location.hash, catalog);
  if (hashInfo.readingMode) {
    state = setReadingMode(state, hashInfo.readingMode, catalog);
  }
  if (hashInfo.category) {
    state = setCategory(state, hashInfo.category, catalog);
  }
  if (hashInfo.sourceId) {
    state = openSourceDirect(state, hashInfo.sourceId, catalog);
    // إذا كان المصدر مخفيًا بسبب الفئة المحفوظة أو الرابط، نفتح جميع الفئات لإظهاره
    const target = catalog.sourceIndex.get(hashInfo.sourceId);
    if (
      target &&
      state.activeCategory !== DEFAULT_CATEGORY &&
      state.activeCategory !== target.category
    ) {
      state = {
        ...state,
        activeCategory: DEFAULT_CATEGORY,
      };
    }
    if (!isMobileViewport()) {
      state = { ...state, drawerOpen: false };
    }
  }
  if (hashInfo.warning) {
    state = {
      ...state,
      statusNotice: { kind: 'warning', text: hashInfo.warning },
    };
  }
}

function safeGetLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function syncUrlAndPrefs() {
  safeSavePrefs(safeGetLocalStorage(), state);
  const nextHash = buildHash(state);
  if (window.location.hash !== nextHash) {
    try {
      const targetUrl = nextHash
        ? `${window.location.pathname}${window.location.search}${nextHash}`
        : `${window.location.pathname}${window.location.search}`;
      window.history.replaceState(null, '', targetUrl);
    } catch {
      // بعض البيئات المقيّدة قد تمنع replaceState؛ نتجاهل ذلك بهدوء.
    }
  }
}

function renderModeControls() {
  const frag = document.createDocumentFragment();
  const options = [
    { id: DEFAULT_READING_MODE, label: 'الوثيقة كاملة' },
    ...catalog.sections.map((section) => ({
      id: section.id,
      label: `القسم ${section.number}`,
      title: section.title,
    })),
  ];

  for (const option of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mode-btn';
    btn.id = `mode-btn-${option.id}`;
    btn.dataset.mode = option.id;
    btn.textContent = option.label;
    if (option.title) btn.title = option.title;
    btn.setAttribute('aria-pressed', String(state.readingMode === option.id));
    btn.addEventListener('click', () => {
      state = setReadingMode(state, option.id, catalog);
      syncUrlAndPrefs();
      render();
    });
    frag.appendChild(btn);
  }

  el.modeControls.replaceChildren(frag);

  if (state.readingMode === DEFAULT_READING_MODE) {
    el.readingModeLabel.textContent = 'وضع القراءة: الوثيقة كاملة';
  } else {
    const activeSection = catalog.sections.find((s) => s.id === state.readingMode);
    el.readingModeLabel.textContent = activeSection
      ? `وضع القراءة: القسم ${activeSection.number} — ${activeSection.title}`
      : 'وضع القراءة: الوثيقة كاملة';
  }

  el.readingStats.textContent = `${catalog.sections.length} أقسام · ${catalog.sources.length} مصادر · ${catalog.categories.length} فئات`;
}

function renderSections() {
  const visibleSections = getVisibleSections(state, catalog);
  const frag = document.createDocumentFragment();

  for (const section of visibleSections) {
    const article = document.createElement('article');
    article.className = 'doc-section';
    article.id = `section-${section.id}`;
    article.dataset.sectionId = section.id;

    const header = document.createElement('header');
    header.className = 'doc-section__header';

    const num = document.createElement('span');
    num.className = 'doc-section__num';
    num.textContent = `القسم ${section.number}`;

    const title = document.createElement('h2');
    title.className = 'doc-section__title';
    title.textContent = section.title;

    const subtitle = document.createElement('p');
    subtitle.className = 'doc-section__subtitle';
    subtitle.textContent = section.subtitle;

    header.append(num, title, subtitle);
    article.appendChild(header);

    for (const paragraph of section.paragraphs) {
      const p = document.createElement('p');
      p.className = 'doc-paragraph';
      p.id = paragraph.id;
      p.dataset.paragraphId = paragraph.id;
      p.dataset.sectionId = section.id;
      if (state.highlightedParagraphId === paragraph.id) {
        p.classList.add('is-return-highlight');
      }

      for (const segment of paragraph.segments) {
        if (segment.type === 'text') {
          p.appendChild(document.createTextNode(segment.value));
        } else if (segment.type === 'cite') {
          p.appendChild(createCitationButton(segment, paragraph.id, section.id));
        }
      }

      article.appendChild(p);
    }

    if (section.edgeCaseNote) {
      const note = document.createElement('p');
      note.className = 'edge-note';
      note.id = section.edgeCaseNote.id;
      note.appendChild(document.createTextNode(section.edgeCaseNote.prefix));
      note.appendChild(
        createCitationButton(
          section.edgeCaseNote.citation,
          section.edgeCaseNote.id,
          section.id
        )
      );
      note.appendChild(document.createTextNode(section.edgeCaseNote.suffix));
      article.appendChild(note);
    }

    frag.appendChild(article);
  }

  el.sectionsContainer.replaceChildren(frag);
}

function createCitationButton(segment, paragraphId, sectionId) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cite-btn';
  btn.id = segment.citationId;
  btn.dataset.citationId = segment.citationId;
  btn.dataset.sourceId = segment.sourceId;
  btn.dataset.paragraphId = paragraphId;
  btn.dataset.sectionId = sectionId;
  btn.textContent = `[${segment.label}]`;

  const source = catalog.sourceIndex.get(segment.sourceId);
  btn.setAttribute(
    'aria-label',
    source
      ? `فتح المصدر ${segment.label}: ${source.title}`
      : `اختبار رمز مرجعي غير متوفر ${segment.label}`
  );

  if (segment.isEdgeDemo) {
    btn.classList.add('is-edge-demo');
  }
  if (
    state.highlightedCitationId === segment.citationId ||
    (!state.highlightedCitationId && state.highlightedSourceId === segment.sourceId)
  ) {
    btn.classList.add('is-active');
  }

  btn.addEventListener('click', () => {
    if (isMobileViewport()) {
      lastMobileScrollY = window.scrollY;
    }
    lastTriggerCitationId = segment.citationId;

    const prevSelected = state.selectedSourceId;
    state = openSourceFromCitation(
      state,
      {
        citationId: segment.citationId,
        sourceId: segment.sourceId,
        paragraphId,
        sectionId,
        label: segment.label,
      },
      catalog
    );

    const openedValid = Boolean(catalog.sourceIndex.get(segment.sourceId));
    syncUrlAndPrefs();
    render();

    if (openedValid && (state.selectedSourceId !== prevSelected || state.highlightedSourceId)) {
      scrollSourceCardIntoView(segment.sourceId);
    }
  });

  return btn;
}

function renderCategories() {
  const frag = document.createDocumentFragment();
  const options = [
    { id: DEFAULT_CATEGORY, label: 'الكل', count: catalog.sources.length },
    ...catalog.categories.map((cat) => ({
      id: cat.id,
      label: cat.label,
      count: catalog.sources.filter((s) => s.category === cat.id).length,
    })),
  ];

  for (const option of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn';
    btn.id = `cat-btn-${option.id}`;
    btn.dataset.category = option.id;
    btn.textContent = `${option.label} (${option.count})`;
    btn.setAttribute('aria-pressed', String(state.activeCategory === option.id));
    btn.addEventListener('click', () => {
      state = setCategory(state, option.id, catalog);
      syncUrlAndPrefs();
      render();
    });
    frag.appendChild(btn);
  }

  el.categoryControls.replaceChildren(frag);
}

function renderSources() {
  const visibleSources = getVisibleSources(state, catalog);
  el.librarySummary.textContent = `${visibleSources.length} من ${catalog.sources.length} مصادر معروضة ضمن ${catalog.categories.length} فئات`;
  el.mobileLibraryCount.textContent = String(visibleSources.length);

  if (el.searchInput.value !== state.searchQuery) {
    el.searchInput.value = state.searchQuery;
  }

  const frag = document.createDocumentFragment();

  if (visibleSources.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const msg = document.createElement('p');
    msg.textContent = 'لا توجد مصادر مطابقة للتصفية الحالية.';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'empty-reset';
    resetBtn.id = 'clear-filters-btn';
    resetBtn.textContent = 'عرض جميع المصادر';
    resetBtn.addEventListener('click', () => {
      state = clearFilters(state);
      syncUrlAndPrefs();
      render();
    });
    empty.append(msg, resetBtn);
    frag.appendChild(empty);
    el.sourcesContainer.replaceChildren(frag);
    return;
  }

  for (const rawSource of visibleSources) {
    const source = sanitizeSource(rawSource);
    const category = catalog.categoryIndex.get(source.category);
    const isSelected = state.selectedSourceId === source.id;
    const isHighlighted = state.highlightedSourceId === source.id;
    const hasExactReturn =
      Boolean(state.returnTarget) && state.returnTarget.sourceId === source.id;

    const card = document.createElement('article');
    card.className = 'source-card';
    card.id = `card-${source.id}`;
    card.dataset.sourceId = source.id;
    card.dataset.category = source.category;
    card.tabIndex = 0;
    card.setAttribute('aria-expanded', String(isSelected));
    if (isHighlighted) {
      card.classList.add('is-highlighted');
      card.setAttribute('aria-current', 'true');
    }

    const top = document.createElement('div');
    top.className = 'source-card__top';

    const badges = document.createElement('div');
    badges.className = 'source-card__badges';

    const symbol = document.createElement('span');
    symbol.className = 'source-symbol';
    symbol.textContent = `[${source.symbol}]`;

    const catTag = document.createElement('span');
    catTag.className = 'category-tag';
    catTag.dataset.category = source.category;
    catTag.textContent = category?.label ?? 'فئة غير مصنفة';

    badges.append(symbol, catTag);
    top.appendChild(badges);

    if (isHighlighted) {
      const pill = document.createElement('span');
      pill.className = 'active-pill';
      pill.textContent = 'المصدر المفتوح';
      top.appendChild(pill);
    }

    const title = document.createElement('h3');
    title.className = 'source-card__title';
    title.textContent = source.title;

    const authors = document.createElement('p');
    authors.className = 'source-card__authors';
    authors.textContent = `${source.authors} · ${source.year}`;

    card.append(top, title, authors);

    if (isSelected) {
      const details = document.createElement('div');
      details.className = 'source-card__details';

      const summary = document.createElement('p');
      summary.className = 'source-card__summary';
      summary.textContent = source.summary;

      const meta = document.createElement('p');
      meta.className = 'source-card__meta';
      meta.appendChild(document.createTextNode(`${source.venue} · `));
      const idEl = document.createElement('bdi');
      idEl.dir = 'ltr';
      idEl.textContent = source.identifier;
      meta.appendChild(idEl);

      const note = document.createElement('p');
      note.className = 'source-card__note';
      note.textContent = source.note;

      const actions = document.createElement('div');
      actions.className = 'source-card__actions';

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'card-action';
      backBtn.id = `return-btn-${source.id}`;
      backBtn.dataset.returnSourceId = source.id;
      backBtn.textContent = hasExactReturn
        ? 'العودة إلى الفقرة الأصلية'
        : 'الانتقال إلى أول موضع في النص';
      backBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        handleReturnToParagraph(source.id);
      });

      actions.appendChild(backBtn);

      if (source.url) {
        const link = document.createElement('a');
        link.className = 'source-card__link';
        link.href = source.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'معرّف اصطناعي (غير فعلي)';
        link.addEventListener('click', (event) => {
          event.stopPropagation();
          event.preventDefault();
          state = {
            ...state,
            statusNotice: {
              kind: 'info',
              text: `هذا رابط اصطناعي (${source.identifier}) مخصص للاختبار فقط ولا يشير إلى موقع خارجي.`,
            },
          };
          renderNotice();
        });
        actions.appendChild(link);
      } else {
        const noLink = document.createElement('span');
        noLink.className = 'card-link-missing';
        noLink.textContent = 'رابط غير مرفق';
        actions.appendChild(noLink);
      }

      details.append(summary, meta, note, actions);
      card.appendChild(details);
    } else {
      const hint = document.createElement('p');
      hint.className = 'source-card__toggle-hint';
      hint.textContent = 'اضغط لعرض التفاصيل وخيار العودة للنص';
      card.appendChild(hint);
    }

    const activateDirect = () => {
      if (isMobileViewport() && !state.drawerOpen) {
        lastMobileScrollY = window.scrollY;
      }
      state = openSourceDirect(state, source.id, catalog);
      syncUrlAndPrefs();
      render();
    };

    card.addEventListener('click', activateDirect);
    card.addEventListener('keydown', (event) => {
      if (event.target !== card) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activateDirect();
      }
    });

    frag.appendChild(card);
  }

  el.sourcesContainer.replaceChildren(frag);
}

function handleReturnToParagraph(sourceId) {
  const { state: nextState, scrollTarget } = returnToParagraph(
    state,
    sourceId,
    catalog
  );
  state = nextState;
  syncUrlAndPrefs();
  render();

  if (!scrollTarget) return;

  const citeEl = scrollTarget.citationId
    ? document.getElementById(scrollTarget.citationId)
    : null;
  const paraEl = scrollTarget.paragraphId
    ? document.getElementById(scrollTarget.paragraphId)
    : null;
  const target = paraEl ?? citeEl;

  if (target) {
    target.scrollIntoView({ behavior: 'auto', block: 'center' });
  } else if (lastMobileScrollY !== null && isMobileViewport()) {
    window.scrollTo({ top: lastMobileScrollY, behavior: 'auto' });
  }

  if (citeEl) {
    citeEl.focus({ preventScroll: true });
  }
  lastMobileScrollY = null;
}

function scrollSourceCardIntoView(sourceId) {
  const card = document.getElementById(`card-${sourceId}`);
  if (!card) return;
  if (!isMobileViewport() && el.sourcesContainer) {
    const containerRect = el.sourcesContainer.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    if (cardRect.top < containerRect.top || cardRect.bottom > containerRect.bottom) {
      const delta = cardRect.top - containerRect.top - 12;
      el.sourcesContainer.scrollTop += delta;
    }
    card.focus({ preventScroll: true });
    return;
  }
  card.scrollIntoView({ behavior: 'auto', block: 'nearest' });
  card.focus({ preventScroll: true });
}

function renderNotice() {
  if (!state.statusNotice) {
    el.statusBanner.hidden = true;
    el.statusText.textContent = '';
    return;
  }
  el.statusBanner.hidden = false;
  el.statusBanner.dataset.kind = state.statusNotice.kind;
  el.statusText.textContent = state.statusNotice.text;
}

function renderDrawerState() {
  const mobile = isMobileViewport();
  const isOpen = mobile && state.drawerOpen;
  el.drawer.dataset.open = String(isOpen);
  el.drawerBackdrop.hidden = !isOpen;
  el.mobileLibraryToggle.setAttribute('aria-expanded', String(isOpen));
  if (mobile) {
    el.drawer.setAttribute('role', 'dialog');
    el.drawer.setAttribute('aria-modal', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  } else {
    el.drawer.removeAttribute('role');
    el.drawer.removeAttribute('aria-modal');
    document.body.style.overflow = '';
  }
}

function render() {
  renderModeControls();
  renderSections();
  renderCategories();
  renderSources();
  renderNotice();
  renderDrawerState();
}

function closeDrawerRestorePosition() {
  const restoreY = lastMobileScrollY;
  const restoreFocusId = state.returnTarget?.citationId ?? lastTriggerCitationId;
  state = dismissHighlightOrDrawer(state);
  render();
  if (isMobileViewport() && restoreY !== null) {
    window.scrollTo({ top: restoreY, behavior: 'auto' });
    lastMobileScrollY = null;
  }
  if (restoreFocusId) {
    const citeBtn = document.getElementById(restoreFocusId);
    citeBtn?.focus({ preventScroll: true });
  }
}

function bindGlobalEvents() {
  el.searchInput.addEventListener('input', (event) => {
    state = setSearchQuery(state, event.target.value);
    renderSources();
  });

  el.statusDismiss.addEventListener('click', () => {
    state = clearNotice(state);
    renderNotice();
  });

  el.mobileLibraryToggle.addEventListener('click', () => {
    lastMobileScrollY = window.scrollY;
    state = { ...state, drawerOpen: !state.drawerOpen };
    renderDrawerState();
  });

  el.drawerClose.addEventListener('click', closeDrawerRestorePosition);
  el.drawerBackdrop.addEventListener('click', closeDrawerRestorePosition);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (state.drawerOpen || state.highlightedSourceId || state.highlightedParagraphId) {
        closeDrawerRestorePosition();
      }
    }
  });

  window.addEventListener('hashchange', () => {
    const hashInfo = parseHash(window.location.hash, catalog);
    if (hashInfo.readingMode) {
      state = setReadingMode(state, hashInfo.readingMode, catalog);
    }
    if (hashInfo.category) {
      state = setCategory(state, hashInfo.category, catalog);
    }
    if (hashInfo.sourceId) {
      state = openSourceDirect(state, hashInfo.sourceId, catalog);
      const target = catalog.sourceIndex.get(hashInfo.sourceId);
      if (
        target &&
        state.activeCategory !== DEFAULT_CATEGORY &&
        state.activeCategory !== target.category
      ) {
        state = { ...state, activeCategory: DEFAULT_CATEGORY };
      }
    }
    if (hashInfo.warning) {
      state = {
        ...state,
        statusNotice: { kind: 'warning', text: hashInfo.warning },
      };
    }
    render();
    if (hashInfo.sourceId) {
      scrollSourceCardIntoView(hashInfo.sourceId);
    }
  });

  window.addEventListener('resize', renderDrawerState);
}

hydrateInitialState();
bindGlobalEvents();
render();
if (state.selectedSourceId) {
  scrollSourceCardIntoView(state.selectedSourceId);
}
