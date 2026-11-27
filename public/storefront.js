(() => {
  'use strict';

  const state = { parts: [], category: '', query: '' };
  const categoryGrid = document.getElementById('category-grid');
  const productGrid = document.getElementById('product-grid');
  const catalogNote = document.getElementById('catalog-note');
  const searchInput = document.getElementById('part-search');
  const motorSelect = document.getElementById('motor-select');
  const compatibilityForm = document.getElementById('compatibility-form');
  const compatibilityMessage = document.getElementById('compatibility-message');
  const dialog = document.getElementById('part-dialog');
  const dialogContent = document.getElementById('dialog-content');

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

  function categories() {
    return [...new Set(state.parts.map((part) => part.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
  }

  function matchesFilter(part) {
    const query = normalized(state.query.trim());
    const categoryMatches = !state.category || part.category === state.category;
    const fields = [part.name, part.code, part.category, part.compatibility, part.brand].map(normalized);
    return categoryMatches && (!query || fields.some((field) => field.includes(query)));
  }

  function filteredParts() {
    return state.parts.filter(matchesFilter).sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }

  function renderCategories() {
    const list = categories();
    if (!list.length) {
      categoryGrid.innerHTML = '<p class="sf-empty">Kategori belum tersedia.</p>';
      return;
    }
    categoryGrid.innerHTML = list.map((category) => {
      const count = state.parts.filter((part) => part.category === category).length;
      const fallback = '/media/filter-udara.webp';
      return `<button class="sf-category-card" type="button" data-category="${escapeHtml(category)}" aria-label="Lihat ${escapeHtml(category)}">
        <img src="${escapeHtml(categoryImage[category] || fallback)}" alt="Ilustrasi ${escapeHtml(category)}" loading="lazy">
        <span><strong class="sf-category-title">${escapeHtml(category)}</strong><span class="sf-category-description">${count} sparepart pada katalog</span></span>
      </button>`;
    }).join('');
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
      button.dataset.category = category;
      button.textContent = category;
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

  function renderProducts() {
    const parts = filteredParts();
    const suffix = state.category ? ` di kategori ${state.category}` : '';
    catalogNote.textContent = parts.length ? `${parts.length} sparepart${suffix} ditampilkan.` : 'Tidak ada sparepart yang sesuai dengan pencarian.';
    if (!parts.length) {
      productGrid.innerHTML = '<p class="sf-empty">Ubah kata kunci atau pilih kategori lain untuk melihat sparepart.</p>';
      return;
    }
    productGrid.innerHTML = parts.map((part) => `<button class="sf-product-card" type="button" data-part-id="${escapeHtml(part.id)}" aria-label="Lihat detail ${escapeHtml(part.name)}">
      <span class="sf-card-media"><img src="${escapeHtml(part.image || '/media/filter-udara.webp')}" alt="Ilustrasi ${escapeHtml(part.name)}" loading="lazy"></span>
      <span class="sf-card-copy">
        <span class="sf-card-meta">${escapeHtml(part.category || 'Sparepart')} · ${escapeHtml(part.code || '—')}</span>
        <strong class="sf-card-title" role="heading" aria-level="3">${escapeHtml(part.name)}</strong>
        <span class="sf-card-description">Cocok untuk ${escapeHtml(part.compatibility || 'tipe motor yang tercantum di toko')}.</span>
        <span class="sf-card-bottom"><span class="sf-card-price">${formatPrice(part.price)}</span><span class="sf-card-detail">Lihat detail <span aria-hidden="true">›</span></span></span>
      </span>
    </button>`).join('');
  }

  function populateMotorSelect() {
    const entries = [...new Set(state.parts.map((part) => part.compatibility).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
    motorSelect.innerHTML = '<option value="">Pilih tipe motor</option>' + entries.map((entry) => `<option value="${escapeHtml(entry)}">${escapeHtml(entry)}</option>`).join('');
  }

  function openPart(id) {
    const part = state.parts.find((item) => String(item.id) === String(id));
    if (!part) return;
    dialogContent.innerHTML = `<div class="sf-dialog-grid">
      <div class="sf-dialog-image"><img src="${escapeHtml(part.image || '/media/filter-udara.webp')}" alt="Ilustrasi ${escapeHtml(part.name)}"></div>
      <div class="sf-dialog-copy">
        <span class="sf-card-meta">${escapeHtml(part.category || 'Sparepart')}</span>
        <h2 id="dialog-title">${escapeHtml(part.name)}</h2>
        <p class="sf-dialog-price">${formatPrice(part.price)}</p>
        <dl class="sf-dialog-details">
          <div><dt>Kode sparepart</dt><dd>${escapeHtml(part.code || '—')}</dd></div>
          <div><dt>Merek</dt><dd>${escapeHtml(part.brand || '—')}</dd></div>
          <div><dt>Catatan kecocokan</dt><dd>${escapeHtml(part.compatibility || '—')}</dd></div>
        </dl>
      </div>
    </div>`;
    dialog.showModal();
  }

  function scrollToCatalog() {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('katalog').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function setCategory(category) {
    state.category = category;
    updateFilterButtons();
    renderProducts();
    scrollToCatalog();
  }

  function bindEvents() {
    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      renderProducts();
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
      renderProducts();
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
    try {
      const response = await fetch('/api/state', { cache: 'no-store' });
      if (!response.ok) throw new Error('Katalog tidak dapat dimuat.');
      const data = await response.json();
      state.parts = Array.isArray(data.parts) ? data.parts : [];
      renderCategories();
      renderCategoryFilters();
      populateMotorSelect();
      renderProducts();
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
