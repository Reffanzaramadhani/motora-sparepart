(() => {
  'use strict';

  const CART_KEY = 'motora_cart_v1';
  const COURIER_FEE = 15000;
  const WA_NUMBER = '085780165134';
  const WA_LINK = 'https://wa.me/6285780165134';

  const PAYMENT_METHODS = {
    qris: {
      label: 'QRIS Panjep Store (Semua E-Wallet & M-Banking)',
      short: 'QRIS',
      account: 'NMID: ID1026553416755',
      holder: 'PANJEP STORE, DIGITAL & K',
      note: 'Scan gambar QRIS di bawah lewat GoPay, ShopeePay, BCA, Mandiri, BNI, BRI, OVO, atau DANA lalu masukkan nomor transaksi.'
    },
    transfer_bca: {
      label: 'Transfer Rekening Bank (000451015123)',
      short: 'Transfer Bank',
      account: '000451015123',
      holder: 'Reffanza Ramadhani',
      note: 'Transfer sesuai total tagihan ke rekening 000451015123 a.n. Reffanza Ramadhani, lalu isi nama pengirim atau kode referensi.'
    },
    ewallet_dana: {
      label: 'GoPay / ShopeePay (085780165134)',
      short: 'GoPay / ShopeePay',
      account: '085780165134',
      holder: 'Reffanza Ramadhani',
      note: 'Kirim via GoPay atau ShopeePay ke 085780165134 a.n. Reffanza Ramadhani, lalu tulis nomor referensi transaksi.'
    },
    cod_bengkel: {
      label: 'Bayar di Bengkel / COD Kurir',
      short: 'Bayar di Bengkel',
      account: 'Kasir Bengkel Motora Parts',
      holder: 'WA Bengkel: 085780165134',
      note: 'Bayar tunai atau QRIS langsung di loket kasir saat mengambil suku cadang atau saat kurir mengantar.'
    }
  };

  const PAYMENT_STATUS_LABEL = {
    unpaid: 'Belum Dibayar',
    waiting_verification: 'Menunggu Verifikasi',
    paid: 'Lunas / Terverifikasi',
    failed: 'Pembayaran Ditolak',
    refunded: 'Dana Dikembalikan'
  };

  const ORDER_STATUS_LABEL = {
    pending: 'Menunggu Persetujuan',
    approved: 'Disetujui Bengkel',
    completed: 'Selesai',
    rejected: 'Ditolak',
    cancelled: 'Dibatalkan'
  };

  const DELIVERY_LABEL = {
    pickup: 'Ambil di Bengkel (Rp0)',
    courier: 'Antar Kurir Lokal (Rp15.000)'
  };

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

  const queryParams = new URLSearchParams(window.location.search);
  const initialTabParam = queryParams.get('tab');

  const state = {
    parts: [],
    images: [],
    user: null,
    wishlists: [],
    orders: [],
    cart: loadStoredCart(),
    memberTab: ['cart', 'orders', 'wishlist'].includes(initialTabParam) ? initialTabParam : (loadStoredCart().length ? 'cart' : 'orders'),
    checkoutDraft: {
      deliveryMethod: 'pickup',
      paymentMethod: 'qris',
      payNow: false
    }
  };

  const memberPanelBody = document.getElementById('member-panel-body');
  const memberHeaderActions = document.getElementById('member-header-actions');
  const payAuthBtn = document.getElementById('pay-auth-btn');
  const payCartCount = document.getElementById('pay-cart-count');
  const memberDialog = document.getElementById('member-dialog');
  const memberDialogContent = document.getElementById('member-dialog-content');
  const invoiceDialog = document.getElementById('invoice-dialog');
  const invoiceDialogContent = document.getElementById('invoice-dialog-content');
  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  const primaryNavLinks = document.getElementById('primary-nav-links');
  const toastEl = document.getElementById('sf-toast');
  let toastTimer;

  const PLACEHOLDER = '/media/filter-udara.webp';
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const formatPrice = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`;
  const activeParts = () => state.parts.filter((part) => part.active !== 0 && part.active !== false);

  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastTimer = setTimeout(() => { toastEl.textContent = ''; }, 3600);
  }

  function safeImageUrl(url) {
    if (!url || String(url).startsWith('/api/media/')) return PLACEHOLDER;
    return url;
  }

  function primaryImage(part) {
    const img = state.images.find(i => String(i.partId) === String(part.id) && Number(i.isPrimary)) ||
      state.images.find(i => String(i.partId) === String(part.id));
    return safeImageUrl(img?.url || part.image || '');
  }

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(state.cart)); } catch {}
  }

  function resolvedCart() {
    const items = [];
    for (const line of state.cart) {
      const part = activeParts().find(p => String(p.id) === String(line.partId));
      if (!part || part.stock <= 0) continue;
      const qty = Math.min(Math.max(1, line.quantity), part.stock);
      items.push({
        part,
        quantity: qty,
        lineTotal: part.price * qty,
        imageUrl: primaryImage(part)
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
    if (!part) return;
    if (part.stock <= 0) { showToast(`Stok ${part.name} habis.`); return; }
    const existing = state.cart.find(item => String(item.partId) === String(partId));
    if (existing) {
      const next = existing.quantity + delta;
      if (next <= 0) {
        state.cart = state.cart.filter(item => String(item.partId) !== String(partId));
      } else {
        existing.quantity = Math.min(next, part.stock);
      }
    } else if (delta > 0) {
      state.cart.push({ partId: String(part.id), quantity: Math.min(delta, part.stock) });
      showToast(`${part.name} masuk ke keranjang.`);
    }
    saveCart();
    renderAll();
  }

  function removeFromCart(partId) {
    state.cart = state.cart.filter(item => String(item.partId) !== String(partId));
    saveCart();
    renderAll();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    renderAll();
  }

  function paymentInstructionMarkup(methodKey, totalAmount, orderCode = '') {
    const m = PAYMENT_METHODS[methodKey] || PAYMENT_METHODS.qris;
    const refTag = orderCode ? ` (${escapeHtml(orderCode)})` : '';
    const qrisBlock = methodKey === 'qris'
      ? `<div class="sf-qris-box">
           <img class="sf-qris-img" src="/media/qris-motora.webp" alt="QRIS GoPay Merchant PANJEP STORE NMID ID1026553416755" width="760" height="1080">
           <div style="display:grid;gap:6px;flex:1;min-width:180px">
             <strong>PANJEP STORE, DIGITAL &amp; K</strong>
             <span style="font:var(--sf-t-mono);font-size:11px;color:var(--sf-muted)">NMID: ID1026553416755 · A01</span>
             <span>Nominal Tagihan${refTag}: <strong style="font-size:16px;color:var(--sf-accent-ink)">${formatPrice(totalAmount)}</strong></span>
             <span style="color:var(--sf-muted);font-size:12.5px">Scan lewat GoPay, ShopeePay, BCA, Mandiri, BNI, BRI, OVO, atau DANA.</span>
           </div>
         </div>`
      : '';
    return `
      <div class="sf-pay-instr">
        <strong>Instruksi ${escapeHtml(m.label)}</strong>
        ${methodKey !== 'qris' && m.account ? `
          <div class="sf-pay-account-row">
            <div><code>${escapeHtml(m.account)}</code> · <span style="font-size:12.5px;color:var(--sf-muted)">a.n. ${escapeHtml(m.holder)}</span></div>
            ${methodKey !== 'cod_bengkel' ? `<button type="button" class="sf-mini-btn" data-copy-text="${escapeHtml(m.account)}">Salin</button>` : ''}
          </div>
        ` : ''}
        ${qrisBlock}
        <span style="color:var(--sf-muted);font-size:12.5px">${escapeHtml(m.note)}</span>
      </div>
    `;
  }

  function updateTabCounts() {
    const { totalUnits } = resolvedCart();
    const map = { cart: totalUnits, orders: state.orders.length, wishlist: state.wishlists.length };
    document.querySelectorAll('[data-member-tab]').forEach(btn => {
      const key = btn.dataset.memberTab;
      const active = key === state.memberTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    for (const [k, count] of Object.entries(map)) {
      const el = document.getElementById('tab-count-' + k);
      if (el) el.textContent = String(count);
    }
    if (payCartCount) payCartCount.textContent = String(totalUnits);
  }

  function renderCartTab() {
    const { items, subtotal, totalUnits } = resolvedCart();
    const delivery = state.checkoutDraft.deliveryMethod;
    const payMethod = state.checkoutDraft.paymentMethod;
    const shippingFee = delivery === 'courier' ? COURIER_FEE : 0;
    const grandTotal = subtotal + shippingFee;

    if (!items.length) {
      return `
        <div class="sf-member-guest">
          <div>
            <strong>Keranjang Belanja Anda Masih Kosong</strong>
            <p>Pilih suku cadang di halaman etalase terlebih dahulu, lalu lanjutkan ke sini untuk memilih QRIS / Rekening / GoPay &amp; ShopeePay dan mengunduh struk belanja.</p>
          </div>
          <div class="sf-member-actions">
            <a href="/#katalog" class="sf-button sf-button-primary">Belanja Sparepart Sekarang</a>
            ${state.orders.length ? '<button type="button" class="sf-button sf-button-outline" data-switch-tab="orders">Lihat Tagihan &amp; Struk (' + state.orders.length + ')</button>' : ''}
          </div>
        </div>
      `;
    }

    const itemsListMarkup = items.map(({ part, quantity, lineTotal, imageUrl }) => `
      <div class="sf-cart-row">
        <img class="sf-cart-thumb" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(part.name)}">
        <div class="sf-cart-info">
          <span class="sf-cart-sub">${escapeHtml(part.code)} · ${escapeHtml(part.category)} · Stok ${part.stock}</span>
          <strong>${escapeHtml(part.name)}</strong>
          <span>${formatPrice(part.price)} / unit</span>
        </div>
        <div class="sf-cart-ctrl">
          <div class="sf-qty-stepper">
            <button type="button" class="sf-qty-btn" data-cart-dec="${escapeHtml(part.id)}" aria-label="Kurangi ${escapeHtml(part.name)}">-</button>
            <span class="sf-qty-val">${quantity}</span>
            <button type="button" class="sf-qty-btn" data-cart-inc="${escapeHtml(part.id)}" aria-label="Tambah ${escapeHtml(part.name)}">+</button>
          </div>
          <strong>${formatPrice(lineTotal)}</strong>
          <button type="button" class="sf-mini-btn sf-danger" style="min-height:32px;padding:0 8px" data-cart-del="${escapeHtml(part.id)}">Hapus</button>
        </div>
      </div>
    `).join('');

    return `
      <div class="sf-checkout-grid">
        <div class="sf-member-box">
          <div class="sf-member-box-head">
            <span>ITEM DI KERANJANG (${totalUnits} UNIT)</span>
            <button type="button" class="sf-mini-btn" style="min-height:32px;padding:0 10px" id="checkout-clear-cart">Kosongkan</button>
          </div>
          ${itemsListMarkup}
        </div>

        <div class="sf-member-box">
          <div class="sf-member-box-head">
            <span>CHECKOUT &amp; PEMBAYARAN</span>
            <span>STRUK OTOMATIS</span>
          </div>
          <form class="sf-checkout-form" id="sf-checkout-form">
            <label class="sf-modal-field">
              <span>Nama Pemesan</span>
              <input name="customerName" required maxlength="100" value="${escapeHtml(state.user?.fullName || '')}" placeholder="Nama lengkap penerima">
            </label>
            <label class="sf-modal-field">
              <span>Tipe &amp; Tahun Motor</span>
              <input name="motorInfo" required maxlength="160" placeholder="Contoh: Honda Vario 125 eSP 2022">
            </label>

            <div class="sf-choice-group">
              <span class="sf-choice-label">Metode Pengambilan / Pengiriman</span>
              <label class="sf-radio-card">
                <input type="radio" name="deliveryMethod" value="pickup" ${delivery === 'pickup' ? 'checked' : ''}>
                <span class="sf-radio-copy">
                  <strong>Ambil Langsung di Bengkel (Rp0)</strong>
                  <span>Pesanan disiapkan di bengkel Motora Parts.</span>
                </span>
              </label>
              <label class="sf-radio-card">
                <input type="radio" name="deliveryMethod" value="courier" ${delivery === 'courier' ? 'checked' : ''}>
                <span class="sf-radio-copy">
                  <strong>Antar Kurir Lokal (Rp15.000)</strong>
                  <span>Pengiriman kurir area bengkel &amp; sekitarnya.</span>
                </span>
              </label>
            </div>

            ${delivery === 'courier' ? `
              <label class="sf-modal-field">
                <span>Alamat Lengkap Pengiriman</span>
                <input name="shippingAddress" required maxlength="240" placeholder="Jalan, nomor rumah, RT/RW, patokan terdekat">
              </label>
            ` : ''}

            <div class="sf-choice-group">
              <span class="sf-choice-label">Pilih Metode Pembayaran</span>
              ${Object.entries(PAYMENT_METHODS).map(([key, cfg]) => `
                <label class="sf-radio-card">
                  <input type="radio" name="paymentMethod" value="${key}" ${payMethod === key ? 'checked' : ''}>
                  <span class="sf-radio-copy">
                    <strong>${escapeHtml(cfg.label)}</strong>
                    <span>${escapeHtml(cfg.account)} · a.n. ${escapeHtml(cfg.holder)}</span>
                  </span>
                </label>
              `).join('')}
            </div>

            ${paymentInstructionMarkup(payMethod, grandTotal)}

            ${payMethod !== 'cod_bengkel' ? `
              <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600">
                <input type="checkbox" name="payNow" id="checkout-pay-now" ${state.checkoutDraft.payNow ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--sf-accent)">
                <span>Saya sudah bayar sekarang (langsung kirim konfirmasi)</span>
              </label>
              <label class="sf-modal-field" id="checkout-proof-wrap" ${state.checkoutDraft.payNow ? '' : 'hidden'}>
                <span>Nama Pengirim / No. Referensi Transfer</span>
                <input name="paymentProof" ${state.checkoutDraft.payNow ? 'required' : ''} maxlength="200" placeholder="Contoh: Reff / QRIS a.n. Budi 88412">
              </label>
            ` : ''}

            <label class="sf-modal-field">
              <span>Catatan Tambahan (Opsional)</span>
              <input name="notes" maxlength="300" placeholder="Contoh: Sekalian pasang di bengkel">
            </label>

            <div class="sf-summary-box">
              <div class="sf-summary-line"><span>Subtotal Produk (${totalUnits} unit)</span><span>${formatPrice(subtotal)}</span></div>
              <div class="sf-summary-line"><span>Biaya Pengiriman</span><span>${formatPrice(shippingFee)}</span></div>
              <div class="sf-summary-line sf-summary-total"><span>Total Pembayaran</span><strong>${formatPrice(grandTotal)}</strong></div>
            </div>

            <p class="sf-modal-error" role="alert"></p>
            <button type="submit" class="sf-button sf-button-primary" style="min-height:48px">
              ${state.user ? (state.checkoutDraft.payNow ? 'Buat Pesanan, Bayar & Buka Struk' : 'Buat Pesanan & Buka Menu Pembayaran') : 'Masuk Akun untuk Selesaikan Checkout'}
            </button>
          </form>
        </div>
      </div>
    `;
  }

  function renderOrdersTab() {
    if (!state.user) {
      return `
        <div class="sf-member-guest">
          <div>
            <strong>Masuk Akun untuk Melihat Tagihan, Membayar &amp; Menyimpan Struk</strong>
            <p>Masuk atau daftar akun pelanggan untuk melihat daftar invoice, scan QRIS / transfer rekening, dan menyimpan struk belanja Anda.</p>
          </div>
          <div class="sf-member-actions">
            <button type="button" class="sf-button sf-button-primary" data-open-auth="login">Masuk Akun Member</button>
            <button type="button" class="sf-button sf-button-outline" data-open-auth="register">Daftar Member Baru</button>
          </div>
        </div>
      `;
    }

    if (!state.orders.length) {
      return `
        <div class="sf-member-guest">
          <div>
            <strong>Belum Ada Pesanan atau Struk Belanja</strong>
            <p>Tambahkan sparepart ke keranjang lalu checkout untuk mendapatkan nomor invoice dan memproses pembayaran.</p>
          </div>
          <div class="sf-member-actions">
            <a href="/#katalog" class="sf-button sf-button-primary">Belanja Sparepart</a>
          </div>
        </div>
      `;
    }

    return `
      <div class="sf-member-box">
        <div class="sf-member-box-head">
          <span>TAGIHAN PEMBAYARAN, PESANAN &amp; STRUK (${state.orders.length})</span>
          <span>SIMPAN STRUK BELANJA</span>
        </div>
        <div class="sf-member-list">
          ${state.orders.map(ord => {
            const pMethod = PAYMENT_METHODS[ord.paymentMethod || 'transfer_bca'] || PAYMENT_METHODS.transfer_bca;
            const pStatus = ord.paymentStatus || 'unpaid';
            const canPay = ['pending', 'approved'].includes(ord.status) && (pStatus === 'unpaid' || pStatus === 'failed');
            const waText = encodeURIComponent(
              `Halo Motora Parts, saya ingin konfirmasi pesanan ${ord.orderCode} a.n. ${ord.customerName} total ${formatPrice(ord.total)} via ${pMethod.short}.`
            );
            return `
              <div class="sf-member-item">
                <div class="sf-member-item-top">
                  <div>
                    <code>${escapeHtml(ord.orderCode)}</code> · <strong>${escapeHtml(ord.motorInfo)}</strong>
                    ${ord.createdAt ? `<span style="color:var(--sf-muted);font-size:12px"> (${escapeHtml(String(ord.createdAt).slice(0, 10))})</span>` : ''}
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <span class="sf-order-badge ${escapeHtml(ord.status)}">${escapeHtml(ORDER_STATUS_LABEL[ord.status] || ord.status)}</span>
                    <span class="sf-order-badge ${escapeHtml(pStatus)}">${escapeHtml(PAYMENT_STATUS_LABEL[pStatus] || pStatus)}</span>
                  </div>
                </div>
                <div>
                  ${ord.items.map(i => `<code>${escapeHtml(i.code)}</code> ${escapeHtml(i.name)} (${i.quantity}x @ ${formatPrice(i.unitPrice)})`).join('<br>')}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:14px;color:var(--sf-muted);font-size:13px">
                  <span>Pengiriman: <strong>${escapeHtml(DELIVERY_LABEL[ord.deliveryMethod || 'pickup'] || 'Ambil di Bengkel')}</strong></span>
                  <span>Metode Bayar: <strong>${escapeHtml(pMethod.label)}</strong></span>
                  <span>Total Tagihan: <strong style="color:var(--sf-ink)">${formatPrice(ord.total)}</strong></span>
                </div>
                ${ord.shippingAddress ? `<div style="color:var(--sf-muted)">Alamat Kirim: ${escapeHtml(ord.shippingAddress)}</div>` : ''}
                ${ord.paymentProof ? `<div style="color:var(--sf-ok)">Bukti / Referensi: <strong>${escapeHtml(ord.paymentProof)}</strong>${ord.paidAt ? ' (' + escapeHtml(ord.paidAt) + ')' : ''}</div>` : ''}
                ${ord.reviewedBy ? `<div style="color:var(--sf-ok)">Peninjau Bengkel: <strong>${escapeHtml(ord.reviewedBy)}</strong>${ord.reviewNote ? ' · ' + escapeHtml(ord.reviewNote) : ''}</div>` : ''}
                <div class="sf-member-actions">
                  ${canPay ? `<button type="button" class="sf-button sf-button-primary" data-pay-ord="${escapeHtml(ord.id)}">Bayar Sekarang (${formatPrice(ord.total)})</button>` : ''}
                  <button type="button" class="sf-button sf-button-outline" data-invoice-ord="${escapeHtml(ord.id)}">Lihat / Simpan Struk</button>
                  <a class="sf-mini-btn" href="${WA_LINK}?text=${waText}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">WA ${WA_NUMBER}</a>
                  ${pStatus === 'waiting_verification' ? `<button type="button" class="sf-mini-btn" data-pay-ord="${escapeHtml(ord.id)}">Ubah Bukti Bayar</button>` : ''}
                  ${ord.status === 'pending' && pStatus !== 'paid' ? `<button type="button" class="sf-mini-btn" data-edit-ord="${escapeHtml(ord.id)}">Ubah</button>` : ''}
                  ${['pending', 'cancelled', 'rejected'].includes(ord.status) && pStatus !== 'paid' ? `<button type="button" class="sf-mini-btn sf-danger" data-del-ord="${escapeHtml(ord.id)}">Hapus</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderWishlistTab() {
    if (!state.user) {
      return `
        <div class="sf-member-guest">
          <div>
            <strong>Masuk sebagai Member untuk Melihat Wishlist Tersimpan</strong>
            <p>Simpan daftar sparepart yang ingin dibeli pada jadwal servis berikutnya.</p>
          </div>
          <div class="sf-member-actions">
            <button type="button" class="sf-button sf-button-primary" data-open-auth="login">Masuk Akun Member</button>
            <button type="button" class="sf-button sf-button-outline" data-open-auth="register">Daftar Member Baru</button>
          </div>
        </div>
      `;
    }
    if (!state.wishlists.length) {
      return '<p class="sf-empty">Wishlist Anda masih kosong. Klik tombol <strong>+ Wishlist</strong> di etalase produk untuk menyimpan item.</p>';
    }
    return `
      <div class="sf-member-box">
        <div class="sf-member-box-head">
          <span>WISHLIST SAYA (${state.wishlists.length})</span>
          <span>SIMPAN SERVIS</span>
        </div>
        <div class="sf-member-list">
          ${state.wishlists.map(w => `
            <div class="sf-member-item">
              <div class="sf-member-item-top">
                <div><code>${escapeHtml(w.partCode)}</code> <strong>${escapeHtml(w.partName)}</strong></div>
                <strong>${formatPrice(w.price)}</strong>
              </div>
              <div style="color:var(--sf-muted)">Catatan: ${escapeHtml(w.note || 'Belum ada catatan pribadi')}</div>
              <div class="sf-member-actions">
                <button type="button" class="sf-button sf-button-primary" style="min-height:44px;padding:0 14px" data-cart-add="${escapeHtml(w.partId)}">+ Masukkan Keranjang</button>
                <button type="button" class="sf-mini-btn" data-edit-wl="${escapeHtml(w.id)}">Ubah Catatan</button>
                <button type="button" class="sf-mini-btn sf-danger" data-del-wl="${escapeHtml(w.id)}">Hapus</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function downloadInvoicePng(order) {
    const pMethod = PAYMENT_METHODS[order.paymentMethod || 'transfer_bca'] || PAYMENT_METHODS.transfer_bca;
    const items = order.items || [];
    const shippingFee = Number(order.shippingFee || 0);
    const subtotal = Math.max(0, Number(order.total || 0) - shippingFee);

    const width = 840;
    const height = 560 + items.length * 46 + (order.shippingAddress ? 34 : 0) + (order.paymentProof ? 34 : 0);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#b13a00';
    ctx.fillRect(0, 0, width, 10);
    ctx.strokeStyle = '#15171a';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 28, width - 48, height - 56);

    let y = 70;
    ctx.fillStyle = '#15171a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('MOTORA PARTS', 50, y);
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#8f2f00';
    ctx.fillText('STRUK BELANJA / INVOICE RESMI', 50, y + 24);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#15171a';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(order.orderCode, width - 50, y);
    ctx.fillStyle = '#555a62';
    ctx.font = '13px monospace';
    ctx.fillText('Tanggal: ' + String(order.createdAt || '').slice(0, 10), width - 50, y + 22);
    ctx.fillText('WA Bengkel: ' + WA_NUMBER, width - 50, y + 42);
    ctx.textAlign = 'left';

    y += 58;
    ctx.strokeStyle = '#15171a';
    ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(width - 50, y); ctx.stroke();

    y += 28;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#15171a';
    ctx.fillText('Pemesan: ' + (order.customerName || '-'), 50, y);
    ctx.fillText('Status Bayar: ' + (PAYMENT_STATUS_LABEL[order.paymentStatus || 'unpaid'] || 'Belum Dibayar'), 440, y);
    y += 24;
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#2a2d33';
    ctx.fillText('Kendaraan: ' + (order.motorInfo || '-'), 50, y);
    ctx.fillText('Status Pesanan: ' + (ORDER_STATUS_LABEL[order.status] || order.status), 440, y);
    y += 24;
    ctx.fillText('Pengiriman: ' + (DELIVERY_LABEL[order.deliveryMethod || 'pickup'] || 'Ambil di Bengkel'), 50, y);
    ctx.fillText('Metode: ' + pMethod.short, 440, y);
    if (order.shippingAddress) {
      y += 24;
      ctx.fillText('Alamat: ' + String(order.shippingAddress).slice(0, 74), 50, y);
    }
    if (order.paymentProof) {
      y += 24;
      ctx.fillStyle = '#256332';
      ctx.fillText('Ref Bayar: ' + String(order.paymentProof).slice(0, 74), 50, y);
    }

    y += 26;
    ctx.fillStyle = '#eae5db';
    ctx.fillRect(50, y, width - 100, 34);
    ctx.fillStyle = '#15171a';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('KODE / SPAREPART', 62, y + 22);
    ctx.fillText('QTY', 500, y + 22);
    ctx.textAlign = 'right';
    ctx.fillText('SUBTOTAL', width - 62, y + 22);
    ctx.textAlign = 'left';

    y += 38;
    items.forEach((it) => {
      y += 26;
      ctx.fillStyle = '#15171a';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`${it.code} · ${String(it.name).slice(0, 36)}`, 62, y);
      ctx.font = '14px monospace';
      ctx.fillText(`${it.quantity} x ${formatPrice(it.unitPrice)}`, 460, y);
      ctx.textAlign = 'right';
      ctx.fillText(formatPrice(it.quantity * it.unitPrice), width - 62, y);
      ctx.textAlign = 'left';
      y += 14;
      ctx.strokeStyle = '#cfc9be';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(width - 50, y); ctx.stroke();
    });

    y += 34;
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#555a62';
    ctx.fillText('Subtotal Produk', 440, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#15171a';
    ctx.fillText(formatPrice(subtotal), width - 62, y);
    ctx.textAlign = 'left';

    y += 24;
    ctx.fillStyle = '#555a62';
    ctx.fillText('Biaya Pengiriman', 440, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#15171a';
    ctx.fillText(formatPrice(shippingFee), width - 62, y);
    ctx.textAlign = 'left';

    y += 32;
    ctx.fillStyle = '#15171a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('TOTAL TAGIHAN', 440, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#b13a00';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(formatPrice(order.total), width - 62, y);
    ctx.textAlign = 'left';

    y += 42;
    ctx.strokeStyle = '#868178';
    ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(width - 50, y); ctx.stroke();
    ctx.fillStyle = '#555a62';
    ctx.font = '13px sans-serif';
    ctx.fillText('Rekening Transfer: 000451015123 (a.n. Reffanza Ramadhani) · GoPay/ShopeePay/WA: 085780165134', 50, y + 26);
    ctx.fillText('Terima kasih telah berbelanja suku cadang resmi di Motora Parts.', 50, y + 48);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Struk-Motora-${order.orderCode}.png`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Struk ${order.orderCode} berhasil diunduh (.png).`);
    }, 'image/png');
  }

  function openInvoiceDialog(order) {
    if (!order || !invoiceDialog) return;
    const pMethod = PAYMENT_METHODS[order.paymentMethod || 'transfer_bca'] || PAYMENT_METHODS.transfer_bca;
    const pStatus = order.paymentStatus || 'unpaid';
    const shippingFee = Number(order.shippingFee || 0);
    const subtotal = Math.max(0, Number(order.total || 0) - shippingFee);

    invoiceDialogContent.innerHTML = `
      <div class="sf-invoice-wrap">
        <div class="sf-invoice-sheet" id="invoice-print-sheet">
          <div class="sf-invoice-top">
            <div>
              <h2 id="invoice-dialog-title">MOTORA PARTS</h2>
              <span style="font:var(--sf-t-mono);font-size:11px;color:var(--sf-accent-ink)">STRUK BELANJA &amp; INVOICE RESMI</span>
            </div>
            <div class="sf-invoice-meta">
              <strong>${escapeHtml(order.orderCode)}</strong>
              <span>Tanggal: ${escapeHtml(String(order.createdAt || '').slice(0, 10) || '-')}</span>
              <span>WA Toko: ${WA_NUMBER}</span>
            </div>
          </div>

          <div class="sf-invoice-info">
            <div><strong>Pelanggan:</strong><br>${escapeHtml(order.customerName)}</div>
            <div><strong>Kendaraan:</strong><br>${escapeHtml(order.motorInfo || '-')}</div>
            <div><strong>Status Pesanan:</strong><br>${escapeHtml(ORDER_STATUS_LABEL[order.status] || order.status)}</div>
            <div><strong>Status Pembayaran:</strong><br>${escapeHtml(PAYMENT_STATUS_LABEL[pStatus] || pStatus)}</div>
            <div><strong>Pengiriman:</strong><br>${escapeHtml(DELIVERY_LABEL[order.deliveryMethod || 'pickup'] || 'Ambil di Bengkel')}</div>
            <div><strong>Metode Pembayaran:</strong><br>${escapeHtml(pMethod.label)}</div>
            ${order.shippingAddress ? `<div style="grid-column:1/-1"><strong>Alamat Pengiriman:</strong> ${escapeHtml(order.shippingAddress)}</div>` : ''}
            ${order.paymentProof ? `<div style="grid-column:1/-1"><strong>Referensi / Bukti Bayar:</strong> ${escapeHtml(order.paymentProof)}</div>` : ''}
          </div>

          <table class="sf-invoice-table">
            <thead>
              <tr><th>Produk</th><th class="num">Qty</th><th class="num">Harga</th><th class="num">Subtotal</th></tr>
            </thead>
            <tbody>
              ${(order.items || []).map(i => `
                <tr>
                  <td><code>${escapeHtml(i.code)}</code> ${escapeHtml(i.name)}</td>
                  <td class="num">${i.quantity}</td>
                  <td class="num">${formatPrice(i.unitPrice)}</td>
                  <td class="num">${formatPrice(i.quantity * i.unitPrice)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="sf-summary-box">
            <div class="sf-summary-line"><span>Subtotal Produk</span><span>${formatPrice(subtotal)}</span></div>
            <div class="sf-summary-line"><span>Biaya Pengiriman</span><span>${formatPrice(shippingFee)}</span></div>
            <div class="sf-summary-line sf-summary-total"><span>Total Pembayaran</span><strong>${formatPrice(order.total)}</strong></div>
          </div>

          <div class="sf-invoice-foot">
            <span>Rekening Bank: 000451015123 (Reffanza Ramadhani) · GoPay/ShopeePay: ${WA_NUMBER}</span>
            <span>Simpan struk ini sebagai bukti pesanan &amp; garansi kecocokan Motora Parts.</span>
          </div>
        </div>

        <div class="sf-member-actions sf-invoice-no-print" style="justify-content:space-between">
          <button type="button" class="sf-button sf-button-outline" id="invoice-print-btn">Cetak / Simpan PDF</button>
          <button type="button" class="sf-button sf-button-primary" id="invoice-download-btn">Unduh Struk (.PNG)</button>
        </div>
      </div>
    `;
    invoiceDialogContent.querySelector('#invoice-print-btn').onclick = () => window.print();
    invoiceDialogContent.querySelector('#invoice-download-btn').onclick = () => downloadInvoicePng(order);
    if (!invoiceDialog.open) invoiceDialog.showModal();
  }

  function bindCheckoutFormEvents() {
    const form = memberPanelBody.querySelector('#sf-checkout-form');
    memberPanelBody.querySelector('#checkout-clear-cart')?.addEventListener('click', () => clearCart());
    if (!form) return;

    form.querySelectorAll('input[name="deliveryMethod"]').forEach(radio => {
      radio.onchange = () => { state.checkoutDraft.deliveryMethod = radio.value; renderAll(); };
    });
    form.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
      radio.onchange = () => {
        state.checkoutDraft.paymentMethod = radio.value;
        if (radio.value === 'cod_bengkel') state.checkoutDraft.payNow = false;
        renderAll();
      };
    });
    const payNowCheck = form.querySelector('#checkout-pay-now');
    if (payNowCheck) {
      payNowCheck.onchange = () => { state.checkoutDraft.payNow = payNowCheck.checked; renderAll(); };
    }

    form.onsubmit = async (event) => {
      event.preventDefault();
      if (!state.user) {
        openMemberAuthDialog('login');
        return;
      }
      const { items } = resolvedCart();
      if (!items.length) return;
      const err = form.querySelector('.sf-modal-error');
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      err.textContent = '';

      try {
        const fd = new FormData(form);
        const payload = {
          customerName: String(fd.get('customerName') || '').trim(),
          motorInfo: String(fd.get('motorInfo') || '').trim(),
          notes: String(fd.get('notes') || '').trim(),
          deliveryMethod: state.checkoutDraft.deliveryMethod,
          shippingAddress: String(fd.get('shippingAddress') || '').trim(),
          paymentMethod: state.checkoutDraft.paymentMethod,
          payNow: state.checkoutDraft.payNow,
          paymentProof: String(fd.get('paymentProof') || '').trim(),
          items: items.map(({ part, quantity }) => ({ partId: part.id, quantity }))
        };

        const res = await fetch('/api/orders', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal membuat pesanan.');

        clearCart();
        state.checkoutDraft.payNow = false;
        state.memberTab = 'orders';
        await loadSession();
        showToast(`Pesanan ${data.orderCode} berhasil dibuat.`);

        const createdOrd = state.orders.find(o => o.id === data.id);
        if (createdOrd) {
          if (createdOrd.paymentStatus === 'unpaid' && createdOrd.paymentMethod !== 'cod_bengkel') {
            openPaymentDialog(createdOrd);
          } else {
            openInvoiceDialog(createdOrd);
          }
        }
      } catch (failure) {
        err.textContent = failure.message;
        submit.disabled = false;
      }
    };
  }

  function openPaymentDialog(order) {
    if (!order) return;
    let chosenMethod = order.paymentMethod || 'qris';
    function drawPayModal() {
      const requireProof = chosenMethod !== 'cod_bengkel';
      memberDialogContent.innerHTML = `
        <form class="sf-modal-form" id="sf-pay-form">
          <h2 id="member-dialog-title">Pembayaran ${escapeHtml(order.orderCode)}</h2>
          <div class="sf-summary-box">
            <div class="sf-summary-line"><span>Pemesan / Motor</span><span>${escapeHtml(order.customerName)} (${escapeHtml(order.motorInfo)})</span></div>
            <div class="sf-summary-line"><span>Pengiriman</span><span>${escapeHtml(DELIVERY_LABEL[order.deliveryMethod || 'pickup'] || 'Ambil di Bengkel')}</span></div>
            <div class="sf-summary-line sf-summary-total"><span>Total Tagihan</span><strong>${formatPrice(order.total)}</strong></div>
          </div>

          <div class="sf-choice-group">
            <span class="sf-choice-label">Pilih Metode Pembayaran</span>
            ${Object.entries(PAYMENT_METHODS).map(([key, cfg]) => `
              <label class="sf-radio-card">
                <input type="radio" name="paymentMethod" value="${key}" ${chosenMethod === key ? 'checked' : ''}>
                <span class="sf-radio-copy">
                  <strong>${escapeHtml(cfg.label)}</strong>
                  <span>${escapeHtml(cfg.account)} · a.n. ${escapeHtml(cfg.holder)}</span>
                </span>
              </label>
            `).join('')}
          </div>

          ${paymentInstructionMarkup(chosenMethod, order.total, order.orderCode)}

          <label class="sf-modal-field">
            <span>${requireProof ? 'Nama Pengirim / Nomor Referensi Bukti Bayar' : 'Catatan Bayar di Tempat'}</span>
            <input name="paymentProof" ${requireProof ? 'required' : ''} maxlength="200" value="${escapeHtml(order.paymentProof || '')}" placeholder="${requireProof ? 'Contoh: Transfer a.n. Budi / Ref QRIS 092184' : 'Contoh: Bayar tunai di kasir'}">
          </label>
          <p class="sf-modal-error" role="alert"></p>
          <div class="sf-member-actions" style="justify-content:space-between">
            <a class="sf-mini-btn" href="${WA_LINK}?text=${encodeURIComponent('Halo Motora Parts, saya ingin konfirmasi pembayaran ' + order.orderCode)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Kirim Bukti ke WA ${WA_NUMBER}</a>
            <button type="submit" class="sf-button sf-button-primary">Kirim Konfirmasi Pembayaran</button>
          </div>
        </form>
      `;

      const form = memberDialogContent.querySelector('#sf-pay-form');
      form.querySelectorAll('input[name="paymentMethod"]').forEach(r => {
        r.onchange = () => { chosenMethod = r.value; drawPayModal(); };
      });
      form.onsubmit = async (event) => {
        event.preventDefault();
        const submit = form.querySelector('[type=submit]');
        const err = form.querySelector('.sf-modal-error');
        submit.disabled = true;
        err.textContent = '';
        try {
          const res = await fetch('/api/orders/' + encodeURIComponent(order.id), {
            method: 'PATCH',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'pay',
              paymentMethod: chosenMethod,
              paymentProof: form.elements.paymentProof.value.trim()
            })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Gagal mengirim konfirmasi pembayaran.');
          memberDialog.close();
          state.memberTab = 'orders';
          await loadSession();
          showToast(`Konfirmasi pembayaran ${order.orderCode} terkirim.`);
          const updatedOrd = state.orders.find(o => o.id === order.id);
          if (updatedOrd) openInvoiceDialog(updatedOrd);
        } catch (failure) {
          err.textContent = failure.message;
          submit.disabled = false;
        }
      };
    }
    drawPayModal();
    if (!memberDialog.open) memberDialog.showModal();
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
        await loadSession();
        showToast('Berhasil masuk sebagai ' + (data.user?.fullName || 'Member') + '.');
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
          <span>Catatan Pribadi</span>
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
        await loadSession();
      } catch (failure) {
        form.querySelector('.sf-modal-error').textContent = failure.message;
        submit.disabled = false;
      }
    };
    if (!memberDialog.open) memberDialog.showModal();
  }

  function openOrderEditDialog(existingOrder) {
    if (!existingOrder || !state.user) return;
    const firstItem = existingOrder.items?.[0];
    const targetPart = state.parts.find(p => String(p.id) === String(firstItem?.partId));
    const maxStock = targetPart?.stock || 99;
    memberDialogContent.innerHTML = `
      <form class="sf-modal-form" id="sf-order-edit-form">
        <h2 id="member-dialog-title">Ubah Detail Pesanan ${escapeHtml(existingOrder.orderCode)}</h2>
        ${existingOrder.items.length === 1 ? `
          <label class="sf-modal-field">
            <span>Jumlah Unit (Tersedia: ${maxStock})</span>
            <input name="quantity" type="number" required min="1" max="${Math.max(1, maxStock)}" value="${firstItem.quantity}">
          </label>
        ` : ''}
        <label class="sf-modal-field">
          <span>Tipe &amp; Tahun Motor Anda</span>
          <input name="motorInfo" required maxlength="160" value="${escapeHtml(existingOrder.motorInfo || '')}">
        </label>
        <label class="sf-modal-field">
          <span>Catatan Pesanan</span>
          <input name="notes" maxlength="300" value="${escapeHtml(existingOrder.notes || '')}">
        </label>
        <p class="sf-modal-error" role="alert"></p>
        <div class="sf-member-actions" style="justify-content:flex-end">
          <button type="submit" class="sf-button sf-button-primary">Simpan Perubahan</button>
        </div>
      </form>
    `;
    const form = memberDialogContent.querySelector('#sf-order-edit-form');
    form.onsubmit = async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      try {
        const payload = {
          motorInfo: form.elements.motorInfo.value.trim(),
          notes: form.elements.notes.value.trim()
        };
        if (form.elements.quantity) payload.quantity = Number(form.elements.quantity.value);
        const res = await fetch('/api/orders/' + encodeURIComponent(existingOrder.id), {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal menyimpan perubahan.');
        memberDialog.close();
        await loadSession();
        showToast('Detail pesanan diperbarui.');
      } catch (failure) {
        form.querySelector('.sf-modal-error').textContent = failure.message;
        submit.disabled = false;
      }
    };
    if (!memberDialog.open) memberDialog.showModal();
  }

  function renderAll() {
    const unpaidCount = state.orders.filter(o => ['pending', 'approved'].includes(o.status) && o.paymentStatus !== 'paid').length;
    if (payAuthBtn) {
      if (state.user) {
        payAuthBtn.textContent = unpaidCount > 0 ? `${state.user.username} (${unpaidCount} tagihan)` : state.user.username;
        payAuthBtn.classList.add('is-logged');
      } else {
        payAuthBtn.textContent = 'Masuk Member';
        payAuthBtn.classList.remove('is-logged');
      }
    }
    updateTabCounts();

    if (memberHeaderActions) {
      memberHeaderActions.innerHTML = state.user
        ? `<div class="sf-member-actions">
             <span class="sf-order-badge approved">${escapeHtml(state.user.fullName)} · ${escapeHtml(state.user.roleName)}</span>
             <button type="button" class="sf-mini-btn" id="member-logout-btn">Keluar</button>
           </div>`
        : `<div class="sf-member-actions">
             <button type="button" class="sf-mini-btn" data-open-auth="login">Masuk Akun</button>
             <button type="button" class="sf-mini-btn" data-open-auth="register">Daftar Baru</button>
           </div>`;
      document.getElementById('member-logout-btn')?.addEventListener('click', async () => {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
        await loadSession();
      });
    }

    if (state.memberTab === 'cart') {
      memberPanelBody.innerHTML = renderCartTab();
      bindCheckoutFormEvents();
    } else if (state.memberTab === 'orders') {
      memberPanelBody.innerHTML = renderOrdersTab();
    } else {
      memberPanelBody.innerHTML = renderWishlistTab();
    }
  }

  async function loadSession() {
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
    renderAll();
  }

  async function init() {
    if (mobileNavToggle && primaryNavLinks) {
      mobileNavToggle.addEventListener('click', () => {
        const nextOpen = mobileNavToggle.getAttribute('aria-expanded') !== 'true';
        mobileNavToggle.setAttribute('aria-expanded', String(nextOpen));
        primaryNavLinks.classList.toggle('is-open', nextOpen);
      });
      primaryNavLinks.addEventListener('click', (e) => {
        if (e.target.closest('a')) {
          mobileNavToggle.setAttribute('aria-expanded', 'false');
          primaryNavLinks.classList.remove('is-open');
        }
      });
    }
    payAuthBtn?.addEventListener('click', () => {
      if (state.user) { state.memberTab = 'orders'; renderAll(); }
      else openMemberAuthDialog('login');
    });
    memberDialog?.querySelector('[data-close-member]')?.addEventListener('click', () => memberDialog.close());
    memberDialog?.addEventListener('click', (e) => { if (e.target === memberDialog) memberDialog.close(); });
    invoiceDialog?.querySelector('[data-close-invoice]')?.addEventListener('click', () => invoiceDialog.close());
    invoiceDialog?.addEventListener('click', (e) => { if (e.target === invoiceDialog) invoiceDialog.close(); });

    document.addEventListener('click', async (event) => {
      const tabBtn = event.target.closest('[data-member-tab], [data-switch-tab]');
      if (tabBtn) { state.memberTab = tabBtn.dataset.memberTab || tabBtn.dataset.switchTab; renderAll(); return; }

      const addBtn = event.target.closest('[data-cart-add], [data-cart-inc]');
      if (addBtn) { addToCart(addBtn.dataset.cartAdd || addBtn.dataset.cartInc, 1); return; }
      const decBtn = event.target.closest('[data-cart-dec]');
      if (decBtn) { addToCart(decBtn.dataset.cartDec, -1); return; }
      const delCartBtn = event.target.closest('[data-cart-del]');
      if (delCartBtn) { removeFromCart(delCartBtn.dataset.cartDel); return; }

      const copyBtn = event.target.closest('[data-copy-text]');
      if (copyBtn) {
        const txt = copyBtn.dataset.copyText;
        try { await navigator.clipboard.writeText(txt); showToast(`Nomor ${txt} disalin ke papan klip.`); } catch { showToast(`Nomor tujuan: ${txt}`); }
        return;
      }

      const authOpen = event.target.closest('[data-open-auth]');
      if (authOpen) { openMemberAuthDialog(authOpen.dataset.openAuth); return; }

      const payOrdBtn = event.target.closest('[data-pay-ord]');
      if (payOrdBtn) {
        const ord = state.orders.find(o => o.id === payOrdBtn.dataset.payOrd);
        if (ord) openPaymentDialog(ord);
        return;
      }
      const invBtn = event.target.closest('[data-invoice-ord]');
      if (invBtn) {
        const ord = state.orders.find(o => o.id === invBtn.dataset.invoiceOrd);
        if (ord) openInvoiceDialog(ord);
        return;
      }
      const editOrdBtn = event.target.closest('[data-edit-ord]');
      if (editOrdBtn) {
        const ord = state.orders.find(o => o.id === editOrdBtn.dataset.editOrd);
        if (ord) openOrderEditDialog(ord);
        return;
      }
      const delOrdBtn = event.target.closest('[data-del-ord]');
      if (delOrdBtn) {
        delOrdBtn.disabled = true;
        await fetch('/api/orders/' + encodeURIComponent(delOrdBtn.dataset.delOrd), { method: 'DELETE', credentials: 'same-origin' });
        await loadSession();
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
        await loadSession();
      }
    });

    try {
      const res = await fetch('/api/state', { cache: 'no-store', credentials: 'same-origin' });
      if (res.ok) {
        const data = await res.json();
        state.parts = Array.isArray(data.parts) ? data.parts : [];
        state.images = Array.isArray(data.images) ? data.images : [];
      }
    } catch {}
    await loadSession();
  }

  init();
})();
