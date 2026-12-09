(() => {
  'use strict';
  const app = () => window.app;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const rupiah = value => app().money(Number(value) || 0);
  const number = value => Number(value || 0).toLocaleString('id-ID');
  const parts = () => app().state.parts || [];
  const movements = () => app().state.movements || app().state.transactions || [];
  const findPart = id => parts().find(part => String(part.id) === String(id));
  const units = tx => tx.items.reduce((sum, item) => sum + Number(item.quantity), 0);
  const indonesiaDate = date => {
    if (!date) return '-';
    const d = String(date).slice(0, 10);
    return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(d + 'T12:00:00+07:00'));
  };
  const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const typeLabel = type => type === 'in' ? 'Barang masuk' : 'Penjualan';
  const stockLabel = part => part.active === false ? 'Diarsipkan' : part.stock === 0 ? 'Habis' : part.stock <= part.minStock ? 'Menipis' : 'Tersedia';
  const button = (label, action, primary = false) => '<button type="button" class="op-button' + (primary ? ' op-primary' : '') + '" data-op="' + action + '">' + escape(label) + '</button>';
  const field = (label, content, full = false) => '<label class="op-field' + (full ? ' op-full' : '') + '"><span>' + escape(label) + '</span>' + content + '</label>';
  const input = (name, value = '', extra = '') => '<input name="' + name + '" value="' + escape(value) + '" ' + extra + '>';
  const option = (value, label, selected) => '<option value="' + escape(value) + '"' + (String(selected) === String(value) ? ' selected' : '') + '>' + escape(label) + '</option>';

  const staticMedia = [
    '/media/aki.webp', '/media/ban.webp', '/media/blok-silinder.webp', '/media/busi.webp',
    '/media/cakram.webp', '/media/filter-udara.webp', '/media/gear.webp', '/media/injektor.webp',
    '/media/kampas-ganda.webp', '/media/kampas-rem.webp', '/media/laher.webp', '/media/noken-as.webp',
    '/media/oli.webp', '/media/piston.webp', '/media/rantai.webp', '/media/roller-cvt.webp',
    '/media/shockbreaker.webp', '/media/vbelt.webp'
  ];
  const mediaChoices = () => [...new Set([...staticMedia, ...(app().state.images || []).map(image => image.url)])];
  const imageLabel = path => decodeURIComponent(path.split('/').pop()).replace(/\.[a-z0-9]+$/i, '').replaceAll('-', ' ');
  const can = (mod, action) => app().can ? app().can(mod, action) : true;

  const token = {
    get: () => sessionStorage.getItem('motora-admin-token') || '',
    set: value => { if (value) sessionStorage.setItem('motora-admin-token', value); else sessionStorage.removeItem('motora-admin-token'); }
  };

  async function api(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (token.get()) headers['X-Admin-Token'] = token.get();
    const res = await fetch(url, { credentials: 'same-origin', ...options, headers });
    if (res.status === 401 && app().onUnauthorized) {
      app().onUnauthorized();
    }
    return res;
  }
  async function failMessage(res) {
    let message = 'Gagal memproses data.';
    try { message = (await res.json()).error || message; } catch {}
    return new Error(message);
  }

  let currentDialog;
  function dialog(title, markup, opts = {}) {
    if (!opts.stack && currentDialog?.open) currentDialog.close();
    const element = document.createElement('dialog');
    element.className = 'op-dialog';
    element.setAttribute('aria-labelledby', 'op-dialog-title');
    element.innerHTML = '<div class="op-head"><h2 id="op-dialog-title">' + escape(title) + '</h2><button type="button" class="op-x" aria-label="Tutup dialog">&times;</button></div>' + markup;
    document.body.append(element);
    element.querySelector('.op-x').onclick = () => element.close();
    element.addEventListener('close', () => {
      element.remove();
      if (currentDialog === element) currentDialog = null;
    }, { once: true });
    currentDialog = element;
    element.showModal();
    return element;
  }
  function formMarkup(body, submit) {
    return '<form class="op-form">' + body + '<p class="op-error" role="alert"></p><div class="op-actions">' + button('Batal', 'cancel') + '<button type="submit" class="op-button op-primary">' + escape(submit) + '</button></div></form>';
  }
  function bindSave(element, request, message, after) {
    const form = element.querySelector('form');
    const error = form.querySelector('.op-error');
    const submit = form.querySelector('[type=submit]');
    form.querySelector('[data-op=cancel]').onclick = () => element.close();
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      submit.disabled = true;
      error.textContent = '';
      try {
        const { url, method, payload } = request(new FormData(form));
        const res = await api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload ?? {}) });
        if (!res.ok) throw await failMessage(res);
      } catch (failure) {
        error.textContent = failure.message === 'Failed to fetch' ? 'Koneksi terputus. Silakan coba lagi.' : failure.message;
        submit.disabled = false;
        return;
      }
      element.close();
      try {
        await app().refresh();
        app().toast(message);
      } catch {
        app().toast('Data tersimpan. Muat ulang halaman untuk melihat pembaruan.');
      }
      if (after) after();
    });
  }

  /* Layar Login Multi-Role Dashboard */
  function renderLogin(container, reason = '') {
    container.innerHTML =
      '<section class="op-auth-wrap" aria-labelledby="login-heading">' +
      '<div class="section-label">Autentikasi</div>' +
      '<h1 id="login-heading">Masuk Dashboard Motora</h1>' +
      (reason ? '<p class="op-auth-lead">' + escape(reason) + '</p>' : '') +
      '<form id="admin-login-form">' +
      '<div class="op-fields">' +
      field('Username atau Email', input('identifier', '', 'required autocomplete="username" placeholder="Masukkan username atau email"'), true) +
      field('Kata Sandi', input('password', '', 'type="password" required autocomplete="current-password" placeholder="Masukkan kata sandi"'), true) +
      '</div>' +
      '<p class="op-error" role="alert"></p>' +
      '<div class="op-actions" style="justify-content:space-between;margin-top:18px">' +
      '<a class="op-button" href="/">Ke Storefront</a>' +
      '<button type="submit" class="op-button op-primary">Masuk</button>' +
      '</div>' +
      '</form>' +
      '</section>';

    const form = container.querySelector('#admin-login-form');
    const err = form.querySelector('.op-error');
    form.onsubmit = async event => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      submit.disabled = true;
      err.textContent = '';
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: form.elements.identifier.value.trim(),
            password: form.elements.password.value
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal masuk.');
        if (data.user?.roleCode === 'member') {
          err.textContent = 'Akun Pelanggan/Member digunakan di halaman Storefront. Gunakan akun Admin atau Manajer untuk membuka dashboard ini.';
          submit.disabled = false;
          return;
        }
        await app().start();
        app().toast('Selamat datang, ' + data.user.fullName + ' (' + data.user.roleName + ').');
      } catch (failure) {
        err.textContent = failure.message;
        submit.disabled = false;
      }
    };
  }

  const imagesOf = partId => (app().state.images || [])
    .filter(image => String(image.partId) === String(partId))
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder);

  function photoManager(container, partId, onChange) {
    async function act(promise, successMessage) {
      const error = container.querySelector('.op-error');
      try {
        const res = await promise;
        if (!res.ok) throw await failMessage(res);
        await app().refresh();
        if (successMessage) app().toast(successMessage);
        render();
        if (onChange) onChange();
      } catch (failure) {
        if (error) error.textContent = failure.message === 'Failed to fetch' ? 'Koneksi terputus. Silakan coba lagi.' : failure.message;
      }
    }
    function render() {
      const list = imagesOf(partId);
      const choices = mediaChoices().filter(url => !list.some(image => image.url === url));
      const canUpload = Boolean(app().uploadAvailable);
      container.innerHTML =
        '<div class="op-photo-grid">' + (list.length ? list.map(image =>
          '<figure class="op-photo-item' + (image.isPrimary ? ' is-primary' : '') + '">' +
          '<img src="' + escape(image.url) + '" alt="Foto sparepart">' +
          (image.isPrimary ? '<span class="op-photo-tag">Utama</span>' : '<button type="button" class="op-link" data-primary="' + escape(image.id) + '">Jadikan utama</button>') +
          '<button type="button" class="op-photo-remove" data-remove="' + escape(image.id) + '" aria-label="Hapus foto ini">&times;</button>' +
          '</figure>').join('') : '<p class="op-hint">Belum ada foto. Foto pertama otomatis menjadi foto utama yang tampil di katalog.</p>') + '</div>' +
        '<div class="op-photo-add">' +
        '<select data-media aria-label="Tambah foto dari katalog media"><option value="">Pilih dari katalog media...</option>' + choices.map(url => option(url, imageLabel(url))).join('') + '</select>' +
        '<button type="button" class="op-button" data-add>Tambah foto</button>' +
        '<input type="file" accept="image/webp,image/png,image/jpeg" data-file hidden>' +
        '<button type="button" class="op-button" data-upload' + (canUpload ? '' : ' disabled title="Unggah berkas butuh bucket R2 dengan binding MEDIA_BUCKET"') + '>Unggah berkas...</button>' +
        '</div><p class="op-error" role="alert"></p>';

      container.querySelector('[data-add]').onclick = () => {
        const url = container.querySelector('[data-media]').value;
        if (!url) { container.querySelector('.op-error').textContent = 'Pilih gambar dari katalog media terlebih dahulu.'; return; }
        act(api('/api/images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ partId, url }) }), 'Foto ditambahkan.');
      };
      container.querySelector('[data-upload]').onclick = () => container.querySelector('[data-file]').click();
      container.querySelector('[data-file]').onchange = async event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { container.querySelector('.op-error').textContent = 'Ukuran gambar maksimal 2 MB.'; return; }
        const form = new FormData();
        form.append('file', file);
        const uploading = container.querySelector('[data-upload]');
        uploading.disabled = true;
        try {
          const res = await api('/api/uploads', { method: 'POST', body: form });
          if (!res.ok) throw await failMessage(res);
          const data = await res.json();
          await act(api('/api/images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ partId, url: data.url }) }), 'Foto berhasil diunggah.');
        } catch (failure) {
          container.querySelector('.op-error').textContent = failure.message === 'Failed to fetch' ? 'Koneksi terputus. Silakan coba lagi.' : failure.message;
          uploading.disabled = !app().uploadAvailable;
        }
      };
      for (const trigger of container.querySelectorAll('[data-primary]')) {
        trigger.onclick = () => act(api('/api/images/' + encodeURIComponent(trigger.dataset.primary), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isPrimary: true }) }), 'Foto utama diperbarui.');
      }
      for (const trigger of container.querySelectorAll('[data-remove]')) {
        trigger.onclick = () => act(api('/api/images/' + encodeURIComponent(trigger.dataset.remove), { method: 'DELETE' }), 'Foto dihapus.');
      }
    }
    render();
    return { render };
  }

  function openPhotos(id) {
    const part = findPart(id);
    if (!part) return app().toast('Sparepart tidak ditemukan.');
    const el = dialog('Foto: ' + part.name, '<div class="op-content" data-photo-standalone></div>', { stack: true });
    photoManager(el.querySelector('[data-photo-standalone]'), id);
  }

  function openPart(id) {
    const original = id == null ? null : findPart(id);
    if (id != null && !original) return app().toast('Sparepart tidak ditemukan.');
    const p = original || {};
    const categories = [...new Set([...(app().categories || []).filter(c => c !== 'Semua'), ...(p.category ? [p.category] : [])])];
    const body = '<div class="op-fields">' +
      field('Nama sparepart', input('name', p.name, 'required maxlength="120" placeholder="Contoh: Busi standar"'), true) +
      field('Kode sparepart', input('code', p.code, 'required maxlength="40" placeholder="Contoh: MP-081"')) +
      field('Kategori', '<select name="category" required><option value="">Pilih kategori</option>' + categories.map(c => option(c, c, p.category)).join('') + '</select>' +
        (can('categories', 'update') ? '<button type="button" class="op-link" data-op="manage-categories">Kelola kategori</button>' : '')) +
      field('Merek', input('brand', p.brand, 'maxlength="80" placeholder="Merek sparepart"')) +
      field('Tipe motor', input('compatibility', p.compatibility, 'maxlength="200" placeholder="Contoh: Beat, Scoopy"')) +
      field('Harga jual (Rp)', input('price', p.price ?? '', 'required type="number" min="0" step="1"')) +
      field('Stok minimum', input('minStock', p.minStock ?? 3, 'required type="number" min="0" step="1"')) +
      (original ? '' : field('Stok awal', input('stock', 0, 'required type="number" min="0" step="1"'))) +
      (original
        ? '<div class="op-full op-photo-section"><span class="op-photo-label">Foto produk</span><div data-photo-manager></div></div>'
        : field('Ilustrasi katalog (foto utama)', '<select name="image"><option value="">Tanpa gambar</option>' + mediaChoices().map(path => option(path, imageLabel(path), p.image)).join('') + '</select>')) + '</div>';
    const el = dialog(original ? 'Edit sparepart' : 'Tambah sparepart', formMarkup(body, 'Simpan sparepart'));
    if (original) photoManager(el.querySelector('[data-photo-manager]'), original.id);
    el.querySelector('[data-op=manage-categories]')?.addEventListener('click', () => openCategories());
    bindSave(el, values => {
      const payload = Object.fromEntries(values.entries());
      for (const name of ['name', 'code', 'brand', 'compatibility']) payload[name] = payload[name].trim();
      for (const name of ['price', 'minStock', 'stock']) if (name in payload) payload[name] = Number(payload[name]);
      if (!payload.image) delete payload.image;
      return { url: original ? '/api/parts/' + encodeURIComponent(id) : '/api/parts', method: original ? 'PATCH' : 'POST', payload };
    }, 'Data sparepart tersimpan.');
  }

  function openDetail(id) {
    const part = findPart(id);
    if (!part) return app().toast('Sparepart tidak ditemukan.');
    const archived = part.active === false;
    const rows = [['Kode', part.code], ['Kategori', part.category], ['Merek', part.brand], ['Tipe motor', part.compatibility], ['Harga jual', rupiah(part.price)], ['Stok tersedia', number(part.stock) + ' unit'], ['Stok minimum', number(part.minStock) + ' unit']];
    const gallery = imagesOf(id);
    const visual = gallery.length
      ? '<div class="op-photo-strip">' + gallery.slice(0, 4).map((image, index) => '<img class="op-detail-image' + (index === 0 ? ' is-primary' : '') + '" alt="Foto ' + escape(part.name) + '" src="' + escape(image.url) + '">').join('') + '</div>'
      : '';
    const actions = [
      can('parts', 'update') ? button('Edit', 'edit') : '',
      can('parts', 'update') ? button('Foto', 'photos') : '',
      can('transactions', 'create') ? button('Barang masuk', 'in') : '',
      (can('transactions', 'create') && !archived && part.stock > 0) ? button('Catat penjualan', 'sale', true) : '',
      (can('parts', 'update') && archived) ? button('Aktifkan kembali', 'restore') : '',
      can('parts', 'delete') ? button('Hapus', 'delete') : ''
    ].filter(Boolean).join('');
    const el = dialog(part.name, '<div class="op-content">' + visual + '<p class="op-stock">' + stockLabel(part) + '</p><dl class="op-definition">' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + escape(v || '-') + '</dd></div>').join('') + '</dl>' + (actions ? '<div class="op-actions">' + actions + '</div>' : '') + '</div>');
    if (el.querySelector('[data-op=edit]')) el.querySelector('[data-op=edit]').onclick = () => openPart(id);
    if (el.querySelector('[data-op=photos]')) el.querySelector('[data-op=photos]').onclick = () => openPhotos(id);
    el.querySelector('[data-op=restore]')?.addEventListener('click', async event => {
      const trigger = event.currentTarget;
      trigger.disabled = true;
      try {
        const res = await api('/api/parts/' + encodeURIComponent(id) + '/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        if (!res.ok) throw await failMessage(res);
        el.close();
        await app().refresh();
        app().toast(part.name + ' diaktifkan kembali di katalog.');
      } catch (failure) {
        app().toast(failure.message);
        trigger.disabled = false;
      }
    });
    if (el.querySelector('[data-op=delete]')) el.querySelector('[data-op=delete]').onclick = () => openDeletePart(part);
    for (const type of ['in', 'sale']) el.querySelector('[data-op=' + type + ']')?.addEventListener('click', () => openMovement(type, id));
  }

  function openDeletePart(part) {
    const hasHistory = movements().some(tx => (tx.items || []).some(item => String(item.partId) === String(part.id)));
    const note = hasHistory
      ? 'Sparepart ini memiliki riwayat transaksi. Untuk menjaga riwayat, sparepart akan diarsipkan dan dapat diaktifkan kembali.'
      : 'Sparepart ini belum memiliki riwayat transaksi dan akan dihapus permanen beserta seluruh fotonya.';
    const el = dialog('Hapus sparepart?',
      '<div class="op-content"><p class="op-delete-name"><strong>' + escape(part.name) + '</strong></p>' +
      '<p class="op-hint">' + escape(part.code) + ' · ' + escape(part.category) + '</p>' +
      '<p class="op-warning">' + note + '</p>' +
      '<p class="op-error" role="alert"></p>' +
      '<div class="op-actions">' + button('Batal', 'cancel') +
      '<button type="button" class="op-button op-danger" data-op="confirm">' + (hasHistory ? 'Arsipkan sparepart' : 'Hapus permanen') + '</button></div></div>');
    el.querySelector('[data-op=cancel]').onclick = () => el.close();
    el.querySelector('[data-op=confirm]').onclick = async event => {
      const trigger = event.currentTarget;
      const error = el.querySelector('.op-error');
      trigger.disabled = true;
      error.textContent = '';
      try {
        const res = await api('/api/parts/' + encodeURIComponent(part.id), { method: 'DELETE' });
        if (!res.ok) throw await failMessage(res);
        const data = await res.json();
        el.close();
        try { await app().refresh(); } catch {}
        app().toast(data.mode === 'archived'
          ? part.name + ' diarsipkan. Riwayat transaksi tetap tersimpan.'
          : part.name + ' dihapus permanen.');
      } catch (failure) {
        error.textContent = failure.message === 'Failed to fetch' ? 'Koneksi terputus. Silakan coba lagi.' : failure.message;
        trigger.disabled = false;
      }
    };
  }

  /* CRUD Kategori (Halaman penuh & Dialog) */
  const categoryCounts = () => {
    const counts = new Map();
    for (const part of parts()) counts.set(part.category, (counts.get(part.category) || 0) + 1);
    return counts;
  };
  function renderCategoriesPage(container) {
    const categories = app().state.categories || [];
    const counts = categoryCounts();
    container.innerHTML =
      '<section class="op-page"><div class="op-pagehead"><h1>Kelola Kategori</h1>' +
      (can('categories', 'create') ? '<button type="button" class="op-button op-primary" data-new-cat>+ Tambah Kategori</button>' : '') +
      '</div>' +
      table(['Nama Kategori', 'Deskripsi', 'Jumlah Produk', 'Aksi'], categories.map(cat => [
        '<strong>' + escape(cat.name) + '</strong>',
        escape(cat.description || '-'),
        number(counts.get(cat.name) || 0) + ' SKU',
        (can('categories', 'update') ? '<button type="button" class="op-link" data-edit-cat="' + escape(cat.id) + '">Edit</button> ' : '') +
        (can('categories', 'delete') ? '<button type="button" class="op-link" data-del-cat="' + escape(cat.id) + '">Hapus</button>' : '') || '-'
      ]), 'Belum ada kategori terdaftar.') +
      '</section>';
    container.querySelector('[data-new-cat]')?.addEventListener('click', () => openCategoryForm(null, () => renderCategoriesPage(container)));
    container.querySelectorAll('[data-edit-cat]').forEach(btn => {
      btn.onclick = () => openCategoryForm(categories.find(c => c.id === btn.dataset.editCat), () => renderCategoriesPage(container));
    });
    container.querySelectorAll('[data-del-cat]').forEach(btn => {
      btn.onclick = () => openCategoryDelete(categories.find(c => c.id === btn.dataset.delCat), () => renderCategoriesPage(container));
    });
  }
  function openCategories() {
    const el = dialog('Kelola kategori', '<div class="op-content" data-cat-body></div>');
    const body = el.querySelector('[data-cat-body]');
    function render() {
      const categories = app().state.categories || [];
      const counts = categoryCounts();
      body.innerHTML = (categories.length
        ? '<div class="op-cat-list">' + categories.map(category =>
          '<div class="op-cat-row">' +
          '<div class="op-cat-info"><strong>' + escape(category.name) + '</strong>' +
          '<span class="op-cat-meta">' + (counts.get(category.name) || 0) + ' sparepart' + (category.description ? ' · ' + escape(category.description) : '') + '</span></div>' +
          '<div class="op-actions">' +
          (can('categories', 'update') ? '<button type="button" class="op-button" data-edit="' + escape(category.id) + '">Edit</button>' : '') +
          (can('categories', 'delete') ? '<button type="button" class="op-button" data-del="' + escape(category.id) + '">Hapus</button>' : '') +
          '</div></div>').join('') + '</div>'
        : '<p class="op-hint">Belum ada kategori.</p>') +
        (can('categories', 'create')
          ? '<div class="op-subhead"><h2>Tambah kategori</h2></div>' +
            '<form class="op-cat-add"><div class="op-fields">' +
            field('Nama kategori', input('name', '', 'required maxlength="60" placeholder="Contoh: Kelistrikan"')) +
            field('Deskripsi (opsional)', input('description', '', 'maxlength="200" placeholder="Contoh: komponen listrik"')) +
            '</div><p class="op-error" role="alert"></p>' +
            '<div class="op-actions"><button type="submit" class="op-button op-primary">Tambah kategori</button></div></form>'
          : '');
      for (const trigger of body.querySelectorAll('[data-edit]')) {
        trigger.onclick = () => openCategoryForm(categories.find(c => c.id === trigger.dataset.edit), render);
      }
      for (const trigger of body.querySelectorAll('[data-del]')) {
        trigger.onclick = () => openCategoryDelete(categories.find(c => c.id === trigger.dataset.del), render);
      }
      const form = body.querySelector('.op-cat-add');
      if (form) form.onsubmit = async event => {
        event.preventDefault();
        const error = form.querySelector('.op-error');
        const submit = form.querySelector('[type=submit]');
        submit.disabled = true;
        error.textContent = '';
        try {
          const data = new FormData(form);
          const res = await api('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: String(data.get('name') || '').trim(), description: String(data.get('description') || '').trim() }) });
          if (!res.ok) throw await failMessage(res);
          await app().refresh();
          app().toast('Kategori ditambahkan.');
          render();
        } catch (failure) {
          error.textContent = failure.message;
        }
        submit.disabled = false;
      };
    }
    render();
  }
  function openCategoryForm(category, refreshParent) {
    const body = '<div class="op-fields">' +
      field('Nama kategori', input('name', category?.name ?? '', 'required maxlength="60" placeholder="Contoh: Kelistrikan"'), true) +
      field('Deskripsi (opsional)', input('description', category?.description ?? '', 'maxlength="200" placeholder="Contoh: komponen listrik dan kabel"'), true) +
      '</div>';
    const el = dialog(category ? 'Edit kategori' : 'Tambah kategori', formMarkup(body, 'Simpan kategori'), { stack: true });
    bindSave(el, values => ({
      url: category ? '/api/categories/' + encodeURIComponent(category.id) : '/api/categories',
      method: category ? 'PATCH' : 'POST',
      payload: { name: String(values.get('name') || '').trim(), description: String(values.get('description') || '').trim() }
    }), 'Kategori tersimpan.', refreshParent);
  }
  function openCategoryDelete(category, refreshParent) {
    if (!category) return;
    const others = (app().state.categories || []).filter(c => c.id !== category.id);
    const used = categoryCounts().get(category.name) || 0;
    const needsMove = used > 0;
    if (needsMove && !others.length) {
      app().toast('Kategori masih dipakai dan tidak ada kategori tujuan lain.');
      return;
    }
    const el = dialog('Hapus kategori ' + category.name + '?',
      '<form class="op-form">' +
      '<p class="op-warning">' + (needsMove
        ? 'Kategori ini masih dipakai ' + used + ' sparepart. Pilih kategori tujuan untuk memindahkan seluruh produknya.'
        : 'Kategori ini tidak dipakai sparepart mana pun dan akan dihapus.') + '</p>' +
      (needsMove ? field('Pindahkan ' + used + ' sparepart ke', '<select name="moveTo" required>' + others.map(o => option(o.id, o.name)).join('') + '</select>') : '') +
      '<p class="op-error" role="alert"></p>' +
      '<div class="op-actions">' + button('Batal', 'cancel') + '<button type="button" class="op-button op-danger" data-op="confirm">Hapus kategori</button></div></form>', { stack: true });
    el.querySelector('[data-op=cancel]').onclick = () => el.close();
    el.querySelector('[data-op=confirm]').onclick = async event => {
      const trigger = event.currentTarget;
      const error = el.querySelector('.op-error');
      trigger.disabled = true;
      error.textContent = '';
      try {
        const moveTo = el.querySelector('[name=moveTo]')?.value || '';
        const query = moveTo ? '?moveTo=' + encodeURIComponent(moveTo) : '';
        const res = await api('/api/categories/' + encodeURIComponent(category.id) + query, { method: 'DELETE' });
        if (!res.ok) throw await failMessage(res);
        const data = await res.json();
        el.close();
        try { await app().refresh(); } catch {}
        app().toast(data.moved > 0 ? 'Kategori dihapus. ' + data.moved + ' sparepart dipindahkan.' : 'Kategori dihapus.');
        if (refreshParent) refreshParent();
      } catch (failure) {
        error.textContent = failure.message;
        trigger.disabled = false;
      }
    };
  }

  /* CRUD Pemasok (Suppliers) */
  function openSupplierForm(supplier, onDone) {
    const body = '<div class="op-fields">' +
      field('Nama Pemasok / Distributor', input('name', supplier?.name ?? '', 'required maxlength="120" placeholder="Contoh: PT Mitra Suku Cadang"'), true) +
      field('Kontak / Telepon / Alamat', input('contact', supplier?.contact ?? '', 'maxlength="160" placeholder="Contoh: 0812-xxxx-xxxx / Jakarta"'), true) +
      '</div>';
    const el = dialog(supplier ? 'Edit Pemasok' : 'Tambah Pemasok', formMarkup(body, 'Simpan Pemasok'));
    bindSave(el, values => ({
      url: supplier ? '/api/suppliers/' + encodeURIComponent(supplier.id) : '/api/suppliers',
      method: supplier ? 'PATCH' : 'POST',
      payload: { name: String(values.get('name') || '').trim(), contact: String(values.get('contact') || '').trim() }
    }), 'Data pemasok tersimpan.', onDone);
  }
  function openSupplierDelete(supplier, onDone) {
    const el = dialog('Hapus Pemasok?',
      '<div class="op-content"><p><strong>' + escape(supplier.name) + '</strong></p>' +
      '<p class="op-warning">Data pemasok ini akan dihapus dari daftar mitra pemasok aktif. Riwayat transaksi barang masuk lama tetap tersimpan.</p>' +
      '<p class="op-error" role="alert"></p>' +
      '<div class="op-actions">' + button('Batal', 'cancel') + '<button type="button" class="op-button op-danger" data-op="confirm">Hapus Pemasok</button></div></div>');
    el.querySelector('[data-op=cancel]').onclick = () => el.close();
    el.querySelector('[data-op=confirm]').onclick = async event => {
      const btn = event.currentTarget;
      btn.disabled = true;
      try {
        const res = await api('/api/suppliers/' + encodeURIComponent(supplier.id), { method: 'DELETE' });
        if (!res.ok) throw await failMessage(res);
        el.close();
        await app().refresh();
        app().toast('Pemasok dihapus.');
        if (onDone) onDone();
      } catch (failure) {
        el.querySelector('.op-error').textContent = failure.message;
        btn.disabled = false;
      }
    };
  }
  function renderSuppliers(container) {
    if (!can('suppliers', 'read')) {
      container.innerHTML = '<section class="op-page"><p class="op-empty">Role Anda tidak memiliki izin melihat data Pemasok.</p></section>';
      return;
    }
    const suppliers = app().state.suppliers || [];
    const intakeCounts = new Map();
    for (const tx of movements()) {
      if (tx.type === 'in') intakeCounts.set(tx.party, (intakeCounts.get(tx.party) || 0) + 1);
    }
    container.innerHTML =
      '<section class="op-page"><div class="op-pagehead"><h1>Data Pemasok</h1>' +
      (can('suppliers', 'create') ? '<button type="button" class="op-button op-primary" data-new-sup>+ Tambah Pemasok</button>' : '') +
      '</div>' +
      table(['Nama Pemasok', 'Kontak & Alamat', 'Riwayat Barang Masuk', 'Aksi'], suppliers.map(sup => [
        '<strong>' + escape(sup.name) + '</strong>',
        escape(sup.contact || 'Belum dicantumkan'),
        number(intakeCounts.get(sup.name) || 0) + ' transaksi',
        ((can('suppliers', 'update') ? '<button type="button" class="op-link" data-edit-sup="' + escape(sup.id) + '">Edit</button> ' : '') +
         (can('suppliers', 'delete') ? '<button type="button" class="op-link" data-del-sup="' + escape(sup.id) + '">Hapus</button>' : '')) || '-'
      ]), 'Belum ada pemasok terdaftar.') +
      '</section>';
    container.querySelector('[data-new-sup]')?.addEventListener('click', () => openSupplierForm(null, () => renderSuppliers(container)));
    container.querySelectorAll('[data-edit-sup]').forEach(btn => {
      btn.onclick = () => openSupplierForm(suppliers.find(s => s.id === btn.dataset.editSup), () => renderSuppliers(container));
    });
    container.querySelectorAll('[data-del-sup]').forEach(btn => {
      btn.onclick = () => openSupplierDelete(suppliers.find(s => s.id === btn.dataset.delSup), () => renderSuppliers(container));
    });
  }

  /* Pengelolaan & Persetujuan Pesanan Pelanggan (Create, Read, Update, Delete + Quick Status) */
  const orderStatusLabel = {
    pending: 'Menunggu Persetujuan',
    approved: 'Disetujui',
    completed: 'Selesai (Stok Keluar)',
    rejected: 'Ditolak',
    cancelled: 'Dibatalkan'
  };
  const paymentStatusLabel = {
    unpaid: 'Belum Bayar',
    waiting_verification: 'Verifikasi Bayar',
    paid: 'Lunas',
    failed: 'Bayar Ditolak',
    refunded: 'Refund'
  };
  const paymentMethodLabel = {
    transfer_bca: 'Transfer Rek. 000451015123',
    qris: 'QRIS Panjep Store',
    ewallet_dana: 'GoPay / ShopeePay 085780165134',
    cod_bengkel: 'Bayar di Bengkel / COD'
  };
  const deliveryMethodLabel = {
    pickup: 'Ambil di Bengkel',
    courier: 'Kurir Lokal'
  };
  let orderFilter = { query: '', status: '' };

  async function renderOrders(container) {
    if (!can('orders', 'read')) {
      container.innerHTML = '<section class="op-page"><p class="op-empty">Role Anda tidak memiliki izin melihat Pesanan Pelanggan.</p></section>';
      return;
    }
    container.innerHTML = '<section class="op-page"><div class="op-pagehead"><h1>Kelola Pesanan</h1></div><p class="load">Memuat pesanan pelanggan...</p></section>';
    try {
      const res = await api('/api/orders');
      if (!res.ok) throw await failMessage(res);
      const { orders } = await res.json();

      function drawOrders() {
        const pendingCount = orders.filter(o => o.status === 'pending').length;
        const waitPayCount = orders.filter(o => o.paymentStatus === 'waiting_verification').length;
        const paidCount = orders.filter(o => o.paymentStatus === 'paid').length;
        const totalVal = orders.filter(o => o.status !== 'rejected' && o.status !== 'cancelled').reduce((s, o) => s + Number(o.total || 0), 0);

        const q = orderFilter.query.trim().toLowerCase();
        const filtered = orders.filter(o => {
          if (orderFilter.status === 'pay_waiting') {
            if (o.paymentStatus !== 'waiting_verification') return false;
          } else if (orderFilter.status && o.status !== orderFilter.status) {
            return false;
          }
          if (!q) return true;
          const hay = [
            o.orderCode,
            o.customerName,
            o.motorInfo,
            o.notes,
            o.reviewedBy,
            o.paymentProof,
            o.shippingAddress,
            ...(o.items || []).map(i => i.code + ' ' + i.name)
          ].join(' ').toLowerCase();
          return hay.includes(q);
        });

        const rows = filtered.map(ord => {
          const pStatus = ord.paymentStatus || 'unpaid';
          const pMethod = paymentMethodLabel[ord.paymentMethod || 'transfer_bca'] || ord.paymentMethod;
          const dLabel = deliveryMethodLabel[ord.deliveryMethod || 'pickup'] || 'Ambil di Bengkel';
          const itemLines = (ord.items || []).map(i =>
            '<div><code>' + escape(i.code) + '</code> ' + escape(i.name) + ' <strong>(' + number(i.quantity) + 'x)</strong></div>'
          ).join('');
          const quickButtons = [];
          if (can('orders', 'update') && pStatus === 'waiting_verification') {
            quickButtons.push('<button type="button" class="op-mini-btn op-mini-ok" data-verify-pay="' + escape(ord.id) + '">Verifikasi Lunas</button>');
          }
          if (can('orders', 'update') && ord.status === 'pending') {
            quickButtons.push('<button type="button" class="op-mini-btn op-mini-primary" data-quick-status="approved" data-ord-id="' + escape(ord.id) + '">Setujui</button>');
          }
          if (can('orders', 'update') && ord.status === 'approved') {
            quickButtons.push('<button type="button" class="op-mini-btn op-mini-ok" data-quick-status="completed" data-ord-id="' + escape(ord.id) + '">Selesaikan</button>');
          }
          if (can('orders', 'update')) {
            quickButtons.push('<button type="button" class="op-mini-btn" data-edit-ord="' + escape(ord.id) + '">Atur</button>');
          }
          if (can('orders', 'delete')) {
            quickButtons.push('<button type="button" class="op-mini-btn op-mini-danger" data-del-ord="' + escape(ord.id) + '">Hapus</button>');
          }
          return [
            '<code>' + escape(ord.orderCode) + '</code>' +
              (ord.createdAt ? '<div class="op-cell-sub">' + escape(String(ord.createdAt).slice(0, 10)) + '</div>' : ''),
            '<div class="op-cell-wrap"><strong>' + escape(ord.customerName) + '</strong><div class="op-cell-sub">' + escape(ord.motorInfo || '-') + ' · ' + escape(dLabel) + '</div></div>',
            '<div class="op-cell-wrap">' + (itemLines || '-') + '</div>',
            '<strong>' + escape(rupiah(ord.total)) + '</strong>' +
              (Number(ord.shippingFee || 0) > 0 ? '<div class="op-cell-sub">Ongkir ' + escape(rupiah(ord.shippingFee)) + '</div>' : ''),
            '<div class="op-cell-wrap"><span class="op-status-pill ' + escape(pStatus) + '">' + escape(paymentStatusLabel[pStatus] || pStatus) + '</span>' +
              '<div class="op-cell-sub">' + escape(pMethod) + (ord.paymentProof ? ' · ' + escape(ord.paymentProof) : '') + '</div></div>',
            '<div><span class="op-status-pill ' + escape(ord.status) + '">' + escape(orderStatusLabel[ord.status] || ord.status) + '</span>' +
              (ord.reviewedBy ? '<div class="op-cell-sub">Oleh: ' + escape(ord.reviewedBy) + '</div>' : '') + '</div>',
            '<div class="op-row-actions">' + (quickButtons.join('') || '-') + '</div>'
          ];
        });

        container.innerHTML =
          '<section class="op-page"><div class="op-pagehead"><h1>Kelola Pesanan</h1>' +
          (can('orders', 'create') ? '<button type="button" class="op-button op-primary" data-new-ord>+ Buat Pesanan</button>' : '') +
          '</div>' +
          '<div class="op-metrics op-metrics-4" style="margin-bottom:20px">' +
          '<div><span>Menunggu</span><strong>' + number(pendingCount) + '</strong></div>' +
          '<div><span>Verifikasi Bayar</span><strong>' + number(waitPayCount) + '</strong></div>' +
          '<div><span>Lunas</span><strong>' + number(paidCount) + '</strong></div>' +
          '<div><span>Nilai Pesanan Aktif</span><strong>' + escape(rupiah(totalVal)) + '</strong></div>' +
          '</div>' +
          '<div class="op-filters">' +
          field('Cari Pesanan', input('orderSearch', orderFilter.query, 'id="order-search" placeholder="Kode ORD, nama pelanggan, bukti bayar, atau part..."')) +
          field('Filter Status', '<select id="order-status-filter">' +
            [['', 'Semua Status'], ['pay_waiting', 'Menunggu Verifikasi Bayar'], ['pending', 'Menunggu Persetujuan'], ['approved', 'Disetujui'], ['completed', 'Selesai (Stok Keluar)'], ['rejected', 'Ditolak'], ['cancelled', 'Dibatalkan']]
              .map(([v, l]) => option(v, l, orderFilter.status)).join('') +
            '</select>') +
          ((orderFilter.query || orderFilter.status) ? '<button type="button" class="op-button" id="order-filter-reset">Reset</button>' : '') +
          '<span class="op-filter-count">' + number(filtered.length) + ' dari ' + number(orders.length) + ' pesanan</span>' +
          '</div>' +
          table(['Kode', 'Pelanggan & Kirim', 'Daftar Sparepart', 'Total', 'Pembayaran', 'Status', 'Aksi'], rows, 'Tidak ada pesanan yang cocok dengan filter.') +
          '</section>';

        const searchEl = container.querySelector('#order-search');
        if (searchEl) {
          searchEl.oninput = e => {
            orderFilter.query = e.target.value;
            const pos = e.target.selectionStart;
            drawOrders();
            const nextInput = container.querySelector('#order-search');
            if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(pos, pos); }
          };
        }
        container.querySelector('#order-status-filter')?.addEventListener('change', e => {
          orderFilter.status = e.target.value;
          drawOrders();
        });
        container.querySelector('#order-filter-reset')?.addEventListener('click', () => {
          orderFilter = { query: '', status: '' };
          drawOrders();
        });
        container.querySelector('[data-new-ord]')?.addEventListener('click', () => openOrderForm(null, () => renderOrders(container)));
        container.querySelectorAll('[data-edit-ord]').forEach(btn => {
          btn.onclick = () => openOrderForm(orders.find(o => o.id === btn.dataset.editOrd), () => renderOrders(container));
        });
        container.querySelectorAll('[data-verify-pay]').forEach(btn => {
          btn.onclick = async () => {
            const ord = orders.find(o => o.id === btn.dataset.verifyPay);
            if (!ord) return;
            btn.disabled = true;
            try {
              const r = await api('/api/orders/' + encodeURIComponent(ord.id), {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  paymentStatus: 'paid',
                  reviewNote: ord.reviewNote || 'Pembayaran terverifikasi lunas.'
                })
              });
              if (!r.ok) throw await failMessage(r);
              app().toast('Pembayaran ' + ord.orderCode + ' diverifikasi lunas.');
              renderOrders(container);
            } catch (err) {
              app().toast(err.message);
              btn.disabled = false;
            }
          };
        });
        container.querySelectorAll('[data-quick-status]').forEach(btn => {
          btn.onclick = async () => {
            const ord = orders.find(o => o.id === btn.dataset.ordId);
            const nextStatus = btn.dataset.quickStatus;
            if (!ord) return;
            btn.disabled = true;
            try {
              const r = await api('/api/orders/' + encodeURIComponent(ord.id), {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  status: nextStatus,
                  reviewNote: ord.reviewNote || (nextStatus === 'approved' ? 'Disetujui dan barang disiapkan.' : 'Pesanan selesai diserahkan dan stok dipotong.')
                })
              });
              if (!r.ok) throw await failMessage(r);
              if (nextStatus === 'completed') await app().refresh();
              app().toast(nextStatus === 'approved' ? 'Pesanan ' + ord.orderCode + ' disetujui.' : 'Pesanan ' + ord.orderCode + ' selesai & stok dipotong.');
              renderOrders(container);
            } catch (err) {
              app().toast(err.message);
              btn.disabled = false;
            }
          };
        });
        container.querySelectorAll('[data-del-ord]').forEach(btn => {
          btn.onclick = async () => {
            const ord = orders.find(o => o.id === btn.dataset.delOrd);
            if (!ord) return;
            const el = dialog('Hapus Pesanan ' + ord.orderCode + '?',
              '<div class="op-content"><p class="op-warning">Pesanan <strong>' + escape(ord.orderCode) + '</strong> milik ' + escape(ord.customerName) + ' akan dihapus permanen.</p><p class="op-error" role="alert"></p><div class="op-actions">' + button('Batal', 'cancel') + '<button type="button" class="op-button op-danger" data-op="confirm">Hapus Pesanan</button></div></div>');
            el.querySelector('[data-op=cancel]').onclick = () => el.close();
            el.querySelector('[data-op=confirm]').onclick = async e => {
              e.currentTarget.disabled = true;
              try {
                const r = await api('/api/orders/' + encodeURIComponent(ord.id), { method: 'DELETE' });
                if (!r.ok) throw await failMessage(r);
                el.close();
                app().toast('Pesanan dihapus.');
                renderOrders(container);
              } catch (err) {
                el.querySelector('.op-error').textContent = err.message;
                e.currentTarget.disabled = false;
              }
            };
          };
        });
      }

      drawOrders();
    } catch (failure) {
      container.innerHTML = '<section class="op-page"><p class="op-error">' + escape(failure.message) + '</p></section>';
    }
  }

  function openOrderForm(order, onDone) {
    const isEdit = Boolean(order);
    const isLockedItems = isEdit && order.status === 'completed';
    const availableParts = parts().filter(p => p.active !== false && p.stock > 0);
    const statusOptions = isEdit
      ? [['pending', 'Menunggu Persetujuan'], ['approved', 'Disetujui (Siapkan Barang)'], ['completed', 'Selesai & Serahkan (Potong Stok)'], ['rejected', 'Ditolak'], ['cancelled', 'Dibatalkan']]
      : [['pending', 'Menunggu Persetujuan'], ['approved', 'Langsung Disetujui (Siapkan Barang)']];

    const body =
      '<div class="op-fields">' +
      field('Nama Pelanggan', input('customerName', order?.customerName ?? '', 'required maxlength="100" placeholder="Contoh: Andi Pratama"')) +
      field('Tipe & Tahun Motor', input('motorInfo', order?.motorInfo ?? '', 'required maxlength="160" placeholder="Contoh: Honda Vario 125 eSP 2022"')) +
      field('Pengambilan / Pengiriman', '<select name="deliveryMethod">' +
        [['pickup', 'Ambil di Bengkel (Rp0)'], ['courier', 'Kurir Lokal (Rp15.000)']].map(([v, l]) => option(v, l, order?.deliveryMethod || 'pickup')).join('') +
        '</select>') +
      field('Metode Pembayaran', '<select name="paymentMethod">' +
        [['transfer_bca', 'Transfer Rek. 000451015123 (a.n. Reffanza Ramadhani)'], ['qris', 'QRIS Panjep Store'], ['ewallet_dana', 'GoPay / ShopeePay (085780165134)'], ['cod_bengkel', 'Bayar di Bengkel / COD']].map(([v, l]) => option(v, l, order?.paymentMethod || 'transfer_bca')).join('') +
        '</select>') +
      field('Alamat Pengiriman (Bila Kurir)', input('shippingAddress', order?.shippingAddress ?? '', 'maxlength="240" placeholder="Kosongkan bila ambil di bengkel"'), true) +
      field('Catatan Pelanggan', input('notes', order?.notes ?? '', 'maxlength="300" placeholder="Contoh: Ambil sore atau pasang di bengkel"'), true) +
      '</div>' +
      (isLockedItems
        ? '<div style="margin-top:16px"><p class="op-hint" style="margin:0 0 8px">Item pesanan yang sudah selesai tidak dapat diubah karena stok sudah dicatat keluar.</p>' +
          table(['Kode', 'Sparepart', 'Jumlah', 'Subtotal'], (order.items || []).map(i => [escape(i.code), escape(i.name), number(i.quantity) + ' unit', escape(rupiah(i.unitPrice * i.quantity))]), 'Tidak ada item.') +
          '</div>'
        : '<div data-ord-lines></div><div class="op-addline"><button type="button" class="op-button" data-ord-add>+ Tambah Item Sparepart</button></div>') +
      '<div class="op-total"><span>Total Tagihan (termasuk ongkir)</span><strong data-ord-total>' + escape(rupiah(order?.total || 0)) + '</strong></div>' +
      '<div class="op-fields" style="margin-top:16px">' +
      field('Status Pembayaran', '<select name="paymentStatus">' +
        [['unpaid', 'Belum Dibayar'], ['waiting_verification', 'Menunggu Verifikasi'], ['paid', 'Lunas / Terverifikasi'], ['failed', 'Ditolak'], ['refunded', 'Refund']].map(([v, l]) => option(v, l, order?.paymentStatus || 'unpaid')).join('') +
        '</select>') +
      field('Status Pesanan', '<select name="status">' + statusOptions.map(([v, l]) => option(v, l, order?.status || 'pending')).join('') + '</select>') +
      field('Bukti / Ref Pembayaran', input('paymentProof', order?.paymentProof ?? '', 'maxlength="200" placeholder="Nama pengirim atau nomor referensi transfer"'), true) +
      field('Catatan Peninjau / Admin', input('reviewNote', order?.reviewNote ?? '', 'maxlength="300" placeholder="Contoh: Barang sudah disiapkan di meja kasir"'), true) +
      '</div>';

    const el = dialog(isEdit ? 'Atur Pesanan ' + order.orderCode : 'Buat Pesanan Baru', formMarkup(body, isEdit ? 'Simpan Pengaturan' : 'Buat Pesanan'));
    const linesWrap = el.querySelector('[data-ord-lines]');
    const totalEl = el.querySelector('[data-ord-total]');
    const delivSel = el.querySelector('[name=deliveryMethod]');

    function calcOrderTotal() {
      if (!linesWrap) return;
      let sum = 0;
      const rows = linesWrap.querySelectorAll('.op-line');
      rows.forEach((row, idx) => {
        row.querySelector('[data-line-idx]').textContent = 'Item #' + (idx + 1);
        const rm = row.querySelector('[data-ord-rm]');
        if (rm) rm.hidden = rows.length <= 1;
        const sel = row.querySelector('[name=itemPart]');
        const qtyEl = row.querySelector('[name=itemQty]');
        const infoEl = row.querySelector('.op-available');
        const p = parts().find(x => String(x.id) === String(sel.value));
        const qty = Math.max(1, Number(qtyEl.value || 1));
        if (p) {
          qtyEl.max = Math.max(1, p.stock);
          sum += p.price * qty;
          infoEl.textContent = 'Stok tersedia: ' + number(p.stock) + ' unit · Subtotal: ' + rupiah(p.price * qty);
        } else {
          infoEl.textContent = '';
        }
      });
      const fee = delivSel?.value === 'courier' ? 15000 : 0;
      totalEl.textContent = rupiah(sum + fee);
    }
    delivSel?.addEventListener('change', calcOrderTotal);

    function addOrderLine(initialPartId = '', initialQty = 1) {
      if (!linesWrap) return;
      const partPool = availableParts.length ? availableParts : parts();
      const chosenId = initialPartId || partPool[0]?.id || '';
      const opts = partPool.map(p => option(p.id, p.code + ' · ' + p.name + ' (' + rupiah(p.price) + ' | Stok ' + p.stock + ')', chosenId)).join('');
      const div = document.createElement('div');
      div.className = 'op-line';
      div.innerHTML =
        '<div class="op-line-head"><span data-line-idx>Item</span><button type="button" class="op-remove" data-ord-rm>Hapus</button></div>' +
        '<div class="op-fields">' +
        field('Sparepart', '<select name="itemPart" required>' + opts + '</select>') +
        field('Jumlah Unit', input('itemQty', initialQty, 'type="number" required min="1" max="1000"')) +
        '</div>' +
        '<span class="op-available"></span>';
      div.querySelector('[data-ord-rm]').onclick = () => { div.remove(); calcOrderTotal(); };
      div.addEventListener('change', calcOrderTotal);
      div.addEventListener('input', calcOrderTotal);
      linesWrap.append(div);
      calcOrderTotal();
    }

    if (linesWrap) {
      if (isEdit && order.items?.length) {
        order.items.forEach(item => addOrderLine(item.partId, item.quantity));
      } else {
        addOrderLine();
      }
      el.querySelector('[data-ord-add]').onclick = () => addOrderLine();
    }

    bindSave(el, values => {
      const payload = {
        customerName: String(values.get('customerName') || '').trim(),
        motorInfo: String(values.get('motorInfo') || '').trim(),
        deliveryMethod: values.get('deliveryMethod'),
        shippingAddress: String(values.get('shippingAddress') || '').trim(),
        paymentMethod: values.get('paymentMethod'),
        paymentStatus: values.get('paymentStatus'),
        paymentProof: String(values.get('paymentProof') || '').trim(),
        notes: String(values.get('notes') || '').trim(),
        status: values.get('status'),
        reviewNote: String(values.get('reviewNote') || '').trim()
      };
      if (linesWrap) {
        const items = [...linesWrap.querySelectorAll('.op-line')].map(row => ({
          partId: row.querySelector('[name=itemPart]').value,
          quantity: Number(row.querySelector('[name=itemQty]').value)
        }));
        payload.items = items;
      }
      return {
        url: isEdit ? '/api/orders/' + encodeURIComponent(order.id) : '/api/orders',
        method: isEdit ? 'PATCH' : 'POST',
        payload
      };
    }, isEdit ? 'Pengaturan pesanan diperbarui.' : 'Pesanan baru berhasil dibuat.', async () => {
      await app().refresh();
      if (onDone) onDone();
    });
  }

  /* CRUD Pengguna (Users) */
  async function renderUsers(container) {
    if (!can('users', 'read')) {
      container.innerHTML = '<section class="op-page"><p class="op-empty">Role Anda tidak memiliki izin mengelola Pengguna.</p></section>';
      return;
    }
    container.innerHTML = '<section class="op-page"><div class="op-pagehead"><h1>Manajemen Pengguna</h1></div><p class="load">Memuat daftar pengguna...</p></section>';
    try {
      const [usersRes, rolesRes] = await Promise.all([
        api('/api/users'),
        can('rbac', 'read') ? api('/api/roles') : Promise.resolve(null)
      ]);
      if (!usersRes.ok) throw await failMessage(usersRes);
      const { users } = await usersRes.json();
      const rolesData = rolesRes && rolesRes.ok ? await rolesRes.json() : {
        roles: [
          { id: 'role-admin', code: 'admin', name: 'Administrator' },
          { id: 'role-manager', code: 'manager', name: 'Manajer / Owner' },
          { id: 'role-member', code: 'member', name: 'Pelanggan / Member' }
        ]
      };
      const roles = rolesData.roles;

      container.innerHTML =
        '<section class="op-page"><div class="op-pagehead"><h1>Manajemen Pengguna</h1>' +
        (can('users', 'create') ? '<button type="button" class="op-button op-primary" data-new-user>+ Tambah Pengguna</button>' : '') +
        '</div>' +
        table(['Nama Lengkap', 'Username', 'Email', 'Role RBAC', 'Status', 'Aksi'], users.map(u => [
          '<strong>' + escape(u.fullName) + '</strong>',
          '<code>' + escape(u.username) + '</code>',
          escape(u.email),
          '<span class="op-role-pill ' + escape(u.roleCode) + '">' + escape(u.roleName) + '</span>',
          '<span class="op-status-pill ' + (u.active ? 'active' : 'inactive') + '">' + (u.active ? 'Aktif' : 'Nonaktif') + '</span>',
          ((can('users', 'update') ? '<button type="button" class="op-link" data-edit-user="' + escape(u.id) + '">Edit</button> ' : '') +
           (can('users', 'delete') && u.id !== app().auth?.user?.id ? '<button type="button" class="op-link" data-del-user="' + escape(u.id) + '">Hapus</button>' : '')) || '-'
        ]), 'Belum ada pengguna.') +
        '</section>';

      container.querySelector('[data-new-user]')?.addEventListener('click', () => openUserForm(null, roles, () => renderUsers(container)));
      container.querySelectorAll('[data-edit-user]').forEach(btn => {
        btn.onclick = () => openUserForm(users.find(u => u.id === btn.dataset.editUser), roles, () => renderUsers(container));
      });
      container.querySelectorAll('[data-del-user]').forEach(btn => {
        btn.onclick = () => openUserDelete(users.find(u => u.id === btn.dataset.delUser), () => renderUsers(container));
      });
    } catch (failure) {
      container.innerHTML = '<section class="op-page"><p class="op-error">' + escape(failure.message) + '</p></section>';
    }
  }

  function openUserForm(user, roles, onDone) {
    const body = '<div class="op-fields">' +
      field('Nama Lengkap', input('fullName', user?.fullName ?? '', 'required maxlength="100" placeholder="Nama lengkap pengguna"'), true) +
      (user
        ? field('Username', input('username', user.username, 'readonly'))
        : field('Username', input('username', '', 'required maxlength="40" placeholder="contoh: staf_gudang"'))) +
      field('Email', input('email', user?.email ?? '', 'type="email" required maxlength="120" placeholder="nama@motora.id"')) +
      field('Role RBAC', '<select name="roleId" required>' + roles.map(r => option(r.id, r.name + ' (' + r.code + ')', user?.roleId)).join('') + '</select>') +
      field('Status Akun', '<select name="active">' + option('1', 'Aktif', user == null || user.active ? '1' : '0') + option('0', 'Nonaktif', user && !user.active ? '0' : '') + '</select>') +
      field(user ? 'Kata Sandi Baru (Kosongkan bila tidak diganti)' : 'Kata Sandi Awal (Minimal 6 karakter)', input('password', '', (user ? '' : 'required ') + 'type="password" minlength="6" maxlength="120" placeholder="Minimal 6 karakter"'), true) +
      '</div>';
    const el = dialog(user ? 'Edit Pengguna: ' + user.username : 'Tambah Pengguna Baru', formMarkup(body, 'Simpan Pengguna'));
    bindSave(el, values => {
      const payload = {
        fullName: String(values.get('fullName') || '').trim(),
        email: String(values.get('email') || '').trim(),
        roleId: values.get('roleId'),
        active: values.get('active') === '1'
      };
      if (!user) payload.username = String(values.get('username') || '').trim();
      const pw = String(values.get('password') || '');
      if (pw) payload.password = pw;
      return {
        url: user ? '/api/users/' + encodeURIComponent(user.id) : '/api/users',
        method: user ? 'PATCH' : 'POST',
        payload
      };
    }, 'Data pengguna tersimpan.', onDone);
  }

  function openUserDelete(user, onDone) {
    if (!user) return;
    const el = dialog('Hapus Pengguna?',
      '<div class="op-content"><p><strong>' + escape(user.fullName) + '</strong> (<code>' + escape(user.username) + '</code>)</p>' +
      '<p class="op-warning">Akun pengguna ini beserta sesi aktifnya akan dihapus secara permanen.</p>' +
      '<p class="op-error" role="alert"></p>' +
      '<div class="op-actions">' + button('Batal', 'cancel') + '<button type="button" class="op-button op-danger" data-op="confirm">Hapus Pengguna</button></div></div>');
    el.querySelector('[data-op=cancel]').onclick = () => el.close();
    el.querySelector('[data-op=confirm]').onclick = async event => {
      const btn = event.currentTarget;
      btn.disabled = true;
      try {
        const res = await api('/api/users/' + encodeURIComponent(user.id), { method: 'DELETE' });
        if (!res.ok) throw await failMessage(res);
        el.close();
        app().toast('Pengguna dihapus.');
        if (onDone) onDone();
      } catch (failure) {
        el.querySelector('.op-error').textContent = failure.message;
        btn.disabled = false;
      }
    };
  }

  /* CRUD Role & Pengelolaan Matriks RBAC */
  let selectedRoleId = 'role-admin';
  async function renderRbac(container) {
    if (!can('rbac', 'read')) {
      container.innerHTML = '<section class="op-page"><p class="op-empty">Role Anda tidak memiliki izin mengakses Pengelolaan RBAC.</p></section>';
      return;
    }
    container.innerHTML = '<section class="op-page"><div class="op-pagehead"><h1>Pengelolaan RBAC</h1></div><p class="load">Memuat matriks Role-Based Access Control...</p></section>';
    try {
      const res = await api('/api/roles');
      if (!res.ok) throw await failMessage(res);
      const { roles, modules } = await res.json();
      if (!roles.some(r => r.id === selectedRoleId) && roles.length) selectedRoleId = roles[0].id;
      const activeRole = roles.find(r => r.id === selectedRoleId) || roles[0];
      const canEdit = can('rbac', 'update');

      container.innerHTML =
        '<section class="op-page">' +
        '<div class="op-pagehead"><h1>Pengelolaan RBAC</h1>' +
        (can('rbac', 'create') ? '<button type="button" class="op-button op-primary" data-new-role>+ Tambah Role Baru</button>' : '') +
        '</div>' +
        '<div class="op-rbac-layout">' +
        '<div class="op-role-list" role="tablist" aria-label="Daftar Role">' +
        roles.map(r =>
          '<button type="button" class="op-role-card' + (r.id === activeRole.id ? ' is-active' : '') + '" data-select-role="' + escape(r.id) + '">' +
          '<strong>' + escape(r.name) + '</strong>' +
          '<small>Kode: ' + escape(r.code) + ' · ' + number(r.userCount) + ' akun' + (r.isSystem ? ' · Sistem' : ' · Kustom') + '</small>' +
          '</button>'
        ).join('') +
        '</div>' +
        '<form class="op-rbac-panel" id="rbac-matrix-form">' +
        '<div class="op-fields" style="margin-bottom:18px">' +
        field('Nama Role', input('name', activeRole.name, (canEdit ? 'required ' : 'readonly ') + 'maxlength="60"')) +
        field('Kode Role', input('code', activeRole.code, 'readonly')) +
        field('Deskripsi Tugas & Wewenang', input('description', activeRole.description || '', (canEdit ? '' : 'readonly ') + 'maxlength="200"'), true) +
        '</div>' +
        '<div class="op-scroll">' +
        '<table class="op-table">' +
        '<thead><tr><th>Modul Fitur</th><th class="op-check-cell">Create</th><th class="op-check-cell">Read</th><th class="op-check-cell">Update</th><th class="op-check-cell">Delete</th></tr></thead>' +
        '<tbody>' +
        modules.map(m => {
          const p = activeRole.permissions?.[m.code] || {};
          const lockSelf = activeRole.code === 'admin' && (m.code === 'rbac' || m.code === 'users');
          return '<tr>' +
            '<td><strong>' + escape(m.label) + '</strong><br><small style="color:#666;font-family:var(--op-mono)">' + escape(m.code) + '</small></td>' +
            ['canCreate', 'canRead', 'canUpdate', 'canDelete'].map(col => {
              const forced = lockSelf && (col === 'canRead' || col === 'canUpdate');
              const disabledAttr = (!canEdit || forced) ? ' disabled' : '';
              return '<td class="op-check-cell"><input type="checkbox" data-mod="' + escape(m.code) + '" data-col="' + col + '"' + (p[col] ? ' checked' : '') + disabledAttr + ' aria-label="' + escape(m.label + ' ' + col) + '"></td>';
            }).join('') +
            '</tr>';
        }).join('') +
        '</tbody></table></div>' +
        '<p class="op-error" role="alert"></p>' +
        '<div class="op-actions" style="margin-top:18px">' +
        (!activeRole.isSystem && can('rbac', 'delete') ? '<button type="button" class="op-button op-danger" data-del-role>Hapus Role Ini</button>' : '') +
        (canEdit ? '<button type="submit" class="op-button op-primary">Simpan Matriks RBAC</button>' : '') +
        '</div>' +
        '</form></div></section>';

      container.querySelectorAll('[data-select-role]').forEach(btn => {
        btn.onclick = () => { selectedRoleId = btn.dataset.selectRole; renderRbac(container); };
      });
      container.querySelector('[data-new-role]')?.addEventListener('click', () => {
        const body = '<div class="op-fields">' +
          field('Nama Role Baru', input('name', '', 'required maxlength="60" placeholder="Contoh: Staf Gudang"'), true) +
          field('Kode Role (huruf kecil tanpa spasi)', input('code', '', 'required maxlength="30" placeholder="Contoh: gudang"'), true) +
          field('Deskripsi Role', input('description', '', 'maxlength="200" placeholder="Contoh: Mengelola stok barang masuk dan fisik gudang"'), true) +
          '</div>';
        const el = dialog('Tambah Role RBAC Baru', formMarkup(body, 'Buat Role'));
        bindSave(el, values => ({
          url: '/api/roles',
          method: 'POST',
          payload: {
            name: String(values.get('name') || '').trim(),
            code: String(values.get('code') || '').trim().toLowerCase(),
            description: String(values.get('description') || '').trim(),
            permissions: { parts: { canRead: true }, categories: { canRead: true } }
          }
        }), 'Role baru berhasil dibuat. Silakan atur matriks izinnya.', () => renderRbac(container));
      });
      container.querySelector('[data-del-role]')?.addEventListener('click', async () => {
        const el = dialog('Hapus Role ' + activeRole.name + '?',
          '<div class="op-content"><p class="op-warning">Role kustom <strong>' + escape(activeRole.name) + '</strong> akan dihapus dari sistem RBAC.</p><p class="op-error" role="alert"></p><div class="op-actions">' + button('Batal', 'cancel') + '<button type="button" class="op-button op-danger" data-op="confirm">Hapus Role</button></div></div>');
        el.querySelector('[data-op=cancel]').onclick = () => el.close();
        el.querySelector('[data-op=confirm]').onclick = async e => {
          e.currentTarget.disabled = true;
          try {
            const r = await api('/api/roles/' + encodeURIComponent(activeRole.id), { method: 'DELETE' });
            if (!r.ok) throw await failMessage(r);
            el.close();
            selectedRoleId = 'role-admin';
            app().toast('Role dihapus.');
            renderRbac(container);
          } catch (err) {
            el.querySelector('.op-error').textContent = err.message;
            e.currentTarget.disabled = false;
          }
        };
      });

      const form = container.querySelector('#rbac-matrix-form');
      if (form && canEdit) {
        form.onsubmit = async event => {
          event.preventDefault();
          const submit = form.querySelector('[type=submit]');
          const err = form.querySelector('.op-error');
          submit.disabled = true;
          err.textContent = '';
          const permissions = {};
          for (const m of modules) permissions[m.code] = { canCreate: false, canRead: false, canUpdate: false, canDelete: false };
          for (const box of form.querySelectorAll('input[type=checkbox]')) {
            permissions[box.dataset.mod][box.dataset.col] = box.checked;
          }
          try {
            const r = await api('/api/roles/' + encodeURIComponent(activeRole.id), {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: form.elements.name.value.trim(),
                description: form.elements.description.value.trim(),
                permissions
              })
            });
            if (!r.ok) throw await failMessage(r);
            await app().refreshAuth();
            app().toast('Matriks RBAC untuk ' + activeRole.name + ' berhasil diperbarui.');
            renderRbac(container);
          } catch (failure) {
            err.textContent = failure.message;
            submit.disabled = false;
          }
        };
      }
    } catch (failure) {
      container.innerHTML = '<section class="op-page"><p class="op-error">' + escape(failure.message) + '</p></section>';
    }
  }

  function openMovement(type, id) {
    const incoming = type === 'in';
    const available = parts().filter(p => incoming || (p.stock > 0 && p.active !== false));
    if (!available.length) return app().toast(incoming ? 'Tambahkan sparepart terlebih dahulu.' : 'Belum ada sparepart dengan stok tersedia.');
    const candidates = available.map(p => option(p.id, p.name + ' · ' + p.code)).join('');
    const suppliers = app().state.suppliers || [];
    const body = '<div class="op-fields">' +
      field('Tanggal', input('date', today(), 'type="date" required')) +
      field(incoming ? 'Nama pemasok' : 'Pelanggan (opsional)', input('party', '', incoming ? 'required list="op-suppliers" maxlength="120"' : 'maxlength="120" placeholder="Pelanggan umum"')) +
      '</div><datalist id="op-suppliers">' + suppliers.map(s => option(s.name, s.name)).join('') + '</datalist>' +
      '<div class="op-lines"></div><div class="op-addline">' + button('+ Tambah item', 'add') + '</div><div class="op-total"><span>Total transaksi</span><strong></strong></div>';
    const el = dialog(incoming ? 'Catat barang masuk' : 'Catat penjualan', formMarkup(body, 'Simpan transaksi'));
    const lines = el.querySelector('.op-lines');
    const total = el.querySelector('.op-total strong');
    function update() {
      let sum = 0;
      for (const row of lines.children) {
        const part = findPart(row.querySelector('select').value);
        const qty = row.querySelector('[data-qty]');
        const price = row.querySelector('[data-cost]');
        price.readOnly = !incoming;
        if (!incoming) { price.value = part?.price ?? ''; qty.max = String(part?.stock || 0); }
        row.querySelector('.op-available').textContent = part ? 'Stok tersedia ' + number(part.stock) + ' unit' : '';
        sum += Number(qty.value) * Number(price.value);
        row.querySelector('.op-remove').hidden = lines.children.length <= 1;
      }
      total.textContent = rupiah(sum);
    }
    function newLine(partId) {
      const row = document.createElement('div');
      row.className = 'op-line';
      row.innerHTML = '<div class="op-line-head"><span>Item transaksi</span><button type="button" class="op-remove">Hapus item</button></div>' +
        field('Sparepart', '<select required><option value="">Pilih sparepart</option>' + candidates + '</select>') +
        '<div class="op-fields">' + field('Jumlah unit', '<input type="number" required min="1" step="1" value="1" data-qty>') +
        field(incoming ? 'Harga beli per unit (Rp)' : 'Harga jual per unit (Rp)', '<input type="number" required min="0" step="1" data-cost>') +
        '</div><span class="op-available"></span>';
      const select = row.querySelector('select');
      if (partId != null) select.value = String(partId);
      row.querySelector('.op-remove').onclick = () => { row.remove(); update(); };
      lines.append(row);
      update();
      return select;
    }
    newLine(id);
    el.querySelector('[data-op=add]').onclick = () => newLine().focus();
    lines.addEventListener('input', update);
    lines.addEventListener('change', update);
    const key = crypto.randomUUID();
    bindSave(el, values => {
      const items = Array.from(lines.children, row => {
        const part = findPart(row.querySelector('select').value);
        const quantity = Number(row.querySelector('[data-qty]').value);
        if (!part) throw new Error('Pilih sparepart untuk setiap item.');
        if (!incoming && quantity > part.stock) throw new Error('Stok ' + part.name + ' tidak mencukupi.');
        const item = { partId: part.id, quantity };
        if (incoming) item.unitPrice = Number(row.querySelector('[data-cost]').value);
        return item;
      });
      if (new Set(items.map(i => i.partId)).size !== items.length) throw new Error('Gunakan satu baris per sparepart dan sesuaikan jumlahnya.');
      return { url: '/api/transactions', method: 'POST', payload: { id: key, type: incoming ? 'in' : 'sale', date: values.get('date'), party: values.get('party').trim() || 'Pelanggan umum', items } };
    }, incoming ? 'Barang masuk tersimpan. Stok sudah bertambah.' : 'Penjualan tersimpan. Stok sudah diperbarui.');
  }

  function table(headers, rows, emptyText) {
    return rows.length ? '<div class="op-scroll" tabindex="0" role="region" aria-label="Tabel ' + escape(headers[0]) + '"><table class="op-table"><thead><tr>' +
      headers.map(label => '<th scope="col">' + escape(label) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(cells => '<tr>' + cells.map(value => '<td>' + value + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div>' : '<p class="op-empty">' + escape(emptyText) + '</p>';
  }
  const historyFilters = { type: '', from: '', until: '' };
  const reportFilters = { from: '', until: '' };
  function dateFields(filters, kinds) {
    return '<div class="op-filters">' + field('Dari tanggal', input('from', filters.from, 'type="date"')) +
      field('Sampai tanggal', input('until', filters.until, 'type="date"')) + (kinds ? field('Jenis transaksi', '<select name="type">' +
        [['', 'Semua transaksi'], ['in', 'Barang masuk'], ['sale', 'Penjualan']].map(([v, t]) => option(v, t, filters.type)).join('') + '</select>') : '') +
      button('Atur ulang', 'reset') + '</div>';
  }
  function byPeriod(filters) {
    return movements().filter(tx => (!filters.from || tx.date.slice(0, 10) >= filters.from) &&
      (!filters.until || tx.date.slice(0, 10) <= filters.until) && (!filters.type || filters.type === tx.type))
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  function useFilters(container, filters, update) {
    const filterBar = container.querySelector('.op-filters');
    const from = filterBar.querySelector('[name=from]');
    const until = filterBar.querySelector('[name=until]');
    function refresh() {
      from.max = until.value;
      until.min = from.value;
      const invalid = !from.validity.valid || !until.validity.valid;
      const message = container.querySelector('[data-error]');
      message.textContent = invalid ? 'Tanggal akhir harus sama atau setelah tanggal awal.' : '';
      const target = container.querySelector('.op-result');
      target.hidden = invalid;
      if (!invalid) update(byPeriod(filters));
    }
    filterBar.onchange = event => {
      if (Object.hasOwn(filters, event.target.name)) filters[event.target.name] = event.target.value;
      refresh();
    };
    filterBar.querySelector('[data-op=reset]').onclick = () => {
      for (const control of filterBar.querySelectorAll('[name]')) { control.value = ''; filters[control.name] = ''; }
      refresh();
    };
    refresh();
  }
  function transactionDetail(tx) {
    const rows = tx.items.map(item => [escape(item.name), number(item.quantity), escape(rupiah(item.unitPrice)), escape(rupiah(item.quantity * item.unitPrice))]);
    dialog(typeLabel(tx.type), '<div class="op-content"><dl class="op-definition"><div><dt>Tanggal</dt><dd>' + escape(indonesiaDate(tx.date)) + '</dd></div><div><dt>' +
      (tx.type === 'in' ? 'Pemasok' : 'Pelanggan') + '</dt><dd>' + escape(tx.party || 'Pelanggan umum') + '</dd></div></dl>' +
      table(['Sparepart', 'Jumlah', 'Harga satuan', 'Subtotal'], rows, 'Belum ada item.') + '<div class="op-total"><span>Total transaksi</span><strong>' + escape(rupiah(tx.total)) + '</strong></div></div>');
  }
  function renderHistory(container) {
    const actions = can('transactions', 'create') ? (button('Barang masuk', 'in') + button('Catat penjualan', 'sale', true)) : '';
    container.innerHTML = '<section class="op-page"><div class="op-pagehead"><h1>Riwayat transaksi</h1>' + (actions ? '<div class="op-actions">' + actions + '</div>' : '') + '</div>' + dateFields(historyFilters, true) +
      '<p class="op-error" role="alert" data-error></p><div class="op-result"></div></section>';
    for (const type of ['in', 'sale']) container.querySelector('[data-op=' + type + ']')?.addEventListener('click', () => openMovement(type));
    const target = container.querySelector('.op-result');
    useFilters(container, historyFilters, txs => {
      target.innerHTML = table(['Tanggal', 'Jenis', 'Pemasok / pelanggan', 'Jumlah', 'Total', 'Rincian'], txs.map((tx, index) => [
        escape(indonesiaDate(tx.date)), escape(typeLabel(tx.type)), escape(tx.party || 'Pelanggan umum'), number(units(tx)) + ' unit', escape(rupiah(tx.total)),
        '<button type="button" class="op-link" data-tx="' + index + '">Lihat detail</button>']),
        'Belum ada transaksi yang sesuai dengan filter.');
      target.querySelectorAll('[data-tx]').forEach(btn => { btn.onclick = () => transactionDetail(txs[Number(btn.dataset.tx)]); });
    });
  }
  function renderReports(container) {
    if (!can('reports', 'read')) {
      container.innerHTML = '<section class="op-page"><p class="op-empty">Role Anda tidak memiliki izin melihat Laporan Transaksi.</p></section>';
      return;
    }
    container.innerHTML = '<section class="op-page"><div class="op-pagehead"><h1>Laporan transaksi</h1></div>' +
      dateFields(reportFilters, false) + '<p class="op-error" role="alert" data-error></p><div class="op-result"></div></section>';
    const target = container.querySelector('.op-result');
    useFilters(container, reportFilters, txs => {
      const byPart = new Map();
      let incoming = 0, outgoing = 0, revenue = 0;
      for (const tx of txs) {
        const sale = tx.type === 'sale';
        if (sale) { outgoing += units(tx); revenue += Number(tx.total); } else incoming += units(tx);
        for (const item of tx.items) {
          let row = byPart.get(item.partId);
          if (!row) { row = { name: item.name, code: item.code, bought: 0, sold: 0, revenue: 0 }; byPart.set(item.partId, row); }
          if (sale) { row.sold += item.quantity; row.revenue += item.quantity * item.unitPrice; } else row.bought += item.quantity;
        }
      }
      const list = [...byPart.values()].sort((a, b) => b.sold - a.sold || a.name.localeCompare(b.name, 'id'));
      const cards = [['Unit masuk', number(incoming)], ['Unit terjual', number(outgoing)], ['Nilai penjualan', rupiah(revenue)]];
      target.innerHTML = '<div class="op-metrics">' + cards.map(([label, value]) => '<div><span>' + label + '</span><strong>' + escape(value) + '</strong></div>').join('') +
        '</div><div class="op-subhead"><h2>Rekap per sparepart</h2>' + (list.length ? button('Unduh CSV', 'csv') : '') + '</div>' +
        table(['Sparepart', 'Kode', 'Masuk', 'Terjual', 'Nilai penjualan'], list.map(row => [escape(row.name), escape(row.code), number(row.bought), number(row.sold), escape(rupiah(row.revenue))]), 'Belum ada transaksi pada periode ini.');
      const download = target.querySelector('[data-op=csv]');
      if (download) download.onclick = () => {
        const rows = [['Sparepart', 'Kode', 'Masuk', 'Terjual', 'Nilai penjualan (Rp)'], ...list.map(row => [row.name, row.code, row.bought, row.sold, row.revenue])];
        const csv = rows.map(cells => cells.map(value => {
          let s = String(value);
          if (typeof value === 'string' && /^[\s]*[=+@-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        }).join(',')).join('\r\n');
        const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'laporan-sparepart-' + (reportFilters.from || 'awal') + '-' + (reportFilters.until || today()) + '.csv';
        document.body.append(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };
    });
  }

  window.ops = {
    renderLogin, openPart, openDetail, openMovement, openPhotos,
    openCategories, renderCategoriesPage, openDeletePart,
    renderSuppliers, renderOrders, renderHistory, renderReports,
    renderUsers, renderRbac
  };
})();
