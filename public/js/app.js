(function () {
  const {
    get,
    post,
    put,
    del,
    escapeHtml,
    formatRp,
    formatRpSpaced,
    formatDateTime,
    todayIso,
    daysAgoIso,
    monthStartIso,
    nowLocalInput,
    getGreeting,
    showToast,
    downloadFile,
    toCsv,
    parseCsv
  } = window.AppApi;

  const {
    getLogoHtml,
    preloadLogoRaster,
    renderReceiptHtml,
    printReceipt,
    downloadReceiptPng,
    shareWhatsApp,
    hasNativeAndroidPrinter,
    getNativeAndroidStatus,
    listNativeAndroidDevices,
    connectNativeAndroidPrinter,
    getBluetoothStatus,
    connectBluetoothPrinter,
    disconnectBluetoothPrinter,
    printViaBluetooth,
    printViaRawBT,
    getSerialStatus,
    connectSerialPrinter,
    disconnectSerialPrinter,
    printViaSerial
  } = window.ReceiptTools;

  // Clean inline SVG icons
  const ICONS = {
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>',
    help: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>',
    gear: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    moon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    sun: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
    phoneLaptop: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="14" height="10" rx="2"/><path d="M2 17h12"/><rect x="16" y="7" width="6" height="13" rx="1.5"/></svg>',
    refresh: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
    pos: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h3M9.5 6.5v3M13 8h3M8 14h3M13 13h3M13 16h3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    chart: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/></svg>',
    store: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9l1-5h16l1 5a3 3 0 0 1-3 3 3 3 0 0 1-3-3 3 3 0 0 1-3 3 3 3 0 0 1-3-3 3 3 0 0 1-3 3A3 3 0 0 1 3 9zm2 5h14v7H5v-7z"/></svg>',
    users: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>',
    receipt: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l3-2 3 2 3-2 3 2 4-2V2z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    qrScan: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="4" height="4"/><rect x="13" y="7" width="4" height="4"/><rect x="7" y="13" width="4" height="4"/><path d="M13 13h4v4h-4z"/></svg>',
    box: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    cart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
    trash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    edit: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    chevronRight: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    filter: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M7 12h10M10 18h4"/></svg>',
    download: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    printer: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    zap: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    dots: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
    checkCircle: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    home: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    calendar: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    arrowRight: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    bluetooth: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5"/></svg>',
    catShape: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 17 10 7 10 12 2"/><rect x="3" y="14" width="7" height="7"/><circle cx="17.5" cy="17.5" r="3.5"/></svg>',
    tag: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    creditCard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>'
  };

  const state = {
    route: 'home',
    history: [],
    settings: {},
    lanInfo: { port: 3000, localhostUrl: '', lanUrls: [] },
    dashboard: null,
    units: [],
    categories: [],
    expenseCategories: [],
    paymentMethods: [],
    products: [],
    customers: [],
    transactions: [],
    expenses: [],
    recap: null,
    selectedTx: null,
    selectedCustomer: null,

    // View filters
    posSearch: '',
    posCategory: 'Semua',
    cart: [],
    editingTxId: null,
    checkoutForm: {
      customer_id: '',
      payment_method_id: '',
      status: 'LUNAS',
      paid_amount: '',
      notes: '',
      tx_date: nowLocalInput(),
      globalDiscount: { type: 'percent', value: 0 }
    },

    txFilterStatus: 'LUNAS',
    txSearch: '',
    txShowSearch: false,
    txPeriod: 'ALL', // ALL, TODAY, 7D, MONTH, CUSTOM
    txStart: '',
    txEnd: '',

    prodSearch: '',
    prodFilter: 'ALL', // ALL, LOW, ZERO, DELETED

    custSearch: '',

    expPeriod: 'TODAY', // TODAY, 7D, MONTH, CUSTOM
    expStart: todayIso(),
    expEnd: todayIso(),
    expCategory: 'Semua',
    expSearch: '',
    expShowSearch: false,

    recapStart: monthStartIso(),
    recapEnd: todayIso(),
    installPrompt: null
  };

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.installPrompt = e;
    renderSidebar();
  });

  window.addEventListener('android-bt-updated', () => {
    if (state.route === 'printer_settings') {
      render();
    }
  });

  function getActiveTheme() {
    let t = localStorage.getItem('nota_theme') || state.settings.theme || 'light';
    if (t === 'auto') {
      t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return t;
  }

  function applyTheme(mode) {
    localStorage.setItem('nota_theme', mode);
    let resolved = mode;
    if (mode === 'auto') {
      resolved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#922807' : '#F2541B');
  }

  async function toggleTheme() {
    const cur = getActiveTheme();
    const next = cur === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    state.settings.theme = next;
    try {
      await put('/api/settings', { theme: next });
    } catch (e) {}
    render();
    showToast(next === 'dark' ? 'Dark Mode aktif' : 'Light Mode aktif');
  }

  function themeIconBtn(darkText = false) {
    const isDark = getActiveTheme() === 'dark';
    return `<button class="icon-btn ${darkText ? 'icon-btn-dark' : ''}" data-action="toggle-theme" title="${
      isDark ? 'Ganti ke Light Mode' : 'Ganti ke Dark Mode'
    }">${isDark ? ICONS.sun : ICONS.moon}</button>`;
  }

  function showPinLockScreen() {
    document.getElementById('desktop-sidebar').innerHTML = '';
    document.getElementById('app').innerHTML = `
      <div class="page-container" style="max-width:400px;margin-top:48px;">
        <div class="card" style="text-align:center;padding:28px 20px;">
          <div class="store-avatar" style="margin:0 auto 14px;width:64px;height:64px;">${getLogoHtml(state.settings)}</div>
          <div style="font-size:18px;font-weight:800;margin-bottom:4px;">${escapeHtml(state.settings.name || 'Nagasaki Motor')}</div>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:18px;">Masukkan PIN Kasir untuk membuka aplikasi</div>
          <form id="pin-unlock-form">
            <input type="password" inputmode="numeric" class="form-control" id="pin-unlock-input" placeholder="Masukkan PIN..." style="text-align:center;font-size:20px;letter-spacing:4px;margin-bottom:12px;" autofocus required />
            <button type="submit" class="btn-primary">Buka Aplikasi</button>
          </form>
        </div>
      </div>
    `;
    document.getElementById('pin-unlock-form').onsubmit = async (e) => {
      e.preventDefault();
      const pin = document.getElementById('pin-unlock-input').value;
      try {
        await post('/api/auth/verify-pin', { pin });
        sessionStorage.setItem('nota_pin_unlocked', '1');
        await refreshDataForRoute(state.route);
        render();
      } catch (err) {
        showToast(err.message || 'PIN salah', 'error');
      }
    };
  }

  async function bootstrap() {
    try {
      const lanInfo = await get('/api/info');
      state.lanInfo = lanInfo;
      if (!lanInfo.dbConfigured) {
        document.getElementById('app').innerHTML = `
          <div class="page-container" style="max-width:560px;margin-top:40px;">
            <div class="card" style="padding:24px;">
              <div style="font-size:18px;font-weight:800;color:var(--brand);margin-bottom:8px;">Database Online Belum Terhubung</div>
              <p style="font-size:13px;color:var(--text-secondary);line-height:1.6;">
                Aplikasi sudah online di Vercel, tetapi database PostgreSQL (<strong>Neon Postgres</strong>) belum ditambahkan ke project Vercel ini.
              </p>
              <ol style="font-size:13px;line-height:1.7;padding-left:18px;">
                <li>Buka <strong>Vercel Dashboard</strong> project ini → tab <strong>Storage / Integrations</strong>.</li>
                <li>Pilih <strong>Neon Serverless Postgres</strong> → klik <strong>Create / Connect</strong> (Gratis).</li>
                <li>Lakukan <strong>Redeploy</strong> (atau jalankan <code>DEPLOY_ONLINE.bat</code>).</li>
              </ol>
              <button class="btn-primary" style="margin-top:12px;" onclick="location.reload()">Muat Ulang</button>
            </div>
          </div>`;
        return;
      }

      const [settings, units, categories, expenseCategories, paymentMethods] = await Promise.all([
        get('/api/settings'),
        get('/api/units'),
        get('/api/categories'),
        get('/api/expense-categories'),
        get('/api/payment-methods')
      ]);
      state.settings = settings;
      preloadLogoRaster(settings).catch(() => {});
      state.units = units;
      state.categories = categories;
      state.expenseCategories = expenseCategories;
      state.paymentMethods = paymentMethods;

      if (!localStorage.getItem('nota_theme') && settings.theme) {
        applyTheme(settings.theme);
      } else {
        applyTheme(localStorage.getItem('nota_theme') || 'light');
      }

      if (settings.has_pin && sessionStorage.getItem('nota_pin_unlocked') !== '1') {
        showPinLockScreen();
        return;
      }

      await refreshDataForRoute(state.route);
      render();
    } catch (err) {
      document.getElementById('app').innerHTML = `
        <div class="page-container">
          <div class="card empty-state">
            <div class="empty-title">Gagal memuat aplikasi</div>
            <div class="empty-sub">${escapeHtml(err.message)}</div>
            <button class="btn-primary" style="margin-top:16px;max-width:220px;" onclick="location.reload()">Coba Lagi</button>
          </div>
        </div>`;
    }
  }

  async function refreshDataForRoute(route) {
    if (route === 'home') {
      state.dashboard = await get(`/api/dashboard?today=${todayIso()}`);
    } else if (route === 'pos') {
      const [prods, custs, pms, cats] = await Promise.all([
        get('/api/products?includeDeleted=0'),
        get('/api/customers?includeDeleted=0'),
        get('/api/payment-methods'),
        get('/api/categories')
      ]);
      state.products = prods;
      state.customers = custs;
      state.paymentMethods = pms;
      state.categories = cats;
      if (!state.checkoutForm.customer_id && custs.length > 0) {
        state.checkoutForm.customer_id = String(custs[0].id);
      }
      if (!state.checkoutForm.payment_method_id && pms.length > 0) {
        state.checkoutForm.payment_method_id = String(pms[0].id);
      }
    } else if (route === 'transactions_list') {
      const params = new URLSearchParams();
      params.set('status', state.txFilterStatus);
      if (state.txStart) params.set('start', state.txStart);
      if (state.txEnd) params.set('end', state.txEnd);
      if (state.txSearch) params.set('q', state.txSearch);
      state.transactions = await get(`/api/transactions?${params.toString()}`);
    } else if (route === 'products') {
      const inc = state.settings.show_deleted_products ? '1' : '0';
      const [prods, cats, units] = await Promise.all([
        get(`/api/products?includeDeleted=${inc}`),
        get('/api/categories'),
        get('/api/units')
      ]);
      state.products = prods;
      state.categories = cats;
      state.units = units;
    } else if (route === 'customers') {
      const inc = state.settings.show_deleted_customers ? '1' : '0';
      state.customers = await get(`/api/customers?includeDeleted=${inc}`);
    } else if (route === 'expenses') {
      const params = new URLSearchParams();
      if (state.expStart) params.set('start', state.expStart);
      if (state.expEnd) params.set('end', state.expEnd);
      if (state.expCategory && state.expCategory !== 'Semua') params.set('category', state.expCategory);
      if (state.expSearch) params.set('q', state.expSearch);
      const [exps, expCats] = await Promise.all([
        get(`/api/expenses?${params.toString()}`),
        get('/api/expense-categories')
      ]);
      state.expenses = exps;
      state.expenseCategories = expCats;
    } else if (route === 'recap') {
      state.recap = await get(`/api/reports/recap?start=${state.recapStart}&end=${state.recapEnd}`);
    }
  }

  async function navigate(route, opts = {}) {
    if (opts.push !== false && state.route !== route) {
      state.history.push(state.route);
    }
    state.route = route;
    if (opts.txStatus) state.txFilterStatus = opts.txStatus;
    await refreshDataForRoute(route);
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function goBack() {
    const prev = state.history.pop();
    if (prev) {
      navigate(prev, { push: false });
    } else {
      navigate('home', { push: false });
    }
  }

  function renderSidebar() {
    const el = document.getElementById('desktop-sidebar');
    if (!el) return;
    const isDark = getActiveTheme() === 'dark';
    const navItems = [
      { id: 'home', label: 'Beranda', icon: ICONS.home },
      { id: 'pos', label: 'P.O.S (Kasir)', icon: ICONS.cart },
      { id: 'transactions_menu', label: 'Laporan & Transaksi', icon: ICONS.chart },
      { id: 'products', label: 'Daftar Barang', icon: ICONS.box },
      { id: 'customers', label: 'Pelanggan', icon: ICONS.users },
      { id: 'expenses', label: 'Pengeluaran', icon: ICONS.receipt },
      { id: 'settings', label: 'Pengaturan', icon: ICONS.gear }
    ];

    const isActive = (id) => {
      if (state.route === id) return true;
      if (id === 'transactions_menu' && ['transactions_list', 'tx_detail', 'receipt', 'recap'].includes(state.route)) return true;
      if (
        id === 'settings' &&
        [
          'store_info',
          'master_units',
          'master_categories',
          'master_expense_categories',
          'master_payment_methods',
          'printer_settings',
          'extra_settings'
        ].includes(state.route)
      ) {
        return true;
      }
      return false;
    };

    el.innerHTML = `
      <div class="sidebar-brand">
        <div class="sidebar-brand-logo">${getLogoHtml(state.settings)}</div>
        <div style="min-width:0;">
          <div class="sidebar-brand-title">${escapeHtml(state.settings.name || 'Nagasaki Motor')}</div>
          <div class="sidebar-brand-sub">Kasir: ${escapeHtml(state.settings.operator_name || 'Bayu')}</div>
        </div>
      </div>
      <nav class="sidebar-nav">
        ${navItems
          .map(
            (n) => `
          <button class="sidebar-item ${isActive(n.id) ? 'active' : ''}" data-nav="${n.id}">
            ${n.icon}
            <span>${n.label}</span>
          </button>`
          )
          .join('')}
      </nav>
      <div class="sidebar-footer">
        <div style="padding:6px 12px;font-size:11px;font-weight:700;border-radius:10px;background:var(--bg-subtle);color:var(--text-secondary);">
          ${state.lanInfo?.dbMode === 'postgres' ? '🟢 Database Online (Postgres)' : '🟠 Database Lokal (SQLite)'}
        </div>
        <button class="sidebar-item" data-action="toggle-theme">
          ${isDark ? ICONS.sun : ICONS.moon}
          <span>${isDark ? 'Mode Terang (Light)' : 'Mode Gelap (Dark)'}</span>
        </button>
        <button class="sidebar-item" data-action="open-lan">
          ${ICONS.phoneLaptop}
          <span>Akses dari HP (QR)</span>
        </button>
        ${
          state.installPrompt
            ? `<button class="sidebar-item" style="color:var(--brand);" data-action="install-pwa">
                ${ICONS.download}
                <span>Install Aplikasi</span>
              </button>`
            : ''
        }
      </div>
    `;
  }

  function renderHeader(title, rightHtml = '') {
    return `
      <header class="top-header">
        <div class="top-header-row">
          <div class="top-header-left">
            <button class="icon-btn" data-action="back" title="Kembali">${ICONS.back}</button>
            <div class="top-header-title">${escapeHtml(title)}</div>
          </div>
          <div class="top-header-actions">
            ${rightHtml}
            ${themeIconBtn(false)}
          </div>
        </div>
      </header>
    `;
  }

  function renderHome() {
    const d = state.dashboard || {
      profit: 0,
      transactionsTotal: 0,
      transactionsCount: 0,
      itemsSold: 0,
      unpaidCount: 0,
      chart7Days: [],
      todayTransactions: []
    };

    const hasTodayTx = d.transactionsCount > 0;
    const maxChart = Math.max(1, ...(d.chart7Days || []).map((c) => c.total));

    return `
      <div class="home-hero">
        <div class="home-hero-inner">
          <div class="home-hero-top">
            <div style="font-size:20px;font-weight:700;">Beranda</div>
            <div style="display:flex;align-items:center;gap:4px;">
              <button class="icon-btn" data-action="open-lan" title="Buka di HP & Laptop">${ICONS.phoneLaptop}</button>
              ${themeIconBtn(false)}
              <button class="icon-btn" data-action="open-help" title="Bantuan">${ICONS.help}</button>
            </div>
          </div>
          <div class="home-store-row">
            <div class="home-store-info">
              <div class="store-avatar">${getLogoHtml(state.settings)}</div>
              <div>
                <div class="greeting-text">${escapeHtml(getGreeting(state.settings.language))}</div>
                <div class="store-name-title">${escapeHtml(state.settings.name || 'Nagasaki Motor')}</div>
              </div>
            </div>
            <button class="icon-btn badge-notif-wrap" data-nav="settings" title="Pengaturan">
              ${ICONS.gear}
              ${d.unpaidCount > 0 ? `<span class="badge-dot">${d.unpaidCount}</span>` : `<span class="badge-dot">!</span>`}
            </button>
          </div>
        </div>
      </div>

      <div class="page-container">
        <div class="section-row">
          <div class="section-title-group">
            <span class="section-title">Estimasi hari ini</span>
            <button class="icon-btn icon-btn-dark" style="width:30px;height:30px;color:var(--green);" data-action="refresh-home" title="Refresh">${ICONS.refresh}</button>
          </div>
          <button class="btn-pill-outline" data-nav="recap">
            Selengkapnya
            <span class="pill-new-tag">New</span>
          </button>
        </div>

        <div class="card">
          <div class="summary-grid">
            <div>
              <div class="summary-col-label">Keuntungan</div>
              <div class="summary-col-val val-green">${formatRp(d.profit)}</div>
              <div class="summary-col-sub">Harga (jual - beli) * qty</div>
            </div>
            <div>
              <div class="summary-col-label">Transaksi</div>
              <div class="summary-col-val val-brand">${formatRp(d.transactionsTotal)}</div>
              <div class="summary-col-sub">Harga jual * qty</div>
            </div>
            <div>
              <div class="summary-col-label">Item terjual</div>
              <div class="summary-col-val">${d.itemsSold}</div>
              <div class="summary-col-sub">Barang * qty</div>
            </div>
          </div>
        </div>

        <div class="quick-menu-grid">
          <button class="quick-menu-btn" data-nav="pos">
            <div class="quick-tile tile-pos">${ICONS.pos}</div>
            <span class="quick-label">P.O.S</span>
          </button>
          <button class="quick-menu-btn" data-nav="transactions_menu">
            <div class="quick-tile tile-lap">${ICONS.chart}</div>
            <span class="quick-label">Laporan</span>
          </button>
          <button class="quick-menu-btn" data-nav="products">
            <div class="quick-tile tile-brg">${ICONS.store}</div>
            <span class="quick-label">Barang</span>
          </button>
          <button class="quick-menu-btn" data-nav="customers">
            <div class="quick-tile tile-plg">${ICONS.users}</div>
            <span class="quick-label">Pelanggan</span>
          </button>
          <button class="quick-menu-btn" data-nav="expenses">
            <div class="quick-tile tile-png">${ICONS.receipt}</div>
            <span class="quick-label">Pengeluaran</span>
          </button>
        </div>

        <div class="card chart-card">
          ${
            !hasTodayTx
              ? `
            <div class="empty-state">
              <div class="empty-icon-circle">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16v-5M12 16V8M16 16v-3"/></svg>
              </div>
              <div class="empty-title">Belum ada transaksi hari ini</div>
              <div class="empty-sub">Grafik akan muncul setelah transaksi pertama</div>
            </div>
          `
              : `
            <div class="section-row" style="margin-bottom:14px;">
              <div class="section-title">Grafik Penjualan 7 Hari Terakhir</div>
              <span class="badge badge-green">${d.transactionsCount} transaksi hari ini</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end;height:150px;padding-top:12px;">
              ${d.chart7Days
                .map((c) => {
                  const pct = Math.max(6, Math.round((c.total / maxChart) * 100));
                  return `
                    <div style="display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;gap:6px;">
                      <div style="font-size:10px;color:var(--text-secondary);font-weight:600;">${c.count > 0 ? c.count + 'x' : ''}</div>
                      <div style="width:100%;max-width:36px;height:${pct}%;background:var(--brand);border-radius:8px 8px 4px 4px;transition:height .3s;"></div>
                      <div style="font-size:11px;color:var(--text-secondary);">${c.label}</div>
                    </div>`;
                })
                .join('')}
            </div>
          `
          }
        </div>
      </div>
    `;
  }

  function calcCartTotals() {
    let grossSubtotal = 0;
    let itemDiscountTotal = 0;
    let netSubtotal = 0;
    let totalModal = 0;
    let totalQty = 0;

    for (const item of state.cart) {
      const qty = Number(item.qty || 0);
      const gross = Number(item.sell_price || 0) * qty;
      const disc = Math.round((gross * Number(item.discount_pct || 0)) / 100);
      const net = Math.max(0, gross - disc);
      grossSubtotal += gross;
      itemDiscountTotal += disc;
      netSubtotal += net;
      totalModal += Number(item.buy_price || 0) * qty;
      totalQty += qty;
    }

    const gd = state.checkoutForm.globalDiscount || { type: 'percent', value: 0 };
    const gdVal = Math.max(0, Number(gd.value || 0));
    let globalDiscountAmount = 0;
    if (gdVal > 0 && netSubtotal > 0) {
      if (gd.type === 'percent') {
        const pct = Math.min(100, gdVal);
        globalDiscountAmount = Math.round((netSubtotal * pct) / 100);
      } else {
        globalDiscountAmount = Math.min(netSubtotal, Math.round(gdVal));
      }
    }

    const grandTotal = Math.max(0, netSubtotal - globalDiscountAmount);
    const totalLaba = grandTotal - totalModal;

    return {
      subtotal: grossSubtotal,
      grossSubtotal,
      itemDiscountTotal,
      netSubtotal,
      globalDiscountAmount,
      discountTotal: itemDiscountTotal + globalDiscountAmount,
      grandTotal,
      totalModal,
      totalLaba,
      totalQty
    };
  }

  function formatQtyDisplay(q) {
    const num = Number(q || 0);
    return Number.isInteger(num) ? num.toFixed(1) : String(num);
  }

  function renderCheckoutSummary() {
    const totals = calcCartTotals();
    const cf = state.checkoutForm;
    const gd = cf.globalDiscount || { type: 'percent', value: 0 };
    const selectedCust = state.customers.find((c) => String(c.id) === String(cf.customer_id));

    let gdDisplay = 'Tambahkan';
    let gdActive = false;
    if (totals.globalDiscountAmount > 0) {
      gdActive = true;
      gdDisplay =
        gd.type === 'percent'
          ? `-${formatRp(totals.globalDiscountAmount)} (-${gd.value}%)`
          : `-${formatRp(totals.globalDiscountAmount)}`;
    }

    const customTimeLabel = cf.tx_date
      ? formatDateTime(`${cf.tx_date}:00`.slice(0, 19), true)
      : 'Untuk custom waktu transaksi';

    return `
      <header class="top-header">
        <div class="top-header-row">
          <div class="top-header-left">
            <button class="icon-btn" data-action="back" title="Kembali">${ICONS.back}</button>
            <div class="top-header-title">Ringkasan</div>
          </div>
          <div class="top-header-actions">
            <button class="header-pill-btn" data-action="goto-pos-add">
              ${ICONS.cart}
              <span>Tambah Item</span>
            </button>
            ${themeIconBtn(false)}
          </div>
        </div>
      </header>

      <div class="page-container" style="max-width:740px;padding-bottom:96px;">
        <div class="section-row" style="margin-bottom:10px;">
          <span style="font-weight:800;font-size:14px;">Total qty : ${formatQtyDisplay(totals.totalQty)}</span>
          <span style="font-size:12px;color:var(--text-muted);font-style:italic;">*Klik produk untuk mengubah</span>
        </div>

        ${
          state.cart.length === 0
            ? `<div class="card empty-state" style="margin-bottom:14px;">
                <div class="empty-icon-circle">${ICONS.cart}</div>
                <div class="empty-title">Keranjang Masih Kosong</div>
                <div class="empty-sub">Tap tombol "Tambah Item" untuk memilih produk</div>
                <button class="btn-primary" style="margin-top:14px;max-width:220px;" data-action="goto-pos-add">Tambah Item</button>
              </div>`
            : `<div class="stack-list" style="margin-bottom:14px;">
                ${state.cart
                  .map((it, idx) => {
                    const qty = Number(it.qty || 1);
                    const unitSell = Number(it.sell_price || 0);
                    const unitBuy = Number(it.buy_price || 0);
                    const discPct = Number(it.discount_pct || 0);
                    const gross = unitSell * qty;
                    const discAmt = Math.round((gross * discPct) / 100);
                    const netLine = Math.max(0, gross - discAmt);
                    const modalLine = unitBuy * qty;
                    const labaLine = netLine - modalLine;

                    return `
                      <div class="card" style="padding:14px;cursor:pointer;" data-edit-cart-item="${idx}">
                        <div style="display:flex;align-items:flex-start;gap:12px;">
                          <div class="product-thumb">${ICONS.box}</div>
                          <div style="flex:1;min-width:0;">
                            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                              <div style="font-weight:800;font-size:14px;line-height:1.35;">${escapeHtml(it.product_name)}</div>
                              <div style="font-weight:800;font-size:15px;white-space:nowrap;">${formatRpSpaced(netLine)}</div>
                            </div>
                            <div style="font-size:13px;color:var(--text-secondary);margin-top:5px;">
                              ${formatQtyDisplay(qty)} ${escapeHtml(it.unit_name || 'Pcs')} x
                              ${
                                discAmt > 0
                                  ? `<span class="price-strike">${formatRpSpaced(unitSell)}</span>`
                                  : `<span>${formatRpSpaced(unitSell)}</span>`
                              }
                            </div>
                            ${
                              discAmt > 0
                                ? `<div style="font-size:13px;color:var(--red);font-weight:600;margin-top:2px;">Diskon: ${formatRpSpaced(
                                    discAmt
                                  )} (-${discPct}%)</div>`
                                : ''
                            }
                            <div style="font-size:12px;margin-top:4px;">
                              <span style="color:var(--text-secondary);">Modal: ${formatRp(modalLine)}</span>
                              <span style="margin:0 6px;color:var(--text-muted);">•</span>
                              <span style="color:var(--green);font-weight:700;">Laba: ${formatRp(labaLine)}</span>
                            </div>
                          </div>
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>`
        }

        <div class="card" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:15px;margin-bottom:12px;">
            <span style="color:var(--text-secondary);">Sub Total</span>
            <span style="font-weight:800;">${formatRpSpaced(totals.netSubtotal)}</span>
          </div>

          <button style="display:flex;justify-content:space-between;align-items:center;width:100%;padding:4px 0;font-size:14px;" data-action="open-global-discount">
            <span style="display:flex;align-items:center;gap:8px;color:var(--green);font-weight:700;">
              <span style="display:flex;">${ICONS.tag}</span>
              <span>Diskon Global</span>
            </span>
            <span style="display:flex;align-items:center;gap:4px;color:${gdActive ? 'var(--red)' : 'var(--text-secondary)'};font-weight:${
      gdActive ? '700' : '500'
    };">
              <span>${escapeHtml(gdDisplay)}</span>
              ${ICONS.chevronRight}
            </span>
          </button>

          <div class="grand-total-banner">
            <span>Grand Total</span>
            <span>${formatRpSpaced(totals.grandTotal)}</span>
          </div>

          <div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:6px;">
            <span style="color:var(--text-secondary);">Total Modal</span>
            <span style="font-weight:700;">${formatRpSpaced(totals.totalModal)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:14px;">
            <span style="color:var(--text-secondary);">Total Laba</span>
            <span style="font-weight:800;color:${totals.totalLaba >= 0 ? 'var(--green)' : 'var(--red)'};">${formatRpSpaced(
      totals.totalLaba
    )}</span>
          </div>
        </div>

        <div class="card">
          <button class="summary-option-row" data-action="open-customer-picker">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <div class="summary-option-icon">${ICONS.users}</div>
              <div style="min-width:0;">
                <div style="font-size:12px;color:var(--text-secondary);">Customer</div>
                <div style="font-size:14px;font-weight:${selectedCust ? '700' : '500'};color:${
      selectedCust ? 'var(--text-primary)' : 'var(--text-muted)'
    };">${selectedCust ? escapeHtml(selectedCust.name) : 'Pilih Customer'}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <button class="summary-option-row" data-action="open-tx-time-modal">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;">
              <div class="summary-option-icon">${ICONS.calendar}</div>
              <div style="min-width:0;">
                <div style="font-size:12px;color:var(--text-secondary);">Waktu Transaksi</div>
                <div style="font-size:14px;font-weight:500;color:var(--text-secondary);">${escapeHtml(customTimeLabel)}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <div style="padding-top:12px;">
            <label class="form-label">Keterangan</label>
            <textarea class="form-control" id="summary-notes-input" rows="3" placeholder="Tambahkan catatan...">${escapeHtml(
              cf.notes || ''
            )}</textarea>
          </div>
        </div>

        ${
          state.cart.length > 0
            ? `<button class="btn-clear-cart" data-action="confirm-clear-cart">
                ${ICONS.trash}
                <span>Kosongkan Keranjang</span>
              </button>`
            : ''
        }
      </div>

      <div class="summary-bottom-bar">
        <div class="summary-bottom-inner">
          <button class="btn-secondary" style="border-radius:12px;font-weight:700;" data-action="summary-pay-later">Bayar Nanti</button>
          <button class="btn-primary" style="border-radius:12px;" data-action="summary-pay-now">${ICONS.creditCard}<span>Bayar</span></button>
        </div>
      </div>
    `;
  }

  function renderCartContent(isModal = false) {
    const totals = calcCartTotals();
    const cf = state.checkoutForm;
    const paidVal = cf.status === 'LUNAS' ? totals.grandTotal : cf.status === 'BELUM_LUNAS' ? 0 : Number(cf.paid_amount || 0);

    return `
      <div>
        ${
          state.cart.length === 0
            ? `<div class="empty-state" style="padding:26px 12px;">
                <div class="empty-icon-circle">${ICONS.cart}</div>
                <div class="empty-title">Keranjang Kosong</div>
                <div class="empty-sub">Tap "Tambah" pada produk atau "+ Item Jasa"</div>
              </div>`
            : `
            <div class="stack-list" style="margin-bottom:14px;">
              ${state.cart
                .map(
                  (it, idx) => `
                <div style="border:1px solid var(--border);border-radius:12px;padding:10px 12px;background:var(--bg-subtle);">
                  <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
                    <div style="font-weight:700;font-size:13px;">${escapeHtml(it.product_name)}</div>
                    <button style="color:var(--red);" data-cart-remove="${idx}" title="Hapus">${ICONS.trash}</button>
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px;">
                    <div style="display:flex;align-items:center;gap:6px;">
                      <button class="btn-secondary" style="padding:4px 10px;border-radius:8px;" data-cart-dec="${idx}">-</button>
                      <input type="number" min="1" value="${it.qty}" data-cart-qty="${idx}" style="width:52px;text-align:center;padding:4px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-input);" />
                      <button class="btn-secondary" style="padding:4px 10px;border-radius:8px;" data-cart-inc="${idx}">+</button>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-size:11px;color:var(--text-secondary);">${formatRp(it.sell_price)} / ${escapeHtml(it.unit_name)}${
                    it.discount_pct > 0 ? ` (-${it.discount_pct}%)` : ''
                  }</div>
                      <div style="font-weight:800;color:var(--brand);">${formatRp(
                        Math.round(it.sell_price * it.qty * (1 - (it.discount_pct || 0) / 100))
                      )}</div>
                    </div>
                  </div>
                </div>`
                )
                .join('')}
            </div>

            <div class="form-group">
              <label class="form-label">Pelanggan</label>
              <select class="form-control" id="checkout-customer${isModal ? '-m' : ''}" data-checkout-field="customer_id">
                <option value="">Umum (Walk-in)</option>
                ${state.customers
                  .map(
                    (c) =>
                      `<option value="${c.id}" ${String(cf.customer_id) === String(c.id) ? 'selected' : ''}>${escapeHtml(
                        c.name
                      )}</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">Metode Bayar</label>
                <select class="form-control" data-checkout-field="payment_method_id">
                  ${state.paymentMethods
                    .map(
                      (p) =>
                        `<option value="${p.id}" ${
                          String(cf.payment_method_id) === String(p.id) ? 'selected' : ''
                        }>${escapeHtml(p.name)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Status Bayar</label>
                <select class="form-control" data-checkout-field="status">
                  <option value="LUNAS" ${cf.status === 'LUNAS' ? 'selected' : ''}>LUNAS</option>
                  <option value="DP" ${cf.status === 'DP' ? 'selected' : ''}>BAYAR SEBAGIAN (DP)</option>
                  <option value="BELUM_LUNAS" ${cf.status === 'BELUM_LUNAS' ? 'selected' : ''}>BELUM LUNAS</option>
                </select>
              </div>
            </div>

            ${
              cf.status === 'DP'
                ? `<div class="form-group">
                    <label class="form-label">Nominal DP / Dibayar (Rp)</label>
                    <input type="number" class="form-control" data-checkout-field="paid_amount" value="${escapeHtml(
                      cf.paid_amount
                    )}" placeholder="Masukkan nominal DP" />
                  </div>`
                : ''
            }

            <div class="grid-2">
              <div class="form-group">
                <label class="form-label">Tanggal Transaksi</label>
                <input type="datetime-local" class="form-control" data-checkout-field="tx_date" value="${escapeHtml(
                  cf.tx_date
                )}" />
              </div>
              <div class="form-group">
                <label class="form-label">Keterangan (Ket)</label>
                <input type="text" class="form-control" data-checkout-field="notes" value="${escapeHtml(
                  cf.notes
                )}" placeholder="Opsional..." />
              </div>
            </div>

            <div style="border-top:1px solid var(--border);padding-top:12px;margin-top:6px;">
              <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--text-secondary);margin-bottom:6px;">
                <span>Sub Total (${totals.totalQty} Qty)</span>
                <span>${formatRp(totals.netSubtotal)}</span>
              </div>
              <button style="display:flex;justify-content:space-between;width:100%;font-size:13px;margin-bottom:6px;color:var(--green);font-weight:700;" data-action="open-global-discount">
                <span style="display:flex;align-items:center;gap:6px;">${ICONS.tag} Diskon Global</span>
                <span>${totals.globalDiscountAmount > 0 ? '-' + formatRp(totals.globalDiscountAmount) : 'Tambahkan >'}</span>
              </button>
              <div style="display:flex;justify-content:space-between;font-size:18px;font-weight:800;margin-bottom:4px;">
                <span>Grand Total</span>
                <span style="color:var(--brand);">${formatRp(totals.grandTotal)}</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-secondary);margin-bottom:12px;">
                <span>Modal: ${formatRp(totals.totalModal)}</span>
                <span style="color:var(--green);font-weight:700;">Laba: ${formatRp(totals.totalLaba)}</span>
              </div>
              <button class="btn-secondary" style="width:100%;margin-bottom:8px;" data-nav="checkout_summary">Buka Halaman Ringkasan</button>
              <div class="grid-2">
                <button class="btn-secondary" style="border-radius:12px;" data-action="summary-pay-later">Bayar Nanti</button>
                <button class="btn-primary" style="border-radius:12px;" data-action="submit-checkout">
                  ${state.editingTxId ? 'Simpan' : `${ICONS.creditCard}<span>Bayar</span>`}
                </button>
              </div>
              <button class="btn-clear-cart" style="margin-top:10px;padding:9px 12px;font-size:13px;" data-action="confirm-clear-cart">
                ${ICONS.trash}<span>Kosongkan Keranjang</span>
              </button>
              ${
                state.editingTxId
                  ? `<button class="btn-secondary" style="width:100%;margin-top:8px;" data-action="cancel-edit-tx">Batal Edit Transaksi</button>`
                  : ''
              }
            </div>
          `
        }
      </div>
    `;
  }

  function renderPos() {
    const q = state.posSearch.trim().toLowerCase();
    const filtered = state.products.filter((p) => {
      if (state.posCategory !== 'Semua' && p.category_name !== state.posCategory) return false;
      if (q && !p.name.toLowerCase().includes(q) && !(p.sku || '').toLowerCase().includes(q)) return false;
      return true;
    });

    const totals = calcCartTotals();
    const catNames = ['Semua', ...state.categories.map((c) => c.name)];

    return `
      ${renderHeader(state.editingTxId ? 'Edit Transaksi' : 'Transaksi Baru')}
      <div class="page-container" style="padding-bottom:92px;">
        <div class="pos-layout">
          <div>
            <div class="search-row">
              <div class="search-box">
                <span style="color:var(--text-muted);display:flex;">${ICONS.search}</span>
                <input type="text" id="pos-search-input" placeholder="Cari produk atau scan SKU..." value="${escapeHtml(
                  state.posSearch
                )}" />
              </div>
              <button class="square-action-btn" data-action="pos-scan" title="Input Kode / Barcode">${ICONS.qrScan}</button>
            </div>

            <div class="chip-scroll">
              ${catNames
                .map(
                  (c) => `<button class="chip ${state.posCategory === c ? 'active' : ''}" data-pos-cat="${escapeHtml(
                    c
                  )}">${escapeHtml(c)}</button>`
                )
                .join('')}
            </div>

            <div class="stack-list">
              ${
                filtered.length === 0
                  ? `<div class="card empty-state"><div class="empty-title">Produk tidak ditemukan</div><div class="empty-sub">Coba kata kunci lain atau tambah item manual</div></div>`
                  : filtered
                      .map((p) => {
                        const outOfStock = p.stock <= 0 && !state.settings.allow_zero_stock;
                        const cartIdx = state.cart.findIndex((c) => String(c.product_id) === String(p.id));
                        const inCart = cartIdx >= 0 ? state.cart[cartIdx] : null;
                        return `
                        <div class="item-card ${inCart ? 'in-cart' : ''}">
                          <div class="item-card-left">
                            <div class="product-thumb">${ICONS.box}</div>
                            <div style="min-width:0;">
                              <div class="item-title">${p.sku ? escapeHtml(p.sku) + ' ' : ''}${escapeHtml(p.name)}</div>
                              <div class="item-price">${formatRpSpaced(p.sell_price)}</div>
                              <div class="item-meta-row">
                                <span style="${p.stock <= 0 ? 'color:var(--red);font-weight:700;' : ''}">Stok: ${p.stock}</span>
                                ${
                                  Number(p.discount_pct || 0) > 0
                                    ? `<span class="badge badge-red">-${Number(p.discount_pct).toFixed(1)}%</span>`
                                    : ''
                                }
                              </div>
                            </div>
                          </div>
                          ${
                            inCart
                              ? `<div class="qty-stepper">
                                  <button type="button" class="qty-stepper-btn" data-pos-dec="${cartIdx}">−</button>
                                  <button type="button" class="qty-stepper-val" data-edit-cart-pos="${cartIdx}">${inCart.qty}</button>
                                  <button type="button" class="qty-stepper-btn" data-pos-inc="${cartIdx}">+</button>
                                </div>`
                              : outOfStock
                              ? `<button class="btn-stok-habis" disabled>Stok Habis</button>`
                              : `<button class="btn-tambah" data-add-cart="${p.id}">Tambah</button>`
                          }
                        </div>`;
                      })
                      .join('')
              }
            </div>
          </div>

          <div class="pos-desktop-cart">
            <div class="card">
              <div class="section-row" style="margin-bottom:12px;">
                <span class="section-title">Keranjang (${totals.totalQty} Item)</span>
                <button class="btn-secondary" style="padding:6px 10px;font-size:12px;" data-action="open-custom-item">+ Item Manual</button>
              </div>
              ${renderCartContent(false)}
            </div>
          </div>
        </div>
      </div>

      <div class="pos-mobile-bottom-bar">
        <button class="pos-custom-add-btn" data-action="open-custom-item" title="Tambah Item Manual / Jasa">${ICONS.plus}</button>
        ${
          state.cart.length > 0
            ? `<button class="pos-clear-btn" data-action="confirm-clear-cart" title="Kosongkan Keranjang">${ICONS.trash}</button>`
            : ''
        }
        <button class="pos-cart-trigger ${state.cart.length > 0 ? 'has-items' : ''}" data-action="open-cart-modal">
          <span style="display:flex;align-items:center;gap:8px;">
            ${ICONS.cart}
            <span>${
              state.cart.length === 0
                ? 'Keranjang Kosong'
                : `${state.cart.length} Item • ${formatRpSpaced(totals.grandTotal)}`
            }</span>
          </span>
          ${state.cart.length > 0 ? `<span>›</span>` : ''}
        </button>
      </div>
    `;
  }

  function renderTransactionsMenu() {
    const items = [
      {
        title: 'Transaksi Selesai',
        sub: 'Daftar semua transaksi yang sudah lunas',
        colorBg: 'var(--green-soft)',
        colorFg: 'var(--green)',
        icon: ICONS.checkCircle,
        action: () => navigate('transactions_list', { txStatus: 'LUNAS' })
      },
      {
        title: 'Transaksi Belum Lunas',
        sub: 'Daftar transaksi yang masih menunggak',
        colorBg: 'var(--amber-soft)',
        colorFg: 'var(--amber)',
        icon: ICONS.receipt,
        action: () => navigate('transactions_list', { txStatus: 'BELUM_LUNAS' })
      },
      {
        title: 'Transaksi Bayar Sebagian (DP)',
        sub: 'Transaksi dengan pembayaran sebagian',
        colorBg: 'var(--amber-soft)',
        colorFg: 'var(--amber)',
        icon: ICONS.cart,
        action: () => navigate('transactions_list', { txStatus: 'DP' })
      },
      {
        title: 'Pengeluaran Toko',
        sub: 'Daftar pengeluaran & beban operasional',
        colorBg: 'var(--red-soft)',
        colorFg: 'var(--red)',
        icon: ICONS.receipt,
        action: () => navigate('expenses')
      },
      {
        title: 'Rekapan',
        sub: 'Rekapan Transaksi',
        colorBg: 'var(--blue-soft)',
        colorFg: 'var(--blue)',
        icon: ICONS.chart,
        action: () => navigate('recap')
      }
    ];

    return `
      ${renderHeader('Daftar Transaksi')}
      <div class="page-container">
        <div class="stack-list">
          ${items
            .map(
              (m, idx) => `
            <button class="item-card" style="padding:16px;text-align:left;width:100%;" data-tx-menu="${idx}">
              <div class="item-card-left">
                <div class="quick-tile" style="width:46px;height:46px;border-radius:12px;background:${m.colorBg};color:${m.colorFg};">
                  ${m.icon}
                </div>
                <div>
                  <div class="item-title" style="font-size:15px;">${m.title}</div>
                  <div style="font-size:12px;color:var(--text-secondary);">${m.sub}</div>
                </div>
              </div>
              <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function txTitleByStatus(st) {
    if (st === 'LUNAS') return 'Transaksi Selesai';
    if (st === 'BELUM_LUNAS') return 'Transaksi Belum Lunas';
    if (st === 'DP') return 'Transaksi Bayar Sebagian (DP)';
    return 'Semua Transaksi';
  }

  function renderStatusBadge(status) {
    if (status === 'LUNAS') return `<span class="badge badge-green">LUNAS</span>`;
    if (status === 'DP') return `<span class="badge badge-amber">DP</span>`;
    return `<span class="badge badge-red">BELUM LUNAS</span>`;
  }

  function renderTransactionsList() {
    const periodLabel =
      state.txStart && state.txEnd
        ? `${state.txStart} s/d ${state.txEnd}`
        : 'Pilih rentang tanggal';

    return `
      ${renderHeader(
        txTitleByStatus(state.txFilterStatus),
        `<button class="icon-btn" data-action="toggle-tx-search" title="Cari">${ICONS.search}</button>`
      )}
      <div class="page-container" style="padding-bottom:90px;">
        ${
          state.txShowSearch
            ? `<div class="search-box" style="margin-bottom:12px;">
                <span style="color:var(--text-muted);">${ICONS.search}</span>
                <input type="text" id="tx-search-input" placeholder="Cari nomor nota, pelanggan..." value="${escapeHtml(
                  state.txSearch
                )}" />
              </div>`
            : ''
        }

        <div class="search-row">
          <button class="card" style="flex:1;padding:12px 14px;display:flex;align-items:center;gap:12px;text-align:left;" data-action="open-tx-period">
            <span style="color:var(--brand);display:flex;">${ICONS.calendar}</span>
            <div>
              <div style="font-size:11px;color:var(--text-secondary);">Periode Filter</div>
              <div style="font-weight:700;font-size:13px;">${escapeHtml(periodLabel)}</div>
            </div>
          </button>
          <button class="square-action-btn" style="height:56px;width:52px;" data-action="clear-tx-period" title="Tampilkan Semua">
            ${ICONS.arrowRight}
          </button>
        </div>

        <div class="stack-list">
          ${
            state.transactions.length === 0
              ? `<div class="card empty-state"><div class="empty-title">Belum ada transaksi</div><div class="empty-sub">Transaksi pada kategori & periode ini masih kosong</div></div>`
              : state.transactions
                  .map(
                    (tx) => `
                <div class="card" style="padding:14px 16px;cursor:pointer;" data-open-tx="${tx.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <div style="width:36px;height:36px;border-radius:10px;background:var(--blue-soft);color:var(--blue);display:flex;align-items:center;justify-content:center;">
                        ${ICONS.receipt}
                      </div>
                      <span style="font-weight:800;font-size:15px;">${escapeHtml(tx.tx_number)}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <button style="color:var(--blue);" data-quick-edit-tx="${tx.id}" title="Edit">${ICONS.edit}</button>
                      ${renderStatusBadge(tx.status)}
                    </div>
                  </div>
                  <div style="font-size:13px;color:var(--text-secondary);display:flex;flex-direction:column;gap:4px;">
                    <div>📅 ${escapeHtml(formatDateTime(tx.tx_date, true))}</div>
                    <div>👤 ${escapeHtml(tx.customer_name || 'Umum')}</div>
                    ${tx.notes ? `<div style="font-style:italic;">📝 Ket : ${escapeHtml(tx.notes)}</div>` : ''}
                  </div>
                  <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:8px;">
                    <div style="font-size:12px;color:var(--text-secondary);display:flex;gap:12px;">
                      <span>💳 ${escapeHtml(tx.payment_method_name)}</span>
                      <span>🏪 ${escapeHtml(tx.cashier_name)}</span>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-size:11px;color:var(--text-secondary);">Total</div>
                      <div style="font-size:16px;font-weight:800;">${formatRp(tx.grand_total)}</div>
                    </div>
                  </div>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
      <button class="fab" data-action="refresh-tx-list" title="Muat Ulang">${ICONS.refresh}</button>
    `;
  }

  function renderTxDetail() {
    const tx = state.selectedTx;
    if (!tx) return renderTransactionsMenu();
    const sisa = Math.max(0, Number(tx.grand_total || 0) - Number(tx.paid_amount || 0));

    return `
      ${renderHeader('Detail Transaksi')}
      <div class="page-container" style="padding-bottom:90px;">
        <div class="stack-list">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:12px;border-bottom:1px solid var(--border);">
              <div>
                <div style="font-size:12px;color:var(--text-secondary);">Nomor Transaksi</div>
                <div style="font-size:18px;font-weight:800;margin-top:2px;">${escapeHtml(tx.tx_number)}</div>
              </div>
              ${renderStatusBadge(tx.status)}
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;padding-top:12px;font-size:13px;">
              <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary);">Tanggal</span><span style="font-weight:600;">${escapeHtml(formatDateTime(tx.tx_date))}</span></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary);">Metode Bayar</span><span style="font-weight:600;">${escapeHtml(tx.payment_method_name)}</span></div>
              <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary);">Kasir</span><span style="font-weight:600;">${escapeHtml(tx.cashier_name)}</span></div>
            </div>
          </div>

          <div class="card" style="display:flex;align-items:center;gap:12px;">
            <div class="quick-tile" style="width:44px;height:44px;border-radius:12px;background:var(--amber-soft);color:var(--amber);">${ICONS.users}</div>
            <div>
              <div style="font-size:12px;color:var(--text-secondary);">Pelanggan</div>
              <div style="font-weight:800;font-size:15px;">${escapeHtml(tx.customer_name || 'Umum')}</div>
            </div>
          </div>

          <div class="card">
            <div style="font-weight:800;font-size:15px;margin-bottom:12px;">Daftar Barang</div>
            <div class="stack-list">
              ${(tx.items || [])
                .map(
                  (it) => `
                <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
                  <div>
                    <div style="font-weight:600;">${escapeHtml(it.product_name)}</div>
                    <div style="font-size:12px;color:var(--text-secondary);">${it.qty} ${escapeHtml(it.unit_name)} x ${formatRp(it.sell_price)}</div>
                  </div>
                  <div style="font-weight:700;">${formatRp(it.subtotal)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="card" style="display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary);">Sub Total</span><span style="font-weight:700;">${formatRp(tx.subtotal)}</span></div>
            ${
              Number(tx.discount_total || 0) > 0
                ? `<div style="display:flex;justify-content:space-between;color:var(--red);"><span>Diskon</span><span style="font-weight:700;">-${formatRp(tx.discount_total)}</span></div>`
                : ''
            }
            <div style="display:flex;justify-content:space-between;align-items:center;padding-top:4px;">
              <span style="font-weight:800;font-size:16px;">Grand Total</span>
              <span style="font-weight:800;font-size:20px;color:var(--brand);">${formatRp(tx.grand_total)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;"><span style="color:var(--text-secondary);">Dibayar</span><span style="font-weight:700;">${formatRp(tx.paid_amount)}</span></div>
            ${
              sisa > 0
                ? `<div style="display:flex;justify-content:space-between;color:var(--red);font-weight:700;"><span>Sisa Tagihan</span><span>${formatRp(sisa)}</span></div>`
                : ''
            }
          </div>

          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:6px;">
            <button class="btn-secondary" style="border-radius:999px;padding:11px 22px;" data-nav="receipt">
              <span style="color:var(--brand);display:flex;">${ICONS.receipt}</span>
              <span>Print / Bagikan Nota</span>
            </button>
            ${
              sisa > 0
                ? `<button class="btn-primary" style="width:auto;padding:11px 22px;" data-action="open-pay-tx">Bayar / Lunasi</button>`
                : ''
            }
          </div>
        </div>
      </div>

      <div class="pos-mobile-bottom-bar" style="justify-content:center;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;max-width:600px;">
          <button class="btn-danger-outline" data-action="delete-tx">${ICONS.trash} Hapus</button>
          <button class="btn-primary" style="border-radius:12px;" data-action="edit-tx">${ICONS.edit} Edit Transaksi</button>
        </div>
      </div>
    `;
  }

  function renderReceiptView() {
    const tx = state.selectedTx;
    if (!tx) return renderTransactionsMenu();

    return `
      <header class="top-header" style="background:var(--bg-card);color:var(--text-primary);border-bottom:1px solid var(--border);">
        <div class="top-header-row">
          <div class="top-header-left">
            <button class="icon-btn icon-btn-dark" data-action="back">${ICONS.back}</button>
            <div class="top-header-title">Detil Transaksi</div>
          </div>
          <div class="top-header-actions">
            <button class="icon-btn icon-btn-dark" data-action="download-receipt-png" title="Simpan Gambar PNG">${ICONS.download}</button>
            <button class="icon-btn icon-btn-dark" data-action="print-receipt" title="Cetak Struk">${ICONS.printer}</button>
            ${themeIconBtn(true)}
          </div>
        </div>
      </header>
      <div class="page-container" style="padding-bottom:90px;">
        ${renderReceiptHtml(tx, state.settings)}
        <div style="max-width:430px;margin:16px auto 0;display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button class="btn-secondary" data-action="print-receipt">${ICONS.printer} Print Struk</button>
          <button class="btn-secondary" data-action="download-receipt-png">${ICONS.download} Simpan Gambar</button>
          <button class="btn-secondary" data-action="share-wa">Kirim WhatsApp</button>
          <button class="btn-secondary" data-action="bt-print">${ICONS.bluetooth} Print Bluetooth (BLE)</button>
          <button class="btn-secondary" style="grid-column:1 / -1;" data-action="rawbt-print">${ICONS.printer} Print RawBT (Android V-TEC / Classic)</button>
          ${
            getSerialStatus().supported
              ? `<button class="btn-secondary" style="grid-column:1 / -1;" data-action="serial-print">${ICONS.printer} Print Port COM / USB (Laptop V-TEC)</button>`
              : ''
          }
        </div>
      </div>
      <button class="fab" data-action="open-receipt-actions" title="Aksi Cepat Nota">${ICONS.zap}</button>
    `;
  }

  function renderRecap() {
    const r = state.recap || {
      totalCount: 0,
      totalOmzet: 0,
      totalPaid: 0,
      totalUnpaid: 0,
      grossProfit: 0,
      totalExpense: 0,
      netProfit: 0,
      totalQty: 0,
      byPayment: [],
      topProducts: []
    };

    return `
      ${renderHeader('Rekapan Transaksi', `<button class="icon-btn" data-action="export-recap-csv" title="Ekspor CSV">${ICONS.download}</button>`)}
      <div class="page-container">
        <div class="card" style="margin-bottom:14px;">
          <div class="grid-2" style="align-items:end;">
            <div>
              <label class="form-label">Dari Tanggal</label>
              <input type="date" class="form-control" id="recap-start" value="${state.recapStart}" />
            </div>
            <div>
              <label class="form-label">Sampai Tanggal</label>
              <input type="date" class="form-control" id="recap-end" value="${state.recapEnd}" />
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
            <button class="chip" data-recap-preset="TODAY">Hari Ini</button>
            <button class="chip" data-recap-preset="7D">7 Hari</button>
            <button class="chip" data-recap-preset="MONTH">Bulan Ini</button>
            <button class="btn-primary" style="width:auto;padding:8px 18px;margin-left:auto;" data-action="apply-recap">Terapkan</button>
          </div>
        </div>

        <div class="summary-grid" style="margin-bottom:14px;">
          <div class="card">
            <div class="summary-col-label">Total Omzet</div>
            <div class="summary-col-val val-brand">${formatRp(r.totalOmzet)}</div>
            <div class="summary-col-sub">${r.totalCount} transaksi (${r.totalQty} qty)</div>
          </div>
          <div class="card">
            <div class="summary-col-label">Keuntungan Kotor</div>
            <div class="summary-col-val val-green">${formatRp(r.grossProfit)}</div>
            <div class="summary-col-sub">Jual - Beli</div>
          </div>
          <div class="card">
            <div class="summary-col-label">Laba Bersih</div>
            <div class="summary-col-val ${r.netProfit >= 0 ? 'val-green' : 'val-red'}">${formatRp(r.netProfit)}</div>
            <div class="summary-col-sub">Laba - Pengeluaran (${formatRp(r.totalExpense)})</div>
          </div>
        </div>

        <div class="grid-2 grid-2-responsive">
          <div class="card">
            <div class="section-title" style="margin-bottom:10px;">Per Metode Pembayaran</div>
            ${
              r.byPayment.length === 0
                ? `<div style="color:var(--text-secondary);font-size:13px;">Belum ada data</div>`
                : `<div class="stack-list">
                    ${r.byPayment
                      .map(
                        (pm) => `
                      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
                        <div>
                          <div style="font-weight:700;">${escapeHtml(pm.method)}</div>
                          <div style="font-size:12px;color:var(--text-secondary);">${pm.count} transaksi</div>
                        </div>
                        <div style="font-weight:800;">${formatRp(pm.total)}</div>
                      </div>`
                      )
                      .join('')}
                  </div>`
            }
          </div>

          <div class="card">
            <div class="section-title" style="margin-bottom:10px;">Produk Terlaris</div>
            ${
              r.topProducts.length === 0
                ? `<div style="color:var(--text-secondary);font-size:13px;">Belum ada data</div>`
                : `<div class="stack-list">
                    ${r.topProducts
                      .map(
                        (tp) => `
                      <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);">
                        <div style="min-width:0;padding-right:8px;">
                          <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(
                            tp.product_name
                          )}</div>
                          <div style="font-size:12px;color:var(--text-secondary);">${tp.qty} terjual</div>
                        </div>
                        <div style="font-weight:800;white-space:nowrap;">${formatRp(tp.total)}</div>
                      </div>`
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderProducts() {
    const q = state.prodSearch.trim().toLowerCase();
    const filtered = state.products.filter((p) => {
      if (state.prodFilter === 'LOW' && (p.stock > p.min_stock || p.deleted_at)) return false;
      if (state.prodFilter === 'ZERO' && (p.stock > 0 || p.deleted_at)) return false;
      if (state.prodFilter === 'DELETED' && !p.deleted_at) return false;
      if (q && !p.name.toLowerCase().includes(q) && !(p.sku || '').toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      ${renderHeader(
        'Daftar Barang',
        `<button class="icon-btn" data-action="open-products-menu" title="Opsi Lainnya">${ICONS.dots}</button>`
      )}
      <div class="page-container" style="padding-bottom:90px;">
        <div class="search-row">
          <div class="search-box">
            <span style="color:var(--text-muted);">${ICONS.search}</span>
            <input type="text" id="prod-search-input" placeholder="Cari produk..." value="${escapeHtml(state.prodSearch)}" />
          </div>
          <button class="square-action-btn" data-action="open-prod-filter" title="Filter Stok">${ICONS.filter}</button>
          <button class="square-action-btn" data-action="prod-scan" title="Scan SKU">${ICONS.qrScan}</button>
        </div>

        <div class="stack-list">
          ${
            filtered.length === 0
              ? `<div class="card empty-state"><div class="empty-title">Barang tidak ditemukan</div><div class="empty-sub">Tap tombol + untuk menambahkan barang baru</div></div>`
              : filtered
                  .map((p) => {
                    const lowStock = p.stock <= p.min_stock;
                    return `
                    <div class="item-card" style="cursor:pointer;${p.deleted_at ? 'opacity:0.6;' : ''}" data-edit-product="${p.id}">
                      <div class="item-card-left">
                        <div class="product-thumb">${ICONS.box}</div>
                        <div style="min-width:0;">
                          <div class="item-title">${p.sku ? escapeHtml(p.sku) + ' ' : ''}${escapeHtml(p.name)}</div>
                          <div class="item-meta-row">
                            ${p.category_name ? `<span class="badge badge-slate">${escapeHtml(p.category_name)}</span>` : ''}
                            ${p.unit_name ? `<span class="badge badge-blue">${escapeHtml(p.unit_name)}</span>` : ''}
                            ${p.deleted_at ? `<span class="badge badge-red">Terhapus</span>` : ''}
                          </div>
                        </div>
                      </div>
                      <div style="text-align:right;flex-shrink:0;">
                        <div style="font-weight:800;color:var(--brand);font-size:13px;">Jual: ${formatRpSpaced(p.sell_price)}</div>
                        <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">Beli: ${formatRpSpaced(p.buy_price)}</div>
                        <div style="margin-top:4px;">
                          <span class="badge ${lowStock ? 'badge-red' : 'badge-green'}">${lowStock ? '⚠ ' : ''}Stok: ${p.stock}</span>
                        </div>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">Min: ${p.min_stock}</div>
                      </div>
                    </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
      <button class="fab" data-action="add-product" title="Tambah Barang">${ICONS.plus}</button>
    `;
  }

  function renderCustomers() {
    const q = state.custSearch.trim().toLowerCase();
    const filtered = state.customers.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
      );
    });

    return `
      ${renderHeader(
        'Pelanggan',
        `<button class="icon-btn" data-action="open-cust-search" title="Cari">${ICONS.search}</button>
         <button class="icon-btn" data-action="open-cust-menu" title="Opsi">${ICONS.dots}</button>`
      )}
      <div class="page-container" style="padding-bottom:90px;">
        <div class="search-box" style="margin-bottom:12px;">
          <span style="color:var(--text-muted);">${ICONS.search}</span>
          <input type="text" id="cust-search-input" placeholder="Cari pelanggan..." value="${escapeHtml(state.custSearch)}" />
        </div>

        <div class="menu-list-card">
          ${
            filtered.length === 0
              ? `<div class="empty-state"><div class="empty-title">Belum ada pelanggan</div><div class="empty-sub">Tap tombol + untuk menambahkan pelanggan</div></div>`
              : filtered
                  .map(
                    (c) => `
                <button class="menu-row" style="${c.deleted_at ? 'opacity:0.6;' : ''}" data-open-customer="${c.id}">
                  <div class="menu-row-left">
                    <div class="cust-avatar">${escapeHtml((c.name || '?')[0].toUpperCase())}</div>
                    <div style="min-width:0;">
                      <div class="menu-row-title" style="font-size:15px;font-weight:700;">
                        ${escapeHtml(c.name)} ${c.deleted_at ? '<span class="badge badge-red">Terhapus</span>' : ''}
                      </div>
                      <div class="menu-row-sub">📞 ${escapeHtml(c.phone || '-')}</div>
                      <div class="menu-row-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:65vw;">📍 ${escapeHtml(
                        c.address || '-'
                      )}</div>
                    </div>
                  </div>
                  <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
                </button>`
                  )
                  .join('')
          }
        </div>
      </div>
      <button class="fab" data-action="add-customer" title="Tambah Pelanggan">${ICONS.plus}</button>
    `;
  }

  function renderExpenses() {
    const totalAmount = state.expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const cats = ['Semua', ...state.expenseCategories.map((c) => c.name)];

    return `
      ${renderHeader(
        'Pengeluaran',
        `<button class="icon-btn" data-action="toggle-exp-search" title="Cari">${ICONS.search}</button>
         <button class="icon-btn" data-nav="master_expense_categories" title="Kategori Pengeluaran">${ICONS.catShape}</button>
         <button class="icon-btn" data-action="export-expenses-csv" title="Ekspor CSV">${ICONS.download}</button>`
      )}
      <div class="page-container" style="padding-bottom:90px;">
        ${
          state.expShowSearch
            ? `<div class="search-box" style="margin-bottom:12px;">
                <span style="color:var(--text-muted);">${ICONS.search}</span>
                <input type="text" id="exp-search-input" placeholder="Cari pengeluaran..." value="${escapeHtml(state.expSearch)}" />
              </div>`
            : ''
        }

        <div class="chip-scroll">
          ${[
            ['TODAY', 'Hari Ini'],
            ['7D', '7 Hari'],
            ['MONTH', 'Bulan Ini'],
            ['CUSTOM', 'Custom']
          ]
            .map(
              ([id, lbl]) =>
                `<button class="chip ${state.expPeriod === id ? 'active' : ''}" data-exp-period="${id}">${lbl}</button>`
            )
            .join('')}
        </div>

        <div class="expense-banner">
          <div>
            <div style="font-size:13px;opacity:0.9;margin-bottom:4px;">↘ Total Pengeluaran</div>
            <div style="font-size:26px;font-weight:800;">${formatRpSpaced(totalAmount)}</div>
          </div>
          <div class="expense-banner-count">
            <div style="font-size:20px;font-weight:800;">${state.expenses.length}</div>
            <div style="font-size:11px;opacity:0.9;">Transaksi</div>
          </div>
        </div>

        <div class="chip-scroll">
          ${cats
            .map(
              (c) =>
                `<button class="chip ${state.expCategory === c ? 'active-slate' : ''}" data-exp-cat="${escapeHtml(
                  c
                )}">${escapeHtml(c)}</button>`
            )
            .join('')}
        </div>

        ${
          state.expenses.length === 0
            ? `
          <div class="empty-state" style="padding:52px 20px;">
            <div style="color:var(--text-muted);margin-bottom:14px;transform:scale(1.6);">${ICONS.receipt}</div>
            <div class="empty-title">Belum ada pengeluaran dicatat</div>
            <div class="empty-sub">Tap tombol "+" untuk mencatat pengeluaran baru</div>
          </div>`
            : `
          <div class="stack-list">
            ${state.expenses
              .map(
                (ex) => `
              <div class="item-card" style="cursor:pointer;" data-edit-expense="${ex.id}">
                <div>
                  <div class="item-title">${escapeHtml(ex.title)}</div>
                  <div class="item-meta-row">
                    <span class="badge badge-red">${escapeHtml(ex.category_name)}</span>
                    <span>📅 ${escapeHtml(formatDateTime(ex.expense_date, true))}</span>
                  </div>
                  ${ex.notes ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${escapeHtml(ex.notes)}</div>` : ''}
                </div>
                <div style="font-weight:800;color:var(--red);font-size:15px;white-space:nowrap;">${formatRp(ex.amount)}</div>
              </div>`
              )
              .join('')}
          </div>`
        }
      </div>
      <button class="fab" data-action="add-expense">${ICONS.plus} Catat Pengeluaran</button>
    `;
  }

  function renderSettings() {
    const isPg = state.lanInfo?.dbMode === 'postgres';
    const isOnline = Boolean(state.lanInfo?.isOnline);
    const primaryLan = isOnline
      ? window.location.origin
      : state.lanInfo?.lanUrls?.[0]?.url || 'Hubungkan ke WiFi yang sama';
    const items = [
      { title: 'Atur Informasi Toko', sub: 'Pengaturan Toko', nav: 'store_info', icon: ICONS.store },
      { title: 'Satuan', sub: 'Pengaturan Satuan Barang', nav: 'master_units', icon: ICONS.checkCircle },
      { title: 'Kategori', sub: 'Pengaturan Kategori Barang', nav: 'master_categories', icon: ICONS.catShape },
      { title: 'Kategori Pengeluaran', sub: 'Kelola kategori pengeluaran toko', nav: 'master_expense_categories', icon: ICONS.catShape },
      { title: 'Payment Method', sub: 'Daftar Payment Method', nav: 'master_payment_methods', icon: ICONS.receipt },
      { title: 'Printer', sub: 'Pengaturan Printer & Bluetooth', nav: 'printer_settings', icon: ICONS.printer },
      { title: 'Pengaturan Tambahan', sub: 'Logo, Tanda Tangan, Tema Dark Mode, Backup', nav: 'extra_settings', icon: ICONS.gear }
    ];

    return `
      ${renderHeader('Pengaturan')}
      <div class="page-container">
        <button class="info-banner" style="width:100%;text-align:left;" data-action="open-lan">
          <div style="margin-top:2px;">${ICONS.phoneLaptop}</div>
          <div>
            <div style="font-weight:800;font-size:14px;margin-bottom:3px;">
              ${isOnline ? 'Versi Online Aktif' : 'Akses dari HP & Laptop'} • ${isPg ? 'Database Online (Postgres)' : 'Database Lokal (SQLite)'}
            </div>
            <div style="font-size:12px;line-height:1.45;">
              Link Akses HP & Laptop: <strong>${escapeHtml(primaryLan)}</strong>. Tap di sini untuk scan QR & salin link!
            </div>
          </div>
        </button>

        <div class="menu-list-card">
          ${items
            .map(
              (m) => `
            <button class="menu-row" data-nav="${m.nav}">
              <div class="menu-row-left">
                <span style="color:var(--text-secondary);display:flex;">${m.icon}</span>
                <div>
                  <div class="menu-row-title">${m.title}</div>
                  <div class="menu-row-sub">${m.sub}</div>
                </div>
              </div>
              <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
            </button>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderStoreInfo() {
    const s = state.settings;
    return `
      ${renderHeader('Info Toko')}
      <div class="page-container" style="max-width:680px;">
        <form id="store-info-form" class="card">
          <div class="form-group">
            <label class="form-label">Tulis nama toko anda</label>
            <input type="text" class="form-control" name="name" value="${escapeHtml(s.name)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Alamat toko ini berada?</label>
            <input type="text" class="form-control" name="address" value="${escapeHtml(s.address)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Berapa nomor telepon toko ini?</label>
            <input type="text" class="form-control" name="phone" value="${escapeHtml(s.phone)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Website toko ini (jika ada)</label>
            <input type="text" class="form-control" name="website" value="${escapeHtml(s.website)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Siapa nama operator toko ini?</label>
            <input type="text" class="form-control" name="operator_name" value="${escapeHtml(s.operator_name)}" />
          </div>
          <div class="form-group">
            <label class="form-label">Footer 1 -&gt; untuk cetak</label>
            <input type="text" class="form-control" name="footer1" value="${escapeHtml(s.footer1)}" placeholder="Footer 1 -> untuk cetak" />
          </div>
          <div class="form-group">
            <label class="form-label">Footer 2 -&gt; untuk cetak</label>
            <input type="text" class="form-control" name="footer2" value="${escapeHtml(s.footer2)}" placeholder="Footer 2 -> untuk cetak" />
          </div>
          <button type="submit" class="btn-primary">SIMPAN</button>
        </form>
      </div>
    `;
  }

  function renderMasterLookup(title, typeKey, rows, allowEdit) {
    return `
      ${renderHeader(title, `<button class="icon-btn" data-add-lookup="${typeKey}" title="Tambah">${ICONS.plus}</button>`)}
      <div class="page-container" style="max-width:720px;padding-bottom:90px;">
        <div class="menu-list-card">
          ${rows
            .map(
              (r, idx) => `
            <div class="menu-row">
              <div class="menu-row-left">
                ${
                  typeKey === 'payment-methods'
                    ? `<span style="width:28px;height:28px;border-radius:50%;background:var(--brand-soft);color:var(--brand);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">${
                        idx + 1
                      }</span>`
                    : ''
                }
                <div class="menu-row-title">${escapeHtml(r.name)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:14px;">
                ${
                  allowEdit
                    ? `<button style="color:var(--blue);" data-edit-lookup="${typeKey}:${r.id}:${escapeHtml(r.name)}" title="Edit">${ICONS.edit}</button>`
                    : ''
                }
                <button style="color:var(--red);" data-del-lookup="${typeKey}:${r.id}" title="Hapus">${ICONS.trash}</button>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>
      <button class="fab" data-add-lookup="${typeKey}" title="Tambah">${ICONS.plus}</button>
    `;
  }

  function renderPrinterSettings() {
    if (hasNativeAndroidPrinter()) {
      const nat = getNativeAndroidStatus() || { hasPermission: false, enabled: false, connected: false, name: '', address: '' };
      const devices = nat.hasPermission ? listNativeAndroidDevices() : [];
      return `
        ${renderHeader('Printer Bluetooth', `<button class="icon-btn" data-action="scan-bt-printer" title="Test Print Bluetooth">${ICONS.printer}</button>`)}
        <div class="page-container" style="max-width:720px;padding-bottom:92px;">
          ${
            nat.hasPermission
              ? `<div class="info-banner" style="justify-content:center;font-weight:700;">
                  <span>👍 Izin bluetooth diberikan</span>
                </div>`
              : `<button class="btn-primary" style="margin-bottom:14px;border-radius:12px;" data-action="native-bt-perm">
                  Berikan Izin Bluetooth
                </button>`
          }

          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-weight:800;font-size:15px;">Status Bluetooth</span>
            <button style="color:${nat.enabled ? 'var(--blue)' : 'var(--red)'};font-weight:800;font-size:13px;" data-action="native-bt-settings">
              ${nat.enabled ? 'BLUETOOTH NYALA' : 'BLUETOOTH MATI (TAP)'}
            </button>
          </div>
          <div style="color:var(--text-secondary);font-size:13px;margin-bottom:16px;">
            Pastikan printer Anda dalam mode pairing.${nat.connected ? ` Terhubung ke <strong>${escapeHtml(nat.name)}</strong>.` : ''}
          </div>

          <div style="color:var(--blue);font-weight:800;font-size:14px;margin-bottom:10px;">Perangkat yang tersedia</div>
          <div class="stack-list" style="margin-bottom:16px;">
            ${
              devices.length === 0
                ? `<div class="card empty-state" style="padding:28px 16px;">
                    <div class="empty-title">Belum ada perangkat terdeteksi</div>
                    <div class="empty-sub">Nyalakan printer V-TEC, lalu tap tombol refresh kuning di kanan bawah atau pasangkan di Pengaturan Bluetooth HP.</div>
                  </div>`
                : devices
                    .map((d) => {
                      const isConnected = nat.connected && nat.address === d.address;
                      return `
                      <div class="item-card" style="border-radius:16px;padding:12px 14px;">
                        <div class="item-card-left">
                          <div style="width:42px;height:42px;border-radius:50%;background:var(--blue-soft);color:var(--blue);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                            ${ICONS.bluetooth}
                          </div>
                          <div style="min-width:0;">
                            <div class="item-title">${escapeHtml(d.name)}</div>
                            <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(d.address)}</div>
                          </div>
                        </div>
                        ${
                          isConnected
                            ? `<button class="btn-danger-outline" style="border-radius:999px;padding:7px 16px;font-size:13px;" data-native-bt-disconnect="1">Putuskan</button>`
                            : `<button class="btn-secondary" style="border-radius:999px;padding:7px 18px;font-size:13px;" data-native-bt-connect="${escapeHtml(d.address)}">Hubungkan</button>`
                        }
                      </div>`;
                    })
                    .join('')
            }
          </div>

          <div class="card">
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">Ukuran Kertas Cetak Default</label>
              <select class="form-control" id="printer-paper-size">
                <option value="58mm" ${state.settings.paper_size === '58mm' ? 'selected' : ''}>Thermal 58mm</option>
                <option value="80mm" ${state.settings.paper_size === '80mm' ? 'selected' : ''}>Thermal 80mm</option>
                <option value="A4" ${state.settings.paper_size === 'A4' ? 'selected' : ''}>Kertas Besar (A4 / A5 Nota)</option>
              </select>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn-primary" style="width:auto;border-radius:12px;" data-action="scan-bt-printer">${ICONS.printer} Test Print Thermal</button>
              <button class="btn-secondary" data-action="test-print-page">${ICONS.printer} Test Print PDF / Sistem</button>
            </div>
          </div>
        </div>
        <button class="fab" style="background:#f59e0b;" data-action="native-bt-scan" title="Cari Perangkat Bluetooth">${ICONS.refresh}</button>
      `;
    }

    const bt = getBluetoothStatus();
    const ser = getSerialStatus();
    const bannerText = bt.connected
      ? `✅ Bluetooth Terhubung: ${bt.name}`
      : ser.connected
      ? `✅ Port COM/USB Terhubung: ${ser.name}`
      : bt.supported
      ? '👍 Web Bluetooth (BLE) Siap — Mendukung V-TEC BLE / Nordic UART'
      : !bt.isSecure
      ? '⚠️ Web Bluetooth butuh link HTTPS (buka via link online https://...) atau localhost'
      : 'ℹ Gunakan RawBT (HP Android), Port COM/USB (Laptop), atau Print Struk';

    return `
      ${renderHeader('Printer Bluetooth', `<button class="icon-btn" data-action="test-print-page" title="Test Print">${ICONS.printer}</button>`)}
      <div class="page-container" style="max-width:720px;">
        <div class="info-banner" style="justify-content:center;font-weight:700;text-align:center;">
          <span>${escapeHtml(bannerText)}</span>
        </div>

        <div class="card" style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <span style="font-weight:800;">Koneksi Printer Thermal (V-TEC / Bluetooth)</span>
            <span style="color:${bt.connected || ser.connected ? 'var(--green)' : bt.supported ? 'var(--blue)' : 'var(--amber)'};font-weight:800;font-size:12px;">
              ${bt.connected ? 'TERHUBUNG (BLE)' : ser.connected ? 'TERHUBUNG (COM)' : bt.supported ? 'SIAP PAIRING' : 'MODE RAWBT / PRINT'}
            </span>
          </div>
          <p style="margin:0 0 14px;color:var(--text-secondary);font-size:13px;line-height:1.55;">
            • <strong>HP Android + Printer V-TEC (Bluetooth Classic):</strong> Pasang aplikasi gratis <strong>RawBT</strong> di Play Store, hubungkan V-TEC di dalam RawBT, lalu klik <em>Test Print RawBT (Android)</em>.<br/>
            • <strong>Laptop Windows + Printer V-TEC:</strong> Pairing V-TEC lewat <em>Bluetooth Settings Windows</em> (atau kabel USB), lalu klik <em>Hubungkan Port COM / USB</em> atau gunakan <em>Test Print Browser / PDF</em>.<br/>
            • <strong>Printer Bluetooth BLE:</strong> Klik <em>Hubungkan Printer BLE</em> (mendukung 18F0, Nordic UART, ISSC, Rongta, dll).
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${
              bt.connected
                ? `<button class="btn-danger-outline" data-action="disconnect-bt-printer">Putuskan BLE (${escapeHtml(bt.name)})</button>`
                : bt.supported
                ? `<button class="btn-primary" style="width:auto;" data-action="connect-bt-printer">${ICONS.bluetooth} Hubungkan Printer BLE</button>`
                : ''
            }
            ${
              ser.connected
                ? `<button class="btn-danger-outline" data-action="disconnect-serial-printer">Putuskan COM (${escapeHtml(ser.name)})</button>`
                : ser.supported
                ? `<button class="btn-primary" style="width:auto;background:#2563eb;" data-action="connect-serial-printer">${ICONS.printer} Hubungkan Port COM / USB</button>`
                : ''
            }
            <button class="btn-secondary" data-action="test-rawbt-printer">${ICONS.printer} Test Print RawBT (Android)</button>
            ${
              ser.supported
                ? `<button class="btn-secondary" data-action="test-serial-printer">${ICONS.printer} Test Print Port COM / USB</button>`
                : ''
            }
            <button class="btn-secondary" data-action="scan-bt-printer">${ICONS.bluetooth} Test Print BLE</button>
            <button class="btn-secondary" data-action="test-print-page">${ICONS.printer} Test Print Browser / PDF</button>
          </div>
        </div>

        <div class="card">
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Ukuran Kertas Cetak Default</label>
            <select class="form-control" id="printer-paper-size">
              <option value="58mm" ${state.settings.paper_size === '58mm' ? 'selected' : ''}>Thermal 58mm</option>
              <option value="80mm" ${state.settings.paper_size === '80mm' ? 'selected' : ''}>Thermal 80mm</option>
              <option value="A4" ${state.settings.paper_size === 'A4' ? 'selected' : ''}>Kertas Besar (A4 / A5 Nota)</option>
            </select>
          </div>
        </div>
      </div>
    `;
  }

  function renderExtraSettings() {
    const s = state.settings;
    const curTheme = localStorage.getItem('nota_theme') || s.theme || 'light';
    const themeLabel = curTheme === 'dark' ? 'Dark Mode (Gelap)' : curTheme === 'auto' ? 'Ikuti Sistem' : 'Light Mode (Terang)';

    return `
      ${renderHeader('Pengaturan Tambahan')}
      <div class="page-container" style="max-width:740px;">
        <div class="menu-list-card">
          <button class="menu-row" data-action="open-theme-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">${getActiveTheme() === 'dark' ? ICONS.sun : ICONS.moon}</span>
              <div>
                <div class="menu-row-title">Tema & Dark Mode</div>
                <div class="menu-row-sub">Saat ini: ${themeLabel}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <button class="menu-row" data-action="open-lang-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">🌐</span>
              <div>
                <div class="menu-row-title">Bahasa</div>
                <div class="menu-row-sub">Saat ini: ${s.language === 'en' ? 'English' : 'Indonesia'}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <button class="menu-row" data-action="open-logo-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">🖼️</span>
              <div>
                <div class="menu-row-title">Logo</div>
                <div class="menu-row-sub">Atur Logo Toko pada Nota</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <button class="menu-row" data-action="open-signature-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">✍️</span>
              <div>
                <div class="menu-row-title">Tanda Tangan</div>
                <div class="menu-row-sub">${s.signature_data ? 'Tanda tangan tersimpan' : 'Atur Tanda Tangan'}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <button class="menu-row" data-action="open-paper-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">${ICONS.printer}</span>
              <div>
                <div class="menu-row-title">Ukuran Kertas</div>
                <div class="menu-row-sub">Saat ini: ${escapeHtml(s.paper_size || '80mm')}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <div class="menu-row">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">${ICONS.printer}</span>
              <div>
                <div class="menu-row-title">Print Struk Otomatis</div>
                <div class="menu-row-sub">Otomatis print struk ketika transaksi selesai</div>
              </div>
            </div>
            <label class="switch">
              <input type="checkbox" data-setting-toggle="auto_print" ${s.auto_print ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <div class="menu-row">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">${ICONS.box}</span>
              <div>
                <div class="menu-row-title">Izinkan Jual Saat Stok 0</div>
                <div class="menu-row-sub">Tetap bisa transaksi walau stok barang habis</div>
              </div>
            </div>
            <label class="switch">
              <input type="checkbox" data-setting-toggle="allow_zero_stock" ${s.allow_zero_stock ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <button class="menu-row" data-action="open-txformat-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);font-weight:800;">#</span>
              <div>
                <div class="menu-row-title">Format Nomor Transaksi</div>
                <div class="menu-row-sub">Format: ${escapeHtml((s.tx_prefix || '') + (s.tx_number_format || 'DD-MM/SEQ'))}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <div class="menu-row">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">👁️</span>
              <div>
                <div class="menu-row-title">Tampilkan barang terhapus</div>
                <div class="menu-row-sub">Tampilkan daftar barang yang sudah terhapus?</div>
              </div>
            </div>
            <label class="switch">
              <input type="checkbox" data-setting-toggle="show_deleted_products" ${s.show_deleted_products ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <div class="menu-row">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">👁️</span>
              <div>
                <div class="menu-row-title">Tampilkan pelanggan terhapus</div>
                <div class="menu-row-sub">Tampilkan daftar pelanggan yang sudah terhapus?</div>
              </div>
            </div>
            <label class="switch">
              <input type="checkbox" data-setting-toggle="show_deleted_customers" ${s.show_deleted_customers ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>

          <button class="menu-row" data-action="open-export-import-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">📊</span>
              <div>
                <div class="menu-row-title">Ekspor & Impor Master Data</div>
                <div class="menu-row-sub">Kelola master barang dan pelanggan via CSV / Excel</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <button class="menu-row" data-action="open-pin-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">🔐</span>
              <div>
                <div class="menu-row-title">Kunci PIN Kasir (Keamanan Online)</div>
                <div class="menu-row-sub">${s.has_pin ? 'Aktif — membutuhkan PIN saat membuka aplikasi' : 'Nonaktif — atur PIN agar akses online lebih aman'}</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>

          <button class="menu-row" data-action="open-backup-modal">
            <div class="menu-row-left">
              <span style="color:var(--text-secondary);">💾</span>
              <div>
                <div class="menu-row-title">Backup / Restore Database</div>
                <div class="menu-row-sub">Cadangkan / pulihkan seluruh database JSON</div>
              </div>
            </div>
            <span style="color:var(--text-muted);">${ICONS.chevronRight}</span>
          </button>
        </div>
      </div>
    `;
  }

  function render() {
    renderSidebar();
    const app = document.getElementById('app');
    let html = '';
    switch (state.route) {
      case 'home':
        html = renderHome();
        break;
      case 'pos':
        html = renderPos();
        break;
      case 'checkout_summary':
        html = renderCheckoutSummary();
        break;
      case 'transactions_menu':
        html = renderTransactionsMenu();
        break;
      case 'transactions_list':
        html = renderTransactionsList();
        break;
      case 'tx_detail':
        html = renderTxDetail();
        break;
      case 'receipt':
        html = renderReceiptView();
        break;
      case 'recap':
        html = renderRecap();
        break;
      case 'products':
        html = renderProducts();
        break;
      case 'customers':
        html = renderCustomers();
        break;
      case 'expenses':
        html = renderExpenses();
        break;
      case 'settings':
        html = renderSettings();
        break;
      case 'store_info':
        html = renderStoreInfo();
        break;
      case 'master_units':
        html = renderMasterLookup('Satuan', 'units', state.units, false);
        break;
      case 'master_categories':
        html = renderMasterLookup('Kategori Produk', 'categories', state.categories, true);
        break;
      case 'master_expense_categories':
        html = renderMasterLookup('Kategori Pengeluaran', 'expense-categories', state.expenseCategories, true);
        break;
      case 'master_payment_methods':
        html = renderMasterLookup('Master Payment Method', 'payment-methods', state.paymentMethods, true);
        break;
      case 'printer_settings':
        html = renderPrinterSettings();
        break;
      case 'extra_settings':
        html = renderExtraSettings();
        break;
      default:
        html = renderHome();
    }
    app.innerHTML = html;
    bindViewEvents();
  }

  // Modal Helper
  function openModal(title, bodyHtml, footerHtml = '') {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-header">
            <div class="modal-title">${escapeHtml(title)}</div>
            <button class="icon-btn icon-btn-dark" id="modal-close-btn" style="font-size:20px;">✕</button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
        </div>
      </div>
    `;
    document.getElementById('modal-close-btn').onclick = closeModal;
    document.getElementById('modal-backdrop').onclick = (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    };
  }

  function closeModal() {
    document.getElementById('modal-root').innerHTML = '';
  }

  // Feature Modals
  function openLanModal() {
    const isOnline = Boolean(state.lanInfo?.isOnline);
    const dbModeLabel =
      state.lanInfo?.dbMode === 'postgres' ? '🟢 Database Online (Neon Postgres)' : '🟠 Database Lokal (SQLite)';
    const lanList = isOnline
      ? [{ interface: 'Link Online (Akses dari Mana Saja - WiFi/4G/5G)', url: window.location.origin }]
      : state.lanInfo?.lanUrls || [];
    const qrHelper = window.QrSvg;
    openModal(
      isOnline ? 'Link Aplikasi Online (HP & Laptop)' : 'Akses dari HP & Laptop',
      `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="padding:10px 14px;border-radius:12px;background:var(--bg-subtle);font-weight:700;font-size:12px;">
          Status Penyimpanan: ${dbModeLabel}
        </div>
        <div class="card" style="background:var(--brand-soft);border-color:var(--brand);">
          <div style="font-size:12px;color:var(--brand);font-weight:700;">
            ${isOnline ? 'Scan QR atau Buka Link Online di HP & Laptop' : 'Scan QR atau Buka Link di HP (WiFi yang sama)'}
          </div>
          ${
            lanList.length === 0
              ? `<div style="font-size:13px;margin-top:4px;">Tidak ada IP jaringan terdeteksi. Hubungkan laptop & HP ke WiFi yang sama, atau deploy online via <strong>DEPLOY_ONLINE.bat</strong>.</div>`
              : lanList
                  .map(
                    (l) => `
                  <div style="margin-top:10px;text-align:center;">
                    ${qrHelper ? `<div style="padding:10px;background:#fff;border-radius:14px;display:inline-block;margin-bottom:8px;">${qrHelper.renderSvg(l.url, 168)}</div>` : ''}
                    <div style="font-size:11px;color:var(--text-secondary);">${escapeHtml(l.interface)}</div>
                    <div style="font-weight:800;font-size:16px;margin:2px 0;word-break:break-all;">${escapeHtml(l.url)}</div>
                    <button class="btn-primary" style="width:auto;padding:7px 14px;font-size:12px;margin-top:4px;" data-copy-url="${escapeHtml(
                      l.url
                    )}">Salin Link</button>
                  </div>`
                  )
                  .join('')
          }
        </div>

        ${
          !isOnline
            ? `<div class="card" style="background:var(--bg-subtle);">
                <div style="font-size:12px;color:var(--text-secondary);">Akses di Laptop (Komputer ini)</div>
                <div style="font-weight:800;font-size:15px;margin:4px 0;">${escapeHtml(state.lanInfo.localhostUrl || 'http://localhost:3000')}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn-secondary" style="padding:6px 12px;font-size:12px;" data-copy-url="${escapeHtml(
                    state.lanInfo.localhostUrl || 'http://localhost:3000'
                  )}">Salin Link Laptop</button>
                  ${
                    state.installPrompt
                      ? `<button class="btn-primary" style="width:auto;padding:6px 12px;font-size:12px;" id="modal-install-pwa">Install Sebagai Aplikasi</button>`
                      : ''
                  }
                </div>
              </div>`
            : state.installPrompt
            ? `<button class="btn-primary" id="modal-install-pwa">Install Aplikasi ke HP / Laptop</button>`
            : ''
        }

        <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">
          <strong>Cara Pasang Jadi Aplikasi di HP:</strong><br/>
          1. ${isOnline ? 'Buka link online di atas dari HP (bisa lewat 4G/5G maupun WiFi).' : 'Pastikan HP dan Laptop tersambung ke <strong>WiFi yang sama</strong>.'}<br/>
          2. Scan QR di atas pakai kamera HP.<br/>
          3. Pilih menu browser <strong>"Tambahkan ke Layar Utama / Install App"</strong> agar muncul ikon <strong>Nota POS</strong> di HP!<br/>
          4. Semua nota, stok barang, dan pelanggan otomatis sinkron real-time antara HP dan Laptop.
        </div>
      </div>
      `
    );

    const instBtn = document.getElementById('modal-install-pwa');
    if (instBtn && state.installPrompt) {
      instBtn.onclick = async () => {
        state.installPrompt.prompt();
        await state.installPrompt.userChoice;
        state.installPrompt = null;
        closeModal();
        renderSidebar();
      };
    }

    document.querySelectorAll('[data-copy-url]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copyUrl);
          showToast('Link berhasil disalin!', 'success');
        } catch {
          showToast('Salin link: ' + btn.dataset.copyUrl);
        }
      };
    });
  }

  function openHelpModal() {
    openModal(
      'Panduan Singkat',
      `<div style="font-size:13px;line-height:1.6;">
        <p><strong>1. P.O.S (Kasir):</strong> Pilih produk atau klik tombol <strong>+</strong> untuk menambah item jasa/manual, pilih pelanggan & metode bayar, lalu simpan untuk langsung mencetak atau membagikan Nota.</p>
        <p><strong>2. Dark Mode:</strong> Klik ikon Bulan/Matahari di pojok kanan atas kapan saja untuk mengganti antara Light Mode dan Dark Mode.</p>
        <p><strong>3. Akses HP & Laptop:</strong> Klik ikon HP/Laptop di Beranda untuk melihat link WiFi yang bisa dibuka langsung dari browser HP.</p>
      </div>`
    );
  }

  function addToCart(product) {
    const existing = state.cart.find((c) => c.product_id === product.id);
    if (existing) {
      if (!state.settings.allow_zero_stock && existing.qty >= product.stock) {
        showToast(`Stok ${product.name} hanya tersisa ${product.stock}`, 'error');
        return;
      }
      existing.qty += 1;
    } else {
      state.cart.push({
        product_id: product.id,
        product_name: `${product.sku ? product.sku + ' ' : ''}${product.name}`.trim(),
        unit_name: product.unit_name || 'Pcs',
        qty: 1,
        buy_price: product.buy_price,
        sell_price: product.sell_price,
        discount_pct: product.discount_pct || 0
      });
    }
    render();
  }

  function openCustomItemModal() {
    openModal(
      'Tambah Item Manual / Jasa',
      `
      <form id="custom-item-form">
        <div class="form-group">
          <label class="form-label">Nama Barang / Jasa</label>
          <input type="text" class="form-control" name="name" placeholder="Contoh: Jasa Pasang / Servis" required />
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Harga Jual (Rp)</label>
            <input type="number" class="form-control" name="sell_price" min="0" value="0" required />
          </div>
          <div class="form-group">
            <label class="form-label">Qty</label>
            <input type="number" class="form-control" name="qty" min="1" value="1" required />
          </div>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Satuan</label>
            <input type="text" class="form-control" name="unit_name" value="Pcs" />
          </div>
          <div class="form-group">
            <label class="form-label">Diskon (%)</label>
            <input type="number" class="form-control" name="discount_pct" min="0" max="100" step="0.1" value="0" />
          </div>
        </div>
        <button type="submit" class="btn-primary">Masukkan ke Keranjang</button>
      </form>
      `
    );
    document.getElementById('custom-item-form').onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.cart.push({
        product_id: null,
        product_name: String(fd.get('name')).trim(),
        unit_name: String(fd.get('unit_name') || 'Pcs').trim(),
        qty: Math.max(1, Number(fd.get('qty') || 1)),
        buy_price: 0,
        sell_price: Math.max(0, Number(fd.get('sell_price') || 0)),
        discount_pct: Math.max(0, Math.min(100, Number(fd.get('discount_pct') || 0)))
      });
      closeModal();
      render();
    };
  }

  function openCartModal() {
    if (state.cart.length === 0) {
      showToast('Keranjang masih kosong');
      return;
    }
    navigate('checkout_summary');
  }

  function openClearCartModal() {
    if (state.cart.length === 0) return;
    openModal(
      'Kosongkan Keranjang',
      `
      <div>
        <p style="margin:0 0 16px;color:var(--text-secondary);font-size:14px;line-height:1.5;">
          Hapus semua <strong>${state.cart.length} produk</strong> dari keranjang saat ini?
        </p>
        <div class="grid-2">
          <button type="button" class="btn-secondary" style="border-radius:12px;" id="cc-cancel">Batal</button>
          <button type="button" class="btn-primary" style="border-radius:12px;background:var(--red);" id="cc-confirm">Ya, Kosongkan</button>
        </div>
      </div>
      `
    );
    document.getElementById('cc-cancel').onclick = closeModal;
    document.getElementById('cc-confirm').onclick = () => {
      state.cart = [];
      state.editingTxId = null;
      state.checkoutForm.globalDiscount = { type: 'percent', value: 0 };
      state.checkoutForm.notes = '';
      closeModal();
      if (state.route === 'checkout_summary') {
        navigate('pos', { push: false });
      } else {
        render();
      }
      showToast('Keranjang dikosongkan');
    };
  }

  function openEditCartItemModal(idx) {
    const item = state.cart[idx];
    if (!item) return;
    openModal(
      'Ubah Item Keranjang',
      `
      <form id="edit-cart-item-form">
        <div style="font-weight:800;font-size:15px;margin-bottom:12px;">${escapeHtml(item.product_name)}</div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Qty (${escapeHtml(item.unit_name || 'Pcs')})</label>
            <input type="number" step="1" min="1" class="form-control" name="qty" value="${item.qty}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Diskon Item (%)</label>
            <input type="number" step="0.1" min="0" max="100" class="form-control" name="discount_pct" value="${item.discount_pct || 0}" />
          </div>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Harga Jual (Rp)</label>
            <input type="number" min="0" class="form-control" name="sell_price" value="${item.sell_price}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Harga Modal (Rp)</label>
            <input type="number" min="0" class="form-control" name="buy_price" value="${item.buy_price || 0}" />
          </div>
        </div>
        <button type="submit" class="btn-primary">Simpan Perubahan</button>
        <button type="button" class="btn-danger-outline" style="width:100%;margin-top:10px;" id="btn-del-cart-item">${ICONS.trash} Hapus dari Keranjang</button>
      </form>
      `
    );

    document.getElementById('edit-cart-item-form').onsubmit = (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      item.qty = Math.max(1, Number(fd.get('qty') || 1));
      item.sell_price = Math.max(0, Number(fd.get('sell_price') || 0));
      item.buy_price = Math.max(0, Number(fd.get('buy_price') || 0));
      item.discount_pct = Math.max(0, Math.min(100, Number(fd.get('discount_pct') || 0)));
      closeModal();
      render();
    };

    document.getElementById('btn-del-cart-item').onclick = () => {
      state.cart.splice(idx, 1);
      closeModal();
      render();
    };
  }

  function openGlobalDiscountModal() {
    const cur = state.checkoutForm.globalDiscount || { type: 'percent', value: 0 };
    let activeType = cur.type || 'percent';

    openModal(
      'Diskon Global',
      `
      <div>
        <div style="font-size:13px;color:var(--text-secondary);margin-bottom:14px;">Tambahkan diskon untuk seluruh transaksi</div>
        <div class="disc-type-grid">
          <button type="button" class="disc-type-btn ${activeType === 'percent' ? 'active' : ''}" id="gd-type-pct">
            <span>%</span>
            <span>Persentase (%)</span>
          </button>
          <button type="button" class="disc-type-btn ${activeType === 'amount' ? 'active' : ''}" id="gd-type-rp">
            <span>💵</span>
            <span>Rupiah (Rp)</span>
          </button>
        </div>
        <div class="form-group">
          <label class="form-label" id="gd-label">${activeType === 'percent' ? 'Nilai Diskon (%)' : 'Nilai Diskon (Rp)'}</label>
          <input type="number" step="any" min="0" class="form-control" id="gd-input" value="${cur.value || ''}" placeholder="${
            activeType === 'percent' ? 'Nilai Diskon (%)' : 'Nilai Diskon (Rp)'
          }" />
        </div>
        <div class="grid-2" style="margin-top:16px;">
          <button type="button" class="btn-secondary" style="border-radius:12px;" id="gd-clear">Hapus Diskon</button>
          <button type="button" class="btn-primary" style="border-radius:12px;" id="gd-save">Simpan</button>
        </div>
      </div>
      `
    );

    const pctBtn = document.getElementById('gd-type-pct');
    const rpBtn = document.getElementById('gd-type-rp');
    const lbl = document.getElementById('gd-label');
    const inp = document.getElementById('gd-input');

    const updateTypeUi = () => {
      pctBtn.classList.toggle('active', activeType === 'percent');
      rpBtn.classList.toggle('active', activeType === 'amount');
      const txt = activeType === 'percent' ? 'Nilai Diskon (%)' : 'Nilai Diskon (Rp)';
      lbl.textContent = txt;
      inp.placeholder = txt;
    };

    pctBtn.onclick = () => {
      activeType = 'percent';
      updateTypeUi();
      inp.focus();
    };
    rpBtn.onclick = () => {
      activeType = 'amount';
      updateTypeUi();
      inp.focus();
    };
    document.getElementById('gd-clear').onclick = () => {
      state.checkoutForm.globalDiscount = { type: 'percent', value: 0 };
      closeModal();
      render();
      showToast('Diskon Global dihapus');
    };
    document.getElementById('gd-save').onclick = () => {
      const val = Math.max(0, Number(inp.value || 0));
      state.checkoutForm.globalDiscount = {
        type: activeType,
        value: activeType === 'percent' ? Math.min(100, val) : val
      };
      closeModal();
      render();
      showToast('Diskon Global diterapkan', 'success');
    };
  }

  function openCustomerPickerModal() {
    let query = '';
    const renderCustList = () => {
      const q = query.trim().toLowerCase();
      const list = state.customers.filter((c) => !q || c.name.toLowerCase().includes(q) || (c.phone || '').includes(q));
      const box = document.getElementById('cust-picker-list');
      if (!box) return;
      box.innerHTML = `
        <button class="menu-row" data-pick-cust="">
          <div class="menu-row-left">
            <div class="cust-avatar">U</div>
            <div>
              <div class="menu-row-title">Umum (Walk-in)</div>
              <div class="menu-row-sub">Tanpa data pelanggan</div>
            </div>
          </div>
          ${!state.checkoutForm.customer_id ? '<span class="badge badge-green">Dipilih</span>' : ''}
        </button>
        ${list
          .map(
            (c) => `
          <button class="menu-row" data-pick-cust="${c.id}">
            <div class="menu-row-left">
              <div class="cust-avatar">${escapeHtml((c.name || '?')[0].toUpperCase())}</div>
              <div>
                <div class="menu-row-title">${escapeHtml(c.name)}</div>
                <div class="menu-row-sub">${escapeHtml(c.phone || '-')} • ${escapeHtml(c.address || '-')}</div>
              </div>
            </div>
            ${String(state.checkoutForm.customer_id) === String(c.id) ? '<span class="badge badge-green">Dipilih</span>' : ''}
          </button>`
          )
          .join('')}
      `;
      box.querySelectorAll('[data-pick-cust]').forEach((b) => {
        b.onclick = () => {
          state.checkoutForm.customer_id = b.dataset.pickCust;
          closeModal();
          render();
        };
      });
    };

    openModal(
      'Pilih Customer',
      `
      <div>
        <div class="search-box" style="margin-bottom:12px;">
          <span style="color:var(--text-muted);">${ICONS.search}</span>
          <input type="text" id="cust-picker-search" placeholder="Cari nama customer..." />
        </div>
        <div class="menu-list-card" id="cust-picker-list" style="max-height:52vh;overflow-y:auto;"></div>
      </div>
      `
    );
    renderCustList();
    document.getElementById('cust-picker-search').oninput = (e) => {
      query = e.target.value;
      renderCustList();
    };
  }

  function openTxTimeModal() {
    openModal(
      'Waktu Transaksi',
      `
      <div class="form-group">
        <label class="form-label">Pilih Tanggal & Jam Transaksi</label>
        <input type="datetime-local" class="form-control" id="tx-time-picker" value="${escapeHtml(
          state.checkoutForm.tx_date || nowLocalInput()
        )}" />
      </div>
      <div class="grid-2">
        <button type="button" class="btn-secondary" style="border-radius:12px;" id="tx-time-now">Waktu Sekarang</button>
        <button type="button" class="btn-primary" style="border-radius:12px;" id="tx-time-save">Simpan</button>
      </div>
      `
    );
    document.getElementById('tx-time-now').onclick = () => {
      document.getElementById('tx-time-picker').value = nowLocalInput();
    };
    document.getElementById('tx-time-save').onclick = () => {
      state.checkoutForm.tx_date = document.getElementById('tx-time-picker').value || nowLocalInput();
      closeModal();
      render();
    };
  }

  function openPayConfirmModal() {
    if (state.cart.length === 0) {
      showToast('Keranjang masih kosong', 'error');
      return;
    }
    const totals = calcCartTotals();
    const cf = state.checkoutForm;
    if (cf.status === 'BELUM_LUNAS') cf.status = 'LUNAS';

    openModal(
      'Pembayaran Transaksi',
      `
      <form id="pay-confirm-form">
        <div class="grand-total-banner" style="margin-top:0;">
          <span>Grand Total</span>
          <span>${formatRpSpaced(totals.grandTotal)}</span>
        </div>
        <div class="form-group">
          <label class="form-label">Metode Pembayaran</label>
          <select class="form-control" id="pay-method-select">
            ${state.paymentMethods
              .map(
                (p) =>
                  `<option value="${p.id}" ${
                    String(cf.payment_method_id) === String(p.id) ? 'selected' : ''
                  }>${escapeHtml(p.name)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Status Pembayaran</label>
          <select class="form-control" id="pay-status-select">
            <option value="LUNAS" ${cf.status === 'LUNAS' ? 'selected' : ''}>LUNAS (Bayar Penuh)</option>
            <option value="DP" ${cf.status === 'DP' ? 'selected' : ''}>BAYAR SEBAGIAN (DP)</option>
          </select>
        </div>
        <div class="form-group" id="pay-dp-wrap" style="display:${cf.status === 'DP' ? 'block' : 'none'};">
          <label class="form-label">Nominal DP / Dibayar (Rp)</label>
          <input type="number" class="form-control" id="pay-dp-input" min="1" max="${totals.grandTotal}" value="${escapeHtml(
            cf.paid_amount || ''
          )}" placeholder="Masukkan nominal DP" />
        </div>
        <button type="submit" class="btn-primary">Selesaikan & Buat Nota</button>
      </form>
      `
    );

    const statusSel = document.getElementById('pay-status-select');
    const dpWrap = document.getElementById('pay-dp-wrap');
    statusSel.onchange = () => {
      dpWrap.style.display = statusSel.value === 'DP' ? 'block' : 'none';
    };

    document.getElementById('pay-confirm-form').onsubmit = async (e) => {
      e.preventDefault();
      cf.payment_method_id = document.getElementById('pay-method-select').value;
      cf.status = statusSel.value;
      cf.paid_amount = cf.status === 'DP' ? document.getElementById('pay-dp-input').value : '';
      await submitCheckout();
    };
  }

  async function submitCheckout(overrideStatus = null) {
    if (state.cart.length === 0) {
      showToast('Keranjang masih kosong', 'error');
      return;
    }
    const cf = state.checkoutForm;
    const finalStatus = overrideStatus || cf.status || 'LUNAS';
    const cust = state.customers.find((c) => String(c.id) === String(cf.customer_id));
    const pm = state.paymentMethods.find((p) => String(p.id) === String(cf.payment_method_id));
    const totals = calcCartTotals();

    const payload = {
      customer_id: cust ? cust.id : null,
      customer_name: cust ? cust.name : 'Umum',
      payment_method_id: pm ? pm.id : null,
      payment_method_name: pm ? pm.name : 'Tunai',
      cashier_name: state.settings.operator_name || 'Bayu',
      status: finalStatus,
      paid_amount:
        finalStatus === 'DP' ? Number(cf.paid_amount || 0) : finalStatus === 'LUNAS' ? totals.grandTotal : 0,
      extra_discount: totals.globalDiscountAmount,
      notes: cf.notes,
      tx_date: cf.tx_date ? `${cf.tx_date}:00`.slice(0, 19) : undefined,
      items: state.cart
    };

    try {
      let saved;
      if (state.editingTxId) {
        saved = await put(`/api/transactions/${state.editingTxId}`, payload);
        showToast('Transaksi berhasil diperbarui', 'success');
      } else {
        saved = await post('/api/transactions', payload);
        showToast(`Nota ${saved.tx_number} berhasil dibuat!`, 'success');
      }
      state.cart = [];
      state.editingTxId = null;
      state.checkoutForm.notes = '';
      state.checkoutForm.paid_amount = '';
      state.checkoutForm.status = 'LUNAS';
      state.checkoutForm.tx_date = nowLocalInput();
      state.checkoutForm.globalDiscount = { type: 'percent', value: 0 };
      state.selectedTx = saved;
      closeModal();
      await navigate('receipt');
      if (state.settings.auto_print) {
        printReceipt(saved, state.settings);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function openProductModal(existing = null) {
    openModal(
      existing ? 'Edit Barang' : 'Tambah Barang Baru',
      `
      <form id="product-form">
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Kode / SKU</label>
            <input type="text" class="form-control" name="sku" value="${escapeHtml(existing?.sku || '')}" placeholder="Contoh: 16700K2F390" />
          </div>
          <div class="form-group">
            <label class="form-label">Nama Produk *</label>
            <input type="text" class="form-control" name="name" value="${escapeHtml(existing?.name || '')}" required />
          </div>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <select class="form-control" name="category_id">
              <option value="">- Pilih -</option>
              ${state.categories
                .map(
                  (c) =>
                    `<option value="${c.id}" ${existing?.category_id === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
                )
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Satuan</label>
            <select class="form-control" name="unit_id">
              <option value="">- Pilih -</option>
              ${state.units
                .map(
                  (u) => `<option value="${u.id}" ${existing?.unit_id === u.id ? 'selected' : ''}>${escapeHtml(u.name)}</option>`
                )
                .join('')}
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Harga Beli (Modal)</label>
            <input type="number" class="form-control" name="buy_price" min="0" value="${existing?.buy_price ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Harga Jual</label>
            <input type="number" class="form-control" name="sell_price" min="0" value="${existing?.sell_price ?? 0}" required />
          </div>
        </div>
        <div class="grid-2" style="grid-template-columns:1fr 1fr 1fr;">
          <div class="form-group">
            <label class="form-label">Stok</label>
            <input type="number" class="form-control" name="stock" value="${existing?.stock ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Stok Min</label>
            <input type="number" class="form-control" name="min_stock" min="0" value="${existing?.min_stock ?? 0}" />
          </div>
          <div class="form-group">
            <label class="form-label">Diskon (%)</label>
            <input type="number" class="form-control" name="discount_pct" min="0" max="100" step="0.1" value="${
              existing?.discount_pct ?? 0
            }" />
          </div>
        </div>
        <button type="submit" class="btn-primary">${existing ? 'Simpan Perubahan' : 'Tambah Barang'}</button>
        ${
          existing
            ? `<div style="display:flex;gap:10px;margin-top:10px;">
                ${
                  existing.deleted_at
                    ? `<button type="button" class="btn-secondary" style="flex:1;" id="restore-prod-btn">Pulihkan Barang</button>`
                    : `<button type="button" class="btn-danger-outline" style="flex:1;" id="delete-prod-btn">${ICONS.trash} Hapus Barang</button>`
                }
              </div>`
            : ''
        }
      </form>
      `
    );

    document.getElementById('product-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = {
        sku: fd.get('sku'),
        name: fd.get('name'),
        category_id: fd.get('category_id') ? Number(fd.get('category_id')) : null,
        unit_id: fd.get('unit_id') ? Number(fd.get('unit_id')) : null,
        buy_price: Number(fd.get('buy_price') || 0),
        sell_price: Number(fd.get('sell_price') || 0),
        stock: Number(fd.get('stock') || 0),
        min_stock: Number(fd.get('min_stock') || 0),
        discount_pct: Number(fd.get('discount_pct') || 0)
      };
      try {
        if (existing) {
          await put(`/api/products/${existing.id}`, body);
          showToast('Barang diperbarui', 'success');
        } else {
          await post('/api/products', body);
          showToast('Barang ditambahkan', 'success');
        }
        closeModal();
        await refreshDataForRoute('products');
        render();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    const delBtn = document.getElementById('delete-prod-btn');
    if (delBtn) {
      delBtn.onclick = async () => {
        if (!confirm(`Hapus barang "${existing.name}"?`)) return;
        await del(`/api/products/${existing.id}`);
        closeModal();
        showToast('Barang dihapus');
        await refreshDataForRoute('products');
        render();
      };
    }

    const resBtn = document.getElementById('restore-prod-btn');
    if (resBtn) {
      resBtn.onclick = async () => {
        await post(`/api/products/${existing.id}/restore`, {});
        closeModal();
        showToast('Barang dipulihkan', 'success');
        await refreshDataForRoute('products');
        render();
      };
    }
  }

  function openCustomerModal(existing = null) {
    openModal(
      existing ? 'Edit Pelanggan' : 'Tambah Pelanggan',
      `
      <form id="customer-form">
        <div class="form-group">
          <label class="form-label">Nama Pelanggan *</label>
          <input type="text" class="form-control" name="name" value="${escapeHtml(existing?.name || '')}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Nomor Telepon / WA</label>
          <input type="text" class="form-control" name="phone" value="${escapeHtml(existing?.phone || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">Alamat</label>
          <textarea class="form-control" name="address" rows="3">${escapeHtml(existing?.address || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Catatan</label>
          <input type="text" class="form-control" name="notes" value="${escapeHtml(existing?.notes || '')}" />
        </div>
        <button type="submit" class="btn-primary">${existing ? 'Simpan Perubahan' : 'Tambah Pelanggan'}</button>
        ${
          existing
            ? `<div style="margin-top:10px;">
                ${
                  existing.deleted_at
                    ? `<button type="button" class="btn-secondary" style="width:100%;" id="restore-cust-btn">Pulihkan Pelanggan</button>`
                    : `<button type="button" class="btn-danger-outline" style="width:100%;" id="delete-cust-btn">${ICONS.trash} Hapus Pelanggan</button>`
                }
              </div>`
            : ''
        }
      </form>
      `
    );

    document.getElementById('customer-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = {
        name: fd.get('name'),
        phone: fd.get('phone'),
        address: fd.get('address'),
        notes: fd.get('notes')
      };
      try {
        if (existing) {
          await put(`/api/customers/${existing.id}`, body);
          showToast('Data pelanggan diperbarui', 'success');
        } else {
          await post('/api/customers', body);
          showToast('Pelanggan ditambahkan', 'success');
        }
        closeModal();
        await refreshDataForRoute('customers');
        render();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    const delBtn = document.getElementById('delete-cust-btn');
    if (delBtn) {
      delBtn.onclick = async () => {
        if (!confirm(`Hapus pelanggan "${existing.name}"?`)) return;
        await del(`/api/customers/${existing.id}`);
        closeModal();
        showToast('Pelanggan dihapus');
        await refreshDataForRoute('customers');
        render();
      };
    }

    const resBtn = document.getElementById('restore-cust-btn');
    if (resBtn) {
      resBtn.onclick = async () => {
        await post(`/api/customers/${existing.id}/restore`, {});
        closeModal();
        showToast('Pelanggan dipulihkan', 'success');
        await refreshDataForRoute('customers');
        render();
      };
    }
  }

  async function openCustomerDetailModal(id) {
    const cust = await get(`/api/customers/${id}`);
    openModal(
      cust.name,
      `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div class="card" style="background:var(--bg-subtle);">
          <div>📞 ${escapeHtml(cust.phone || '-')}</div>
          <div style="margin-top:4px;">📍 ${escapeHtml(cust.address || '-')}</div>
          ${cust.notes ? `<div style="margin-top:4px;font-style:italic;">📝 ${escapeHtml(cust.notes)}</div>` : ''}
        </div>
        <button class="btn-secondary" id="btn-edit-cust-detail">${ICONS.edit} Edit / Hapus Pelanggan</button>
        <div style="font-weight:800;font-size:14px;">Riwayat Transaksi (${(cust.transactions || []).length})</div>
        ${
          (cust.transactions || []).length === 0
            ? `<div style="color:var(--text-secondary);font-size:13px;">Belum ada transaksi</div>`
            : `<div class="stack-list">
                ${cust.transactions
                  .map(
                    (t) => `
                  <div class="item-card" style="cursor:pointer;" data-jump-tx="${t.id}">
                    <div>
                      <div style="font-weight:700;">${escapeHtml(t.tx_number)}</div>
                      <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(formatDateTime(t.tx_date))}</div>
                    </div>
                    <div style="text-align:right;">
                      <div style="font-weight:800;">${formatRp(t.grand_total)}</div>
                      ${renderStatusBadge(t.status)}
                    </div>
                  </div>`
                  )
                  .join('')}
              </div>`
        }
      </div>
      `
    );

    document.getElementById('btn-edit-cust-detail').onclick = () => openCustomerModal(cust);
    document.querySelectorAll('[data-jump-tx]').forEach((el) => {
      el.onclick = async () => {
        closeModal();
        state.selectedTx = await get(`/api/transactions/${el.dataset.jumpTx}`);
        await navigate('tx_detail');
      };
    });
  }

  function openExpenseModal(existing = null) {
    openModal(
      existing ? 'Edit Pengeluaran' : 'Catat Pengeluaran',
      `
      <form id="expense-form">
        <div class="form-group">
          <label class="form-label">Keterangan Pengeluaran *</label>
          <input type="text" class="form-control" name="title" value="${escapeHtml(existing?.title || '')}" placeholder="Contoh: Beli Kertas Struk / Listrik" required />
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Nominal (Rp) *</label>
            <input type="number" class="form-control" name="amount" min="0" value="${existing?.amount ?? ''}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Kategori</label>
            <select class="form-control" name="category_id">
              ${state.expenseCategories
                .map(
                  (c) =>
                    `<option value="${c.id}" ${
                      existing?.category_name === c.name ? 'selected' : ''
                    }>${escapeHtml(c.name)}</option>`
                )
                .join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Tanggal & Jam</label>
          <input type="datetime-local" class="form-control" name="expense_date" value="${escapeHtml(
            existing ? existing.expense_date.slice(0, 16) : nowLocalInput()
          )}" />
        </div>
        <div class="form-group">
          <label class="form-label">Catatan (Opsional)</label>
          <input type="text" class="form-control" name="notes" value="${escapeHtml(existing?.notes || '')}" />
        </div>
        <button type="submit" class="btn-primary">${existing ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}</button>
        ${
          existing
            ? `<button type="button" class="btn-danger-outline" style="width:100%;margin-top:10px;" id="del-exp-btn">${ICONS.trash} Hapus Pengeluaran</button>`
            : ''
        }
      </form>
      `
    );

    document.getElementById('expense-form').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const catId = Number(fd.get('category_id'));
      const catObj = state.expenseCategories.find((c) => c.id === catId);
      const body = {
        title: fd.get('title'),
        amount: Number(fd.get('amount') || 0),
        category_id: catId || null,
        category_name: catObj ? catObj.name : 'Operasional Toko',
        expense_date: fd.get('expense_date') ? `${fd.get('expense_date')}:00`.slice(0, 19) : undefined,
        notes: fd.get('notes')
      };
      try {
        if (existing) {
          await put(`/api/expenses/${existing.id}`, body);
          showToast('Pengeluaran diperbarui', 'success');
        } else {
          await post('/api/expenses', body);
          showToast('Pengeluaran dicatat', 'success');
        }
        closeModal();
        await refreshDataForRoute('expenses');
        render();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    const delBtn = document.getElementById('del-exp-btn');
    if (delBtn) {
      delBtn.onclick = async () => {
        if (!confirm('Hapus catatan pengeluaran ini?')) return;
        await del(`/api/expenses/${existing.id}`);
        closeModal();
        showToast('Pengeluaran dihapus');
        await refreshDataForRoute('expenses');
        render();
      };
    }
  }

  function bindCartEvents(isModal) {
    document.querySelectorAll('[data-cart-remove]').forEach((b) => {
      b.onclick = () => {
        state.cart.splice(Number(b.dataset.cartRemove), 1);
        if (isModal) openCartModal();
        render();
      };
    });
    document.querySelectorAll('[data-cart-dec]').forEach((b) => {
      b.onclick = () => {
        const it = state.cart[Number(b.dataset.cartDec)];
        if (it.qty > 1) it.qty -= 1;
        else state.cart.splice(Number(b.dataset.cartDec), 1);
        if (isModal) openCartModal();
        render();
      };
    });
    document.querySelectorAll('[data-cart-inc]').forEach((b) => {
      b.onclick = () => {
        const it = state.cart[Number(b.dataset.cartInc)];
        it.qty += 1;
        if (isModal) openCartModal();
        render();
      };
    });
    document.querySelectorAll('[data-cart-qty]').forEach((inp) => {
      inp.onchange = () => {
        const it = state.cart[Number(inp.dataset.cartQty)];
        it.qty = Math.max(1, Number(inp.value || 1));
        if (isModal) openCartModal();
        render();
      };
    });
    document.querySelectorAll('[data-checkout-field]').forEach((el) => {
      el.onchange = (e) => {
        const field = el.dataset.checkoutField;
        state.checkoutForm[field] = e.target.value;
        if (field === 'status') {
          if (isModal) openCartModal();
          else render();
        }
      };
    });
    document.querySelectorAll('[data-action="submit-checkout"]').forEach((b) => {
      b.onclick = () => submitCheckout();
    });
    document.querySelectorAll('[data-action="open-global-discount"]').forEach((b) => {
      b.onclick = openGlobalDiscountModal;
    });
    document.querySelectorAll('[data-action="summary-pay-later"]').forEach((b) => {
      b.onclick = () => submitCheckout('BELUM_LUNAS');
    });
    document.querySelectorAll('[data-action="cancel-edit-tx"]').forEach((b) => {
      b.onclick = () => {
        state.editingTxId = null;
        state.cart = [];
        closeModal();
        render();
      };
    });
  }

  function bindViewEvents() {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.onclick = () => navigate(el.dataset.nav);
    });

    document.querySelectorAll('[data-action="back"]').forEach((el) => {
      el.onclick = goBack;
    });

    document.querySelectorAll('[data-action="toggle-theme"]').forEach((el) => {
      el.onclick = toggleTheme;
    });

    document.querySelectorAll('[data-action="open-lan"]').forEach((el) => {
      el.onclick = openLanModal;
    });

    document.querySelectorAll('[data-action="install-pwa"]').forEach((el) => {
      el.onclick = async () => {
        if (!state.installPrompt) return;
        state.installPrompt.prompt();
        await state.installPrompt.userChoice;
        state.installPrompt = null;
        renderSidebar();
      };
    });

    document.querySelectorAll('[data-action="open-help"]').forEach((el) => {
      el.onclick = openHelpModal;
    });

    document.querySelectorAll('[data-action="refresh-home"]').forEach((el) => {
      el.onclick = async () => {
        await refreshDataForRoute('home');
        render();
        showToast('Data diperbarui');
      };
    });

    // POS events
    const posSearch = document.getElementById('pos-search-input');
    if (posSearch) {
      posSearch.oninput = (e) => {
        state.posSearch = e.target.value;
        render();
        const inp = document.getElementById('pos-search-input');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      };
      posSearch.onkeydown = (e) => {
        if (e.key === 'Enter' && state.posSearch.trim()) {
          const exact = state.products.find(
            (p) => (p.sku || '').toLowerCase() === state.posSearch.trim().toLowerCase()
          );
          if (exact) {
            addToCart(exact);
            state.posSearch = '';
            render();
            showToast(`${exact.name} ditambahkan`);
          }
        }
      };
    }

    document.querySelectorAll('[data-pos-cat]').forEach((b) => {
      b.onclick = () => {
        state.posCategory = b.dataset.posCat;
        render();
      };
    });

    document.querySelectorAll('[data-add-cart]').forEach((b) => {
      b.onclick = () => {
        const prod = state.products.find((p) => String(p.id) === String(b.dataset.addCart));
        if (prod) addToCart(prod);
      };
    });

    document.querySelectorAll('[data-pos-dec]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.posDec);
        const item = state.cart[idx];
        if (!item) return;
        if (item.qty > 1) {
          item.qty -= 1;
        } else {
          state.cart.splice(idx, 1);
        }
        render();
      };
    });

    document.querySelectorAll('[data-pos-inc]').forEach((b) => {
      b.onclick = () => {
        const idx = Number(b.dataset.posInc);
        const item = state.cart[idx];
        if (!item) return;
        const prod = state.products.find((p) => String(p.id) === String(item.product_id));
        if (prod && !state.settings.allow_zero_stock && item.qty >= prod.stock) {
          showToast(`Stok ${prod.name} hanya tersisa ${prod.stock}`, 'error');
          return;
        }
        item.qty += 1;
        render();
      };
    });

    document.querySelectorAll('[data-edit-cart-pos]').forEach((b) => {
      b.onclick = () => openEditCartItemModal(Number(b.dataset.editCartPos));
    });

    document.querySelectorAll('[data-action="confirm-clear-cart"]').forEach((b) => {
      b.onclick = openClearCartModal;
    });

    document.querySelectorAll('[data-action="open-custom-item"]').forEach((b) => {
      b.onclick = openCustomItemModal;
    });

    document.querySelectorAll('[data-action="open-cart-modal"]').forEach((b) => {
      b.onclick = openCartModal;
    });

    // Ringkasan Checkout Summary events
    document.querySelectorAll('[data-action="goto-pos-add"]').forEach((b) => {
      b.onclick = () => navigate('pos');
    });
    document.querySelectorAll('[data-edit-cart-item]').forEach((el) => {
      el.onclick = () => openEditCartItemModal(Number(el.dataset.editCartItem));
    });
    document.querySelectorAll('[data-action="open-global-discount"]').forEach((b) => {
      b.onclick = openGlobalDiscountModal;
    });
    document.querySelectorAll('[data-action="open-customer-picker"]').forEach((b) => {
      b.onclick = openCustomerPickerModal;
    });
    document.querySelectorAll('[data-action="open-tx-time-modal"]').forEach((b) => {
      b.onclick = openTxTimeModal;
    });
    const sumNotes = document.getElementById('summary-notes-input');
    if (sumNotes) {
      sumNotes.oninput = (e) => {
        state.checkoutForm.notes = e.target.value;
      };
    }
    document.querySelectorAll('[data-action="summary-pay-later"]').forEach((b) => {
      b.onclick = () => submitCheckout('BELUM_LUNAS');
    });
    document.querySelectorAll('[data-action="summary-pay-now"]').forEach((b) => {
      b.onclick = openPayConfirmModal;
    });

    document.querySelectorAll('[data-action="pos-scan"]').forEach((b) => {
      b.onclick = () => {
        const code = prompt('Masukkan / Scan Kode SKU / Barcode produk:');
        if (!code) return;
        const found = state.products.find((p) => (p.sku || '').toLowerCase() === code.trim().toLowerCase());
        if (found) {
          addToCart(found);
          showToast(`${found.name} ditambahkan ke keranjang`, 'success');
        } else {
          state.posSearch = code.trim();
          render();
        }
      };
    });

    if (state.route === 'pos') bindCartEvents(false);

    // Transactions menu
    const txMenuActions = [
      () => navigate('transactions_list', { txStatus: 'LUNAS' }),
      () => navigate('transactions_list', { txStatus: 'BELUM_LUNAS' }),
      () => navigate('transactions_list', { txStatus: 'DP' }),
      () => navigate('expenses'),
      () => navigate('recap')
    ];
    document.querySelectorAll('[data-tx-menu]').forEach((b) => {
      b.onclick = txMenuActions[Number(b.dataset.txMenu)];
    });

    // Transactions list
    document.querySelectorAll('[data-action="toggle-tx-search"]').forEach((b) => {
      b.onclick = () => {
        state.txShowSearch = !state.txShowSearch;
        render();
      };
    });
    const txSearchInp = document.getElementById('tx-search-input');
    if (txSearchInp) {
      txSearchInp.oninput = async (e) => {
        state.txSearch = e.target.value;
        await refreshDataForRoute('transactions_list');
        render();
        const inp = document.getElementById('tx-search-input');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      };
    }

    document.querySelectorAll('[data-action="open-tx-period"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Pilih Rentang Tanggal',
          `<div class="grid-2">
            <div class="form-group"><label class="form-label">Dari</label><input type="date" class="form-control" id="tx-p-start" value="${
              state.txStart || monthStartIso()
            }" /></div>
            <div class="form-group"><label class="form-label">Sampai</label><input type="date" class="form-control" id="tx-p-end" value="${
              state.txEnd || todayIso()
            }" /></div>
          </div>
          <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
            <button class="chip" id="tx-preset-today">Hari Ini</button>
            <button class="chip" id="tx-preset-7d">7 Hari</button>
            <button class="chip" id="tx-preset-month">Bulan Ini</button>
            <button class="chip" id="tx-preset-all">Semua</button>
          </div>
          <button class="btn-primary" id="tx-p-apply">Terapkan Filter</button>`
        );
        document.getElementById('tx-preset-today').onclick = () => {
          document.getElementById('tx-p-start').value = todayIso();
          document.getElementById('tx-p-end').value = todayIso();
        };
        document.getElementById('tx-preset-7d').onclick = () => {
          document.getElementById('tx-p-start').value = daysAgoIso(6);
          document.getElementById('tx-p-end').value = todayIso();
        };
        document.getElementById('tx-preset-month').onclick = () => {
          document.getElementById('tx-p-start').value = monthStartIso();
          document.getElementById('tx-p-end').value = todayIso();
        };
        document.getElementById('tx-preset-all').onclick = async () => {
          state.txStart = '';
          state.txEnd = '';
          closeModal();
          await refreshDataForRoute('transactions_list');
          render();
        };
        document.getElementById('tx-p-apply').onclick = async () => {
          state.txStart = document.getElementById('tx-p-start').value;
          state.txEnd = document.getElementById('tx-p-end').value;
          closeModal();
          await refreshDataForRoute('transactions_list');
          render();
        };
      };
    });

    document.querySelectorAll('[data-action="clear-tx-period"]').forEach((b) => {
      b.onclick = async () => {
        state.txStart = '';
        state.txEnd = '';
        state.txSearch = '';
        await refreshDataForRoute('transactions_list');
        render();
        showToast('Menampilkan semua transaksi');
      };
    });

    document.querySelectorAll('[data-action="refresh-tx-list"]').forEach((b) => {
      b.onclick = async () => {
        await refreshDataForRoute('transactions_list');
        render();
        showToast('Daftar diperbarui');
      };
    });

    document.querySelectorAll('[data-open-tx]').forEach((card) => {
      card.onclick = async (e) => {
        if (e.target.closest('[data-quick-edit-tx]')) return;
        state.selectedTx = await get(`/api/transactions/${card.dataset.openTx}`);
        await navigate('tx_detail');
      };
    });

    document.querySelectorAll('[data-quick-edit-tx]').forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const tx = await get(`/api/transactions/${btn.dataset.quickEditTx}`);
        startEditTransaction(tx);
      };
    });

    // Tx detail actions
    document.querySelectorAll('[data-action="delete-tx"]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(`Hapus transaksi ${state.selectedTx.tx_number}? Stok barang akan dikembalikan.`)) return;
        await del(`/api/transactions/${state.selectedTx.id}`);
        showToast('Transaksi dihapus');
        goBack();
      };
    });

    document.querySelectorAll('[data-action="edit-tx"]').forEach((b) => {
      b.onclick = () => startEditTransaction(state.selectedTx);
    });

    document.querySelectorAll('[data-action="open-pay-tx"]').forEach((b) => {
      b.onclick = () => {
        const tx = state.selectedTx;
        const sisa = Math.max(0, tx.grand_total - tx.paid_amount);
        openModal(
          `Pembayaran ${tx.tx_number}`,
          `<form id="pay-tx-form">
            <div style="margin-bottom:12px;">Sisa tagihan: <strong style="color:var(--red);">${formatRp(sisa)}</strong></div>
            <div class="form-group">
              <label class="form-label">Nominal Pembayaran (Rp)</label>
              <input type="number" class="form-control" name="amount" value="${sisa}" min="1" max="${sisa}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Metode Pembayaran</label>
              <select class="form-control" name="payment_method_name">
                ${state.paymentMethods
                  .map((p) => `<option value="${escapeHtml(p.name)}" ${p.name === tx.payment_method_name ? 'selected' : ''}>${escapeHtml(p.name)}</option>`)
                  .join('')}
              </select>
            </div>
            <button type="submit" class="btn-primary">Simpan Pembayaran</button>
          </form>`
        );
        document.getElementById('pay-tx-form').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.selectedTx = await post(`/api/transactions/${tx.id}/pay`, {
            amount: Number(fd.get('amount')),
            payment_method_name: fd.get('payment_method_name')
          });
          closeModal();
          showToast('Pembayaran berhasil dicatat', 'success');
          render();
        };
      };
    });

    // Receipt actions
    document.querySelectorAll('[data-action="print-receipt"]').forEach((b) => {
      b.onclick = () => printReceipt(state.selectedTx, state.settings);
    });
    document.querySelectorAll('[data-action="download-receipt-png"]').forEach((b) => {
      b.onclick = () => downloadReceiptPng(state.selectedTx, state.settings);
    });
    document.querySelectorAll('[data-action="share-wa"]').forEach((b) => {
      b.onclick = () => shareWhatsApp(state.selectedTx, state.settings);
    });
    document.querySelectorAll('[data-action="bt-print"]').forEach((b) => {
      b.onclick = () => printViaBluetooth(state.selectedTx, state.settings);
    });
    document.querySelectorAll('[data-action="rawbt-print"]').forEach((b) => {
      b.onclick = () => printViaRawBT(state.selectedTx, state.settings);
    });
    document.querySelectorAll('[data-action="serial-print"]').forEach((b) => {
      b.onclick = () => printViaSerial(state.selectedTx, state.settings);
    });
    document.querySelectorAll('[data-action="open-receipt-actions"]').forEach((b) => {
      b.onclick = () => {
        const hasSerial = getSerialStatus().supported;
        openModal(
          'Aksi Cepat Nota',
          `<div class="stack-list">
            <button class="btn-primary" id="qa-print">${ICONS.printer} Print Struk (${escapeHtml(state.settings.paper_size || '80mm')})</button>
            <button class="btn-secondary" id="qa-png">${ICONS.download} Simpan Sebagai Gambar PNG</button>
            <button class="btn-secondary" id="qa-wa">Kirim Ringkasan via WhatsApp</button>
            <button class="btn-secondary" id="qa-rawbt">${ICONS.printer} Print RawBT (Android V-TEC / Classic)</button>
            ${hasSerial ? `<button class="btn-secondary" id="qa-serial">${ICONS.printer} Print Port COM / USB (Laptop V-TEC)</button>` : ''}
            <button class="btn-secondary" id="qa-bt">${ICONS.bluetooth} Print Thermal Bluetooth (BLE)</button>
          </div>`
        );
        document.getElementById('qa-print').onclick = () => { closeModal(); printReceipt(state.selectedTx, state.settings); };
        document.getElementById('qa-png').onclick = () => { closeModal(); downloadReceiptPng(state.selectedTx, state.settings); };
        document.getElementById('qa-wa').onclick = () => { closeModal(); shareWhatsApp(state.selectedTx, state.settings); };
        document.getElementById('qa-rawbt').onclick = () => { closeModal(); printViaRawBT(state.selectedTx, state.settings); };
        if (hasSerial) {
          document.getElementById('qa-serial').onclick = () => { closeModal(); printViaSerial(state.selectedTx, state.settings); };
        }
        document.getElementById('qa-bt').onclick = () => { closeModal(); printViaBluetooth(state.selectedTx, state.settings); };
      };
    });

    // Recap
    document.querySelectorAll('[data-recap-preset]').forEach((b) => {
      b.onclick = async () => {
        const p = b.dataset.recapPreset;
        if (p === 'TODAY') { state.recapStart = todayIso(); state.recapEnd = todayIso(); }
        else if (p === '7D') { state.recapStart = daysAgoIso(6); state.recapEnd = todayIso(); }
        else if (p === 'MONTH') { state.recapStart = monthStartIso(); state.recapEnd = todayIso(); }
        await refreshDataForRoute('recap');
        render();
      };
    });
    document.querySelectorAll('[data-action="apply-recap"]').forEach((b) => {
      b.onclick = async () => {
        state.recapStart = document.getElementById('recap-start').value;
        state.recapEnd = document.getElementById('recap-end').value;
        await refreshDataForRoute('recap');
        render();
      };
    });
    document.querySelectorAll('[data-action="export-recap-csv"]').forEach((b) => {
      b.onclick = () => {
        const r = state.recap;
        if (!r) return;
        const csv = toCsv(
          ['Metode Pembayaran', 'Jumlah Transaksi', 'Total Omzet', 'Terbayar'],
          r.byPayment.map((p) => [p.method, p.count, p.total, p.paid])
        );
        downloadFile(`Rekapan-${state.recapStart}-sd-${state.recapEnd}.csv`, csv, 'text/csv;charset=utf-8');
        showToast('Rekapan CSV diunduh', 'success');
      };
    });

    // Products
    const prodSearch = document.getElementById('prod-search-input');
    if (prodSearch) {
      prodSearch.oninput = (e) => {
        state.prodSearch = e.target.value;
        render();
        const inp = document.getElementById('prod-search-input');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      };
    }
    document.querySelectorAll('[data-action="add-product"]').forEach((b) => {
      b.onclick = () => openProductModal(null);
    });
    document.querySelectorAll('[data-edit-product]').forEach((el) => {
      el.onclick = () => {
        const p = state.products.find((x) => String(x.id) === String(el.dataset.editProduct));
        if (p) openProductModal(p);
      };
    });
    document.querySelectorAll('[data-action="open-prod-filter"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Filter Barang',
          `<div class="stack-list">
            ${[
              ['ALL', 'Semua Barang'],
              ['LOW', 'Stok Menipis (<= Min)'],
              ['ZERO', 'Stok Habis (0)'],
              ['DELETED', 'Barang Terhapus']
            ]
              .map(
                ([k, lbl]) =>
                  `<button class="btn-secondary" style="${state.prodFilter === k ? 'border-color:var(--brand);color:var(--brand);' : ''}" data-set-pfilter="${k}">${lbl}</button>`
              )
              .join('')}
          </div>`
        );
        document.querySelectorAll('[data-set-pfilter]').forEach((btn) => {
          btn.onclick = () => {
            state.prodFilter = btn.dataset.setPfilter;
            closeModal();
            render();
          };
        });
      };
    });
    document.querySelectorAll('[data-action="prod-scan"]').forEach((b) => {
      b.onclick = () => {
        const code = prompt('Masukkan / Scan SKU produk:');
        if (code !== null) {
          state.prodSearch = code.trim();
          render();
        }
      };
    });
    document.querySelectorAll('[data-action="open-products-menu"]').forEach((b) => {
      b.onclick = () => openExportImportModal();
    });

    // Customers
    const custSearch = document.getElementById('cust-search-input');
    if (custSearch) {
      custSearch.oninput = (e) => {
        state.custSearch = e.target.value;
        render();
        const inp = document.getElementById('cust-search-input');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      };
    }
    document.querySelectorAll('[data-action="add-customer"]').forEach((b) => {
      b.onclick = () => openCustomerModal(null);
    });
    document.querySelectorAll('[data-open-customer]').forEach((b) => {
      b.onclick = () => openCustomerDetailModal(b.dataset.openCustomer);
    });
    document.querySelectorAll('[data-action="open-cust-menu"]').forEach((b) => {
      b.onclick = () => openExportImportModal();
    });

    // Expenses
    document.querySelectorAll('[data-action="toggle-exp-search"]').forEach((b) => {
      b.onclick = () => { state.expShowSearch = !state.expShowSearch; render(); };
    });
    const expSearch = document.getElementById('exp-search-input');
    if (expSearch) {
      expSearch.oninput = async (e) => {
        state.expSearch = e.target.value;
        await refreshDataForRoute('expenses');
        render();
        const inp = document.getElementById('exp-search-input');
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      };
    }
    document.querySelectorAll('[data-exp-period]').forEach((b) => {
      b.onclick = async () => {
        const p = b.dataset.expPeriod;
        state.expPeriod = p;
        if (p === 'TODAY') { state.expStart = todayIso(); state.expEnd = todayIso(); }
        else if (p === '7D') { state.expStart = daysAgoIso(6); state.expEnd = todayIso(); }
        else if (p === 'MONTH') { state.expStart = monthStartIso(); state.expEnd = todayIso(); }
        else if (p === 'CUSTOM') {
          openModal(
            'Periode Pengeluaran',
            `<div class="grid-2">
              <div class="form-group"><label class="form-label">Dari</label><input type="date" class="form-control" id="exp-c-start" value="${state.expStart}" /></div>
              <div class="form-group"><label class="form-label">Sampai</label><input type="date" class="form-control" id="exp-c-end" value="${state.expEnd}" /></div>
            </div>
            <button class="btn-primary" id="exp-c-apply">Terapkan</button>`
          );
          document.getElementById('exp-c-apply').onclick = async () => {
            state.expStart = document.getElementById('exp-c-start').value;
            state.expEnd = document.getElementById('exp-c-end').value;
            closeModal();
            await refreshDataForRoute('expenses');
            render();
          };
          return;
        }
        await refreshDataForRoute('expenses');
        render();
      };
    });
    document.querySelectorAll('[data-exp-cat]').forEach((b) => {
      b.onclick = async () => {
        state.expCategory = b.dataset.expCat;
        await refreshDataForRoute('expenses');
        render();
      };
    });
    document.querySelectorAll('[data-action="add-expense"]').forEach((b) => {
      b.onclick = () => openExpenseModal(null);
    });
    document.querySelectorAll('[data-edit-expense]').forEach((el) => {
      el.onclick = () => {
        const ex = state.expenses.find((x) => String(x.id) === String(el.dataset.editExpense));
        if (ex) openExpenseModal(ex);
      };
    });
    document.querySelectorAll('[data-action="export-expenses-csv"]').forEach((b) => {
      b.onclick = () => {
        const csv = toCsv(
          ['Tanggal', 'Keterangan', 'Kategori', 'Nominal', 'Catatan'],
          state.expenses.map((e) => [e.expense_date, e.title, e.category_name, e.amount, e.notes])
        );
        downloadFile(`Pengeluaran-${state.expStart}-sd-${state.expEnd}.csv`, csv, 'text/csv;charset=utf-8');
        showToast('CSV pengeluaran diunduh', 'success');
      };
    });

    // Store info form
    const storeForm = document.getElementById('store-info-form');
    if (storeForm) {
      storeForm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(storeForm);
        const updated = await put('/api/settings', {
          name: fd.get('name'),
          address: fd.get('address'),
          phone: fd.get('phone'),
          website: fd.get('website'),
          operator_name: fd.get('operator_name'),
          footer1: fd.get('footer1'),
          footer2: fd.get('footer2')
        });
        state.settings = updated;
        showToast('Informasi toko disimpan', 'success');
        goBack();
      };
    }

    // Master lookup CRUD
    document.querySelectorAll('[data-add-lookup]').forEach((b) => {
      b.onclick = async () => {
        const key = b.dataset.addLookup;
        const val = prompt('Masukkan nama baru:');
        if (!val || !val.trim()) return;
        try {
          await post(`/api/${key}`, { name: val.trim() });
          await reloadLookup(key);
          render();
          showToast('Berhasil ditambahkan', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });

    document.querySelectorAll('[data-edit-lookup]').forEach((b) => {
      b.onclick = async () => {
        const [key, id, oldName] = b.dataset.editLookup.split(':');
        const val = prompt('Ubah nama:', oldName);
        if (!val || !val.trim()) return;
        try {
          await put(`/api/${key}/${id}`, { name: val.trim() });
          await reloadLookup(key);
          render();
          showToast('Berhasil diubah', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });

    document.querySelectorAll('[data-del-lookup]').forEach((b) => {
      b.onclick = async () => {
        const [key, id] = b.dataset.delLookup.split(':');
        if (!confirm('Hapus item ini?')) return;
        await del(`/api/${key}/${id}`);
        await reloadLookup(key);
        render();
        showToast('Berhasil dihapus');
      };
    });

    // Printer settings
    const paperSel = document.getElementById('printer-paper-size');
    if (paperSel) {
      paperSel.onchange = async (e) => {
        state.settings = await put('/api/settings', { paper_size: e.target.value });
        showToast(`Ukuran kertas: ${e.target.value}`, 'success');
      };
    }
    document.querySelectorAll('[data-action="test-print-page"]').forEach((b) => {
      b.onclick = () => {
        const sample = {
          tx_number: 'TEST/000001',
          status: 'LUNAS',
          tx_date: new Date().toISOString(),
          paid_date: new Date().toISOString(),
          payment_method_name: 'Tunai',
          customer_name: 'Test Pelanggan',
          cashier_name: state.settings.operator_name || 'Bayu',
          subtotal: 120000,
          discount_total: 0,
          grand_total: 120000,
          paid_amount: 120000,
          items: [{ product_name: 'Test Print Nota', unit_name: 'Pcs', qty: 1, sell_price: 120000, subtotal: 120000 }]
        };
        printReceipt(sample, state.settings);
      };
    });
    document.querySelectorAll('[data-action="native-bt-perm"]').forEach((b) => {
      b.onclick = () => window.AndroidPrinter && window.AndroidPrinter.requestPermissions();
    });
    document.querySelectorAll('[data-action="native-bt-settings"]').forEach((b) => {
      b.onclick = () => window.AndroidPrinter && window.AndroidPrinter.openBluetoothSettings();
    });
    document.querySelectorAll('[data-action="native-bt-scan"]').forEach((b) => {
      b.onclick = () => {
        if (!window.AndroidPrinter) return;
        window.AndroidPrinter.startScan();
        showToast('Memindai perangkat Bluetooth...');
        render();
      };
    });
    document.querySelectorAll('[data-native-bt-connect]').forEach((b) => {
      b.onclick = () => {
        showToast('Menghubungkan ke printer...');
        const res = connectNativeAndroidPrinter(b.dataset.nativeBtConnect);
        if (res.ok) {
          showToast(`Terhubung ke ${res.name}`, 'success');
        } else {
          showToast(res.error || 'Gagal terhubung', 'error');
        }
        render();
      };
    });
    document.querySelectorAll('[data-native-bt-disconnect]').forEach((b) => {
      b.onclick = () => {
        if (window.AndroidPrinter) window.AndroidPrinter.disconnect();
        showToast('Koneksi printer diputus');
        render();
      };
    });

    document.querySelectorAll('[data-action="connect-bt-printer"]').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await connectBluetoothPrinter();
          showToast(`Terhubung ke ${res.name}`, 'success');
          render();
        } catch (err) {
          if (err.name !== 'NotFoundError') showToast(err.message, 'error');
        }
      };
    });
    document.querySelectorAll('[data-action="disconnect-bt-printer"]').forEach((b) => {
      b.onclick = () => {
        disconnectBluetoothPrinter();
        showToast('Koneksi printer diputus');
        render();
      };
    });
    const sampleBtTx = {
      tx_number: 'TEST/BT01',
      status: 'LUNAS',
      tx_date: new Date().toISOString(),
      payment_method_name: 'Tunai',
      customer_name: 'Test Pelanggan',
      cashier_name: state.settings.operator_name || 'Bayu',
      subtotal: 120000,
      grand_total: 120000,
      paid_amount: 120000,
      items: [{ product_name: 'Test Print Thermal', unit_name: 'Pcs', qty: 1, sell_price: 120000, subtotal: 120000 }]
    };
    document.querySelectorAll('[data-action="scan-bt-printer"]').forEach((b) => {
      b.onclick = async () => {
        await printViaBluetooth(sampleBtTx, state.settings);
        render();
      };
    });
    document.querySelectorAll('[data-action="test-rawbt-printer"]').forEach((b) => {
      b.onclick = () => printViaRawBT(sampleBtTx, state.settings);
    });
    document.querySelectorAll('[data-action="connect-serial-printer"]').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await connectSerialPrinter();
          showToast(`Terhubung ke ${res.name}`, 'success');
          render();
        } catch (err) {
          if (err.name !== 'NotFoundError') showToast(err.message, 'error');
        }
      };
    });
    document.querySelectorAll('[data-action="disconnect-serial-printer"]').forEach((b) => {
      b.onclick = async () => {
        await disconnectSerialPrinter();
        showToast('Port COM/USB diputus');
        render();
      };
    });
    document.querySelectorAll('[data-action="test-serial-printer"]').forEach((b) => {
      b.onclick = async () => {
        await printViaSerial(sampleBtTx, state.settings);
        render();
      };
    });

    // Extra settings
    document.querySelectorAll('[data-setting-toggle]').forEach((inp) => {
      inp.onchange = async (e) => {
        const key = inp.dataset.settingToggle;
        state.settings = await put('/api/settings', { [key]: e.target.checked });
        showToast('Pengaturan disimpan', 'success');
      };
    });

    document.querySelectorAll('[data-action="open-theme-modal"]').forEach((b) => {
      b.onclick = () => {
        const cur = localStorage.getItem('nota_theme') || state.settings.theme || 'light';
        openModal(
          'Pilih Tema Tampilan',
          `<div class="stack-list">
            <button class="btn-secondary" data-set-theme="light" style="${cur === 'light' ? 'border-color:var(--brand);color:var(--brand);' : ''}">☀️ Light Mode (Terang - Sesuai Gambar)</button>
            <button class="btn-secondary" data-set-theme="dark" style="${cur === 'dark' ? 'border-color:var(--brand);color:var(--brand);' : ''}">🌙 Dark Mode (Gelap - Nyaman di Mata)</button>
            <button class="btn-secondary" data-set-theme="auto" style="${cur === 'auto' ? 'border-color:var(--brand);color:var(--brand);' : ''}">⚙️ Ikuti Pengaturan HP / Laptop</button>
          </div>`
        );
        document.querySelectorAll('[data-set-theme]').forEach((btn) => {
          btn.onclick = async () => {
            const t = btn.dataset.setTheme;
            applyTheme(t);
            state.settings = await put('/api/settings', { theme: t });
            closeModal();
            render();
            showToast('Tema berhasil diubah', 'success');
          };
        });
      };
    });

    document.querySelectorAll('[data-action="open-lang-modal"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Pilih Bahasa',
          `<div class="stack-list">
            <button class="btn-secondary" data-set-lang="id">🇮🇩 Bahasa Indonesia</button>
            <button class="btn-secondary" data-set-lang="en">🇺🇸 English</button>
          </div>`
        );
        document.querySelectorAll('[data-set-lang]').forEach((btn) => {
          btn.onclick = async () => {
            state.settings = await put('/api/settings', { language: btn.dataset.setLang });
            closeModal();
            render();
          };
        });
      };
    });

    document.querySelectorAll('[data-action="open-paper-modal"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Ukuran Kertas Thermal',
          `<div class="stack-list">
            <button class="btn-secondary" data-set-paper="58mm">Thermal 58mm (Struk Kecil)</button>
            <button class="btn-secondary" data-set-paper="80mm">Thermal 80mm (Struk Lebar)</button>
            <button class="btn-secondary" data-set-paper="A4">Kertas A4 / A5 (Nota Besar)</button>
          </div>`
        );
        document.querySelectorAll('[data-set-paper]').forEach((btn) => {
          btn.onclick = async () => {
            state.settings = await put('/api/settings', { paper_size: btn.dataset.setPaper });
            preloadLogoRaster(state.settings).catch(() => {});
            closeModal();
            render();
            showToast(`Ukuran kertas: ${btn.dataset.setPaper}`, 'success');
          };
        });
      };
    });

    document.querySelectorAll('[data-action="open-logo-modal"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Atur Logo Toko',
          `<div style="text-align:center;margin-bottom:14px;">
            <div style="width:96px;height:96px;margin:0 auto;border-radius:50%;overflow:hidden;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;background:#fff;">
              ${getLogoHtml(state.settings)}
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Upload Gambar Logo (PNG/JPG)</label>
            <input type="file" accept="image/*" class="form-control" id="logo-file-inp" />
          </div>
          <button class="btn-secondary" style="width:100%;" id="reset-logo-btn">Gunakan Logo Default Nagasaki Motor</button>`
        );
        document.getElementById('logo-file-inp').onchange = (e) => {
          const file = e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = async () => {
            state.settings = await put('/api/settings', { logo_data: reader.result });
            preloadLogoRaster(state.settings).catch(() => {});
            closeModal();
            render();
            showToast('Logo diperbarui', 'success');
          };
          reader.readAsDataURL(file);
        };
        document.getElementById('reset-logo-btn').onclick = async () => {
          state.settings = await put('/api/settings', { logo_data: '' });
          preloadLogoRaster(state.settings).catch(() => {});
          closeModal();
          render();
          showToast('Logo dikembalikan ke default');
        };
      };
    });

    document.querySelectorAll('[data-action="open-signature-modal"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Tanda Tangan Nota',
          `<div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">Gambar tanda tangan Anda di kotak putih di bawah:</div>
            <canvas id="sig-canvas" width="440" height="180" style="width:100%;height:180px;background:#fff;border:1px dashed #9ca3af;border-radius:12px;touch-action:none;"></canvas>
            <div style="display:flex;gap:10px;margin-top:12px;">
              <button class="btn-secondary" style="flex:1;" id="sig-clear">Hapus</button>
              <button class="btn-primary" style="flex:1;border-radius:12px;" id="sig-save">Simpan Tanda Tangan</button>
            </div>
          </div>`
        );
        const canvas = document.getElementById('sig-canvas');
        const ctx = canvas.getContext('2d');
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        let drawing = false;
        const pos = (ev) => {
          const r = canvas.getBoundingClientRect();
          const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
          const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
          return {
            x: ((clientX - r.left) / r.width) * canvas.width,
            y: ((clientY - r.top) / r.height) * canvas.height
          };
        };
        const start = (ev) => { drawing = true; const p = pos(ev); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
        const move = (ev) => { if (!drawing) return; ev.preventDefault(); const p = pos(ev); ctx.lineTo(p.x, p.y); ctx.stroke(); };
        const stop = () => { drawing = false; };
        canvas.addEventListener('mousedown', start);
        canvas.addEventListener('mousemove', move);
        window.addEventListener('mouseup', stop);
        canvas.addEventListener('touchstart', start, { passive: false });
        canvas.addEventListener('touchmove', move, { passive: false });
        canvas.addEventListener('touchend', stop);

        document.getElementById('sig-clear').onclick = async () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          state.settings = await put('/api/settings', { signature_data: '' });
          showToast('Tanda tangan dikosongkan');
        };
        document.getElementById('sig-save').onclick = async () => {
          state.settings = await put('/api/settings', { signature_data: canvas.toDataURL('image/png') });
          closeModal();
          render();
          showToast('Tanda tangan disimpan', 'success');
        };
      };
    });

    document.querySelectorAll('[data-action="open-txformat-modal"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Format Nomor Transaksi',
          `<form id="txfmt-form">
            <div class="form-group">
              <label class="form-label">Prefix Tambahan (Opsional)</label>
              <input type="text" class="form-control" name="tx_prefix" value="${escapeHtml(state.settings.tx_prefix || '')}" placeholder="Contoh: NM-" />
            </div>
            <div class="form-group">
              <label class="form-label">Gaya Penomoran</label>
              <select class="form-control" name="tx_number_format">
                <option value="DD-MM/SEQ" ${state.settings.tx_number_format === 'DD-MM/SEQ' ? 'selected' : ''}>DD-MM/000001 (Contoh: 05-12/000001)</option>
                <option value="YYYYMM-SEQ" ${state.settings.tx_number_format === 'YYYYMM-SEQ' ? 'selected' : ''}>YYYYMM-000001 (Contoh: 202612-000001)</option>
                <option value="NOTA/SEQ" ${state.settings.tx_number_format === 'NOTA/SEQ' ? 'selected' : ''}>NOTA/DDMM-000001</option>
              </select>
            </div>
            <button type="submit" class="btn-primary">Simpan Format</button>
          </form>`
        );
        document.getElementById('txfmt-form').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.settings = await put('/api/settings', {
            tx_prefix: fd.get('tx_prefix'),
            tx_number_format: fd.get('tx_number_format')
          });
          closeModal();
          render();
          showToast('Format nomor transaksi disimpan', 'success');
        };
      };
    });

    document.querySelectorAll('[data-action="open-export-import-modal"]').forEach((b) => {
      b.onclick = openExportImportModal;
    });

    document.querySelectorAll('[data-action="open-pin-modal"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Kunci PIN Kasir',
          `<form id="pin-cfg-form">
            <div class="form-group">
              <label style="display:flex;align-items:center;gap:10px;font-weight:700;cursor:pointer;">
                <input type="checkbox" name="pin_enabled" ${state.settings.pin_enabled ? 'checked' : ''} style="width:18px;height:18px;" />
                <span>Aktifkan Kunci PIN saat membuka aplikasi</span>
              </label>
            </div>
            <div class="form-group">
              <label class="form-label">PIN Baru (4-6 angka)</label>
              <input type="password" inputmode="numeric" maxlength="6" class="form-control" name="pin_code" placeholder="${
                state.settings.has_pin ? 'Kosongkan jika tidak mengubah PIN' : 'Contoh: 1234'
              }" />
            </div>
            <button type="submit" class="btn-primary">Simpan Pengaturan PIN</button>
          </form>`
        );
        document.getElementById('pin-cfg-form').onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const enabled = fd.get('pin_enabled') === 'on';
          const code = String(fd.get('pin_code') || '').trim();
          if (enabled && !code && !state.settings.has_pin) {
            showToast('Masukkan PIN baru terlebih dahulu', 'error');
            return;
          }
          const payload = { pin_enabled: enabled };
          if (code) payload.pin_code = code;
          state.settings = await put('/api/settings', payload);
          if (enabled) sessionStorage.setItem('nota_pin_unlocked', '1');
          closeModal();
          render();
          showToast(enabled ? 'Kunci PIN diaktifkan' : 'Kunci PIN dinonaktifkan', 'success');
        };
      };
    });

    document.querySelectorAll('[data-action="open-backup-modal"]').forEach((b) => {
      b.onclick = () => {
        openModal(
          'Backup / Restore Database',
          `<div class="stack-list">
            <button class="btn-primary" id="btn-download-backup">${ICONS.download} Download Backup Database (.json)</button>
            <div class="card" style="background:var(--bg-subtle);">
              <label class="form-label">Restore dari File Backup (.json)</label>
              <input type="file" accept=".json" class="form-control" id="inp-restore-json" />
            </div>
          </div>`
        );
        document.getElementById('btn-download-backup').onclick = async () => {
          const dump = await get('/api/backup');
          downloadFile(`Backup-Nota-${todayIso()}.json`, JSON.stringify(dump, null, 2), 'application/json');
          showToast('Backup database berhasil diunduh', 'success');
        };
        document.getElementById('inp-restore-json').onchange = (e) => {
          const f = e.target.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              const parsed = JSON.parse(reader.result);
              if (!confirm('Restore akan menimpa semua data saat ini. Lanjutkan?')) return;
              await post('/api/restore', parsed);
              closeModal();
              showToast('Database berhasil dipulihkan!', 'success');
              await bootstrap();
            } catch (err) {
              showToast('Gagal restore: ' + err.message, 'error');
            }
          };
          reader.readAsText(f);
        };
      };
    });
  }

  function openExportImportModal() {
    openModal(
      'Ekspor & Impor Master Data (CSV/Excel)',
      `<div class="stack-list">
        <button class="btn-secondary" id="exp-prod-csv">${ICONS.download} Ekspor Daftar Barang (.csv)</button>
        <button class="btn-secondary" id="exp-cust-csv">${ICONS.download} Ekspor Daftar Pelanggan (.csv)</button>
        <div class="card" style="background:var(--bg-subtle);">
          <label class="form-label">Impor Barang dari CSV (kolom: sku, name, category, unit, buy_price, sell_price, stock, min_stock)</label>
          <input type="file" accept=".csv" class="form-control" id="imp-prod-csv" />
        </div>
        <div class="card" style="background:var(--bg-subtle);">
          <label class="form-label">Impor Pelanggan dari CSV (kolom: name, phone, address)</label>
          <input type="file" accept=".csv" class="form-control" id="imp-cust-csv" />
        </div>
      </div>`
    );

    document.getElementById('exp-prod-csv').onclick = async () => {
      const prods = await get('/api/products?includeDeleted=0');
      const csv = toCsv(
        ['sku', 'name', 'category', 'unit', 'buy_price', 'sell_price', 'discount_pct', 'stock', 'min_stock'],
        prods.map((p) => [p.sku, p.name, p.category_name || '', p.unit_name || '', p.buy_price, p.sell_price, p.discount_pct, p.stock, p.min_stock])
      );
      downloadFile(`Master-Barang-${todayIso()}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('CSV Barang diunduh', 'success');
    };

    document.getElementById('exp-cust-csv').onclick = async () => {
      const custs = await get('/api/customers?includeDeleted=0');
      const csv = toCsv(
        ['name', 'phone', 'address', 'notes'],
        custs.map((c) => [c.name, c.phone, c.address, c.notes])
      );
      downloadFile(`Master-Pelanggan-${todayIso()}.csv`, csv, 'text/csv;charset=utf-8');
      showToast('CSV Pelanggan diunduh', 'success');
    };

    document.getElementById('imp-prod-csv').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = async () => {
        const items = parseCsv(r.result);
        const res = await post('/api/products/import', { items });
        closeModal();
        showToast(`${res.imported} barang berhasil diimpor`, 'success');
        await refreshDataForRoute(state.route);
        render();
      };
      r.readAsText(f);
    };

    document.getElementById('imp-cust-csv').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = async () => {
        const items = parseCsv(r.result);
        const res = await post('/api/customers/import', { items });
        closeModal();
        showToast(`${res.imported} pelanggan berhasil diimpor`, 'success');
        await refreshDataForRoute(state.route);
        render();
      };
      r.readAsText(f);
    };
  }

  async function reloadLookup(key) {
    if (key === 'units') state.units = await get('/api/units');
    if (key === 'categories') state.categories = await get('/api/categories');
    if (key === 'expense-categories') state.expenseCategories = await get('/api/expense-categories');
    if (key === 'payment-methods') state.paymentMethods = await get('/api/payment-methods');
  }

  async function startEditTransaction(tx) {
    state.editingTxId = tx.id;
    state.cart = (tx.items || []).map((it) => ({
      product_id: it.product_id,
      product_name: it.product_name,
      unit_name: it.unit_name,
      qty: it.qty,
      buy_price: it.buy_price,
      sell_price: it.sell_price,
      discount_pct: it.discount_pct || 0
    }));
    const itemDiscSum = (tx.items || []).reduce((acc, it) => {
      const g = Number(it.sell_price || 0) * Number(it.qty || 0);
      return acc + Math.round((g * Number(it.discount_pct || 0)) / 100);
    }, 0);
    const extraDisc = Math.max(0, Number(tx.discount_total || 0) - itemDiscSum);

    state.checkoutForm = {
      customer_id: tx.customer_id ? String(tx.customer_id) : '',
      payment_method_id: tx.payment_method_id ? String(tx.payment_method_id) : '',
      status: tx.status,
      paid_amount: String(tx.paid_amount || 0),
      notes: tx.notes || '',
      tx_date: (tx.tx_date || nowLocalInput()).slice(0, 16),
      globalDiscount: extraDisc > 0 ? { type: 'amount', value: extraDisc } : { type: 'percent', value: 0 }
    };
    await refreshDataForRoute('pos');
    await navigate('checkout_summary');
    showToast(`Mengedit transaksi ${tx.tx_number}`);
  }

  bootstrap();
})();
