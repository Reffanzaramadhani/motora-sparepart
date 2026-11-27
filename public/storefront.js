(() => {
  'use strict';

  const state = {
    parts: [],
    categories: [],
    images: [],
    category: '',
    query: '',
    revealed: false
  };

  const categoryGrid = document.getElementById('category-grid');
  const productGrid = document.getElementById('product-grid');
  const catalogNote = document.getElementById('catalog-note');
  const searchInput = document.getElementById('part-search');
  const motorSelect = document.getElementById('motor-select');
  const compatibilityForm = document.getElementById('compatibility-form');
  const compatibilityMessage = document.getElementById('compatibility-message');
  const dialog = document.getElementById('part-dialog');
  const dialogContent = document.getElementById('dialog-content');
  const statsRow = document.getElementById('stats-row');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const categoryImage = {
    'Mesin': '/media/piston.webp',
    'Pengapian': '/media/busi.webp',
    'Pengereman': '/media/kampas-rem.webp',
    'Transmisi': '/media/gear.webp',
    'Kaki-kaki': '/media/laher.webp'
  };

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  const formatPrice = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`;
  const normalized = (value) => String(value || '').toLocaleLowerCase('id-ID');

  // Hanya sparepart aktif yang tampil di storefront (hasil arsip disembunyikan).
  const activeParts = () => state.parts.filter((part) => part.active !== 0 && part.active !== false);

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
    return list[0]?.url || part.image || '';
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
    // Cadangan kompatibilitas: kategori dihitung dari produk bila tabel kategori kosong.
    return [...new Set(active.map((part) => part.category).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'id'))
      .map((name) => ({ name, description: '', image: '' }));
  }

  function categoryVisual(category, map) {
    if (category.image) return category.image;
    if (categoryImage[category.name]) return categoryImage[category.name];
    const inCategory = activeParts().find((part) => part.category === category.name);
    return primaryImage(inCategory || {}, map) || '/media/filter-udara.webp';
  }

  function matchesFilter(part) {
    const query = normalized(state.query.trim());
    const categoryMatches = !state.category || part.category === state.category;
    const fields = [part.name, part.code, part.category, part.compatibility, part.brand].map(normalized);
    return categoryMatches && (!query || fields.some((field) => field.includes(query)));
  }

  const filteredParts = () => activeParts().filter(matchesFilter).sort((a, b) => a.name.localeCompare(b.name, 'id'));

  /* ---------- Skeleton loading ---------- */
  function renderSkeletons() {
    const card = '<div class="sf-skeleton-card"><div class="sf-skeleton-media"></div><div class="sf-skeleton-body"><span class="sf-skeleton-line w60"></span><span class="sf-skeleton-line title"></span><span class="sf-skeleton-line w80"></span></div></div>';
    productGrid.innerHTML = card.repeat(6);
    const categoryCard = '<div class="sf-skeleton-card"><div class="sf-skeleton-body" style="padding-top:23px"><span class="sf-skeleton-line w60"></span><span class="sf-skeleton-media" style="height:120px;border-radius:18px"></span><span class="sf-skeleton-line w80"></span></div></div>';
    categoryGrid.innerHTML = categoryCard.repeat(5);
  }

  /* ---------- Render ---------- */
  function renderStats() {
    const active = activeParts();
    const motorTypes = new Set(active.map((part) => part.compatibility).filter(Boolean));
    const rows = [
      [active.length, 'Sparepart pada katalog'],
      [categories().length, 'Kategori komponen'],
      [motorTypes.size, 'Tipe motor terdata']
    ];
    statsRow.innerHTML = rows.map(([value, label]) =>
      `<div class="sf-stat"><strong>${Number(value).toLocaleString('id-ID')}</strong><span>${escapeHtml(label)}</span></div>`
    ).join('');
  }

  function renderCategories(map) {
    const list = categories();
    if (!list.length) {
      categoryGrid.innerHTML = '<p class="sf-empty">Kategori belum tersedia.</p>';
      return;
    }
    categoryGrid.innerHTML = list.map((category, index) => {
      const count = activeParts().filter((part) => part.category === category.name).length;
      const revealClass = state.revealed ? '' : ' sf-reveal';
      const revealStyle = state.revealed ? '' : ` style="--reveal-delay:${Math.min(index * 70, 350)}ms"`;
      return `<button class="sf-category-card${revealClass}" type="button"${revealStyle} data-category="${escapeHtml(category.name)}" aria-label="Lihat kategori ${escapeHtml(category.name)}">
        <span class="sf-category-go" aria-hidden="true">›</span>
        <img src="${escapeHtml(categoryVisual(category, map))}" alt="Ilustrasi ${escapeHtml(category.name)}" loading="lazy">
        <span><strong class="sf-category-title">${escapeHtml(category.name)}</strong><span class="sf-category-description">${escapeHtml(category.description || count + ' sparepart pada katalog')}</span></span>
      </button>`;
    }).join('');
    observeReveals(categoryGrid);
  }

  function renderCategoryFilters() {
    const anchor = document.querySelector('.sf-catalog-tools .sf-filter-button');
    document.querySelectorAll('.sf-filter-button[data-category]').forEach((button) => {
      if (button !== anchor) button.remove();
    });
    categories().forEach((category) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sf-filter-button';
      button.dataset.category = category.name;
      button.textContent = category.name;
      anchor.parentElement.append(button);
    });
    updateFilterButtons();
  }

  function updateFilterButtons() {
    document.querySelectorAll('.sf-filter-button').forEach((button) => {
      const selected = button.dataset.category === state.category;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function renderProducts(map) {
    const parts = filteredParts();
    const suffix = state.category ? ` di kategori ${state.category}` : '';
    catalogNote.textContent = parts.length ? `${parts.length} sparepart${suffix} ditampilkan.` : 'Tidak ada sparepart yang sesuai dengan pencarian.';
    if (!parts.length) {
      productGrid.innerHTML = '<p class="sf-empty">Ubah kata kunci atau pilih kategori lain untuk melihat sparepart.</p>';
      return;
    }
    productGrid.innerHTML = parts.map((part, index) => {
      const list = map.get(part.id) || [];
      const status = stockStatus(part);
      const photoCount = list.length;
      const revealClass = state.revealed ? '' : ' sf-reveal';
      const revealStyle = state.revealed ? '' : ` style="--reveal-delay:${Math.min(index * 60, 300)}ms"`;
      return `<button class="sf-product-card${revealClass}" type="button"${revealStyle} data-part-id="${escapeHtml(part.id)}" aria-label="Lihat detail ${escapeHtml(part.name)}">
        <span class="sf-card-media">
          <img src="${escapeHtml(primaryImage(part, map) || '/media/filter-udara.webp')}" alt="Ilustrasi ${escapeHtml(part.name)}" loading="lazy">
          ${photoCount > 1 ? `<span class="sf-card-count">${photoCount} foto</span>` : ''}
        </span>
        <span class="sf-card-copy">
          <span class="sf-card-meta">${escapeHtml(part.category || 'Sparepart')} · ${escapeHtml(part.code || '—')}</span>
          <strong class="sf-card-title" role="heading" aria-level="3">${escapeHtml(part.name)}</strong>
          <span class="sf-card-description">Cocok untuk ${escapeHtml(part.compatibility || 'tipe motor yang tercantum di toko')}.</span>
          <span class="sf-card-bottom">
            <span class="sf-card-price-row">
              <span class="sf-card-price">${formatPrice(part.price)}</span>
              <span class="sf-stock ${status}">${stockLabel[status]}</span>
            </span>
            <span class="sf-card-detail">Lihat detail <span aria-hidden="true">›</span></span>
          </span>
        </span>
      </button>`;
    }).join('');
    observeReveals(productGrid);
  }

  function populateMotorSelect() {
    const entries = [...new Set(activeParts().map((part) => part.compatibility).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
    motorSelect.innerHTML = '<option value="">Pilih tipe motor</option>' + entries.map((entry) => `<option value="${escapeHtml(entry)}">${escapeHtml(entry)}</option>`).join('');
  }

  /* ---------- Dialog detail + galeri ---------- */
  function openPart(id) {
    const part = state.parts.find((item) => String(item.id) === String(id));
    if (!part) return;
    const map = imagesByPart();
    const gallery = map.get(part.id) || [];
    const mainImage = gallery[0]?.url || part.image || '/media/filter-udara.webp';
    const status = stockStatus(part);
    dialogContent.innerHTML = `<div class="sf-dialog-grid">
      <div class="sf-dialog-media">
        <div>
          <div class="sf-dialog-image"><img id="gallery-main" src="${escapeHtml(mainImage)}" alt="Ilustrasi ${escapeHtml(part.name)}"></div>
          ${gallery.length > 1 ? `<div class="sf-gallery-thumbs" role="tablist" aria-label="Galeri foto">${gallery.map((image, index) =>
            `<button type="button" data-image-url="${escapeHtml(image.url)}" class="${image.url === mainImage ? 'is-active' : ''}" aria-label="Lihat foto ${index + 1}"><img src="${escapeHtml(image.url)}" alt=""></button>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="sf-dialog-copy">
        <span class="sf-card-meta">${escapeHtml(part.category || 'Sparepart')}</span>
        <h2 id="dialog-title">${escapeHtml(part.name)}</h2>
        <p class="sf-dialog-price">${formatPrice(part.price)}</p>
        <p class="sf-dialog-stock sf-stock ${status}">${stockLabel[status]}${part.stock ? ' · ' + part.stock + ' unit' : ''}</p>
        <dl class="sf-dialog-details">
          <div><dt>Kode sparepart</dt><dd>${escapeHtml(part.code || '—')}</dd></div>
          <div><dt>Merek</dt><dd>${escapeHtml(part.brand || '—')}</dd></div>
          <div><dt>Catatan kecocokan</dt><dd>${escapeHtml(part.compatibility || '—')}</dd></div>
        </dl>
      </div>
    </div>`;
    const main = dialogContent.querySelector('#gallery-main');
    dialogContent.querySelectorAll('[data-image-url]').forEach((button) => {
      button.addEventListener('click', () => {
        const url = button.dataset.imageUrl;
        dialogContent.querySelectorAll('[data-image-url]').forEach((other) => other.classList.toggle('is-active', other === button));
        main.classList.add('is-swapping');
        setTimeout(() => {
          main.src = url;
          main.alt = 'Foto ' + part.name;
          main.classList.remove('is-swapping');
        }, reduceMotion ? 0 : 160);
      });
    });
    dialog.showModal();
  }

  /* ---------- Animasi reveal ---------- */
  let observer;
  function observeReveals(scope) {
    const targets = (scope || document).querySelectorAll('.sf-reveal:not(.is-visible)');
    if (!targets.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      targets.forEach((element) => element.classList.add('is-visible'));
      return;
    }
    observer = observer || new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((element) => observer.observe(element));
  }

  function scrollToCatalog() {
    document.getElementById('katalog').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function setCategory(category) {
    state.category = category;
    updateFilterButtons();
    renderProducts(imagesByPart());
    scrollToCatalog();
  }

  function bindEvents() {
    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      renderProducts(imagesByPart());
    });

    document.addEventListener('click', (event) => {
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
        compatibilityMessage.textContent = 'Pilih tipe motor terlebih dahulu.';
        motorSelect.focus();
        return;
      }
      state.category = '';
      state.query = selected;
      searchInput.value = selected;
      updateFilterButtons();
      renderProducts(imagesByPart());
      const amount = filteredParts().length;
      compatibilityMessage.textContent = `${amount} sparepart dengan catatan kecocokan “${selected}” ditampilkan pada katalog.`;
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
      renderCategories(map);
      renderCategoryFilters();
      populateMotorSelect();
      renderProducts(map);
      observeReveals();
      // Setelah render awal, animasi reveal dimatikan agar filter/pencarian tidak berkedip.
      state.revealed = true;
    } catch (error) {
      const message = '<p class="sf-error">Katalog belum dapat dimuat. <button type="button" class="reload-catalog">Coba lagi</button></p>';
      categoryGrid.innerHTML = message;
      productGrid.innerHTML = message;
      catalogNote.textContent = 'Periksa koneksi server lalu coba lagi.';
      document.querySelectorAll('.reload-catalog').forEach((button) => {
        button.addEventListener('click', () => location.reload());
      });
    }
  }

  bindEvents();
  loadCatalog();
})();
