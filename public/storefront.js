(() => {
  'use strict';

  const PAGE_SIZE = 16;

  const state = {
    parts: [],
    categories: [],
    images: [],
    category: '',
    query: '',
    visibleCount: PAGE_SIZE
  };

  const categoryGrid = document.getElementById('category-grid');
  const categoryFilters = document.getElementById('category-filters');
  const heroCategoryChips = document.getElementById('hero-category-chips');
  const heroSearchInput = document.getElementById('hero-search');
  const heroSearchBtn = document.getElementById('hero-search-btn');
  const productGrid = document.getElementById('product-grid');
  const catalogPagination = document.getElementById('catalog-pagination');
  const catalogNote = document.getElementById('catalog-note');
  const searchInput = document.getElementById('part-search');
  const motorSelect = document.getElementById('motor-select');
  const compatibilityForm = document.getElementById('compatibility-form');
  const compatibilityMessage = document.getElementById('compatibility-message');
  const dialog = document.getElementById('part-dialog');
  const dialogContent = document.getElementById('dialog-content');
  const statsRow = document.getElementById('stats-row');
  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  const primaryNavLinks = document.getElementById('primary-nav-links');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const categoryImage = {
    'Mesin': '/media/piston.webp',
    'Mesin & Ruang Bakar': '/media/blok-silinder.webp',
    'CVT & Penggerak Matic': '/media/vbelt.webp',
    'Pengapian': '/media/busi.webp',
    'Pengapian & Injeksi': '/media/injektor.webp',
    'Kelistrikan & Aki': '/media/aki.webp',
    'Pengereman': '/media/cakram.webp',
    'Transmisi': '/media/gear.webp',
    'Transmisi & Rantai': '/media/rantai.webp',
    'Suspensi & Kemudi': '/media/shockbreaker.webp',
    'Kaki-kaki': '/media/laher.webp',
    'Kaki-kaki & Roda': '/media/ban.webp',
    'Filter & Pelumas': '/media/filter-udara.webp',
    'Pendingin & Radiator': '/media/oli.webp'
  };

  // Semua ilustrasi katalog berukuran persegi 627x627 sehingga dimensi gambar ditulis tetap untuk mencegah pergeseran layout.
  const IMG_SIZE = 627;
  const imgAttrs = (lazy) => `width="${IMG_SIZE}" height="${IMG_SIZE}" decoding="async"${lazy ? ' loading="lazy"' : ''}`;
  const PLACEHOLDER = '/media/filter-udara.webp';

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  const formatPrice = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`;
  const normalized = (value) => String(value || '').toLocaleLowerCase('id-ID');

  // Hanya sparepart aktif yang tampil di storefront; item arsip disembunyikan.
  const activeParts = () => state.parts.filter((part) => part.active !== 0 && part.active !== false);

  // Bila URL gambar masih mengarah ke endpoint R2 (/api/media/*) saat R2 nonaktif, gunakan gambar kategori/placeholder.
  function safeImageUrl(url, categoryName) {
    if (!url || String(url).startsWith('/api/media/')) {
      return categoryImage[categoryName] || PLACEHOLDER;
    }
    return url;
  }

  const imagesByPart = () => {
    const map = new Map();
    for (const image of state.images) {
      if (!map.has(image.partId)) map.set(image.partId, []);
      map.get(image.partId).push(image);
    }
    for (const list of map.values()) {
      list.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder);
    }
    return map;
  };

  function primaryImage(part, map) {
    const list = map?.get(part.id) || [];
    const candidate = list[0]?.url || part.image || '';
    return safeImageUrl(candidate, part.category);
  }

  function stockStatus(part) {
    if (!part.stock) return 'empty';
    return part.stock <= part.minStock ? 'low' : 'available';
  }

  const stockLabel = { available: 'Tersedia', low: 'Stok menipis', empty: 'Stok habis' };

  function categories() {
    const active = activeParts();
    const fromDb = state.categories.map((category) => ({
      name: category.name,
      description: category.description || '',
      image: category.image || ''
    }));
    if (fromDb.length) return fromDb;
    return [...new Set(active.map((part) => part.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'id'))
      .map((name) => ({ name, description: '', image: '' }));
  }

  function categoryVisual(category, map) {
    if (category.image && !String(category.image).startsWith('/api/media/')) return category.image;
    if (categoryImage[category.name]) return categoryImage[category.name];
    const inCategory = activeParts().find((part) => part.category === category.name);
    return primaryImage(inCategory || {}, map) || PLACEHOLDER;
  }

  function matchesFilter(part) {
    const query = normalized(state.query.trim());
    const categoryMatches = !state.category || part.category === state.category;
    const fields = [part.name, part.code, part.category, part.compatibility, part.brand].map(normalized);
    return categoryMatches && (!query || fields.some((field) => field.includes(query)));
  }

  const filteredParts = () => activeParts().filter(matchesFilter).sort((a, b) => a.code.localeCompare(b.code, 'id', { numeric: true }));

  function renderSkeletons() {
    categoryGrid.setAttribute('aria-busy', 'true');
    productGrid.setAttribute('aria-busy', 'true');
    const card = '<div class="sf-skeleton-card" aria-hidden="true"><div class="sf-skeleton-media"></div><div class="sf-skeleton-body"><span class="sf-skeleton-line w60"></span><span class="sf-skeleton-line title"></span><span class="sf-skeleton-line w80"></span></div></div>';
    productGrid.innerHTML = '<span class="sf-sr-only">Memuat daftar sparepart dari katalog...</span>' + card.repeat(6);
    const categoryCard = '<div class="sf-skeleton-card" aria-hidden="true"><div class="sf-skeleton-body" style="padding-top:20px"><span class="sf-skeleton-line w60"></span><span class="sf-skeleton-media" style="height:120px"></span><span class="sf-skeleton-line w80"></span></div></div>';
    categoryGrid.innerHTML = '<span class="sf-sr-only">Memuat daftar kategori sparepart...</span>' + categoryCard.repeat(5);
  }

  function renderStats() {
    const active = activeParts();
    const motorTypes = new Set(active.map((part) => part.compatibility).filter(Boolean));
    const rows = [
      ['TERDATA', active.length, 'Komponen aktif'],
      ['KLASIFIKASI', categories().length, 'Kelompok sistem'],
      ['APLIKASI', motorTypes.size, 'Tipe motor']
    ];
    statsRow.innerHTML = rows.map(([key, value, label]) =>
      `<div class="sf-stat"><span class="sf-stat-key">${escapeHtml(key)}</span><strong>${Number(value).toLocaleString('id-ID')}</strong><span>${escapeHtml(label)}</span></div>`
    ).join('');
  }

  function renderHeroShortcuts() {
    if (!heroCategoryChips) return;
    const list = categories();
    const previewLimit = 5;
    const preview = list.slice(0, previewLimit);
    const remaining = list.length - preview.length;
    heroCategoryChips.innerHTML =
      `<button type="button" class="sf-chip" data-category="">Semua (${activeParts().length})</button>` +
      preview.map((category, index) => {
        const count = activeParts().filter((part) => part.category === category.name).length;
        const code = `G${String(index + 1).padStart(2, '0')}`;
        return `<button type="button" class="sf-chip" data-category="${escapeHtml(category.name)}"><span class="sf-chip-code">${code}</span>${escapeHtml(category.name)} (${count})</button>`;
      }).join('') +
      (remaining > 0 ? `<a href="#kategori" class="sf-chip sf-chip-more">+${remaining} Kelompok Lainnya</a>` : '');
  }

  function renderCategories(map) {
    categoryGrid.setAttribute('aria-busy', 'false');
    const list = categories();
    if (!list.length) {
      categoryGrid.innerHTML = '<p class="sf-empty">Belum ada kategori sparepart di database. Tambahkan kategori atau produk aktif melalui dashboard admin.</p>';
      return;
    }
    categoryGrid.innerHTML = list.map((category, index) => {
      const count = activeParts().filter((part) => part.category === category.name).length;
      const groupCode = `KELOMPOK ${String(index + 1).padStart(2, '0')}`;
      return `<button class="sf-category-card" type="button" data-category="${escapeHtml(category.name)}" aria-label="Saring kategori ${escapeHtml(category.name)}, ${count} sparepart">
        <span class="sf-category-head">
          <span class="sf-category-index">${groupCode}</span>
          <span class="sf-category-count">${count} ITEM</span>
        </span>
        <span class="sf-category-media">
          <img src="${escapeHtml(categoryVisual(category, map))}" alt="Ilustrasi kategori ${escapeHtml(category.name)}" ${imgAttrs(true)}>
        </span>
        <span class="sf-category-body">
          <strong class="sf-category-title">${escapeHtml(category.name)}</strong>
          <span class="sf-category-description">${escapeHtml(category.description || count + ' sparepart tercatat pada kelompok ini')}</span>
        </span>
      </button>`;
    }).join('');
  }

  function renderCategoryFilters() {
    const anchor = categoryFilters.querySelector('.sf-filter-button[data-category=""]');
    categoryFilters.querySelectorAll('.sf-filter-button[data-category]').forEach((button) => {
      if (button !== anchor) button.remove();
    });
    categories().forEach((category) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sf-filter-button';
      button.dataset.category = category.name;
      button.textContent = category.name;
      categoryFilters.append(button);
    });
    updateFilterButtons();
  }

  function updateFilterButtons() {
    categoryFilters.querySelectorAll('.sf-filter-button').forEach((button) => {
      const selected = button.dataset.category === state.category;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function renderPagination(shownCount, totalCount) {
    if (!catalogPagination) return;
    const remaining = totalCount - shownCount;
    if (remaining <= 0) {
      catalogPagination.hidden = true;
      catalogPagination.innerHTML = '';
      return;
    }
    const nextBatch = Math.min(PAGE_SIZE, remaining);
    catalogPagination.hidden = false;
    catalogPagination.innerHTML = `
      <p class="sf-pagination-status">Menampilkan ${shownCount} dari ${totalCount} komponen (${remaining} belum ditampilkan)</p>
      <div class="sf-pagination-actions">
        <button type="button" class="sf-button sf-button-primary sf-load-more">Tampilkan ${nextBatch} berikutnya</button>
        <button type="button" class="sf-button sf-button-outline sf-show-all">Tampilkan semua (${totalCount})</button>
      </div>
    `;
  }

  function renderProducts(map) {
    productGrid.setAttribute('aria-busy', 'false');
    const parts = filteredParts();
    const visibleParts = parts.slice(0, state.visibleCount);
    const suffix = state.category ? ` DI KELOMPOK ${state.category.toUpperCase()}` : '';

    if (!parts.length) {
      catalogNote.textContent = '0 KOMPONEN COCOK DENGAN FILTER';
      renderPagination(0, 0);
      const hasFilter = Boolean(state.category || state.query.trim());
      productGrid.innerHTML = hasFilter
        ? '<p class="sf-empty">Tidak ada sparepart yang cocok dengan kata kunci atau kelompok ini. <button type="button" class="reset-filter">Tampilkan semua sparepart</button></p>'
        : '<p class="sf-empty">Katalog belum memiliki sparepart aktif. Tambahkan data sparepart melalui dashboard admin.</p>';
      return;
    }

    catalogNote.textContent = visibleParts.length < parts.length
      ? `MENAMPILKAN ${visibleParts.length} DARI ${parts.length} KOMPONEN${suffix}`
      : `MENAMPILKAN ${parts.length} KOMPONEN${suffix}`;

    productGrid.innerHTML = visibleParts.map((part) => {
      const list = map.get(part.id) || [];
      const status = stockStatus(part);
      const photoCount = list.length;
      const code = escapeHtml(part.code || 'TANPA-KODE');
      return `<button class="sf-product-card" type="button" data-part-id="${escapeHtml(part.id)}" aria-label="Lihat detail ${escapeHtml(part.name)} (${code})">
        <span class="sf-card-head">
          <span class="sf-code">${code}</span>
          <span class="sf-cat-tag">${escapeHtml(part.category || 'Sparepart')}</span>
        </span>
        <span class="sf-card-media">
          <img src="${escapeHtml(primaryImage(part, map))}" alt="Ilustrasi ${escapeHtml(part.name)}" ${imgAttrs(true)}>
          ${photoCount > 1 ? `<span class="sf-card-count">${photoCount} foto</span>` : ''}
        </span>
        <span class="sf-card-copy">
          <strong class="sf-card-title" role="heading" aria-level="3">${escapeHtml(part.name)}</strong>
          <span class="sf-card-specs">
            <span class="sf-spec-line">
              <span class="sf-spec-key">MEREK</span>
              <span class="sf-spec-val">${escapeHtml(part.brand || 'Standar OEM')}</span>
            </span>
            <span class="sf-spec-line">
              <span class="sf-spec-key">APLIKASI</span>
              <span class="sf-spec-val">${escapeHtml(part.compatibility || 'Umum')}</span>
            </span>
            <span class="sf-spec-line">
              <span class="sf-spec-key">STATUS</span>
              <span class="sf-stock ${status}">${stockLabel[status]}${part.stock ? ' (' + part.stock + ')' : ''}</span>
            </span>
          </span>
          <span class="sf-card-bottom">
            <span class="sf-card-price">${formatPrice(part.price)}</span>
            <span class="sf-card-detail">Spesifikasi</span>
          </span>
        </span>
      </button>`;
    }).join('');
    renderPagination(visibleParts.length, parts.length);
  }

  function populateMotorSelect() {
    const entries = [...new Set(activeParts().map((part) => part.compatibility).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
    motorSelect.innerHTML = '<option value="">Pilih tipe motor</option>' + entries.map((entry) => `<option value="${escapeHtml(entry)}">${escapeHtml(entry)}</option>`).join('');
  }

  function openPart(id) {
    const part = state.parts.find((item) => String(item.id) === String(id));
    if (!part) return;
    const map = imagesByPart();
    const gallery = (map.get(part.id) || []).map((img) => ({
      ...img,
      url: safeImageUrl(img.url, part.category)
    }));
    const mainImage = gallery[0]?.url || primaryImage(part, map);
    const status = stockStatus(part);
    const dash = 'Belum tercatat';
    const code = escapeHtml(part.code || dash);
    dialogContent.innerHTML = `<div class="sf-dialog-grid">
      <div class="sf-dialog-media">
        <div>
          <div class="sf-dialog-image"><img id="gallery-main" src="${escapeHtml(mainImage)}" alt="Ilustrasi ${escapeHtml(part.name)}" ${imgAttrs(false)}></div>
          ${gallery.length > 1 ? `<div class="sf-gallery-thumbs" role="group" aria-label="Galeri foto ${escapeHtml(part.name)}">${gallery.map((image, index) =>
            `<button type="button" data-image-url="${escapeHtml(image.url)}" class="${image.url === mainImage ? 'is-active' : ''}" aria-label="Lihat foto ${index + 1} dari ${gallery.length}" aria-pressed="${image.url === mainImage}"><img src="${escapeHtml(image.url)}" alt="" ${imgAttrs(true)}></button>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="sf-dialog-copy">
        <div class="sf-dialog-meta">
          <span class="sf-code">${code}</span>
          <span class="sf-cat-tag">${escapeHtml(part.category || 'Sparepart')}</span>
        </div>
        <h2 id="dialog-title">${escapeHtml(part.name)}</h2>
        <p class="sf-dialog-price">${formatPrice(part.price)}</p>
        <p class="sf-dialog-stock sf-stock ${status}">${stockLabel[status]}${part.stock ? ' &middot; ' + part.stock + ' unit tercatat' : ''}</p>
        <dl class="sf-dialog-details">
          <div><dt>KODE SPAREPART</dt><dd class="sf-mono">${code}</dd></div>
          <div><dt>MEREK</dt><dd>${escapeHtml(part.brand || dash)}</dd></div>
          <div><dt>CATATAN APLIKASI</dt><dd>${escapeHtml(part.compatibility || dash)}</dd></div>
        </dl>
      </div>
    </div>`;
    const main = dialogContent.querySelector('#gallery-main');
    dialogContent.querySelectorAll('[data-image-url]').forEach((button) => {
      button.addEventListener('click', () => {
        const url = button.dataset.imageUrl;
        dialogContent.querySelectorAll('[data-image-url]').forEach((other) => {
          const active = other === button;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-pressed', String(active));
        });
        main.src = url;
        main.alt = 'Foto ' + part.name;
      });
    });
    dialog.showModal();
  }

  function closeMobileNav() {
    if (!mobileNavToggle || !primaryNavLinks) return;
    mobileNavToggle.setAttribute('aria-expanded', 'false');
    primaryNavLinks.classList.remove('is-open');
  }

  function scrollToCatalog() {
    document.getElementById('katalog').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function applyQuery(value, shouldScroll) {
    state.query = value;
    state.visibleCount = PAGE_SIZE;
    searchInput.value = value;
    if (heroSearchInput) heroSearchInput.value = value;
    renderProducts(imagesByPart());
    if (shouldScroll) scrollToCatalog();
  }

  function setCategory(category) {
    state.category = category;
    state.visibleCount = PAGE_SIZE;
    updateFilterButtons();
    renderProducts(imagesByPart());
    scrollToCatalog();
  }

  function resetFilters() {
    state.category = '';
    state.query = '';
    state.visibleCount = PAGE_SIZE;
    searchInput.value = '';
    if (heroSearchInput) heroSearchInput.value = '';
    motorSelect.value = '';
    updateFilterButtons();
    renderProducts(imagesByPart());
  }

  function bindEvents() {
    if (mobileNavToggle && primaryNavLinks) {
      mobileNavToggle.addEventListener('click', () => {
        const nextOpen = mobileNavToggle.getAttribute('aria-expanded') !== 'true';
        mobileNavToggle.setAttribute('aria-expanded', String(nextOpen));
        primaryNavLinks.classList.toggle('is-open', nextOpen);
      });
      primaryNavLinks.addEventListener('click', (event) => {
        if (event.target.closest('a')) closeMobileNav();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && mobileNavToggle.getAttribute('aria-expanded') === 'true') {
          closeMobileNav();
          mobileNavToggle.focus();
        }
      });
    }

    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      state.visibleCount = PAGE_SIZE;
      if (heroSearchInput) heroSearchInput.value = searchInput.value;
      renderProducts(imagesByPart());
    });

    if (heroSearchInput) {
      heroSearchInput.addEventListener('input', () => {
        state.query = heroSearchInput.value;
        state.visibleCount = PAGE_SIZE;
        searchInput.value = heroSearchInput.value;
        renderProducts(imagesByPart());
      });
      heroSearchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          applyQuery(heroSearchInput.value, true);
        }
      });
    }

    if (heroSearchBtn) {
      heroSearchBtn.addEventListener('click', () => {
        applyQuery(heroSearchInput ? heroSearchInput.value : '', true);
      });
    }

    document.addEventListener('click', (event) => {
      if (event.target.closest('.sf-load-more')) {
        state.visibleCount += PAGE_SIZE;
        renderProducts(imagesByPart());
        return;
      }
      if (event.target.closest('.sf-show-all')) {
        state.visibleCount = activeParts().length;
        renderProducts(imagesByPart());
        return;
      }
      const resetButton = event.target.closest('.reset-filter');
      if (resetButton) {
        resetFilters();
        searchInput.focus();
        return;
      }
      const categoryButton = event.target.closest('[data-category]');
      if (categoryButton) {
        setCategory(categoryButton.dataset.category);
        return;
      }
      const partButton = event.target.closest('[data-part-id]');
      if (partButton) openPart(partButton.dataset.partId);
    });

    compatibilityForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const selected = motorSelect.value;
      if (!selected) {
        compatibilityMessage.textContent = 'Pilih salah satu tipe motor pada daftar sebelum menampilkan sparepart.';
        motorSelect.focus();
        return;
      }
      state.category = '';
      state.query = selected;
      state.visibleCount = PAGE_SIZE;
      searchInput.value = selected;
      if (heroSearchInput) heroSearchInput.value = selected;
      updateFilterButtons();
      renderProducts(imagesByPart());
      const amount = filteredParts().length;
      compatibilityMessage.textContent = `${amount} sparepart dengan catatan kecocokan "${selected}" ditampilkan pada katalog.`;
      scrollToCatalog();
    });

    dialog.querySelector('.sf-dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  async function loadCatalog() {
    renderSkeletons();
    try {
      const response = await fetch('/api/state', { cache: 'no-store' });
      if (!response.ok) throw new Error('Katalog tidak dapat dimuat.');
      const data = await response.json();
      state.parts = Array.isArray(data.parts) ? data.parts : [];
      state.categories = Array.isArray(data.categories) ? data.categories : [];
      state.images = Array.isArray(data.images) ? data.images : [];
      const map = imagesByPart();
      renderStats();
      renderHeroShortcuts();
      renderCategories(map);
      renderCategoryFilters();
      populateMotorSelect();
      renderProducts(map);
    } catch (error) {
      categoryGrid.setAttribute('aria-busy', 'false');
      productGrid.setAttribute('aria-busy', 'false');
      renderPagination(0, 0);
      const message = '<p class="sf-error">Gagal memuat data katalog dari server. Periksa sambungan jaringan lalu tekan tombol muat ulang. <button type="button" class="reload-catalog">Muat ulang katalog</button></p>';
      categoryGrid.innerHTML = message;
      productGrid.innerHTML = message;
      catalogNote.textContent = 'DATA KATALOG GAGAL DIMUAT';
      document.querySelectorAll('.reload-catalog').forEach((button) => {
        button.addEventListener('click', () => loadCatalog());
      });
    }
  }

  bindEvents();
  loadCatalog();
})();
