const fs = require('node:fs');
const path = require('node:path');

// Auto-load .env.local or .env when running locally so local app can also connect to Online DB
function loadLocalEnv() {
  for (const fname of ['.env.local', '.env']) {
    const fpath = path.join(__dirname, fname);
    if (!fs.existsSync(fpath)) continue;
    const lines = fs.readFileSync(fpath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadLocalEnv();

function getPostgresUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.DATABASE_URL_POOLED || '';
}

function nowIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function convertPlaceholders(sql) {
  let idx = 0;
  let inSingle = false;
  let out = '';
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingle = !inSingle;
      out += ch;
    } else if (ch === '?' && !inSingle) {
      idx += 1;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  return out;
}

const PG_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS store_settings (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL DEFAULT 'Nagasaki Motor',
    address TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    operator_name TEXT NOT NULL DEFAULT 'Bayu',
    footer1 TEXT NOT NULL DEFAULT '',
    footer2 TEXT NOT NULL DEFAULT '',
    logo_data TEXT NOT NULL DEFAULT '',
    signature_data TEXT NOT NULL DEFAULT '',
    paper_size TEXT NOT NULL DEFAULT '80mm',
    auto_print INTEGER NOT NULL DEFAULT 0,
    allow_zero_stock INTEGER NOT NULL DEFAULT 0,
    tx_number_format TEXT NOT NULL DEFAULT 'DD-MM/SEQ',
    tx_prefix TEXT NOT NULL DEFAULT '',
    show_deleted_products INTEGER NOT NULL DEFAULT 1,
    show_deleted_customers INTEGER NOT NULL DEFAULT 1,
    language TEXT NOT NULL DEFAULT 'id',
    theme TEXT NOT NULL DEFAULT 'light',
    pin_enabled INTEGER NOT NULL DEFAULT 0,
    pin_code TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS units (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS expense_categories (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS payment_methods (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    sku TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    unit_id INTEGER REFERENCES units(id) ON DELETE SET NULL,
    buy_price INTEGER NOT NULL DEFAULT 0,
    sell_price INTEGER NOT NULL DEFAULT 0,
    discount_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    min_stock INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT DEFAULT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    deleted_at TEXT DEFAULT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    tx_number TEXT NOT NULL UNIQUE,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL DEFAULT 'Umum',
    payment_method_id INTEGER REFERENCES payment_methods(id) ON DELETE SET NULL,
    payment_method_name TEXT NOT NULL DEFAULT 'Tunai',
    cashier_name TEXT NOT NULL DEFAULT 'Bayu',
    status TEXT NOT NULL DEFAULT 'LUNAS',
    subtotal INTEGER NOT NULL DEFAULT 0,
    discount_total INTEGER NOT NULL DEFAULT 0,
    grand_total INTEGER NOT NULL DEFAULT 0,
    paid_amount INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    tx_date TEXT NOT NULL,
    paid_date TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS transaction_items (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    unit_name TEXT NOT NULL DEFAULT 'Pcs',
    qty INTEGER NOT NULL DEFAULT 1,
    buy_price INTEGER NOT NULL DEFAULT 0,
    sell_price INTEGER NOT NULL DEFAULT 0,
    discount_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    subtotal INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category_id INTEGER REFERENCES expense_categories(id) ON DELETE SET NULL,
    category_name TEXT NOT NULL DEFAULT 'Operasional Toko',
    amount INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    expense_date TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`
];

const SQLITE_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS store_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL DEFAULT 'Nagasaki Motor',
    address TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    operator_name TEXT NOT NULL DEFAULT 'Bayu',
    footer1 TEXT NOT NULL DEFAULT '',
    footer2 TEXT NOT NULL DEFAULT '',
    logo_data TEXT NOT NULL DEFAULT '',
    signature_data TEXT NOT NULL DEFAULT '',
    paper_size TEXT NOT NULL DEFAULT '80mm',
    auto_print INTEGER NOT NULL DEFAULT 0,
    allow_zero_stock INTEGER NOT NULL DEFAULT 0,
    tx_number_format TEXT NOT NULL DEFAULT 'DD-MM/SEQ',
    tx_prefix TEXT NOT NULL DEFAULT '',
    show_deleted_products INTEGER NOT NULL DEFAULT 1,
    show_deleted_customers INTEGER NOT NULL DEFAULT 1,
    language TEXT NOT NULL DEFAULT 'id',
    theme TEXT NOT NULL DEFAULT 'light',
    pin_enabled INTEGER NOT NULL DEFAULT 0,
    pin_code TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS units (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS expense_categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS payment_methods (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    unit_id INTEGER REFERENCES units(id) ON DELETE SET NULL,
    buy_price INTEGER NOT NULL DEFAULT 0,
    sell_price INTEGER NOT NULL DEFAULT 0,
    discount_pct REAL NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    min_stock INTEGER NOT NULL DEFAULT 0,
    deleted_at TEXT DEFAULT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    deleted_at TEXT DEFAULT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tx_number TEXT NOT NULL UNIQUE,
    customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL DEFAULT 'Umum',
    payment_method_id INTEGER REFERENCES payment_methods(id) ON DELETE SET NULL,
    payment_method_name TEXT NOT NULL DEFAULT 'Tunai',
    cashier_name TEXT NOT NULL DEFAULT 'Bayu',
    status TEXT NOT NULL DEFAULT 'LUNAS',
    subtotal INTEGER NOT NULL DEFAULT 0,
    discount_total INTEGER NOT NULL DEFAULT 0,
    grand_total INTEGER NOT NULL DEFAULT 0,
    paid_amount INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    tx_date TEXT NOT NULL,
    paid_date TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS transaction_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    unit_name TEXT NOT NULL DEFAULT 'Pcs',
    qty INTEGER NOT NULL DEFAULT 1,
    buy_price INTEGER NOT NULL DEFAULT 0,
    sell_price INTEGER NOT NULL DEFAULT 0,
    discount_pct REAL NOT NULL DEFAULT 0,
    subtotal INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category_id INTEGER REFERENCES expense_categories(id) ON DELETE SET NULL,
    category_name TEXT NOT NULL DEFAULT 'Operasional Toko',
    amount INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    expense_date TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`
];

async function seedDatabase(adapter) {
  const settingsRow = await adapter.get('SELECT COUNT(*) AS c FROM store_settings');
  if (Number(settingsRow?.c || 0) === 0) {
    await adapter.run(
      `INSERT INTO store_settings (
        id, name, address, phone, website, operator_name, footer1, footer2,
        paper_size, auto_print, allow_zero_stock, tx_number_format,
        show_deleted_products, show_deleted_customers, language, theme, pin_enabled, pin_code
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        1,
        'Nagasaki Motor',
        'Jl. Raya Jember 80 kode pos 68461',
        '087786541234',
        'www.nagasakimotor.co.id',
        'Bayu',
        'Transfer BCA 8980-426-794 EDI CANDRA',
        '',
        '80mm',
        0,
        0,
        'DD-MM/SEQ',
        1,
        1,
        'id',
        'light',
        0,
        ''
      ]
    );
  }

  if (Number((await adapter.get('SELECT COUNT(*) AS c FROM units'))?.c || 0) === 0) {
    for (const u of ['Pcs', 'Kg', 'Gr', 'Dus', 'Set']) {
      await adapter.run('INSERT INTO units (name) VALUES (?)', [u]);
    }
  }

  if (Number((await adapter.get('SELECT COUNT(*) AS c FROM categories'))?.c || 0) === 0) {
    for (const c of ['HGP', 'Part', 'Lainnya', 'Minuman', 'Makanan']) {
      await adapter.run('INSERT INTO categories (name) VALUES (?)', [c]);
    }
  }

  if (Number((await adapter.get('SELECT COUNT(*) AS c FROM expense_categories'))?.c || 0) === 0) {
    for (const ec of [
      'Operasional Toko',
      'Sewa & Tempat',
      'Gaji & Upah',
      'Transport & Pengiriman',
      'Packaging & Kemasan',
      'Pemasaran & Promosi',
      'Lain-lain'
    ]) {
      await adapter.run('INSERT INTO expense_categories (name) VALUES (?)', [ec]);
    }
  }

  if (Number((await adapter.get('SELECT COUNT(*) AS c FROM payment_methods'))?.c || 0) === 0) {
    for (const pm of ['BCA', 'Tunai', 'QRIS']) {
      await adapter.run('INSERT INTO payment_methods (name) VALUES (?)', [pm]);
    }
  }

  const ts = nowIso();
  if (Number((await adapter.get('SELECT COUNT(*) AS c FROM customers'))?.c || 0) === 0) {
    await adapter.run('INSERT INTO customers (name, phone, address, notes, created_at) VALUES (?, ?, ?, ?, ?)', [
      'AHASS DJ JAYA MOTOR',
      '-',
      'Jl. Raya Pemogan Br. Sakah Kepaon Denpasar Selatan',
      '',
      ts
    ]);
    await adapter.run('INSERT INTO customers (name, phone, address, notes, created_at) VALUES (?, ?, ?, ?, ?)', [
      'Pelanggan 1',
      '0811111',
      'Alamat disini',
      '',
      ts
    ]);
  }

  if (Number((await adapter.get('SELECT COUNT(*) AS c FROM products'))?.c || 0) === 0) {
    const hgpId = (await adapter.get("SELECT id FROM categories WHERE name = 'HGP'"))?.id || null;
    const partId = (await adapter.get("SELECT id FROM categories WHERE name = 'Part'"))?.id || null;
    const pcsId = (await adapter.get("SELECT id FROM units WHERE name = 'Pcs'"))?.id || null;

    const seedProducts = [
      ['TPSK0J', 'Sensor TPS K0J Beat,scoopy', partId, pcsId, 95000, 120000, 0, 120, 10],
      ['16700K16305', 'Fuel Pump', hgpId, pcsId, 480000, 596000, 0, 0, 0],
      ['16700K2F390', 'Fuel Pump scoopy', hgpId, pcsId, 310000, 390000, 7.0, 4, 2],
      ['16700K46N01', 'Fuel Pump', hgpId, pcsId, 450000, 562000, 0, 0, 0],
      ['16700KZR590', 'Fuel Pump Vario 125/150', hgpId, pcsId, 440000, 569000, 7.0, 90, 5],
      ['19200KVBN50', 'Fuel Pump', hgpId, pcsId, 410000, 501000, 0, 0, 0],
      ['22011K1AN00', 'Piece Slide', hgpId, pcsId, 12000, 17000, 0, 0, 0],
      ['22011K1NV01', 'Piece Slide', hgpId, pcsId, 24000, 33000, 0, 0, 0],
      ['43251K1ZN21', 'Piringan Cakram Depan', hgpId, pcsId, 220000, 284000, 0, 0, 0],
      ['43251K97N01', 'Piringan Cakram Belakang', hgpId, pcsId, 230000, 297000, 0, 0, 0],
      ['22102K97T01', 'Face Drive', hgpId, pcsId, 42000, 55000, 0, 0, 0],
      ['22102K1ZN20', 'Face Drive', hgpId, pcsId, 48000, 63000, 0, 0, 0],
      ['22100K81N21', 'Mangkok Kopling', hgpId, pcsId, 85000, 115000, 0, 15, 3]
    ];

    for (const p of seedProducts) {
      await adapter.run(
        `INSERT INTO products (sku, name, category_id, unit_id, buy_price, sell_price, discount_pct, stock, min_stock, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...p, ts, ts]
      );
    }
  }

  if (Number((await adapter.get('SELECT COUNT(*) AS c FROM transactions'))?.c || 0) === 0) {
    const cust = await adapter.get("SELECT id, name FROM customers WHERE name = 'AHASS DJ JAYA MOTOR'");
    const bca = await adapter.get("SELECT id, name FROM payment_methods WHERE name = 'BCA'");
    const tps = await adapter.get("SELECT * FROM products WHERE sku = 'TPSK0J'");

    const historical = [
      {
        tx_number: '05-12/000001',
        total: 6000000,
        qty: 50,
        unitPrice: 120000,
        buyPrice: 95000,
        itemName: 'Sensor TPS K0J Beat,scoopy',
        tx_date: '2026-12-04T16:50:00'
      },
      {
        tx_number: '16-11/000002',
        total: 7200000,
        qty: 60,
        unitPrice: 120000,
        buyPrice: 95000,
        itemName: 'Sensor TPS K0J Beat,scoopy',
        tx_date: '2026-11-15T16:45:00'
      },
      {
        tx_number: '14-11/000001',
        total: 18664650,
        qty: 35,
        unitPrice: 533275,
        buyPrice: 430000,
        itemName: 'Paket Sparepart HGP Campuran',
        tx_date: '2026-11-13T16:45:00'
      },
      {
        tx_number: '22-10/000002',
        total: 5400000,
        qty: 45,
        unitPrice: 120000,
        buyPrice: 95000,
        itemName: 'Sensor TPS K0J Beat,scoopy',
        tx_date: '2026-10-22T09:15:00'
      }
    ];

    for (const h of historical) {
      const res = await adapter.run(
        `INSERT INTO transactions (
          tx_number, customer_id, customer_name, payment_method_id, payment_method_name,
          cashier_name, status, subtotal, discount_total, grand_total, paid_amount, notes, tx_date, paid_date, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          h.tx_number,
          cust ? cust.id : null,
          cust ? cust.name : 'AHASS DJ JAYA MOTOR',
          bca ? bca.id : null,
          bca ? bca.name : 'BCA',
          'Bayu',
          'LUNAS',
          h.total,
          0,
          h.total,
          h.total,
          '',
          h.tx_date,
          h.tx_date,
          ts
        ]
      );
      await adapter.run(
        `INSERT INTO transaction_items (
          transaction_id, product_id, product_name, unit_name, qty, buy_price, sell_price, discount_pct, subtotal
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [res.lastInsertRowid, tps ? tps.id : null, h.itemName, 'Pcs', h.qty, h.buyPrice, h.unitPrice, 0, h.total]
      );
    }
  }
}

function createSqliteAdapter() {
  const { DatabaseSync } = require('node:sqlite');
  const dbPath = path.join(__dirname, 'nota_data.sqlite');
  const rawDb = new DatabaseSync(dbPath);
  rawDb.exec('PRAGMA journal_mode = WAL;');
  rawDb.exec('PRAGMA foreign_keys = ON;');

  const adapter = {
    mode: 'sqlite',
    async all(sql, params = []) {
      return rawDb.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return rawDb.prepare(sql).get(...params);
    },
    async run(sql, params = []) {
      const info = rawDb.prepare(sql).run(...params);
      return { changes: info.changes, lastInsertRowid: Number(info.lastInsertRowid || 0) };
    },
    async transaction(fn) {
      rawDb.exec('BEGIN');
      try {
        const res = await fn(adapter);
        rawDb.exec('COMMIT');
        return res;
      } catch (err) {
        rawDb.exec('ROLLBACK');
        throw err;
      }
    },
    async resetSequences() {}
  };

  async function init() {
    for (const stmt of SQLITE_SCHEMA_STATEMENTS) {
      rawDb.exec(stmt);
    }
    // Safe column migration for existing local sqlite DB
    const cols = rawDb.prepare('PRAGMA table_info(store_settings)').all().map((c) => c.name);
    if (!cols.includes('pin_enabled')) {
      rawDb.exec('ALTER TABLE store_settings ADD COLUMN pin_enabled INTEGER NOT NULL DEFAULT 0;');
    }
    if (!cols.includes('pin_code')) {
      rawDb.exec("ALTER TABLE store_settings ADD COLUMN pin_code TEXT NOT NULL DEFAULT '';");
    }
    await seedDatabase(adapter);
  }

  return { adapter, init };
}

function createPostgresAdapter(connectionString) {
  const { Pool } = require('@neondatabase/serverless');
  const pool = new Pool({ connectionString });

  function makeExecutor(client) {
    return {
      mode: 'postgres',
      async all(sql, params = []) {
        const res = await client.query(convertPlaceholders(sql), params);
        return res.rows;
      },
      async get(sql, params = []) {
        const res = await client.query(convertPlaceholders(sql), params);
        return res.rows[0];
      },
      async run(sql, params = []) {
        let q = convertPlaceholders(sql).trim();
        const isInsert = /^\s*INSERT\s+INTO\s+/i.test(q);
        const isStoreSettings = /INSERT\s+INTO\s+store_settings/i.test(q);
        if (isInsert && !isStoreSettings && !/\bRETURNING\b/i.test(q)) {
          q += ' RETURNING id';
        }
        const res = await client.query(q, params);
        return {
          changes: res.rowCount || 0,
          lastInsertRowid: res.rows?.[0]?.id ? Number(res.rows[0].id) : 0
        };
      }
    };
  }

  const rootExec = makeExecutor(pool);
  const adapter = {
    ...rootExec,
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const txExec = { ...makeExecutor(client) };
        const result = await fn(txExec);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
    async resetSequences() {
      const tables = [
        'units',
        'categories',
        'expense_categories',
        'payment_methods',
        'products',
        'customers',
        'transactions',
        'transaction_items',
        'expenses'
      ];
      for (const tbl of tables) {
        await pool.query(
          `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM ${tbl}), 1), true)`
        );
      }
    }
  };

  async function init() {
    for (const stmt of PG_SCHEMA_STATEMENTS) {
      await pool.query(stmt);
    }
    await pool.query('ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS pin_enabled INTEGER NOT NULL DEFAULT 0');
    await pool.query("ALTER TABLE store_settings ADD COLUMN IF NOT EXISTS pin_code TEXT NOT NULL DEFAULT ''");
    await seedDatabase(adapter);
  }

  return { adapter, init };
}

let cachedPromise = null;

async function getDb() {
  const pgUrl = getPostgresUrl();
  if (!pgUrl && process.env.VERCEL === '1') {
    const err = new Error(
      'Database online belum terhubung. Tambahkan Neon Postgres di Vercel Dashboard (Storage / Marketplace -> Neon), lalu Redeploy.'
    );
    err.code = 'DB_NOT_CONFIGURED';
    throw err;
  }

  if (!cachedPromise) {
    cachedPromise = (async () => {
      const driver = pgUrl ? createPostgresAdapter(pgUrl) : createSqliteAdapter();
      await driver.init();
      return driver.adapter;
    })().catch((err) => {
      cachedPromise = null;
      throw err;
    });
  }
  return cachedPromise;
}

async function generateTxNumber(db, dateInput) {
  const settings = await db.get('SELECT tx_number_format, tx_prefix FROM store_settings WHERE id = 1');
  const d = dateInput ? new Date(dateInput) : new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  const format = settings?.tx_number_format || 'DD-MM/SEQ';
  const prefix = (settings?.tx_prefix || '').trim();

  let basePrefix = '';
  if (format === 'DD-MM/SEQ') {
    basePrefix = `${prefix}${dd}-${mm}/`;
  } else if (format === 'YYYYMM-SEQ') {
    basePrefix = `${prefix}${yyyy}${mm}-`;
  } else {
    basePrefix = `${prefix || 'NOTA/'}${dd}${mm}-`;
  }

  const rows = await db.all('SELECT tx_number FROM transactions WHERE tx_number LIKE ? ORDER BY id DESC', [
    `${basePrefix}%`
  ]);

  let maxSeq = 0;
  for (const r of rows) {
    const tail = r.tx_number.slice(basePrefix.length);
    const num = parseInt(tail, 10);
    if (!Number.isNaN(num) && num > maxSeq) maxSeq = num;
  }
  const nextSeq = String(maxSeq + 1).padStart(6, '0');
  return `${basePrefix}${nextSeq}`;
}

module.exports = {
  getDb,
  generateTxNumber,
  nowIso,
  getPostgresUrl
};
