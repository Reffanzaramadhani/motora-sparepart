(() => {
  'use strict';

  const PAGE_SIZE = 16;

  const state = {
    parts: [],
    categories: [],
    images: [],
    category: '',
    query: '',
    visibleCount: PAGE_SIZE,
    user: null,
    wishlists: [],
    orders: []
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
  const memberDialog = document.getElementById('member-dialog');
  const memberDialogContent = document.getElementById('member-dialog-content');
  const memberAuthBtn = document.getElementById('member-auth-btn');
  const memberHeaderActions = document.getElementById('member-header-actions');
  const memberPanelBody = document.getElementById('member-panel-body');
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

  const IMG_SIZE = 627;
  const imgAttrs = (lazy) => `width="${IMG_SIZE}" height="${IMG_SIZE}" decoding="async"${lazy ? ' loading="lazy"' : ''}`;
  const PLACEHOLDER = '/media/filter-udara.webp';

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  const formatPrice = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`;
  const normalized = (value) => String(value || '').toLocaleLowerCase('id-ID');

  const activeParts = () => state.parts.filter((part) => part.active !== 0 && part.active !== false);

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
  const orderStatusLabel = {
    pending: 'Menunggu Persetujuan',
    approved: 'Disetujui Manajer',
    completed: 'Selesai',
    rejected: 'Ditolak',
    cancelled: 'Dibatalkan'
  };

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

    const savedSet = new Set(state.wishlists.map(w => String(w.partId)));

    productGrid.innerHTML = visibleParts.map((part) => {
      const list = map.get(part.id) || [];
      const status = stockStatus(part);
      const photoCount = list.length;
      const code = escapeHtml(part.code || 'TANPA-KODE');
      const savedBadge = savedSet.has(String(part.id)) ? ' · TERSIMPAN' : '';
      return `<button class="sf-product-card" type="button" data-part-id="${escapeHtml(part.id)}" aria-label="Lihat detail ${escapeHtml(part.name)} (${code})">
        <span class="sf-card-head">
          <span class="sf-code">${code}</span>
          <span class="sf-cat-tag">${escapeHtml(part.category || 'Sparepart')}${savedBadge}</span>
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

  /* ---------- Fitur Role 3: Member Auth, Wishlist CRUD, & Pesanan CRUD ---------- */
  async function loadMemberSession() {
    try {
      const authRes = await fetch('/api/auth', { cache: 'no-store', credentials: 'same-origin' });
      const authData = authRes.ok ? await authRes.json() : { user: null };
      state.user = authData.user || null;
      if (state.user) {
        const [wlRes, ordRes] = await Promise.all([
          fetch('/api/wishlists', { cache: 'no-store', credentials: 'same-origin' }),
          fetch('/api/orders', { cache: 'no-store', credentials: 'same-origin' })
        ]);
        state.wishlists = wlRes.ok ? ((await wlRes.json()).wishlists || []) : [];
        state.orders = ordRes.ok ? ((await ordRes.json()).orders || []) : [];
      } else {
        state.wishlists = [];
        state.orders = [];
      }
    } catch {
      state.user = null;
      state.wishlists = [];
      state.orders = [];
    }
    renderMemberArea();
    if (state.parts.length) renderProducts(imagesByPart());
  }

  function renderMemberArea() {
    if (memberAuthBtn) {
      if (state.user) {
        memberAuthBtn.textContent = `${state.user.username} (${state.wishlists.length})`;
        memberAuthBtn.classList.add('is-logged');
      } else {
        memberAuthBtn.textContent = 'Masuk Member';
        memberAuthBtn.classList.remove('is-logged');
      }
    }
    if (!memberPanelBody) return;

    if (!state.user) {
      if (memberHeaderActions) memberHeaderActions.innerHTML = '';
      memberPanelBody.innerHTML = `
        <div class="sf-member-guest">
          <div>
            <strong>Masuk sebagai Pelanggan / Member untuk Menyimpan &amp; Memesan Suku Cadang</strong>
            <p>Simpan daftar komponen incaran (Wishlist) dengan catatan servis pribadi, ajukan pesanan reservasi suku cadang ke bengkel, dan pantau status persetujuan Manajer/Owner secara langsung.</p>
          </div>
          <div class="sf-member-actions">
            <button type="button" class="sf-button sf-button-primary" data-open-auth="login">Masuk Akun Member</button>
            <button type="button" class="sf-button sf-button-outline" data-open-auth="register">Daftar Member Baru</button>
          </div>
        </div>
      `;
      return;
    }

    if (memberHeaderActions) {
      memberHeaderActions.innerHTML = `
        <div class="sf-member-actions">
          <span class="sf-order-badge approved">${escapeHtml(state.user.fullName)} · ${escapeHtml(state.user.roleName)}</span>
          <button type="button" class="sf-mini-btn" id="member-logout-btn">Keluar</button>
        </div>
      `;
      document.getElementById('member-logout-btn')?.addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        await loadMemberSession();
      });
    }

    const wishlistMarkup = state.wishlists.length
      ? `<div class="sf-member-list">${state.wishlists.map(w => `
          <div class="sf-member-item">
            <div class="sf-member-item-top">
              <div><code>${escapeHtml(w.partCode)}</code> <strong>${escapeHtml(w.partName)}</strong></div>
              <strong>${formatPrice(w.price)}</strong>
            </div>
            <div style="color:var(--sf-muted)">Catatan: ${escapeHtml(w.note || 'Belum ada catatan pribadi')}</div>
            <div class="sf-member-actions">
              <button type="button" class="sf-mini-btn" data-order-part="${escapeHtml(w.partId)}">Ajukan Pesanan</button>
              <button type="button" class="sf-mini-btn" data-edit-wl="${escapeHtml(w.id)}">Ubah Catatan</button>
              <button type="button" class="sf-mini-btn sf-danger" data-del-wl="${escapeHtml(w.id)}">Hapus</button>
            </div>
          </div>`).join('')}</div>`
      : '<p class="sf-empty" style="border:0">Wishlist Anda masih kosong. Buka salah satu sparepart pada tabel katalog lalu klik <strong>Simpan ke Wishlist</strong>.</p>';

    const ordersMarkup = state.orders.length
      ? `<div class="sf-member-list">${state.orders.map(ord => `
          <div class="sf-member-item">
            <div class="sf-member-item-top">
              <div><code>${escapeHtml(ord.orderCode)}</code> · <strong>${escapeHtml(ord.motorInfo)}</strong></div>
              <span class="sf-order-badge ${escapeHtml(ord.status)}">${escapeHtml(orderStatusLabel[ord.status] || ord.status)}</span>
            </div>
            <div>${ord.items.map(i => `${escapeHtml(i.name)} (${i.quantity} unit)`).join(', ')} — <strong>${formatPrice(ord.total)}</strong></div>
            ${ord.notes ? `<div style="color:var(--sf-muted)">Catatan Anda: ${escapeHtml(ord.notes)}</div>` : ''}
            ${ord.reviewedBy ? `<div style="color:var(--sf-ok)">Ditinjau oleh <strong>${escapeHtml(ord.reviewedBy)}</strong>${ord.reviewNote ? ': ' + escapeHtml(ord.reviewNote) : ''}</div>` : ''}
            <div class="sf-member-actions">
              ${ord.status === 'pending' ? `<button type="button" class="sf-mini-btn" data-edit-ord="${escapeHtml(ord.id)}">Edit Pesanan</button>` : ''}
              ${['pending', 'cancelled', 'rejected'].includes(ord.status) ? `<button type="button" class="sf-mini-btn sf-danger" data-del-ord="${escapeHtml(ord.id)}">Hapus Pesanan</button>` : ''}
            </div>
          </div>`).join('')}</div>`
      : '<p class="sf-empty" style="border:0">Belum ada pengajuan pesanan. Pilih sparepart pada katalog lalu klik <strong>Ajukan Pesanan</strong>.</p>';

    memberPanelBody.innerHTML = `
      <div class="sf-member-grid">
        <div class="sf-member-box">
          <div class="sf-member-box-head">
            <span>DAFTAR SIMPAN / WISHLIST (${state.wishlists.length})</span>
            <span>CRUD MEMBER</span>
          </div>
          ${wishlistMarkup}
        </div>
        <div class="sf-member-box">
          <div class="sf-member-box-head">
            <span>PESANAN &amp; RESERVASI SAYA (${state.orders.length})</span>
            <span>STATUS PERSETUJUAN</span>
          </div>
          ${ordersMarkup}
        </div>
      </div>
    `;
  }

  function openMemberAuthDialog(mode = 'login') {
    const isLogin = mode === 'login';
    memberDialogContent.innerHTML = `
      <form class="sf-modal-form" id="sf-auth-form">
        <h2 id="member-dialog-title">${isLogin ? 'Masuk Akun Pelanggan / Member' : 'Daftar Akun Member Baru'}</h2>
        ${isLogin ? `
          <label class="sf-modal-field">
            <span>Username atau Email</span>
            <input name="identifier" required autocomplete="username" placeholder="pelanggan atau pelanggan@motora.id">
          </label>
          <label class="sf-modal-field">
            <span>Kata Sandi</span>
            <input name="password" type="password" required autocomplete="current-password" placeholder="Masukkan kata sandi">
          </label>
          <div class="sf-demo-card">
            <strong>Akun Demo UAS (Role 3 — Pelanggan / Member):</strong><br>
            Username: <code>pelanggan</code> · Sandi: <code>MemberMotora123!</code><br>
            <button type="button" class="sf-mini-btn" id="fill-demo-member" style="margin-top:8px">Isi Otomatis Akun Demo Pelanggan</button>
          </div>
        ` : `
          <label class="sf-modal-field">
            <span>Nama Lengkap</span>
            <input name="fullName" required maxlength="100" placeholder="Nama lengkap Anda">
          </label>
          <label class="sf-modal-field">
            <span>Username</span>
            <input name="username" required maxlength="40" placeholder="contoh: andi_motor">
          </label>
          <label class="sf-modal-field">
            <span>Email</span>
            <input name="email" type="email" required maxlength="120" placeholder="nama@email.com">
          </label>
          <label class="sf-modal-field">
            <span>Kata Sandi (Minimal 6 karakter)</span>
            <input name="password" type="password" required minlength="6" maxlength="120" placeholder="Minimal 6 karakter">
          </label>
        `}
        <p class="sf-modal-error" role="alert"></p>
        <div class="sf-member-actions" style="justify-content:space-between">
          <button type="button" class="sf-mini-btn" id="switch-auth-mode">${isLogin ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}</button>
          <button type="submit" class="sf-button sf-button-primary">${isLogin ? 'Masuk Member' : 'Daftar Sekarang'}</button>
        </div>
      </form>
    `;
    const form = memberDialogContent.querySelector('#sf-auth-form');
    const err = form.querySelector('.sf-modal-error');
    memberDialogContent.querySelector('#switch-auth-mode').onclick = () => openMemberAuthDialog(isLogin ? 'register' : 'login');
    memberDialogContent.querySelector('#fill-demo-member')?.addEventListener('click', () => {
      form.elements.identifier.value = 'pelanggan';
      form.elements.password.value = 'MemberMotora123!';
      err.textContent = '';
    });
    form.onsubmit = async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      err.textContent = '';
      try {
        const payload = Object.fromEntries(new FormData(form).entries());
        const res = await fetch(isLogin ? '/api/auth/login' : '/api/auth/register', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Autentikasi gagal.');
        memberDialog.close();
        await loadMemberSession();
        document.getElementById('member-area')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      } catch (failure) {
        err.textContent = failure.message;
        submit.disabled = false;
      }
    };
    if (!memberDialog.open) memberDialog.showModal();
  }

  function openWishlistEditDialog(wl) {
    if (!wl) return;
    memberDialogContent.innerHTML = `
      <form class="sf-modal-form" id="sf-wl-form">
        <h2 id="member-dialog-title">Ubah Catatan Wishlist</h2>
        <p style="margin:0;color:var(--sf-muted)"><code>${escapeHtml(wl.partCode)}</code> · <strong>${escapeHtml(wl.partName)}</strong></p>
        <label class="sf-modal-field">
          <span>Catatan Pribadi / Jadwal Servis</span>
          <input name="note" maxlength="200" value="${escapeHtml(wl.note || '')}" placeholder="Contoh: Ganti saat servis 20.000 km">
        </label>
        <p class="sf-modal-error" role="alert"></p>
        <div class="sf-member-actions" style="justify-content:flex-end">
          <button type="submit" class="sf-button sf-button-primary">Simpan Catatan</button>
        </div>
      </form>
    `;
    const form = memberDialogContent.querySelector('#sf-wl-form');
    form.onsubmit = async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      try {
        const res = await fetch('/api/wishlists/' + encodeURIComponent(wl.id), {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note: form.elements.note.value.trim() })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menyimpan catatan.');
        memberDialog.close();
        await loadMemberSession();
      } catch (failure) {
        form.querySelector('.sf-modal-error').textContent = failure.message;
        submit.disabled = false;
      }
    };
    if (!memberDialog.open) memberDialog.showModal();
  }

  function openOrderFormDialog(part, existingOrder = null) {
    if (!state.user) {
      if (dialog.open) dialog.close();
      openMemberAuthDialog('login');
      return;
    }
    const firstItem = existingOrder?.items?.[0];
    const targetPart = part || state.parts.find(p => String(p.id) === String(firstItem?.partId));
    if (!targetPart && !existingOrder) return;
    const maxStock = targetPart?.stock || 99;
    const initQty = firstItem ? firstItem.quantity : 1;
    const initMotor = existingOrder ? existingOrder.motorInfo : (targetPart?.compatibility || '');
    const initNotes = existingOrder ? existingOrder.notes : '';

    memberDialogContent.innerHTML = `
      <form class="sf-modal-form" id="sf-order-form">
        <h2 id="member-dialog-title">${existingOrder ? 'Edit Pesanan ' + escapeHtml(existingOrder.orderCode) : 'Ajukan Pesanan Suku Cadang'}</h2>
        <p style="margin:0;color:var(--sf-muted)"><code>${escapeHtml(targetPart?.code || firstItem?.code || '')}</code> · <strong>${escapeHtml(targetPart?.name || firstItem?.name || '')}</strong> (${formatPrice(targetPart?.price || firstItem?.unitPrice || 0)} / unit)</p>
        <label class="sf-modal-field">
          <span>Jumlah Unit (Tersedia: ${maxStock})</span>
          <input name="quantity" type="number" required min="1" max="${Math.max(1, maxStock)}" value="${initQty}">
        </label>
        <label class="sf-modal-field">
          <span>Tipe &amp; Tahun Motor Anda</span>
          <input name="motorInfo" required maxlength="160" value="${escapeHtml(initMotor)}" placeholder="Contoh: Honda Vario 125 eSP 2022">
        </label>
        <label class="sf-modal-field">
          <span>Catatan Pengambilan / Pemasangan</span>
          <input name="notes" maxlength="300" value="${escapeHtml(initNotes)}" placeholder="Contoh: Ambil besok sore di bengkel">
        </label>
        <p class="sf-modal-error" role="alert"></p>
        <div class="sf-member-actions" style="justify-content:flex-end">
          <button type="submit" class="sf-button sf-button-primary">${existingOrder ? 'Simpan Perubahan' : 'Kirim Pengajuan Pesanan'}</button>
        </div>
      </form>
    `;
    const form = memberDialogContent.querySelector('#sf-order-form');
    form.onsubmit = async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      try {
        const qty = Number(form.elements.quantity.value);
        const motorInfo = form.elements.motorInfo.value.trim();
        const notes = form.elements.notes.value.trim();
        const url = existingOrder ? '/api/orders/' + encodeURIComponent(existingOrder.id) : '/api/orders';
        const method = existingOrder ? 'PATCH' : 'POST';
        const payload = existingOrder
          ? { quantity: qty, motorInfo, notes }
          : { motorInfo, notes, items: [{ partId: targetPart.id, quantity: qty }] };
        const res = await fetch(url, {
          method,
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menyimpan pesanan.');
        memberDialog.close();
        if (dialog.open) dialog.close();
        await loadMemberSession();
        document.getElementById('member-area')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      } catch (failure) {
        form.querySelector('.sf-modal-error').textContent = failure.message;
        submit.disabled = false;
      }
    };
    if (dialog.open) dialog.close();
    if (!memberDialog.open) memberDialog.showModal();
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
    const isSaved = state.wishlists.some(w => String(w.partId) === String(part.id));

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
        <div class="sf-dialog-cta-row">
          <button type="button" class="sf-button sf-button-outline" id="dialog-save-wl">${isSaved ? 'Tersimpan di Wishlist' : 'Simpan ke Wishlist'}</button>
          ${part.stock > 0 ? '<button type="button" class="sf-button sf-button-primary" id="dialog-order-btn">Ajukan Pesanan</button>' : ''}
        </div>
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
    dialogContent.querySelector('#dialog-save-wl')?.addEventListener('click', async (event) => {
      if (!state.user) {
        dialog.close();
        openMemberAuthDialog('login');
        return;
      }
      const btn = event.currentTarget;
      btn.disabled = true;
      await fetch('/api/wishlists', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partId: part.id, note: 'Disimpan dari detail katalog' })
      });
      await loadMemberSession();
      btn.textContent = 'Tersimpan di Wishlist';
    });
    dialogContent.querySelector('#dialog-order-btn')?.addEventListener('click', () => {
      openOrderFormDialog(part);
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

    if (memberAuthBtn) {
      memberAuthBtn.addEventListener('click', () => {
        if (state.user) {
          document.getElementById('member-area')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        } else {
          openMemberAuthDialog('login');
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

    document.addEventListener('click', async (event) => {
      const authOpen = event.target.closest('[data-open-auth]');
      if (authOpen) {
        openMemberAuthDialog(authOpen.dataset.openAuth);
        return;
      }
      const orderPartBtn = event.target.closest('[data-order-part]');
      if (orderPartBtn) {
        const p = state.parts.find(x => String(x.id) === String(orderPartBtn.dataset.orderPart));
        if (p) openOrderFormDialog(p);
        return;
      }
      const editWlBtn = event.target.closest('[data-edit-wl]');
      if (editWlBtn) {
        openWishlistEditDialog(state.wishlists.find(w => w.id === editWlBtn.dataset.editWl));
        return;
      }
      const delWlBtn = event.target.closest('[data-del-wl]');
      if (delWlBtn) {
        delWlBtn.disabled = true;
        await fetch('/api/wishlists/' + encodeURIComponent(delWlBtn.dataset.delWl), { method: 'DELETE', credentials: 'same-origin' });
        await loadMemberSession();
        return;
      }
      const editOrdBtn = event.target.closest('[data-edit-ord]');
      if (editOrdBtn) {
        const ord = state.orders.find(o => o.id === editOrdBtn.dataset.editOrd);
        if (ord) openOrderFormDialog(null, ord);
        return;
      }
      const delOrdBtn = event.target.closest('[data-del-ord]');
      if (delOrdBtn) {
        delOrdBtn.disabled = true;
        await fetch('/api/orders/' + encodeURIComponent(delOrdBtn.dataset.delOrd), { method: 'DELETE', credentials: 'same-origin' });
        await loadMemberSession();
        return;
      }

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
    if (memberDialog) {
      memberDialog.querySelector('[data-close-member]')?.addEventListener('click', () => memberDialog.close());
      memberDialog.addEventListener('click', (event) => {
        if (event.target === memberDialog) memberDialog.close();
      });
    }

    // Elevasi halus pada header saat digulir & indikator seksi aktif (scroll-spy)
    const sfHeader = document.querySelector('.sf-header');
    if (sfHeader) {
      const onScroll = () => sfHeader.classList.toggle('is-scrolled', window.scrollY > 12);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    const navAnchors = [...(primaryNavLinks?.querySelectorAll('a[href^="#"]') || [])];
    const setActiveNav = (id) => {
      navAnchors.forEach((a) => {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    navAnchors.forEach((a) => {
      a.addEventListener('click', () => setActiveNav(a.getAttribute('href').slice(1)));
    });
    if ('IntersectionObserver' in window && navAnchors.length) {
      const sections = navAnchors
        .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
        .filter(Boolean);
      const observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveNav(visible.target.id);
      }, { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35] });
      sections.forEach((sec) => observer.observe(sec));
    }
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && primaryNavLinks?.classList.contains('is-open')) {
        primaryNavLinks.classList.remove('is-open');
        mobileNavToggle?.setAttribute('aria-expanded', 'false');
        mobileNavToggle?.focus();
      }
    });
  }

  async function loadCatalog() {
    renderSkeletons();
    try {
      const response = await fetch('/api/state', { cache: 'no-store', credentials: 'same-origin' });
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
      await loadMemberSession();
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
