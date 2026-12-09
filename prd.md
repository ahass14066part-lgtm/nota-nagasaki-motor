# PRD: Aplikasi Nota & POS — Nagasaki Motor (Reverse-PRD)

================================================================================
ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT SISTEM BERJALAN)
================================================================================

## 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** Aplikasi Nota & POS — Nagasaki Motor
- **Masalah yang Diselesaikan:** Memudahkan pencatatan transaksi penjualan (POS), pembuatan & cetak/kirim nota (struk thermal maupun gambar PNG/WhatsApp), pemantauan piutang (Belum Lunas & DP), manajemen stok barang, data pelanggan, serta pencatatan pengeluaran toko yang bisa diakses sinkron dari **HP dan Laptop** (baik secara lokal maupun **online** dengan database cloud), lengkap dengan **Light Mode & Dark Mode**.

## 2. Peran Pengguna
- **Pemilik / Admin Toko:** Mengatur profil toko, logo, tanda tangan digital, master barang/kategori/satuan/metode bayar, melihat rekapan laba bersih, mengelola backup/restore, serta mengaktifkan Kunci PIN Kasir untuk keamanan versi online.
- **Kasir / Operator (default: `Bayu`):** Menjalankan transaksi P.O.S, menerima pelunasan/DP, mencetak atau membagikan nota ke pelanggan, dan mencatat pengeluaran operasional harian.

## 3. Arsitektur & Lingkungan Kerja
- **Frontend:** Vanilla HTML/CSS/JS SPA + PWA (`public/index.html`, `public/css/styles.css`, `public/js/api.js`, `public/js/qr.js`, `public/js/receipt.js`, `public/js/app.js`, `public/manifest.json`, `public/sw.js`).
- **Backend Dual-Mode:**
  - **Mode Online (Vercel):** `api/index.mjs` (Web API handler `GET/POST/PUT/DELETE`) + `vercel.json` routing `/api/*` + `public/` static CDN.
  - **Mode Lokal (Windows/LAN):** `server.js` (Node.js `http` di port `3000`, binding `0.0.0.0` agar bisa diakses Laptop & HP satu WiFi) + launcher `BUKA_APP_NAGASAKI.vbs`, `JALANKAN_APP_NOTA.bat`, `BUAT_SHORTCUT_DESKTOP.bat`.
- **Database Dual-Mode (`db-adapter.js`):**
  - **Online:** Neon Serverless PostgreSQL (`@neondatabase/serverless`) via `DATABASE_URL` / `POSTGRES_URL` / `DATABASE_URL_POOLED`.
  - **Lokal:** SQLite (`node:sqlite` -> `nota_data.sqlite`).

## 4. Alur Kerja Aplikasi
1. Buka aplikasi (via URL Vercel online, atau `JALANKAN_APP_NOTA.bat` / shortcut Desktop di lokal). Jika **Kunci PIN Kasir** aktif, masukkan PIN terlebih dahulu.
2. Dari **Beranda**, pantau ringkasan `Estimasi hari ini` (Keuntungan, Transaksi, Item terjual) dan grafik 7 hari terakhir.
3. Masuk ke **P.O.S (`Transaksi Baru`)** → pilih produk atau tambah item manual/jasa → pilih pelanggan, metode bayar, dan status (`LUNAS` / `DP` / `BELUM_LUNAS`) → **Simpan & Buat Nota**.
4. Pada halaman **Detil Transaksi (Nota)** → **Print Struk** (`58mm`/`80mm`/`A4`), **Simpan Gambar PNG**, **Kirim WhatsApp**, atau **Print Thermal Bluetooth**.
5. Kelola riwayat & pelunasan di **Laporan / Daftar Transaksi**, stok di **Barang**, data kontak di **Pelanggan**, biaya toko di **Pengeluaran**, serta tema **Dark Mode** dan konfigurasi toko di **Pengaturan**.

## 5. Desain Basis Data (Skema Eksisting)
- `store_settings`: `id`, `name`, `address`, `phone`, `website`, `operator_name`, `footer1`, `footer2`, `logo_data`, `signature_data`, `paper_size`, `auto_print`, `allow_zero_stock`, `tx_number_format`, `tx_prefix`, `show_deleted_products`, `show_deleted_customers`, `language`, `theme`, `pin_enabled`, `pin_code`.
- `units`: `id`, `name` (`Pcs`, `Kg`, `Gr`, `Dus`, `Set`).
- `categories`: `id`, `name` (`HGP`, `Part`, `Lainnya`, `Minuman`, `Makanan`).
- `expense_categories`: `id`, `name`.
- `payment_methods`: `id`, `name` (`BCA`, `Tunai`, `QRIS`).
- `products`: `id`, `sku`, `name`, `category_id`, `unit_id`, `buy_price`, `sell_price`, `discount_pct`, `stock`, `min_stock`, `deleted_at`, `created_at`, `updated_at`.
- `customers`: `id`, `name`, `phone`, `address`, `notes`, `deleted_at`, `created_at`.
- `transactions`: `id`, `tx_number`, `customer_id`, `customer_name`, `payment_method_id`, `payment_method_name`, `cashier_name`, `status`, `subtotal`, `discount_total`, `grand_total`, `paid_amount`, `notes`, `tx_date`, `paid_date`, `created_at`.
- `transaction_items`: `id`, `transaction_id`, `product_id`, `product_name`, `unit_name`, `qty`, `buy_price`, `sell_price`, `discount_pct`, `subtotal`.
- `expenses`: `id`, `title`, `category_id`, `category_name`, `amount`, `notes`, `expense_date`, `created_at`.

## 6. Aturan Validasi & Logika Khusus
- Nomor transaksi dibuat otomatis secara sekuensial di backend (`generateTxNumber` dengan pola `DD-MM/000001`, `YYYYMM-000001`, atau `NOTA/DDMM-000001`).
- Mutasi stok pada transaksi baru, edit transaksi, dan hapus transaksi dibungkus transaksi database (`BEGIN/COMMIT/ROLLBACK`) agar stok tidak bocor.
- Jika `allow_zero_stock = 0`, transaksi gagal jika stok tidak mencukupi.
- Soft-delete (`deleted_at`) untuk Barang dan Pelanggan dengan opsi tampilkan/pulihkan.
- Pada mode Vercel tanpa `DATABASE_URL`, backend mengembalikan status `503` (`DB_NOT_CONFIGURED`) agar pengguna diarahkan memasang Neon Postgres.

## 7. Rencana Antarmuka
- **Tema:** Light Mode (oranye `#F2541B` + kartu putih) & Dark Mode (`[data-theme="dark"]` slate gelap + aksen oranye).
- **Navigasi:** Responsif HP (top bar + sticky bottom POS bar + FAB) dan Laptop (sidebar kiri + split-pane POS).
- **Halaman:** Beranda, P.O.S, Daftar Transaksi, Detail Transaksi, Detil Nota/Struk, Rekapan, Daftar Barang, Pelanggan, Pengeluaran, Pengaturan & Pengaturan Tambahan.

## 8. Kriteria Pengujian
- Beranda menampilkan metrik hari ini dan toggle Dark Mode berfungsi di semua halaman.
- Transaksi baru mengurangi stok, menghasilkan nomor nota otomatis, dan bisa dicetak / diunduh sebagai PNG / dibagikan ke WhatsApp.
- Aplikasi bisa dibuka dari HP dan Laptop secara bersamaan dengan data sinkron di database.

================================================================================
ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)
================================================================================
- **Status Arsitektur Aktif:** Dual-mode Web + PWA (`public/`) dengan backend Node.js terpadu (`api-handler.js`) yang berjalan di Vercel Functions (`api/index.mjs`) maupun server lokal (`server.js`).
- **Database Aktif:** Dual-adapter `db-adapter.js` (otomatis Neon Serverless PostgreSQL jika `DATABASE_URL`/`POSTGRES_URL` ada, atau SQLite `nota_data.sqlite` untuk lokal).
- **Fitur Keamanan:** Kunci PIN Kasir (`pin_enabled`, `pin_code`, endpoint `/api/auth/verify-pin`) tersimpan di `store_settings`.
- **Log Pembaruan Resmi:**
  - v1.0: Pembuatan aplikasi Nota & POS Nagasaki Motor responsif HP/Laptop + Dark Mode + SQLite lokal.
  - v1.1: Penambahan PWA PNG icons, offline QR Code (`qr.js`), dan launcher Desktop Windows (`BUKA_APP_NAGASAKI.vbs`, `BUAT_SHORTCUT_DESKTOP.bat`).
  - v2.0: Upgrade ke arsitektur Online Vercel + Neon Postgres (`db-adapter.js`, `api-handler.js`, `api/index.mjs`, `vercel.json`, `DEPLOY_ONLINE.bat`) + Kunci PIN Kasir.
  - v2.0.1: Perbaikan `DEPLOY_ONLINE.bat` agar menautkan nama project lowercase eksplisit (`nota-nagasaki-motor`), menyambungkan resource Neon `neon-celeste-brush`, dan memperbaiki karakter `&` pada output CMD.
  - v2.1: Perbaikan cetak logo di seluruh jalur (Browser Print `img.decode()` + `@media print` `print-color-adjust: exact` + SVG ukuran eksplisit, logo & tanda tangan pada ekspor PNG, dan bitmap raster ESC/POS `GS v 0`), serta dukungan printer Bluetooth multi-UUID BLE + fallback RawBT Android untuk printer Bluetooth Classic SPP.
  - v2.2: Dukungan penuh printer V-TEC (RawBT Intent Android sinkron dengan preload logo, Nordic UART BLE `6e400001-...`, serta Web Serial Port COM/USB untuk Laptop Windows).
  - v2.3: Project Android APK Native (`android/`) dengan WebView + jembatan Bluetooth Classic SPP (`MainActivity.java` `AndroidPrinter`), halaman `Printer Bluetooth` persis gambar (izin Bluetooth, status nyala/mati, daftar perangkat + MAC + tombol Hubungkan), serta GitHub Actions builder (`.github/workflows/build-apk.yml`).
  - v2.4: Halaman `Ringkasan` (edit item keranjang, harga coret, diskon per item, Modal & Laba per item dan total, pemilih Customer & Waktu Transaksi, `Bayar Nanti` & `Bayar`) serta modal `Diskon Global` (`%` atau `Rp`) yang diselaraskan dengan rumus laba di Beranda & Rekapan (`api-handler.js`).
  - v2.5: Stepper inline `− qty +` & sorotan kartu produk aktif di P.O.S, tombol `🗑️` hapus keranjang di bar bawah P.O.S, tombol `Kosongkan Keranjang` dengan modal konfirmasi kustom & area `Keterangan` multi-baris di `Ringkasan`, serta ikon SVG vektor untuk `Diskon Global` dan `Bayar`.
  - v2.6: Penggantian ikon awal aplikasi (Launcher APK Android `ic_launcher.png`, ikon PWA `icon-192.png` / `icon-512.png`, dan favicon `icon.svg`) menjadi desain gambar printer kasir/struk bertema oranye-putih (`#F2541B`), dengan tetap mempertahankan logo toko `NG / Nagasaki Motor` di Home & cetak struk (`receipt.js`).
  - v2.7: Ekspor gambar nota & kirim WhatsApp langsung sebagai file `.jpg` (`receipt.js` `buildReceiptCanvas` yang sudah menyelaraskan `Total Diskon`, diskon per item, dan `Sisa Tagihan`) lewat bridge native Android (`MainActivity.shareImageToWhatsApp` + `ReceiptFileProvider`), Web Share API (`navigator.share({ files })`) di browser HP, serta auto-unduh + salin clipboard di desktop.
