/* Kadir Shoes — ortak veri katmanı.
   Hem yönetim paneli hem vitrin bu dosyayı okur. Veri tarayıcının
   localStorage'ında durur; tek kaynak burasıdır. */
(function () {
  'use strict';

  var KEY = 'ks_store_v2';
  var SESSION_KEY = 'ks_admin_session';
  var SIZES = [36, 37, 38, 39, 40, 41, 42, 43, 44, 45];

  var PALETTE = [
    ['Siyah', '#1B1917'], ['Kahve', '#4A2E20'], ['Taba', '#7A4B2A'],
    ['Haki', '#3B342C'], ['Lacivert', '#1E2230'], ['Antrasit', '#22201E'],
    ['Bordo', '#4A2028'], ['Bej', '#6E5A44']
  ];

  var ORDER_STATES = ['Yeni', 'Hazırlanıyor', 'Kargoda', 'Teslim', 'İptal'];

  /* ---------- yardımcılar ---------- */

  function slugify(s) {
    var map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', İ: 'i', Ö: 'o', Ş: 's', Ü: 'u' };
    return String(s || '')
      .replace(/[çğıöşüÇĞİÖŞÜ]/g, function (c) { return map[c] || c; })
      .toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'urun';
  }

  function fmt(n) {
    return (Number(n) || 0).toLocaleString('tr-TR') + ' TL';
  }

  function emptyStock() {
    var s = {};
    SIZES.forEach(function (n) { s[n] = 0; });
    return s;
  }

  function stockOf(p) {
    if (!p || !p.stock) return 0;
    return SIZES.reduce(function (t, n) { return t + (Number(p.stock[n]) || 0); }, 0);
  }

  /** Sitede satılabilir numaralar — stoğu 0'dan büyük olanlar. */
  function sizesInStock(p) {
    return SIZES.filter(function (n) { return (Number(p.stock[n]) || 0) > 0; });
  }

  /** Ürüne tanımlı ama stoğu bitmiş numaralar (sitede üstü çizili görünür). */
  function sizesOut(p) {
    return SIZES.filter(function (n) {
      return (p.activeSizes || []).indexOf(n) > -1 && (Number(p.stock[n]) || 0) === 0;
    });
  }

  /* ---------- şema ---------- */

  function normalizeProduct(p) {
    var out = {
      id: p.id || ('p' + Date.now() + Math.floor(Math.random() * 1000)),
      slug: p.slug || slugify(p.name),
      name: p.name || '',
      sku: p.sku || '',
      cat: p.cat || '',
      price: Number(p.price) || 0,
      old: Number(p.old) || 0,
      tag: p.tag || '',
      desc: p.desc || '',
      specs: Array.isArray(p.specs) ? p.specs.filter(Boolean) : [],
      colors: Array.isArray(p.colors) ? p.colors : [],
      stock: Object.assign(emptyStock(), p.stock || {}),
      photos: Array.isArray(p.photos) ? p.photos : [],
      status: p.status === 'Yayında' ? 'Yayında' : 'Taslak',
      updated: p.updated || Date.now()
    };
    SIZES.forEach(function (n) { out.stock[n] = Number(out.stock[n]) || 0; });
    // Ürünün "sattığı" numaralar: stoğu olanlar + elle işaretlenenler
    out.activeSizes = Array.isArray(p.activeSizes) && p.activeSizes.length
      ? p.activeSizes.map(Number)
      : sizesInStock(out);
    return out;
  }

  /* Yeni kurulumda mağaza boş açılır. Ürünleri panelden siz girersiniz.
     Kategoriler bir başlangıç noktası olarak duruyor — Kategoriler
     bölümünden silip kendinizinkini ekleyebilirsiniz. */
  function seed() {
    return {
      v: 2,
      cats: [
        { key: 'klasik', name: 'Klasik Oxford' },
        { key: 'loafer', name: 'Loafer & Makosen' },
        { key: 'bot', name: 'Bot & Postal' },
        { key: 'chelsea', name: 'Chelsea Bot' }
      ],
      products: [],
      orders: [],
      settings: {
        showBar: true,
        barText: '500 TL üzeri kargo bedava · 14 gün içinde ücretsiz değişim',
        freeShipOver: 500,
        shipCost: 49,
        whatsapp: '905414842582',
        instagram: 'kadir.shoes',
        phone: '+905414842582',
        brandLine: 'Kırşehir\u2019de el dikişi deri ayakkabı',
        adminPass: 'kadir2024'
      }
    };
  }

  /* ---------- okuma / yazma ---------- */

  var listeners = [];

  function load() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return seed();
    var d;
    try { d = JSON.parse(raw); } catch (e) { return seed(); }
    if (!d || !Array.isArray(d.products)) return seed();
    var base = seed();
    d.products = d.products.map(normalizeProduct);
    d.cats = Array.isArray(d.cats) && d.cats.length ? d.cats : base.cats;
    d.orders = Array.isArray(d.orders) ? d.orders : [];
    d.settings = Object.assign({}, base.settings, d.settings || {});
    d.v = 2;
    return d;
  }

  function save(data) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
      emit(data);
      return { ok: true };
    } catch (e) {
      return {
        ok: false,
        message: 'Tarayıcı deposu doldu. Fotoğrafları küçültün veya birkaç ürünü silin. ' +
                 'Yedek almak için Ayarlar > Yedeği indir.'
      };
    }
  }

  function emit(data) {
    listeners.forEach(function (fn) { try { fn(data); } catch (e) {} });
  }

  function onChange(fn) {
    listeners.push(fn);
    // Başka sekmede yapılan değişiklik de yakalansın
    window.addEventListener('storage', function (e) {
      if (e.key === KEY) fn(load());
    });
  }

  function usedBytes() {
    try { return (window.localStorage.getItem(KEY) || '').length * 2; } catch (e) { return 0; }
  }

  function reset() {
    var d = seed();
    save(d);
    return d;
  }

  /* ---------- fotoğraf ---------- */

  /** Dosyayı tarayıcıda küçültüp data URL'e çevirir. Depoyu şişirmemek için şart. */
  function readPhoto(file, maxPx, quality) {
    maxPx = maxPx || 800;
    quality = quality || 0.75;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error('Bu bir görsel dosyası değil.'));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Dosya okunamadı.')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('Görsel açılamadı.')); };
        img.onload = function () {
          var w = img.width, h = img.height;
          var scale = Math.min(1, maxPx / Math.max(w, h));
          var cw = Math.round(w * scale), ch = Math.round(h * scale);
          var c = document.createElement('canvas');
          c.width = cw; c.height = ch;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#0B1113';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- sipariş ---------- */

  function nextOrderNo(data) {
    var max = 24800;
    data.orders.forEach(function (o) {
      var n = parseInt(String(o.no).replace(/\D/g, ''), 10);
      if (n && n > max) max = n;
    });
    return 'KS-' + (max + 1);
  }

  /** Vitrindeki checkout buraya sipariş düşürür ve stoktan düşer. */
  function placeOrder(customer, cart) {
    var data = load();
    var lines = cart.map(function (c) {
      var p = data.products.filter(function (x) { return x.id === c.id; })[0];
      return {
        id: c.id,
        name: p ? p.name : 'Ürün',
        size: c.size,
        color: c.colorName || '',
        qty: c.qty,
        price: p ? p.price : 0
      };
    });
    var total = lines.reduce(function (t, l) { return t + l.price * l.qty; }, 0);
    var order = {
      no: nextOrderNo(data),
      who: customer.name || 'İsimsiz',
      phone: customer.phone || '',
      addr: customer.addr || '',
      item: lines.map(function (l) { return l.name + ' · ' + l.size; }).join(', '),
      lines: lines,
      total: total,
      status: 'Yeni',
      date: Date.now()
    };
    // stok düş
    data.products = data.products.map(function (p) {
      var hit = lines.filter(function (l) { return l.id === p.id; });
      if (!hit.length) return p;
      var stock = Object.assign({}, p.stock);
      hit.forEach(function (l) { stock[l.size] = Math.max(0, (Number(stock[l.size]) || 0) - l.qty); });
      return Object.assign({}, p, { stock: stock });
    });
    data.orders = [order].concat(data.orders);
    save(data);
    return order;
  }

  /* ---------- yönetim girişi ---------- */

  function isLoggedIn() {
    try { return window.sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
  }
  /* Telefon klavyeleri ilk harfi büyütüyor, kopyala-yapıştır sona boşluk
     takıyor. Bu zaten tarayıcı tarafında bir kapı; kilitli kalmaktansa
     boşluk ve harf durumunu görmezden gelmek daha doğru. */
  function normPass(s) {
    // Türkçe locale ile küçültmek YANLIŞ olur: "I" harfini noktasız "ı"
    // yapar, böylece KADIR2024 → kadır2024 olur ve eşleşmez. Parolada
    // her zaman locale'siz küçültme kullanılmalı.
    return String(s == null ? '' : s).trim().toLowerCase();
  }

  function login(pass) {
    var d = load();
    if (normPass(pass) === normPass(d.settings.adminPass)) {
      try { window.sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
      return true;
    }
    return false;
  }

  /* Parola unutulduğunda çıkış yolu: adres çubuğuna ?parola-sifirla ekleyip
     sayfayı açmak parolayı varsayılana döndürür. Ürünlere dokunmaz. */
  function resetPassword() {
    var d = load();
    d.settings.adminPass = 'kadir2024';
    save(d);
    return 'kadir2024';
  }
  function logout() {
    try { window.sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  /* ---------- yedek ---------- */

  function exportJson() {
    var blob = new Blob([JSON.stringify(load(), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'kadir-shoes-yedek-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function importJson(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () {
        try {
          var d = JSON.parse(r.result);
          if (!d || !Array.isArray(d.products)) throw new Error('Dosya bir Kadir Shoes yedeği değil.');
          d.products = d.products.map(normalizeProduct);
          var res = save(d);
          if (!res.ok) throw new Error(res.message);
          resolve(d);
        } catch (e) { reject(e); }
      };
      r.onerror = function () { reject(new Error('Dosya okunamadı.')); };
      r.readAsText(file);
    });
  }

  window.KS = {
    KEY: KEY, SIZES: SIZES, PALETTE: PALETTE, ORDER_STATES: ORDER_STATES,
    slugify: slugify, fmt: fmt, emptyStock: emptyStock, stockOf: stockOf,
    sizesInStock: sizesInStock, sizesOut: sizesOut,
    normalizeProduct: normalizeProduct, seed: seed,
    load: load, save: save, reset: reset, onChange: onChange, usedBytes: usedBytes,
    readPhoto: readPhoto, placeOrder: placeOrder,
    isLoggedIn: isLoggedIn, login: login, logout: logout, resetPassword: resetPassword,
    exportJson: exportJson, importJson: importJson
  };
})();
