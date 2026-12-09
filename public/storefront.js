(() => {
  'use strict';

  const PAGE_SIZE = 16;
  const CART_KEY = 'motora_cart_v1';

  function loadStoredCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(item => item && typeof item.partId === 'string' && Number.isInteger(item.quantity) && item.quantity > 0)
        .map(item => ({ partId: item.partId, quantity: item.quantity }));
    } catch {
      return [];
    }
  }

  const state = {
    parts: [],
    categories: [],
    images: [],
    category: '',
    query: '',
    sort: 'default',
    visibleCount: PAGE_SIZE,
    user: null,
    wishlists: [],
    orders: [],
    cart: loadStoredCart()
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
  const sortSelect = document.getElementById('sort-select');
  const motorSelect = document.getElementById('motor-select');
  const compatibilityForm = document.getElementById('compatibility-form');
  const compatibilityMessage = document.getElementById('compatibility-message');
  const dialog = document.getElementById('part-dialog');
  const dialogContent = document.getElementById('dialog-content');
  const memberDialog = document.getElementById('member-dialog');
  const memberDialogContent = document.getElementById('member-dialog-content');
  const memberAuthBtn = document.getElementById('member-auth-btn');
  const headerCartBtn = document.getElementById('header-cart-btn');
  const headerCartCount = document.getElementById('header-cart-count');
  const cartDrawer = document.getElementById('cart-drawer');
  const drawerCartCount = document.getElementById('drawer-cart-count');
  const cartDrawerBody = document.getElementById('cart-drawer-body');
  const cartDrawerFoot = document.getElementById('cart-drawer-foot');
  const statsRow = document.getElementById('stats-row');
  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  const primaryNavLinks = document.getElementById('primary-nav-links');
  const toastEl = document.getElementById('sf-toast');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let toastTimer;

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

  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastTimer = setTimeout(() => { toastEl.textContent = ''; }, 3600);
  }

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
  const stockLabel = { available: 'Stok tersedia', low: 'Stok menipis', empty: 'Stok habis' };

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch {}
  }

  function cartQuantityFor(partId) {
    return state.cart.find(item => String(item.partId) === String(partId))?.quantity || 0;
  }

  function resolvedCart(map = imagesByPart()) {
    const items = [];
    for (const line of state.cart) {
      const part = activeParts().find(p => String(p.id) === String(line.partId));
      if (!part || part.stock <= 0) continue;
      const qty = Math.min(Math.max(1, line.quantity), part.stock);
      items.push({
        part,
        quantity: qty,
        lineTotal: part.price * qty,
        imageUrl: primaryImage(part, map)
      });
    }
    return {
      items,
      subtotal: items.reduce((s, x) => s + x.lineTotal, 0),
      totalUnits: items.reduce((s, x) => s + x.quantity, 0)
    };
  }

  function addToCart(partId, delta = 1) {
    const part = activeParts().find(p => String(p.id) === String(partId));
    if (!part) return false;
    if (part.stock <= 0) {
      showToast(`Stok ${part.name} sedang habis.`);
      return false;
    }
    const existing = state.cart.find(item => String(item.partId) === String(partId));
    if (existing) {
      const next = existing.quantity + delta;
      if (next <= 0) {
        state.cart = state.cart.filter(item => String(item.partId) !== String(partId));
        showToast(`${part.name} dihapus dari keranjang.`);
      } else if (next > part.stock) {
        existing.quantity = part.stock;
        showToast(`Maksimum stok tersedia untuk ${part.name} adalah ${part.stock} unit.`);
      } else {
        existing.quantity = next;
        showToast(delta > 0 ? `${part.name} ditambah (${next} unit di keranjang).` : `Jumlah ${part.name} diperbarui (${next} unit).`);
      }
    } else if (delta > 0) {
      const qty = Math.min(delta, part.stock);
      state.cart.push({ partId: String(part.id), quantity: qty });
      showToast(`${part.name} masuk ke keranjang.`);
    }
    saveCart();
    syncCartViews();
    return true;
  }

  function removeFromCart(partId) {
    state.cart = state.cart.filter(item => String(item.partId) !== String(partId));
    saveCart();
    syncCartViews();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    syncCartViews();
  }

  function syncCartViews() {
    const { items, totalUnits } = resolvedCart();
    if (state.parts.length && items.length !== state.cart.length) {
      state.cart = items.map(i => ({ partId: String(i.part.id), quantity: i.quantity }));
      saveCart();
    }
    if (headerCartCount) headerCartCount.textContent = String(totalUnits);
    if (drawerCartCount) drawerCartCount.textContent = String(totalUnits);
    if (cartDrawer?.open) renderCartDrawer();
    if (state.parts.length) renderProducts(imagesByPart());
  }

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

  function filteredParts() {
    const term = normalized(state.query.trim());
    const list = activeParts().filter((part) => {
      if (state.category && part.category !== state.category) return false;
      if (!term) return true;
      return [part.name, part.code, part.brand, part.category, part.compatibility]
        .some((field) => normalized(field).includes(term));
    });
    if (state.sort === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (state.sort === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (state.sort === 'stock-desc') return [...list].sort((a, b) => b.stock - a.stock);
    if (state.sort === 'name-asc') return [...list].sort((a, b) => String(a.name).localeCompare(String(b.name), 'id'));
    return list;
  }

  function categoryVisual(category, map) {
    if (category.image) return safeImageUrl(category.image, category.name);
    const match = activeParts().find((part) => part.category === category.name);
    return match ? primaryImage(match, map) : safeImageUrl('', category.name);
  }

  function renderSkeletons() {
    productGrid.innerHTML = Array.from({ length: 8 }, () => '<div class="sf-skeleton" aria-hidden="true"></div>').join('');
    categoryGrid.innerHTML = Array.from({ length: 5 }, () => '<div class="sf-skeleton sf-skeleton-cat" aria-hidden="true"></div>').join('');
  }

  function renderStats() {
    const active = activeParts();
    const categoryCount = categories().length;
    const motors = new Set(active.map((part) => part.compatibility).filter(Boolean));
    const stats = [
      { key: 'PRODUK READY', value: active.filter(p => p.stock > 0).length, label: 'SKU siap kirim' },
      { key: 'KATEGORI', value: categoryCount, label: 'Kelompok sistem' },
      { key: 'TIPE MOTOR', value: motors.size, label: 'Kompatibilitas' }
    ];
    statsRow.innerHTML = stats.map((item) => `
      <div class="sf-stat">
        <span class="sf-stat-key">${item.key}</span>
        <strong>${item.value}</strong>
        <span>${item.label}</span>
      </div>`).join('');
  }

  function renderHeroShortcuts() {
    if (!heroCategoryChips) return;
    const all = categories();
    const preview = all.slice(0, 5);
    const remaining = all.length - preview.length;
    const totalCount = activeParts().length;
    heroCategoryChips.innerHTML =
      `<button type="button" class="sf-chip" data-category="">Semua (${totalCount})</button>` +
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
      categoryGrid.innerHTML = '<p class="sf-empty">Belum ada kategori sparepart di database.</p>';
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
          <span class="sf-category-description">${escapeHtml(category.description || count + ' sparepart tercatat')}</span>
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
      <p class="sf-pagination-status">Menampilkan ${shownCount} dari ${totalCount} produk (${remaining} lainnya tersedia)</p>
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
    const suffix = state.category ? ` DI ${state.category.toUpperCase()}` : '';

    if (!parts.length) {
      catalogNote.textContent = '0 PRODUK COCOK DENGAN FILTER';
      renderPagination(0, 0);
      const hasFilter = Boolean(state.category || state.query.trim());
      productGrid.innerHTML = hasFilter
        ? '<p class="sf-empty">Tidak ada produk yang cocok dengan kata kunci atau kategori ini. <button type="button" class="reset-filter">Tampilkan semua produk</button></p>'
        : '<p class="sf-empty">Katalog belum memiliki produk aktif.</p>';
      return;
    }

    catalogNote.textContent = visibleParts.length < parts.length
      ? `MENAMPILKAN ${visibleParts.length} DARI ${parts.length} PRODUK${suffix}`
      : `MENAMPILKAN ${parts.length} PRODUK${suffix}`;

    const savedSet = new Set(state.wishlists.map(w => String(w.partId)));

    productGrid.innerHTML = visibleParts.map((part) => {
      const list = map.get(part.id) || [];
      const status = stockStatus(part);
      const photoCount = list.length;
      const code = escapeHtml(part.code || 'SKU');
      const isSaved = savedSet.has(String(part.id));
      const inCartQty = cartQuantityFor(part.id);

      const cartCtrl = part.stock <= 0
        ? `<button type="button" class="sf-cart-add-btn" disabled>Stok Habis</button>`
        : (inCartQty > 0
          ? `<div class="sf-card-stepper">
               <button type="button" data-cart-dec="${escapeHtml(part.id)}" aria-label="Kurangi ${escapeHtml(part.name)}">-</button>
               <span>${inCartQty} di keranjang</span>
               <button type="button" data-cart-inc="${escapeHtml(part.id)}" aria-label="Tambah ${escapeHtml(part.name)}">+</button>
             </div>`
          : `<button type="button" class="sf-cart-add-btn" data-cart-add="${escapeHtml(part.id)}">+ Keranjang</button>`);

      return `<article class="sf-product-card">
        <div class="sf-card-head">
          <span class="sf-code">${code}</span>
          <button type="button" class="sf-card-wl-btn${isSaved ? ' is-saved' : ''}" data-quick-wl="${escapeHtml(part.id)}" aria-pressed="${isSaved}" aria-label="${isSaved ? 'Sudah di wishlist' : 'Simpan ke wishlist'}">${isSaved ? 'Tersimpan' : '+ Wishlist'}</button>
        </div>
        <button type="button" class="sf-card-open" data-part-id="${escapeHtml(part.id)}" aria-label="Lihat detail ${escapeHtml(part.name)}">
          <span class="sf-card-media">
            <img src="${escapeHtml(primaryImage(part, map))}" alt="${escapeHtml(part.name)}" ${imgAttrs(true)}>
            ${photoCount > 1 ? `<span class="sf-card-count">${photoCount} foto</span>` : ''}
          </span>
        </button>
        <div class="sf-card-copy">
          <button type="button" class="sf-card-title-btn" data-part-id="${escapeHtml(part.id)}">${escapeHtml(part.name)}</button>
          <div class="sf-card-specs">
            <div class="sf-spec-line">
              <span class="sf-spec-key">KATEGORI</span>
              <span class="sf-spec-val">${escapeHtml(part.category || 'Sparepart')}</span>
            </div>
            <div class="sf-spec-line">
              <span class="sf-spec-key">MEREK</span>
              <span class="sf-spec-val">${escapeHtml(part.brand || 'Standar OEM')}</span>
            </div>
            <div class="sf-spec-line">
              <span class="sf-spec-key">APLIKASI</span>
              <span class="sf-spec-val">${escapeHtml(part.compatibility || 'Umum')}</span>
            </div>
            <div class="sf-spec-line">
              <span class="sf-spec-key">STOK</span>
              <span class="sf-stock ${status}">${stockLabel[status]}${part.stock ? ' (' + part.stock + ')' : ''}</span>
            </div>
          </div>
          <div class="sf-card-bottom">
            <span class="sf-card-price">${formatPrice(part.price)}</span>
          </div>
          <div class="sf-card-actions">
            ${cartCtrl}
            <button type="button" class="sf-card-detail-btn" data-part-id="${escapeHtml(part.id)}">Detail</button>
          </div>
        </div>
      </article>`;
    }).join('');
    renderPagination(visibleParts.length, parts.length);
  }

  function populateMotorSelect() {
    const entries = [...new Set(activeParts().map((part) => part.compatibility).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
    motorSelect.innerHTML = '<option value="">Pilih tipe motor</option>' + entries.map((entry) => `<option value="${escapeHtml(entry)}">${escapeHtml(entry)}</option>`).join('');
  }

  function renderCartDrawer() {
    if (!cartDrawerBody || !cartDrawerFoot) return;
    const { items, subtotal, totalUnits } = resolvedCart();
    if (drawerCartCount) drawerCartCount.textContent = String(totalUnits);

    if (!items.length) {
      cartDrawerBody.innerHTML = `
        <div style="padding:40px 24px;text-align:center;display:grid;gap:12px;justify-items:center">
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#868178" stroke-width="1.5" aria-hidden="true">
            <path d="M3 4h2.4l1.8 10.5h11.2l2-7.5H6.8M9 19a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 0 0 9 19zm8.5 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>
          </svg>
          <strong>Keranjang belanja Anda masih kosong.</strong>
          <p style="margin:0;color:var(--sf-muted);font-size:13.5px">Tambahkan sparepart dari etalase atau buka menu pembayaran untuk melihat riwayat transaksi.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
            <button type="button" class="sf-button sf-button-primary" data-close-cart-browse>Lihat Etalase</button>
            <a class="sf-button sf-button-outline" href="/pembayaran?tab=orders">Menu Pembayaran</a>
          </div>
        </div>
      `;
      cartDrawerFoot.innerHTML = '';
      cartDrawerBody.querySelector('[data-close-cart-browse]')?.addEventListener('click', () => {
        cartDrawer.close();
        scrollToCatalog();
      });
      return;
    }

    cartDrawerBody.innerHTML = items.map(({ part, quantity, lineTotal, imageUrl }) => `
      <div class="sf-cart-row">
        <img class="sf-cart-thumb" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(part.name)}">
        <div class="sf-cart-info">
          <span class="sf-cart-sub">${escapeHtml(part.code)} · Stok ${part.stock}</span>
          <strong>${escapeHtml(part.name)}</strong>
          <span>${formatPrice(part.price)} / unit</span>
        </div>
        <div class="sf-cart-ctrl">
          <div class="sf-qty-stepper">
            <button type="button" class="sf-qty-btn" data-cart-dec="${escapeHtml(part.id)}" aria-label="Kurangi jumlah ${escapeHtml(part.name)}">-</button>
            <span class="sf-qty-val">${quantity}</span>
            <button type="button" class="sf-qty-btn" data-cart-inc="${escapeHtml(part.id)}" aria-label="Tambah jumlah ${escapeHtml(part.name)}">+</button>
          </div>
          <strong>${formatPrice(lineTotal)}</strong>
          <button type="button" class="sf-mini-btn sf-danger" style="min-height:32px;padding:0 8px" data-cart-del="${escapeHtml(part.id)}">Hapus</button>
        </div>
      </div>
    `).join('');

    cartDrawerFoot.innerHTML = `
      <div class="sf-summary-box">
        <div class="sf-summary-line"><span>Total Item</span><span>${totalUnits} unit (${items.length} jenis)</span></div>
        <div class="sf-summary-line sf-summary-total"><span>Subtotal Produk</span><strong>${formatPrice(subtotal)}</strong></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="sf-button sf-button-outline" id="drawer-clear-cart">Kosongkan</button>
        <a class="sf-button sf-button-primary" href="/pembayaran?tab=cart" style="flex:1">Lanjut Checkout &amp; Bayar</a>
      </div>
    `;
    cartDrawerFoot.querySelector('#drawer-clear-cart').onclick = () => clearCart();
  }

  function openCartDrawer() {
    renderCartDrawer();
    if (cartDrawer && !cartDrawer.open) cartDrawer.showModal();
  }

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
    if (memberAuthBtn) {
      const unpaidCount = state.orders.filter(o => ['pending', 'approved'].includes(o.status) && o.paymentStatus !== 'paid').length;
      if (state.user) {
        memberAuthBtn.textContent = unpaidCount > 0 ? `${state.user.username} (${unpaidCount} tagihan)` : state.user.username;
        memberAuthBtn.classList.add('is-logged');
      } else {
        memberAuthBtn.textContent = 'Masuk Member';
        memberAuthBtn.classList.remove('is-logged');
      }
    }
    if (state.parts.length) renderProducts(imagesByPart());
  }

  function openMemberAuthDialog(mode = 'login') {
    const isLogin = mode === 'login';
    memberDialogContent.innerHTML = `
      <form class="sf-modal-form" id="sf-auth-form">
        <h2 id="member-dialog-title">${isLogin ? 'Masuk Akun Pelanggan / Member' : 'Daftar Akun Member Baru'}</h2>
        ${isLogin ? `
          <label class="sf-modal-field">
            <span>Username atau Email</span>
            <input name="identifier" required autocomplete="username" placeholder="Masukkan username atau email">
          </label>
          <label class="sf-modal-field">
            <span>Kata Sandi</span>
            <input name="password" type="password" required autocomplete="current-password" placeholder="Masukkan kata sandi">
          </label>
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
        showToast('Berhasil masuk sebagai ' + (data.user?.fullName || 'Member') + '.');
      } catch (failure) {
        err.textContent = failure.message;
        submit.disabled = false;
      }
    };
    if (!memberDialog.open) memberDialog.showModal();
  }

  function openPart(partId) {
    const part = activeParts().find((item) => String(item.id) === String(partId));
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
        <p class="sf-dialog-stock sf-stock ${status}">${stockLabel[status]}${part.stock ? ' &middot; ' + part.stock + ' unit siap kirim' : ''}</p>
        <dl class="sf-dialog-details">
          <div><dt>KODE SPAREPART</dt><dd class="sf-mono">${code}</dd></div>
          <div><dt>MEREK</dt><dd>${escapeHtml(part.brand || dash)}</dd></div>
          <div><dt>KECOCOKAN MOTOR</dt><dd>${escapeHtml(part.compatibility || dash)}</dd></div>
        </dl>
        ${part.stock > 0 ? `
          <div style="display:flex;align-items:center;gap:10px;margin-top:16px">
            <label for="dialog-qty" style="font:var(--sf-t-mono);font-size:11px;color:var(--sf-muted)">JUMLAH BELI:</label>
            <input id="dialog-qty" type="number" min="1" max="${part.stock}" value="1" style="width:84px;min-height:44px;padding:0 10px;border:1px solid var(--sf-ink);border-radius:var(--sf-r-sm);font:700 14px/1 var(--sf-mono)">
          </div>
        ` : ''}
        <div class="sf-dialog-cta-row">
          ${part.stock > 0 ? '<button type="button" class="sf-button sf-button-primary" id="dialog-add-cart">+ Keranjang</button>' : ''}
          ${part.stock > 0 ? '<button type="button" class="sf-button sf-button-outline" id="dialog-buy-now">Beli &amp; Bayar Sekarang</button>' : ''}
          <button type="button" class="sf-button sf-button-outline" id="dialog-save-wl">${isSaved ? 'Tersimpan di Wishlist' : '+ Wishlist'}</button>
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

    dialogContent.querySelector('#dialog-add-cart')?.addEventListener('click', () => {
      const qty = Math.max(1, Number(dialogContent.querySelector('#dialog-qty')?.value || 1));
      if (addToCart(part.id, qty)) {
        dialog.close();
        openCartDrawer();
      }
    });

    dialogContent.querySelector('#dialog-buy-now')?.addEventListener('click', () => {
      const qty = Math.max(1, Number(dialogContent.querySelector('#dialog-qty')?.value || 1));
      if (addToCart(part.id, qty)) {
        window.location.href = '/pembayaran?tab=cart';
      }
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
        body: JSON.stringify({ partId: part.id, note: 'Disimpan dari detail produk' })
      });
      await loadMemberSession();
      btn.textContent = 'Tersimpan di Wishlist';
      showToast(`${part.name} disimpan ke Wishlist.`);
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
    state.sort = 'default';
    state.visibleCount = PAGE_SIZE;
    searchInput.value = '';
    if (sortSelect) sortSelect.value = 'default';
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

    if (headerCartBtn) headerCartBtn.addEventListener('click', () => openCartDrawer());
    if (cartDrawer) {
      cartDrawer.querySelector('[data-close-cart]')?.addEventListener('click', () => cartDrawer.close());
      cartDrawer.addEventListener('click', (event) => { if (event.target === cartDrawer) cartDrawer.close(); });
    }

    document.getElementById('hero-add-featured')?.addEventListener('click', () => {
      const featured = activeParts().find(p => p.code === 'MP-004' || p.id === 'mp-004') || activeParts()[0];
      if (featured && addToCart(featured.id, 1)) openCartDrawer();
    });

    if (memberAuthBtn) {
      memberAuthBtn.addEventListener('click', () => {
        if (state.user) window.location.href = '/pembayaran?tab=orders';
        else openMemberAuthDialog('login');
      });
    }

    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      state.visibleCount = PAGE_SIZE;
      if (heroSearchInput) heroSearchInput.value = searchInput.value;
      renderProducts(imagesByPart());
    });

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        state.sort = sortSelect.value;
        renderProducts(imagesByPart());
      });
    }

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
      heroSearchBtn.addEventListener('click', () => applyQuery(heroSearchInput ? heroSearchInput.value : '', true));
    }

    document.addEventListener('click', async (event) => {
      const addBtn = event.target.closest('[data-cart-add], [data-cart-inc]');
      if (addBtn) { addToCart(addBtn.dataset.cartAdd || addBtn.dataset.cartInc, 1); return; }
      const decBtn = event.target.closest('[data-cart-dec]');
      if (decBtn) { addToCart(decBtn.dataset.cartDec, -1); return; }
      const delCartBtn = event.target.closest('[data-cart-del]');
      if (delCartBtn) { removeFromCart(delCartBtn.dataset.cartDel); return; }

      const wlQuickBtn = event.target.closest('[data-quick-wl]');
      if (wlQuickBtn) {
        const pid = wlQuickBtn.dataset.quickWl;
        if (!state.user) { openMemberAuthDialog('login'); return; }
        const existing = state.wishlists.find(w => String(w.partId) === String(pid));
        wlQuickBtn.disabled = true;
        if (existing) {
          await fetch('/api/wishlists/' + encodeURIComponent(existing.id), { method: 'DELETE', credentials: 'same-origin' });
          showToast('Dihapus dari Wishlist.');
        } else {
          await fetch('/api/wishlists', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ partId: pid, note: 'Disimpan dari etalase' })
          });
          showToast('Disimpan ke Wishlist.');
        }
        await loadMemberSession();
        return;
      }

      if (event.target.closest('.sf-load-more')) { state.visibleCount += PAGE_SIZE; renderProducts(imagesByPart()); return; }
      if (event.target.closest('.sf-show-all')) { state.visibleCount = activeParts().length; renderProducts(imagesByPart()); return; }
      const resetButton = event.target.closest('.reset-filter');
      if (resetButton) { resetFilters(); searchInput.focus(); return; }
      const categoryButton = event.target.closest('[data-category]');
      if (categoryButton) { setCategory(categoryButton.dataset.category); return; }
      const partButton = event.target.closest('[data-part-id]');
      if (partButton) openPart(partButton.dataset.partId);
    });

    compatibilityForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const selected = motorSelect.value;
      if (!selected) {
        compatibilityMessage.textContent = 'Pilih salah satu tipe motor pada daftar sebelum menampilkan produk.';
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
      compatibilityMessage.textContent = `${amount} produk yang cocok dengan "${selected}" ditampilkan di etalase.`;
      scrollToCatalog();
    });

    dialog.querySelector('.sf-dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    if (memberDialog) {
      memberDialog.querySelector('[data-close-member]')?.addEventListener('click', () => memberDialog.close());
      memberDialog.addEventListener('click', (event) => { if (event.target === memberDialog) memberDialog.close(); });
    }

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
        closeMobileNav();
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
      const featured = activeParts().find(p => p.code === 'MP-004' || p.id === 'mp-004');
      const featuredPriceEl = document.getElementById('featured-price');
      if (featured && featuredPriceEl) featuredPriceEl.textContent = formatPrice(featured.price);

      const map = imagesByPart();
      renderStats();
      renderHeroShortcuts();
      renderCategories(map);
      renderCategoryFilters();
      populateMotorSelect();
      syncCartViews();
      await loadMemberSession();
    } catch {
      categoryGrid.setAttribute('aria-busy', 'false');
      productGrid.setAttribute('aria-busy', 'false');
      renderPagination(0, 0);
      const message = '<p class="sf-error">Gagal memuat data produk dari server. <button type="button" class="reload-catalog">Muat ulang</button></p>';
      categoryGrid.innerHTML = message;
      productGrid.innerHTML = message;
      catalogNote.textContent = 'DATA PRODUK GAGAL DIMUAT';
      document.querySelectorAll('.reload-catalog').forEach((button) => {
        button.addEventListener('click', () => loadCatalog());
      });
    }
  }

  bindEvents();
  loadCatalog();
})();
