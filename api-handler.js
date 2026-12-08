const os = require('node:os');
const { getDb, generateTxNumber, nowIso, getPostgresUrl } = require('./db-adapter');

function getLanUrls(port) {
  const interfaces = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        urls.push({
          interface: name,
          ip: iface.address,
          url: `http://${iface.address}:${port}`
        });
      }
    }
  }
  return urls;
}

function localDateIso(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function localDateTimeIso(d = new Date()) {
  const datePart = localDateIso(d);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${datePart}T${hh}:${mm}:${ss}`;
}

async function handleLookupCrud(db, table, label, method, readBody, id) {
  if (method === 'GET' && !id) {
    const rows = await db.all(`SELECT * FROM ${table} ORDER BY id ASC`);
    return { status: 200, body: rows };
  }
  if (method === 'POST' && !id) {
    const body = await readBody();
    const name = String(body.name || '').trim();
    if (!name) return { status: 400, body: { error: `Nama ${label} wajib diisi` } };
    const info = await db.run(`INSERT INTO ${table} (name) VALUES (?)`, [name]);
    const created = await db.get(`SELECT * FROM ${table} WHERE id = ?`, [info.lastInsertRowid]);
    return { status: 201, body: created };
  }
  if (method === 'PUT' && id) {
    const body = await readBody();
    const name = String(body.name || '').trim();
    if (!name) return { status: 400, body: { error: `Nama ${label} wajib diisi` } };
    await db.run(`UPDATE ${table} SET name = ? WHERE id = ?`, [name, Number(id)]);
    const updated = await db.get(`SELECT * FROM ${table} WHERE id = ?`, [Number(id)]);
    return { status: 200, body: updated };
  }
  if (method === 'DELETE' && id) {
    await db.run(`DELETE FROM ${table} WHERE id = ?`, [Number(id)]);
    return { status: 200, body: { ok: true } };
  }
  return { status: 405, body: { error: 'Method tidak diizinkan' } };
}

async function handleApiRequest({ method, urlObj, readBody, port = 3000 }) {
  const pathname = urlObj.pathname;
  const parts = pathname.split('/').filter(Boolean); // ['api', ...]

  // GET /api/info (never fails even if DB isn't configured yet)
  if (pathname === '/api/info' && method === 'GET') {
    const isVercel = process.env.VERCEL === '1';
    const pgUrl = getPostgresUrl();
    return {
      status: 200,
      body: {
        port,
        isOnline: isVercel,
        dbMode: pgUrl ? 'postgres' : isVercel ? 'unconfigured' : 'sqlite',
        dbConfigured: Boolean(pgUrl || !isVercel),
        localhostUrl: isVercel ? '' : `http://localhost:${port}`,
        lanUrls: isVercel ? [] : getLanUrls(port),
        hostname: os.hostname()
      }
    };
  }

  let db;
  try {
    db = await getDb();
  } catch (err) {
    return {
      status: 503,
      body: {
        error: err.message,
        code: err.code || 'DB_ERROR'
      }
    };
  }

  // POST /api/auth/verify-pin
  if (pathname === '/api/auth/verify-pin' && method === 'POST') {
    const body = await readBody();
    const s = await db.get('SELECT pin_enabled, pin_code FROM store_settings WHERE id = 1');
    if (!s || !s.pin_enabled || !s.pin_code) {
      return { status: 200, body: { valid: true } };
    }
    const valid = String(body.pin || '') === String(s.pin_code || '');
    return { status: valid ? 200 : 401, body: { valid, error: valid ? undefined : 'PIN salah' } };
  }

  // GET /api/dashboard
  if (pathname === '/api/dashboard' && method === 'GET') {
    const today = urlObj.searchParams.get('today') || localDateIso();
    const start = `${today}T00:00:00`;
    const end = `${today}T23:59:59`;

    const todayTx = await db.all(
      'SELECT id, tx_number, customer_name, grand_total, status, tx_date, payment_method_name FROM transactions WHERE tx_date >= ? AND tx_date <= ? ORDER BY tx_date DESC',
      [start, end]
    );

    const itemsAgg = await db.get(
      `SELECT
        COALESCE(SUM(ti.qty), 0) AS items_sold,
        COALESCE(SUM((ti.sell_price * (1 - ti.discount_pct / 100.0) - ti.buy_price) * ti.qty), 0) AS profit
      FROM transaction_items ti
      JOIN transactions t ON t.id = ti.transaction_id
      WHERE t.tx_date >= ? AND t.tx_date <= ?`,
      [start, end]
    );

    const totalSales = todayTx.reduce((acc, row) => acc + Number(row.grand_total || 0), 0);

    const baseDate = new Date(`${today}T12:00:00`);
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const iso = localDateIso(d);
      const row = await db.get(
        'SELECT COALESCE(SUM(grand_total), 0) AS total, COUNT(*) AS count FROM transactions WHERE tx_date >= ? AND tx_date <= ?',
        [`${iso}T00:00:00`, `${iso}T23:59:59`]
      );
      days.push({
        date: iso,
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        total: Number(row?.total || 0),
        count: Number(row?.count || 0)
      });
    }

    const todayExpRow = await db.get(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE expense_date >= ? AND expense_date <= ?',
      [start, end]
    );

    const unpaidRow = await db.get(
      "SELECT COUNT(*) AS c FROM transactions WHERE status IN ('BELUM_LUNAS', 'DP')"
    );

    return {
      status: 200,
      body: {
        today,
        profit: Math.round(Number(itemsAgg?.profit || 0)),
        transactionsTotal: totalSales,
        transactionsCount: todayTx.length,
        itemsSold: Number(itemsAgg?.items_sold || 0),
        todayExpenses: Number(todayExpRow?.total || 0),
        unpaidCount: Number(unpaidRow?.c || 0),
        todayTransactions: todayTx,
        chart7Days: days
      }
    };
  }

  // GET / PUT /api/settings
  if (pathname === '/api/settings') {
    if (method === 'GET') {
      const s = await db.get('SELECT * FROM store_settings WHERE id = 1');
      const { pin_code, ...safe } = s;
      return {
        status: 200,
        body: {
          ...safe,
          has_pin: Boolean(s.pin_enabled && pin_code)
        }
      };
    }
    if (method === 'PUT') {
      const body = await readBody();
      const current = await db.get('SELECT * FROM store_settings WHERE id = 1');
      const merged = {
        name: body.name ?? current.name,
        address: body.address ?? current.address,
        phone: body.phone ?? current.phone,
        website: body.website ?? current.website,
        operator_name: body.operator_name ?? current.operator_name,
        footer1: body.footer1 ?? current.footer1,
        footer2: body.footer2 ?? current.footer2,
        logo_data: body.logo_data ?? current.logo_data,
        signature_data: body.signature_data ?? current.signature_data,
        paper_size: body.paper_size ?? current.paper_size,
        auto_print: body.auto_print !== undefined ? (body.auto_print ? 1 : 0) : current.auto_print,
        allow_zero_stock:
          body.allow_zero_stock !== undefined ? (body.allow_zero_stock ? 1 : 0) : current.allow_zero_stock,
        tx_number_format: body.tx_number_format ?? current.tx_number_format,
        tx_prefix: body.tx_prefix ?? current.tx_prefix,
        show_deleted_products:
          body.show_deleted_products !== undefined
            ? body.show_deleted_products
              ? 1
              : 0
            : current.show_deleted_products,
        show_deleted_customers:
          body.show_deleted_customers !== undefined
            ? body.show_deleted_customers
              ? 1
              : 0
            : current.show_deleted_customers,
        language: body.language ?? current.language,
        theme: body.theme ?? current.theme,
        pin_enabled: body.pin_enabled !== undefined ? (body.pin_enabled ? 1 : 0) : current.pin_enabled,
        pin_code: body.pin_code !== undefined ? String(body.pin_code) : current.pin_code
      };

      await db.run(
        `UPDATE store_settings SET
          name = ?, address = ?, phone = ?, website = ?, operator_name = ?,
          footer1 = ?, footer2 = ?, logo_data = ?, signature_data = ?,
          paper_size = ?, auto_print = ?, allow_zero_stock = ?,
          tx_number_format = ?, tx_prefix = ?, show_deleted_products = ?,
          show_deleted_customers = ?, language = ?, theme = ?,
          pin_enabled = ?, pin_code = ?
        WHERE id = 1`,
        [
          merged.name,
          merged.address,
          merged.phone,
          merged.website,
          merged.operator_name,
          merged.footer1,
          merged.footer2,
          merged.logo_data,
          merged.signature_data,
          merged.paper_size,
          merged.auto_print,
          merged.allow_zero_stock,
          merged.tx_number_format,
          merged.tx_prefix,
          merged.show_deleted_products,
          merged.show_deleted_customers,
          merged.language,
          merged.theme,
          merged.pin_enabled,
          merged.pin_code
        ]
      );

      const updated = await db.get('SELECT * FROM store_settings WHERE id = 1');
      const { pin_code, ...safe } = updated;
      return {
        status: 200,
        body: {
          ...safe,
          has_pin: Boolean(updated.pin_enabled && pin_code)
        }
      };
    }
  }

  // Lookup tables
  if (parts[1] === 'units') return handleLookupCrud(db, 'units', 'Satuan', method, readBody, parts[2]);
  if (parts[1] === 'categories') return handleLookupCrud(db, 'categories', 'Kategori', method, readBody, parts[2]);
  if (parts[1] === 'expense-categories') {
    return handleLookupCrud(db, 'expense_categories', 'Kategori Pengeluaran', method, readBody, parts[2]);
  }
  if (parts[1] === 'payment-methods') {
    return handleLookupCrud(db, 'payment_methods', 'Payment Method', method, readBody, parts[2]);
  }

  // Products
  if (parts[1] === 'products') {
    if (parts[2] === 'import' && method === 'POST') {
      const body = await readBody();
      const rows = Array.isArray(body.items) ? body.items : [];
      const ts = nowIso();
      let count = 0;

      await db.transaction(async (tx) => {
        for (const r of rows) {
          if (!r.name) continue;
          let catId = null;
          if (r.category) {
            let cat = await tx.get('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)', [r.category]);
            if (!cat) {
              const ins = await tx.run('INSERT INTO categories (name) VALUES (?)', [r.category]);
              catId = ins.lastInsertRowid;
            } else {
              catId = cat.id;
            }
          }
          let unitId = null;
          if (r.unit) {
            let unit = await tx.get('SELECT id FROM units WHERE LOWER(name) = LOWER(?)', [r.unit]);
            if (!unit) {
              const ins = await tx.run('INSERT INTO units (name) VALUES (?)', [r.unit]);
              unitId = ins.lastInsertRowid;
            } else {
              unitId = unit.id;
            }
          }
          await tx.run(
            `INSERT INTO products (sku, name, category_id, unit_id, buy_price, sell_price, discount_pct, stock, min_stock, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              String(r.sku || ''),
              String(r.name),
              catId,
              unitId,
              Number(r.buy_price || 0),
              Number(r.sell_price || 0),
              Number(r.discount_pct || 0),
              Number(r.stock || 0),
              Number(r.min_stock || 0),
              ts,
              ts
            ]
          );
          count++;
        }
      });
      return { status: 200, body: { imported: count } };
    }

    if (!parts[2] && method === 'GET') {
      const includeDeleted = urlObj.searchParams.get('includeDeleted') === '1';
      const whereClause = includeDeleted ? '' : 'WHERE p.deleted_at IS NULL';
      const rows = await db.all(
        `SELECT p.*, c.name AS category_name, u.name AS unit_name
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN units u ON u.id = p.unit_id
         ${whereClause}
         ORDER BY (p.deleted_at IS NOT NULL) ASC, p.id DESC`
      );
      return { status: 200, body: rows };
    }

    if (!parts[2] && method === 'POST') {
      const body = await readBody();
      const name = String(body.name || '').trim();
      if (!name) return { status: 400, body: { error: 'Nama produk wajib diisi' } };
      const ts = nowIso();
      const info = await db.run(
        `INSERT INTO products (sku, name, category_id, unit_id, buy_price, sell_price, discount_pct, stock, min_stock, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(body.sku || '').trim(),
          name,
          body.category_id || null,
          body.unit_id || null,
          Math.max(0, Number(body.buy_price || 0)),
          Math.max(0, Number(body.sell_price || 0)),
          Math.max(0, Math.min(100, Number(body.discount_pct || 0))),
          Number(body.stock || 0),
          Math.max(0, Number(body.min_stock || 0)),
          ts,
          ts
        ]
      );
      const created = await db.get(
        `SELECT p.*, c.name AS category_name, u.name AS unit_name
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN units u ON u.id = p.unit_id
         WHERE p.id = ?`,
        [info.lastInsertRowid]
      );
      return { status: 201, body: created };
    }

    if (parts[2] && parts[3] === 'restore' && method === 'POST') {
      await db.run('UPDATE products SET deleted_at = NULL, updated_at = ? WHERE id = ?', [nowIso(), Number(parts[2])]);
      return { status: 200, body: { ok: true } };
    }

    if (parts[2] && method === 'PUT') {
      const body = await readBody();
      const name = String(body.name || '').trim();
      if (!name) return { status: 400, body: { error: 'Nama produk wajib diisi' } };
      await db.run(
        `UPDATE products SET
          sku = ?, name = ?, category_id = ?, unit_id = ?,
          buy_price = ?, sell_price = ?, discount_pct = ?,
          stock = ?, min_stock = ?, updated_at = ?
        WHERE id = ?`,
        [
          String(body.sku || '').trim(),
          name,
          body.category_id || null,
          body.unit_id || null,
          Math.max(0, Number(body.buy_price || 0)),
          Math.max(0, Number(body.sell_price || 0)),
          Math.max(0, Math.min(100, Number(body.discount_pct || 0))),
          Number(body.stock || 0),
          Math.max(0, Number(body.min_stock || 0)),
          nowIso(),
          Number(parts[2])
        ]
      );
      const updated = await db.get(
        `SELECT p.*, c.name AS category_name, u.name AS unit_name
         FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN units u ON u.id = p.unit_id
         WHERE p.id = ?`,
        [Number(parts[2])]
      );
      return { status: 200, body: updated };
    }

    if (parts[2] && method === 'DELETE') {
      const permanent = urlObj.searchParams.get('permanent') === '1';
      if (permanent) {
        await db.run('DELETE FROM products WHERE id = ?', [Number(parts[2])]);
      } else {
        await db.run('UPDATE products SET deleted_at = ? WHERE id = ?', [nowIso(), Number(parts[2])]);
      }
      return { status: 200, body: { ok: true } };
    }
  }

  // Customers
  if (parts[1] === 'customers') {
    if (parts[2] === 'import' && method === 'POST') {
      const body = await readBody();
      const rows = Array.isArray(body.items) ? body.items : [];
      const ts = nowIso();
      let count = 0;
      await db.transaction(async (tx) => {
        for (const r of rows) {
          if (!r.name) continue;
          await tx.run('INSERT INTO customers (name, phone, address, notes, created_at) VALUES (?, ?, ?, ?, ?)', [
            String(r.name),
            String(r.phone || ''),
            String(r.address || ''),
            String(r.notes || ''),
            ts
          ]);
          count++;
        }
      });
      return { status: 200, body: { imported: count } };
    }

    if (!parts[2] && method === 'GET') {
      const includeDeleted = urlObj.searchParams.get('includeDeleted') === '1';
      const whereClause = includeDeleted ? '' : 'WHERE c.deleted_at IS NULL';
      const rows = await db.all(
        `SELECT c.*,
          (SELECT COUNT(*) FROM transactions t WHERE t.customer_id = c.id) AS tx_count,
          (SELECT COALESCE(SUM(t.grand_total), 0) FROM transactions t WHERE t.customer_id = c.id) AS tx_total
        FROM customers c
        ${whereClause}
        ORDER BY (c.deleted_at IS NOT NULL) ASC, c.name ASC`
      );
      return { status: 200, body: rows };
    }

    if (!parts[2] && method === 'POST') {
      const body = await readBody();
      const name = String(body.name || '').trim();
      if (!name) return { status: 400, body: { error: 'Nama pelanggan wajib diisi' } };
      const info = await db.run(
        'INSERT INTO customers (name, phone, address, notes, created_at) VALUES (?, ?, ?, ?, ?)',
        [name, String(body.phone || '').trim(), String(body.address || '').trim(), String(body.notes || '').trim(), nowIso()]
      );
      const created = await db.get('SELECT * FROM customers WHERE id = ?', [info.lastInsertRowid]);
      return { status: 201, body: created };
    }

    if (parts[2] && parts[3] === 'restore' && method === 'POST') {
      await db.run('UPDATE customers SET deleted_at = NULL WHERE id = ?', [Number(parts[2])]);
      return { status: 200, body: { ok: true } };
    }

    if (parts[2] && method === 'GET') {
      const cust = await db.get('SELECT * FROM customers WHERE id = ?', [Number(parts[2])]);
      if (!cust) return { status: 404, body: { error: 'Pelanggan tidak ditemukan' } };
      const txs = await db.all('SELECT * FROM transactions WHERE customer_id = ? ORDER BY tx_date DESC', [
        Number(parts[2])
      ]);
      return { status: 200, body: { ...cust, transactions: txs } };
    }

    if (parts[2] && method === 'PUT') {
      const body = await readBody();
      const name = String(body.name || '').trim();
      if (!name) return { status: 400, body: { error: 'Nama pelanggan wajib diisi' } };
      await db.run('UPDATE customers SET name = ?, phone = ?, address = ?, notes = ? WHERE id = ?', [
        name,
        String(body.phone || '').trim(),
        String(body.address || '').trim(),
        String(body.notes || '').trim(),
        Number(parts[2])
      ]);
      const updated = await db.get('SELECT * FROM customers WHERE id = ?', [Number(parts[2])]);
      return { status: 200, body: updated };
    }

    if (parts[2] && method === 'DELETE') {
      const permanent = urlObj.searchParams.get('permanent') === '1';
      if (permanent) {
        await db.run('DELETE FROM customers WHERE id = ?', [Number(parts[2])]);
      } else {
        await db.run('UPDATE customers SET deleted_at = ? WHERE id = ?', [nowIso(), Number(parts[2])]);
      }
      return { status: 200, body: { ok: true } };
    }
  }

  // Transactions
  if (parts[1] === 'transactions') {
    if (!parts[2] && method === 'GET') {
      const status = urlObj.searchParams.get('status');
      const start = urlObj.searchParams.get('start');
      const end = urlObj.searchParams.get('end');
      const search = (urlObj.searchParams.get('q') || '').trim().toLowerCase();

      let sql = 'SELECT * FROM transactions WHERE 1=1';
      const params = [];
      if (status && status !== 'ALL') {
        sql += ' AND status = ?';
        params.push(status);
      }
      if (start) {
        sql += ' AND tx_date >= ?';
        params.push(`${start}T00:00:00`);
      }
      if (end) {
        sql += ' AND tx_date <= ?';
        params.push(`${end}T23:59:59`);
      }
      if (search) {
        sql += ' AND (LOWER(tx_number) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(notes) LIKE ?)';
        params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      }
      sql += ' ORDER BY tx_date DESC, id DESC';

      const rows = await db.all(sql, params);
      return { status: 200, body: rows };
    }

    if (!parts[2] && method === 'POST') {
      const body = await readBody();
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length === 0) return { status: 400, body: { error: 'Keranjang masih kosong' } };

      const settings = await db.get('SELECT * FROM store_settings WHERE id = 1');
      const txDate = body.tx_date || localDateTimeIso();
      const txNumber = body.tx_number || (await generateTxNumber(db, txDate));

      let customerName = String(body.customer_name || 'Umum').trim() || 'Umum';
      const customerId = body.customer_id ? Number(body.customer_id) : null;
      if (customerId) {
        const c = await db.get('SELECT id, name FROM customers WHERE id = ?', [customerId]);
        if (c) customerName = c.name;
      }

      let pmName = String(body.payment_method_name || 'Tunai').trim() || 'Tunai';
      const pmId = body.payment_method_id ? Number(body.payment_method_id) : null;
      if (pmId) {
        const p = await db.get('SELECT id, name FROM payment_methods WHERE id = ?', [pmId]);
        if (p) pmName = p.name;
      }

      let subtotal = 0;
      let discountTotal = 0;
      const preparedItems = items.map((item) => {
        const qty = Math.max(1, Number(item.qty || 1));
        const sellPrice = Math.max(0, Number(item.sell_price || 0));
        const buyPrice = Math.max(0, Number(item.buy_price || 0));
        const discPct = Math.max(0, Math.min(100, Number(item.discount_pct || 0)));
        const gross = sellPrice * qty;
        const discAmount = Math.round((gross * discPct) / 100);
        const lineSubtotal = gross - discAmount;
        subtotal += gross;
        discountTotal += discAmount;
        return {
          product_id: item.product_id ? Number(item.product_id) : null,
          product_name: String(item.product_name || 'Item'),
          unit_name: String(item.unit_name || 'Pcs'),
          qty,
          buy_price: buyPrice,
          sell_price: sellPrice,
          discount_pct: discPct,
          subtotal: lineSubtotal
        };
      });

      const extraDiscount = Math.max(0, Number(body.extra_discount || 0));
      discountTotal += extraDiscount;
      const grandTotal = Math.max(0, subtotal - discountTotal);

      let status = body.status || 'LUNAS';
      let paidAmount = Number(body.paid_amount ?? grandTotal);
      if (status === 'LUNAS') {
        paidAmount = grandTotal;
      } else if (status === 'BELUM_LUNAS') {
        paidAmount = 0;
      } else if (status === 'DP') {
        paidAmount = Math.max(0, Math.min(grandTotal, paidAmount));
        if (paidAmount >= grandTotal) status = 'LUNAS';
        if (paidAmount === 0) status = 'BELUM_LUNAS';
      }

      const paidDate = paidAmount > 0 ? txDate : null;
      const cashierName = String(body.cashier_name || settings.operator_name || 'Bayu');
      const notes = String(body.notes || '').trim();
      const ts = nowIso();

      try {
        const result = await db.transaction(async (tx) => {
          const txRes = await tx.run(
            `INSERT INTO transactions (
              tx_number, customer_id, customer_name, payment_method_id, payment_method_name,
              cashier_name, status, subtotal, discount_total, grand_total, paid_amount, notes, tx_date, paid_date, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              txNumber,
              customerId,
              customerName,
              pmId,
              pmName,
              cashierName,
              status,
              subtotal,
              discountTotal,
              grandTotal,
              paidAmount,
              notes,
              txDate,
              paidDate,
              ts
            ]
          );

          const txId = txRes.lastInsertRowid;
          for (const it of preparedItems) {
            await tx.run(
              `INSERT INTO transaction_items (
                transaction_id, product_id, product_name, unit_name, qty, buy_price, sell_price, discount_pct, subtotal
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                txId,
                it.product_id,
                it.product_name,
                it.unit_name,
                it.qty,
                it.buy_price,
                it.sell_price,
                it.discount_pct,
                it.subtotal
              ]
            );
            if (it.product_id) {
              if (!settings.allow_zero_stock) {
                const prod = await tx.get('SELECT stock, name FROM products WHERE id = ?', [it.product_id]);
                if (prod && Number(prod.stock) < it.qty) {
                  throw new Error(`Stok "${prod.name}" tidak mencukupi (tersedia: ${prod.stock})`);
                }
              }
              await tx.run('UPDATE products SET stock = stock - ? WHERE id = ?', [it.qty, it.product_id]);
            }
          }
          const fullTx = await tx.get('SELECT * FROM transactions WHERE id = ?', [txId]);
          const fullItems = await tx.all('SELECT * FROM transaction_items WHERE transaction_id = ?', [txId]);
          return { ...fullTx, items: fullItems };
        });

        return { status: 201, body: result };
      } catch (err) {
        return { status: 400, body: { error: err.message } };
      }
    }

    if (parts[2] && parts[3] === 'pay' && method === 'POST') {
      const body = await readBody();
      const txId = Number(parts[2]);
      const tx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
      if (!tx) return { status: 404, body: { error: 'Transaksi tidak ditemukan' } };
      const addPay = Math.max(0, Number(body.amount || 0));
      const newPaid = Math.min(Number(tx.grand_total), Number(tx.paid_amount) + addPay);
      const newStatus = newPaid >= Number(tx.grand_total) ? 'LUNAS' : newPaid > 0 ? 'DP' : 'BELUM_LUNAS';
      const paidDate = localDateTimeIso();

      await db.run(
        'UPDATE transactions SET paid_amount = ?, status = ?, paid_date = ?, payment_method_name = ? WHERE id = ?',
        [newPaid, newStatus, paidDate, body.payment_method_name || tx.payment_method_name, txId]
      );
      const updated = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
      const items = await db.all('SELECT * FROM transaction_items WHERE transaction_id = ?', [txId]);
      return { status: 200, body: { ...updated, items } };
    }

    if (parts[2] && method === 'GET') {
      const txId = Number(parts[2]);
      const tx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
      if (!tx) return { status: 404, body: { error: 'Transaksi tidak ditemukan' } };
      const items = await db.all('SELECT * FROM transaction_items WHERE transaction_id = ?', [txId]);
      return { status: 200, body: { ...tx, items } };
    }

    if (parts[2] && method === 'PUT') {
      const body = await readBody();
      const txId = Number(parts[2]);
      const existing = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
      if (!existing) return { status: 404, body: { error: 'Transaksi tidak ditemukan' } };

      const oldItems = await db.all('SELECT * FROM transaction_items WHERE transaction_id = ?', [txId]);
      const items = Array.isArray(body.items) ? body.items : null;

      try {
        const result = await db.transaction(async (tx) => {
          if (items && items.length > 0) {
            for (const oi of oldItems) {
              if (oi.product_id) {
                await tx.run('UPDATE products SET stock = stock + ? WHERE id = ?', [oi.qty, oi.product_id]);
              }
            }
            await tx.run('DELETE FROM transaction_items WHERE transaction_id = ?', [txId]);

            let subtotal = 0;
            let discountTotal = 0;
            for (const item of items) {
              const qty = Math.max(1, Number(item.qty || 1));
              const sellPrice = Math.max(0, Number(item.sell_price || 0));
              const buyPrice = Math.max(0, Number(item.buy_price || 0));
              const discPct = Math.max(0, Math.min(100, Number(item.discount_pct || 0)));
              const gross = sellPrice * qty;
              const discAmount = Math.round((gross * discPct) / 100);
              const lineSubtotal = gross - discAmount;
              subtotal += gross;
              discountTotal += discAmount;

              await tx.run(
                `INSERT INTO transaction_items (
                  transaction_id, product_id, product_name, unit_name, qty, buy_price, sell_price, discount_pct, subtotal
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                  txId,
                  item.product_id ? Number(item.product_id) : null,
                  String(item.product_name || 'Item'),
                  String(item.unit_name || 'Pcs'),
                  qty,
                  buyPrice,
                  sellPrice,
                  discPct,
                  lineSubtotal
                ]
              );
              if (item.product_id) {
                await tx.run('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, Number(item.product_id)]);
              }
            }

            const extraDisc = Math.max(0, Number(body.extra_discount || 0));
            discountTotal += extraDisc;
            const grandTotal = Math.max(0, subtotal - discountTotal);
            const status = body.status || existing.status;
            let paidAmount = body.paid_amount !== undefined ? Number(body.paid_amount) : Number(existing.paid_amount);
            if (status === 'LUNAS') paidAmount = grandTotal;
            if (status === 'BELUM_LUNAS') paidAmount = 0;

            await tx.run(
              `UPDATE transactions SET
                customer_id = ?, customer_name = ?, payment_method_id = ?, payment_method_name = ?,
                cashier_name = ?, status = ?, subtotal = ?, discount_total = ?, grand_total = ?,
                paid_amount = ?, notes = ?, tx_date = ?
              WHERE id = ?`,
              [
                body.customer_id ?? existing.customer_id,
                body.customer_name ?? existing.customer_name,
                body.payment_method_id ?? existing.payment_method_id,
                body.payment_method_name ?? existing.payment_method_name,
                body.cashier_name ?? existing.cashier_name,
                status,
                subtotal,
                discountTotal,
                grandTotal,
                paidAmount,
                body.notes ?? existing.notes,
                body.tx_date ?? existing.tx_date,
                txId
              ]
            );
          } else {
            await tx.run(
              `UPDATE transactions SET
                customer_id = ?, customer_name = ?, payment_method_id = ?, payment_method_name = ?,
                cashier_name = ?, status = ?, paid_amount = ?, notes = ?, tx_date = ?
              WHERE id = ?`,
              [
                body.customer_id ?? existing.customer_id,
                body.customer_name ?? existing.customer_name,
                body.payment_method_id ?? existing.payment_method_id,
                body.payment_method_name ?? existing.payment_method_name,
                body.cashier_name ?? existing.cashier_name,
                body.status ?? existing.status,
                body.paid_amount ?? existing.paid_amount,
                body.notes ?? existing.notes,
                body.tx_date ?? existing.tx_date,
                txId
              ]
            );
          }
          const updated = await tx.get('SELECT * FROM transactions WHERE id = ?', [txId]);
          const updatedItems = await tx.all('SELECT * FROM transaction_items WHERE transaction_id = ?', [txId]);
          return { ...updated, items: updatedItems };
        });
        return { status: 200, body: result };
      } catch (err) {
        return { status: 400, body: { error: err.message } };
      }
    }

    if (parts[2] && method === 'DELETE') {
      const txId = Number(parts[2]);
      const existing = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
      if (!existing) return { status: 404, body: { error: 'Transaksi tidak ditemukan' } };
      const items = await db.all('SELECT * FROM transaction_items WHERE transaction_id = ?', [txId]);

      try {
        await db.transaction(async (tx) => {
          for (const it of items) {
            if (it.product_id) {
              await tx.run('UPDATE products SET stock = stock + ? WHERE id = ?', [it.qty, it.product_id]);
            }
          }
          await tx.run('DELETE FROM transactions WHERE id = ?', [txId]);
        });
        return { status: 200, body: { ok: true } };
      } catch (err) {
        return { status: 400, body: { error: err.message } };
      }
    }
  }

  // Expenses
  if (parts[1] === 'expenses') {
    if (!parts[2] && method === 'GET') {
      const start = urlObj.searchParams.get('start');
      const end = urlObj.searchParams.get('end');
      const category = urlObj.searchParams.get('category');
      const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();

      let sql = 'SELECT * FROM expenses WHERE 1=1';
      const params = [];
      if (start) {
        sql += ' AND expense_date >= ?';
        params.push(`${start}T00:00:00`);
      }
      if (end) {
        sql += ' AND expense_date <= ?';
        params.push(`${end}T23:59:59`);
      }
      if (category && category !== 'Semua') {
        sql += ' AND category_name = ?';
        params.push(category);
      }
      if (q) {
        sql += ' AND (LOWER(title) LIKE ? OR LOWER(notes) LIKE ?)';
        params.push(`%${q}%`, `%${q}%`);
      }
      sql += ' ORDER BY expense_date DESC, id DESC';
      const rows = await db.all(sql, params);
      return { status: 200, body: rows };
    }

    if (!parts[2] && method === 'POST') {
      const body = await readBody();
      const title = String(body.title || '').trim();
      if (!title) return { status: 400, body: { error: 'Keterangan pengeluaran wajib diisi' } };
      const amount = Math.max(0, Number(body.amount || 0));
      let catName = String(body.category_name || 'Operasional Toko').trim();
      const catId = body.category_id ? Number(body.category_id) : null;
      if (catId) {
        const c = await db.get('SELECT id, name FROM expense_categories WHERE id = ?', [catId]);
        if (c) catName = c.name;
      }
      const expDate = body.expense_date || localDateTimeIso();
      const info = await db.run(
        'INSERT INTO expenses (title, category_id, category_name, amount, notes, expense_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [title, catId, catName, amount, String(body.notes || '').trim(), expDate, nowIso()]
      );
      const created = await db.get('SELECT * FROM expenses WHERE id = ?', [info.lastInsertRowid]);
      return { status: 201, body: created };
    }

    if (parts[2] && method === 'PUT') {
      const body = await readBody();
      const title = String(body.title || '').trim();
      if (!title) return { status: 400, body: { error: 'Keterangan pengeluaran wajib diisi' } };
      await db.run(
        'UPDATE expenses SET title = ?, category_id = ?, category_name = ?, amount = ?, notes = ?, expense_date = ? WHERE id = ?',
        [
          title,
          body.category_id ? Number(body.category_id) : null,
          String(body.category_name || 'Operasional Toko'),
          Math.max(0, Number(body.amount || 0)),
          String(body.notes || '').trim(),
          body.expense_date || localDateTimeIso(),
          Number(parts[2])
        ]
      );
      const updated = await db.get('SELECT * FROM expenses WHERE id = ?', [Number(parts[2])]);
      return { status: 200, body: updated };
    }

    if (parts[2] && method === 'DELETE') {
      await db.run('DELETE FROM expenses WHERE id = ?', [Number(parts[2])]);
      return { status: 200, body: { ok: true } };
    }
  }

  // Recap report
  if (pathname === '/api/reports/recap' && method === 'GET') {
    const start = urlObj.searchParams.get('start') || '2000-01-01';
    const end = urlObj.searchParams.get('end') || '2099-12-31';
    const sDt = `${start}T00:00:00`;
    const eDt = `${end}T23:59:59`;

    const txSummary = await db.get(
      `SELECT
        COUNT(*) AS total_count,
        COALESCE(SUM(grand_total), 0) AS total_omzet,
        COALESCE(SUM(paid_amount), 0) AS total_paid,
        COALESCE(SUM(CASE WHEN status = 'LUNAS' THEN 1 ELSE 0 END), 0) AS lunas_count,
        COALESCE(SUM(CASE WHEN status = 'BELUM_LUNAS' THEN 1 ELSE 0 END), 0) AS unpaid_count,
        COALESCE(SUM(CASE WHEN status = 'DP' THEN 1 ELSE 0 END), 0) AS dp_count
      FROM transactions
      WHERE tx_date >= ? AND tx_date <= ?`,
      [sDt, eDt]
    );

    const profitAgg = await db.get(
      `SELECT
        COALESCE(SUM(ti.qty), 0) AS total_qty,
        COALESCE(SUM((ti.sell_price * (1 - ti.discount_pct / 100.0) - ti.buy_price) * ti.qty), 0) AS gross_profit
      FROM transaction_items ti
      JOIN transactions t ON t.id = ti.transaction_id
      WHERE t.tx_date >= ? AND t.tx_date <= ?`,
      [sDt, eDt]
    );

    const expAgg = await db.get(
      'SELECT COALESCE(SUM(amount), 0) AS total_expense, COUNT(*) AS count FROM expenses WHERE expense_date >= ? AND expense_date <= ?',
      [sDt, eDt]
    );

    const byPayment = await db.all(
      `SELECT payment_method_name AS method, COUNT(*) AS count, COALESCE(SUM(grand_total), 0) AS total, COALESCE(SUM(paid_amount), 0) AS paid
       FROM transactions
       WHERE tx_date >= ? AND tx_date <= ?
       GROUP BY payment_method_name
       ORDER BY total DESC`,
      [sDt, eDt]
    );

    const topProducts = await db.all(
      `SELECT ti.product_name, SUM(ti.qty) AS qty, SUM(ti.subtotal) AS total
       FROM transaction_items ti
       JOIN transactions t ON t.id = ti.transaction_id
       WHERE t.tx_date >= ? AND t.tx_date <= ?
       GROUP BY ti.product_name
       ORDER BY qty DESC
       LIMIT 10`,
      [sDt, eDt]
    );

    const grossProfit = Math.round(Number(profitAgg?.gross_profit || 0));
    const totalExpense = Number(expAgg?.total_expense || 0);

    return {
      status: 200,
      body: {
        start,
        end,
        totalCount: Number(txSummary?.total_count || 0),
        totalOmzet: Number(txSummary?.total_omzet || 0),
        totalPaid: Number(txSummary?.total_paid || 0),
        totalUnpaid: Number(txSummary?.total_omzet || 0) - Number(txSummary?.total_paid || 0),
        lunasCount: Number(txSummary?.lunas_count || 0),
        unpaidCount: Number(txSummary?.unpaid_count || 0),
        dpCount: Number(txSummary?.dp_count || 0),
        totalQty: Number(profitAgg?.total_qty || 0),
        grossProfit,
        totalExpense,
        expenseCount: Number(expAgg?.count || 0),
        netProfit: grossProfit - totalExpense,
        byPayment: byPayment.map((r) => ({
          method: r.method,
          count: Number(r.count || 0),
          total: Number(r.total || 0),
          paid: Number(r.paid || 0)
        })),
        topProducts: topProducts.map((r) => ({
          product_name: r.product_name,
          qty: Number(r.qty || 0),
          total: Number(r.total || 0)
        }))
      }
    };
  }

  // Backup & Restore
  if (pathname === '/api/backup' && method === 'GET') {
    const storeRow = await db.get('SELECT * FROM store_settings WHERE id = 1');
    const dump = {
      exported_at: new Date().toISOString(),
      store_settings: storeRow,
      units: await db.all('SELECT * FROM units'),
      categories: await db.all('SELECT * FROM categories'),
      expense_categories: await db.all('SELECT * FROM expense_categories'),
      payment_methods: await db.all('SELECT * FROM payment_methods'),
      products: await db.all('SELECT * FROM products'),
      customers: await db.all('SELECT * FROM customers'),
      transactions: await db.all('SELECT * FROM transactions'),
      transaction_items: await db.all('SELECT * FROM transaction_items'),
      expenses: await db.all('SELECT * FROM expenses')
    };
    return { status: 200, body: dump };
  }

  if (pathname === '/api/restore' && method === 'POST') {
    const body = await readBody();
    if (!body || !body.store_settings) {
      return { status: 400, body: { error: 'File backup tidak valid' } };
    }
    try {
      await db.transaction(async (tx) => {
        await tx.run('DELETE FROM transaction_items');
        await tx.run('DELETE FROM transactions');
        await tx.run('DELETE FROM expenses');
        await tx.run('DELETE FROM products');
        await tx.run('DELETE FROM customers');
        await tx.run('DELETE FROM units');
        await tx.run('DELETE FROM categories');
        await tx.run('DELETE FROM expense_categories');
        await tx.run('DELETE FROM payment_methods');

        const s = body.store_settings;
        await tx.run(
          `UPDATE store_settings SET
            name = ?, address = ?, phone = ?, website = ?, operator_name = ?,
            footer1 = ?, footer2 = ?, logo_data = ?, signature_data = ?,
            paper_size = ?, auto_print = ?, allow_zero_stock = ?,
            tx_number_format = ?, tx_prefix = ?, show_deleted_products = ?,
            show_deleted_customers = ?, language = ?, theme = ?,
            pin_enabled = ?, pin_code = ?
          WHERE id = 1`,
          [
            s.name || 'Nagasaki Motor',
            s.address || '',
            s.phone || '',
            s.website || '',
            s.operator_name || 'Bayu',
            s.footer1 || '',
            s.footer2 || '',
            s.logo_data || '',
            s.signature_data || '',
            s.paper_size || '80mm',
            s.auto_print ? 1 : 0,
            s.allow_zero_stock ? 1 : 0,
            s.tx_number_format || 'DD-MM/SEQ',
            s.tx_prefix || '',
            s.show_deleted_products ? 1 : 0,
            s.show_deleted_customers ? 1 : 0,
            s.language || 'id',
            s.theme || 'light',
            s.pin_enabled ? 1 : 0,
            s.pin_code || ''
          ]
        );

        for (const u of body.units || []) await tx.run('INSERT INTO units (id, name) VALUES (?, ?)', [u.id, u.name]);
        for (const c of body.categories || []) await tx.run('INSERT INTO categories (id, name) VALUES (?, ?)', [c.id, c.name]);
        for (const ec of body.expense_categories || []) {
          await tx.run('INSERT INTO expense_categories (id, name) VALUES (?, ?)', [ec.id, ec.name]);
        }
        for (const pm of body.payment_methods || []) {
          await tx.run('INSERT INTO payment_methods (id, name) VALUES (?, ?)', [pm.id, pm.name]);
        }
        for (const p of body.products || []) {
          await tx.run(
            `INSERT INTO products (id, sku, name, category_id, unit_id, buy_price, sell_price, discount_pct, stock, min_stock, deleted_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              p.id,
              p.sku,
              p.name,
              p.category_id,
              p.unit_id,
              p.buy_price,
              p.sell_price,
              p.discount_pct,
              p.stock,
              p.min_stock,
              p.deleted_at,
              p.created_at || nowIso(),
              p.updated_at || nowIso()
            ]
          );
        }
        for (const c of body.customers || []) {
          await tx.run(
            'INSERT INTO customers (id, name, phone, address, notes, deleted_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [c.id, c.name, c.phone, c.address, c.notes, c.deleted_at, c.created_at || nowIso()]
          );
        }
        for (const t of body.transactions || []) {
          await tx.run(
            `INSERT INTO transactions (id, tx_number, customer_id, customer_name, payment_method_id, payment_method_name, cashier_name, status, subtotal, discount_total, grand_total, paid_amount, notes, tx_date, paid_date, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              t.id,
              t.tx_number,
              t.customer_id,
              t.customer_name,
              t.payment_method_id,
              t.payment_method_name,
              t.cashier_name,
              t.status,
              t.subtotal,
              t.discount_total,
              t.grand_total,
              t.paid_amount,
              t.notes,
              t.tx_date,
              t.paid_date,
              t.created_at || nowIso()
            ]
          );
        }
        for (const ti of body.transaction_items || []) {
          await tx.run(
            `INSERT INTO transaction_items (id, transaction_id, product_id, product_name, unit_name, qty, buy_price, sell_price, discount_pct, subtotal)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              ti.id,
              ti.transaction_id,
              ti.product_id,
              ti.product_name,
              ti.unit_name,
              ti.qty,
              ti.buy_price,
              ti.sell_price,
              ti.discount_pct,
              ti.subtotal
            ]
          );
        }
        for (const e of body.expenses || []) {
          await tx.run(
            `INSERT INTO expenses (id, title, category_id, category_name, amount, notes, expense_date, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [e.id, e.title, e.category_id, e.category_name, e.amount, e.notes, e.expense_date, e.created_at || nowIso()]
          );
        }
      });
      await db.resetSequences();
      return { status: 200, body: { ok: true } };
    } catch (err) {
      return { status: 400, body: { error: err.message } };
    }
  }

  return { status: 404, body: { error: 'Endpoint tidak ditemukan' } };
}

module.exports = {
  handleApiRequest,
  getLanUrls
};
