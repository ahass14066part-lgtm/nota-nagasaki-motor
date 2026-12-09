window.ReceiptTools = (function () {
  const { escapeHtml, formatRp, formatDateTime, showToast } = window.AppApi;

  const DEFAULT_LOGO_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" width="78" height="78" viewBox="0 0 128 128">
      <circle cx="64" cy="64" r="60" fill="#ffffff"/>
      <path d="M26 74 L26 36 L44 64 L44 36" fill="none" stroke="#185abd" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M98 44 C86 30 62 32 56 50 C50 68 68 84 86 78 C96 74 102 64 96 56 L78 56" fill="none" stroke="#d92b2b" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="80" cy="30" r="5" fill="#185abd"/>
      <text x="64" y="102" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="13" fill="#185abd">nagasaki motor</text>
    </svg>
  `;

  const BLE_PRINTER_SERVICES = [
    '000018f0-0000-1000-8000-00805f9b34fb',
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
    'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    '0000ffe0-0000-1000-8000-00805f9b34fb',
    '0000ff00-0000-1000-8000-00805f9b34fb',
    '0000ae30-0000-1000-8000-00805f9b34fb',
    '00001101-0000-1000-8000-00805f9b34fb'
  ];

  let bleState = {
    device: null,
    characteristic: null,
    name: ''
  };

  let serialState = {
    port: null,
    name: ''
  };

  let cachedLogoKey = '';
  let cachedLogoRaster = new Uint8Array(0);
  let cachedCompactLogoRaster = new Uint8Array(0);

  function getLogoDataUrl(settings) {
    if (settings?.logo_data) return settings.logo_data;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(DEFAULT_LOGO_SVG.trim());
  }

  function getLogoHtml(settings) {
    if (settings?.logo_data) {
      return `<img src="${settings.logo_data}" alt="Logo" width="78" height="78" />`;
    }
    return DEFAULT_LOGO_SVG;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function statusLabel(status) {
    if (status === 'LUNAS') return { text: 'LUNAS', color: '#16a34a' };
    if (status === 'DP') return { text: 'BAYAR SEBAGIAN (DP)', color: '#d97706' };
    return { text: 'BELUM LUNAS', color: '#dc2626' };
  }

  function renderReceiptHtml(tx, settings) {
    const items = tx.items || [];
    const totalQty = items.reduce((s, it) => s + Number(it.qty || 0), 0);
    const st = statusLabel(tx.status);
    const sisa = Math.max(0, Number(tx.grand_total || 0) - Number(tx.paid_amount || 0));

    return `
      <div class="receipt-paper">
        <div class="receipt-logo-wrap">${getLogoHtml(settings)}</div>
        <div class="receipt-store-name">${escapeHtml(settings.name || 'Nagasaki Motor')}</div>
        ${settings.address ? `<div class="receipt-store-sub">${escapeHtml(settings.address)}</div>` : ''}
        ${settings.phone ? `<div class="receipt-store-sub">${escapeHtml(settings.phone)}</div>` : ''}
        ${settings.website ? `<div class="receipt-store-sub">${escapeHtml(settings.website)}</div>` : ''}

        <div class="receipt-meta">
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">Waktu Transaksi</span>
            <span class="receipt-meta-val">${escapeHtml(formatDateTime(tx.tx_date))}</span>
          </div>
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">Metode Pembayaran</span>
            <span class="receipt-meta-val">${escapeHtml(tx.payment_method_name || '-')}</span>
          </div>
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">No. Transaksi</span>
            <span class="receipt-meta-val">${escapeHtml(tx.tx_number)} <span style="color:${st.color};margin-left:4px;">${st.text}</span></span>
          </div>
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">Tgl Pembayaran</span>
            <span class="receipt-meta-val">${tx.paid_date ? escapeHtml(formatDateTime(tx.paid_date)) : '-'}</span>
          </div>
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">Kepada</span>
            <span class="receipt-meta-val">${escapeHtml(tx.customer_name || 'Umum')}</span>
          </div>
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">Kasir</span>
            <span class="receipt-meta-val">${escapeHtml(tx.cashier_name || settings.operator_name || '-')}</span>
          </div>
        </div>

        <div class="receipt-table-head">
          <div style="display:flex;gap:14px;">
            <span style="width:22px;">No</span>
            <span>Produk</span>
          </div>
          <span>Sub Total</span>
        </div>

        <div>
          ${items
            .map(
              (it, idx) => `
            <div class="receipt-item-row">
              <div style="display:flex;gap:14px;min-width:0;flex:1;">
                <span style="width:22px;color:#6b7280;flex-shrink:0;">${idx + 1}</span>
                <div style="min-width:0;">
                  <div style="font-weight:700;color:#111827;">${escapeHtml(it.product_name)}</div>
                  <div style="font-size:12px;color:#6b7280;margin-top:2px;">
                    ${it.qty} ${escapeHtml(it.unit_name || 'Pcs')} x ${formatRp(it.sell_price)}${
                      Number(it.discount_pct || 0) > 0 ? ` (-${it.discount_pct}%)` : ''
                    }
                  </div>
                </div>
              </div>
              <div style="font-weight:600;color:#111827;white-space:nowrap;">${formatRp(it.subtotal)}</div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="receipt-divider"></div>

        <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">Subtotal Produk</span>
            <span class="receipt-meta-val">${formatRp(tx.subtotal)}</span>
          </div>
          ${
            Number(tx.discount_total || 0) > 0
              ? `<div class="receipt-meta-row">
                  <span class="receipt-meta-label">Total Diskon</span>
                  <span class="receipt-meta-val" style="color:#dc2626;">-${formatRp(tx.discount_total)}</span>
                </div>`
              : ''
          }
          <div class="receipt-meta-row" style="font-size:16px;margin-top:2px;">
            <span style="font-weight:800;color:#111827;">${totalQty} Qty, ${items.length} Item</span>
            <span style="font-weight:800;color:#111827;">${formatRp(tx.grand_total)}</span>
          </div>
          <div class="receipt-meta-row">
            <span class="receipt-meta-label">Dibayar</span>
            <span class="receipt-meta-val">${formatRp(tx.paid_amount)}</span>
          </div>
          ${
            sisa > 0
              ? `<div class="receipt-meta-row">
                  <span class="receipt-meta-label" style="color:#dc2626;font-weight:700;">Sisa Tagihan</span>
                  <span class="receipt-meta-val" style="color:#dc2626;">${formatRp(sisa)}</span>
                </div>`
              : ''
          }
        </div>

        ${tx.notes ? `<div class="receipt-footer" style="font-style:italic;">Ket: ${escapeHtml(tx.notes)}</div>` : ''}
        ${settings.footer1 ? `<div class="receipt-footer">${escapeHtml(settings.footer1)}</div>` : ''}
        ${settings.footer2 ? `<div class="receipt-footer" style="margin-top:4px;">${escapeHtml(settings.footer2)}</div>` : ''}
        ${
          settings.signature_data
            ? `<div style="margin-top:16px;text-align:right;">
                <div style="font-size:11px;color:#6b7280;margin-bottom:4px;">Hormat Kami,</div>
                <img src="${settings.signature_data}" alt="Tanda Tangan" style="max-height:56px;max-width:160px;object-fit:contain;" />
              </div>`
            : ''
        }
      </div>
    `;
  }

  async function printReceipt(tx, settings) {
    const area = document.getElementById('print-area');
    if (!area) return;
    const size = settings?.paper_size || '80mm';
    area.innerHTML = `<div class="print-paper-${size}">${renderReceiptHtml(tx, settings)}</div>`;

    const imgs = Array.from(area.querySelectorAll('img'));
    await Promise.all(
      imgs.map(async (img) => {
        if (!img.complete) {
          await new Promise((res) => {
            img.onload = res;
            img.onerror = res;
          });
        }
        if (img.decode) {
          try {
            await img.decode();
          } catch (e) {}
        }
      })
    );

    requestAnimationFrame(() => {
      setTimeout(() => {
        if (window.AndroidPrinter && window.AndroidPrinter.printWebPage) {
          window.AndroidPrinter.printWebPage(`Nota-${tx.tx_number || 'Nagasaki'}`);
        } else {
          window.print();
        }
      }, 80);
    });
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || '').split(' ');
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  async function buildReceiptCanvas(tx, settings) {
    const items = tx.items || [];
    const width = 720;
    const pad = 42;
    const innerW = width - pad * 2;

    const [logoImg, sigImg] = await Promise.all([
      loadImage(getLogoDataUrl(settings)),
      loadImage(settings.signature_data || '')
    ]);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 20px sans-serif';

    let itemLines = 0;
    items.forEach((it) => {
      const wrapped = wrapCanvasText(ctx, it.product_name, innerW - 210);
      itemLines += wrapped.length * 26 + 34;
    });

    const discountTotal = Number(tx.discount_total || 0);
    const sisa = Math.max(0, Number(tx.grand_total || 0) - Number(tx.paid_amount || 0));
    const logoSpace = logoImg ? 130 : 0;
    const sigSpace = sigImg ? 110 : 0;
    const extraRowsSpace = (discountTotal > 0 ? 34 : 0) + (sisa > 0 ? 34 : 0);
    const height =
      540 +
      logoSpace +
      itemLines +
      extraRowsSpace +
      (settings.footer1 ? 40 : 0) +
      (settings.footer2 ? 32 : 0) +
      (tx.notes ? 36 : 0) +
      sigSpace;
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    let y = 36;

    if (logoImg) {
      const maxLogo = 112;
      const ratio = Math.min(maxLogo / (logoImg.width || 112), maxLogo / (logoImg.height || 112));
      const dw = Math.round((logoImg.width || 112) * ratio);
      const dh = Math.round((logoImg.height || 112) * ratio);
      ctx.drawImage(logoImg, (width - dw) / 2, y, dw, dh);
      y += dh + 26;
    } else {
      y += 8;
    }

    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(settings.name || 'Nagasaki Motor', width / 2, y);
    y += 30;

    ctx.fillStyle = '#4b5563';
    ctx.font = '18px sans-serif';
    if (settings.address) {
      ctx.fillText(settings.address, width / 2, y);
      y += 24;
    }
    if (settings.phone) {
      ctx.fillText(settings.phone, width / 2, y);
      y += 24;
    }

    y += 22;
    const st = statusLabel(tx.status);
    const metaRows = [
      ['Waktu Transaksi', formatDateTime(tx.tx_date), '#111827'],
      ['Metode Pembayaran', tx.payment_method_name || '-', '#111827'],
      ['No. Transaksi', `${tx.tx_number}  ${st.text}`, st.color],
      ['Tgl Pembayaran', tx.paid_date ? formatDateTime(tx.paid_date) : '-', '#111827'],
      ['Kepada', tx.customer_name || 'Umum', '#111827'],
      ['Kasir', tx.cashier_name || settings.operator_name || '-', '#111827']
    ];

    for (const [lbl, val, col] of metaRows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6b7280';
      ctx.font = '18px sans-serif';
      ctx.fillText(lbl, pad, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = col;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(val, width - pad, y);
      y += 29;
    }

    y += 14;
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
    y += 26;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('No', pad, y);
    ctx.fillText('Produk', pad + 44, y);
    ctx.textAlign = 'right';
    ctx.fillText('Sub Total', width - pad, y);
    y += 14;

    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
    y += 28;

    items.forEach((it, idx) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6b7280';
      ctx.font = '19px sans-serif';
      ctx.fillText(String(idx + 1), pad, y);

      ctx.fillStyle = '#111827';
      ctx.font = 'bold 19px sans-serif';
      const lines = wrapCanvasText(ctx, it.product_name, innerW - 210);
      lines.forEach((ln, lIdx) => {
        ctx.fillText(ln, pad + 44, y + lIdx * 24);
      });

      ctx.textAlign = 'right';
      ctx.font = '600 19px sans-serif';
      ctx.fillText(formatRp(it.subtotal), width - pad, y);

      y += lines.length * 24;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6b7280';
      ctx.font = '17px sans-serif';
      const discTag = Number(it.discount_pct || 0) > 0 ? ` (-${it.discount_pct}%)` : '';
      ctx.fillText(`${it.qty} ${it.unit_name || 'Pcs'} x ${formatRp(it.sell_price)}${discTag}`, pad + 44, y);
      y += 30;
    });

    y += 6;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
    y += 30;

    const totalQty = items.reduce((s, it) => s + Number(it.qty || 0), 0);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6b7280';
    ctx.font = '19px sans-serif';
    ctx.fillText('Subtotal Produk', pad, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(formatRp(tx.subtotal), width - pad, y);
    y += 34;

    if (discountTotal > 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6b7280';
      ctx.font = '19px sans-serif';
      ctx.fillText('Total Diskon', pad, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(`-${formatRp(discountTotal)}`, width - pad, y);
      y += 34;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`${totalQty} Qty, ${items.length} Item`, pad, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatRp(tx.grand_total), width - pad, y);
    y += 32;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#6b7280';
    ctx.font = '19px sans-serif';
    ctx.fillText('Dibayar', pad, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(formatRp(tx.paid_amount), width - pad, y);
    y += sisa > 0 ? 32 : 42;

    if (sisa > 0) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText('Sisa Tagihan', pad, y);
      ctx.textAlign = 'right';
      ctx.fillText(formatRp(sisa), width - pad, y);
      y += 42;
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#374151';
    ctx.font = '18px sans-serif';
    if (tx.notes) {
      ctx.fillText(`Ket: ${tx.notes}`, width / 2, y);
      y += 28;
    }
    if (settings.footer1) {
      ctx.fillText(settings.footer1, width / 2, y);
      y += 26;
    }
    if (settings.footer2) {
      ctx.fillText(settings.footer2, width / 2, y);
      y += 26;
    }

    if (sigImg) {
      y += 10;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6b7280';
      ctx.font = '16px sans-serif';
      ctx.fillText('Hormat Kami,', width - pad, y);
      y += 8;
      const maxSigW = 200;
      const maxSigH = 72;
      const ratio = Math.min(maxSigW / (sigImg.width || 200), maxSigH / (sigImg.height || 72));
      const sw = Math.round((sigImg.width || 200) * ratio);
      const sh = Math.round((sigImg.height || 72) * ratio);
      ctx.drawImage(sigImg, width - pad - sw, y, sw, sh);
    }

    return canvas;
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => resolve(blob), mime, quality);
      } else {
        resolve(null);
      }
    });
  }

  async function downloadReceiptPng(tx, settings) {
    try {
      const canvas = await buildReceiptCanvas(tx, settings);
      const safeNum = String(tx.tx_number || 'Nota').replace(/[^a-zA-Z0-9_-]/g, '_');
      const link = document.createElement('a');
      link.download = `Nota-${safeNum}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.92);
      link.click();
      showToast('Gambar nota JPG berhasil diunduh', 'success');
    } catch (err) {
      showToast('Gagal membuat gambar nota: ' + err.message, 'error');
    }
  }

  async function shareWhatsApp(tx, settings) {
    try {
      const canvas = await buildReceiptCanvas(tx, settings);
      const safeNum = String(tx.tx_number || 'Nota').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `Nota-${safeNum}.jpg`;
      const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const caption = `Nota ${tx.tx_number || ''} - ${settings.name || 'Nagasaki Motor'} (${formatRp(tx.grand_total)})`;

      if (window.AndroidPrinter && typeof window.AndroidPrinter.shareImageToWhatsApp === 'function') {
        const rawRes = window.AndroidPrinter.shareImageToWhatsApp(jpgDataUrl, fileName, caption);
        const res = JSON.parse(rawRes || '{}');
        if (res.ok) {
          showToast('Membuka WhatsApp dengan nota JPG...', 'success');
          return;
        }
        throw new Error(res.error || 'Gagal membagikan nota JPG ke WhatsApp');
      }

      const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
      if (jpgBlob && navigator.share && navigator.canShare) {
        const jpgFile = new File([jpgBlob], fileName, { type: 'image/jpeg' });
        if (navigator.canShare({ files: [jpgFile] })) {
          await navigator.share({
            files: [jpgFile],
            title: fileName,
            text: caption
          });
          showToast('Silakan pilih WhatsApp untuk mengirim nota JPG', 'success');
          return;
        }
      }

      // Desktop / fallback browser: download JPG & try copying PNG to clipboard for instant Ctrl+V in WhatsApp Web
      let copied = false;
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          const pngBlob = await canvasToBlob(canvas, 'image/png', 1);
          if (pngBlob) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
            copied = true;
          }
        } catch (e) {}
      }

      const link = document.createElement('a');
      link.download = fileName;
      link.href = jpgDataUrl;
      link.click();

      if (window.AndroidPrinter) {
        showToast('Nota JPG disimpan ke Downloads. Update APK terbaru untuk kirim langsung ke WhatsApp.', 'success');
      } else {
        showToast(
          copied
            ? 'Nota JPG diunduh & disalin. Tekan Ctrl+V di WhatsApp Web untuk kirim!'
            : 'Nota JPG diunduh. Lampirkan file tersebut di WhatsApp.',
          'success'
        );
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      showToast('Gagal kirim nota JPG: ' + err.message, 'error');
    }
  }

  function imageToEscPosRaster(img, maxW = 160) {
    if (!img) return new Uint8Array(0);
    const scale = Math.min(1, maxW / (img.width || maxW));
    const rawW = Math.max(8, Math.round((img.width || maxW) * scale));
    const width = Math.ceil(rawW / 8) * 8;
    const height = Math.max(8, Math.round((img.height || maxW) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, Math.floor((width - rawW) / 2), 0, rawW, height);

    const data = ctx.getImageData(0, 0, width, height).data;
    const bytesPerRow = width / 8;
    const out = new Uint8Array(8 + bytesPerRow * height);
    // GS v 0 m xL xH yL yH
    out[0] = 0x1d;
    out[1] = 0x76;
    out[2] = 0x30;
    out[3] = 0x00;
    out[4] = bytesPerRow & 0xff;
    out[5] = (bytesPerRow >> 8) & 0xff;
    out[6] = height & 0xff;
    out[7] = (height >> 8) & 0xff;

    for (let y = 0; y < height; y++) {
      for (let xb = 0; xb < bytesPerRow; xb++) {
        let byte = 0;
        for (let bit = 0; bit < 8; bit++) {
          const x = xb * 8 + bit;
          const idx = (y * width + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (lum < 175 && data[idx + 3] > 80) {
            byte |= 1 << (7 - bit);
          }
        }
        out[8 + y * bytesPerRow + xb] = byte;
      }
    }
    return out;
  }

  async function preloadLogoRaster(settings) {
    const src = getLogoDataUrl(settings);
    const key = `${src}|${settings?.paper_size || '80mm'}`;
    if (key === cachedLogoKey && cachedLogoRaster.length > 0) return;
    const img = await loadImage(src);
    cachedLogoKey = key;
    cachedLogoRaster = imageToEscPosRaster(img, settings?.paper_size === '58mm' ? 144 : 184);
    cachedCompactLogoRaster = imageToEscPosRaster(img, 96);
  }

  function buildEscPosBytesSync(tx, settings, logoBytes) {
    const encoder = new TextEncoder();
    const items = tx.items || [];
    const cols = settings?.paper_size === '58mm' ? 32 : 42;
    const hr = '-'.repeat(cols) + '\n';

    const headerText = [
      '\x1B\x40', // init
      '\x1B\x61\x01' // center
    ].join('');

    const bodyText = [
      `${settings.name || 'Nagasaki Motor'}\n`,
      settings.address ? `${settings.address}\n` : '',
      settings.phone ? `${settings.phone}\n` : '',
      hr,
      '\x1B\x61\x00', // left
      `No    : ${tx.tx_number} (${tx.status})\n`,
      `Tgl   : ${formatDateTime(tx.tx_date)}\n`,
      `Kepada: ${tx.customer_name || 'Umum'}\n`,
      `Bayar : ${tx.payment_method_name || '-'}\n`,
      `Kasir : ${tx.cashier_name || settings.operator_name || '-'}\n`,
      hr,
      ...items.map(
        (it) =>
          `${it.product_name}\n${it.qty} ${it.unit_name || 'Pcs'} x ${formatRp(it.sell_price)} = ${formatRp(
            it.subtotal
          )}\n`
      ),
      hr,
      `TOTAL   : ${formatRp(tx.grand_total)}\n`,
      `DIBAYAR : ${formatRp(tx.paid_amount)}\n`,
      hr,
      '\x1B\x61\x01',
      tx.notes ? `Ket: ${tx.notes}\n` : '',
      settings.footer1 ? `${settings.footer1}\n` : '',
      settings.footer2 ? `${settings.footer2}\n` : '',
      '\n\n\n'
    ].join('');

    const headArr = encoder.encode(headerText);
    const bodyArr = encoder.encode(bodyText);
    const newlineArr = logoBytes && logoBytes.length > 0 ? encoder.encode('\n') : new Uint8Array(0);
    const logoLen = logoBytes ? logoBytes.length : 0;
    const merged = new Uint8Array(headArr.length + logoLen + newlineArr.length + bodyArr.length);
    merged.set(headArr, 0);
    if (logoLen > 0) merged.set(logoBytes, headArr.length);
    merged.set(newlineArr, headArr.length + logoLen);
    merged.set(bodyArr, headArr.length + logoLen + newlineArr.length);
    return merged;
  }

  async function buildEscPosBytes(tx, settings) {
    await preloadLogoRaster(settings);
    return buildEscPosBytesSync(tx, settings, cachedLogoRaster);
  }

  function getBluetoothStatus() {
    const supported = Boolean(navigator.bluetooth);
    const connected = Boolean(bleState.device && bleState.device.gatt && bleState.device.gatt.connected && bleState.characteristic);
    return {
      supported,
      isSecure: window.isSecureContext,
      connected,
      name: connected ? bleState.name || bleState.device.name || 'Printer BLE' : ''
    };
  }

  async function findWritableCharacteristic(server) {
    // Try primaryServices discovery first, then probe known UUIDs
    let services = [];
    try {
      services = await server.getPrimaryServices();
    } catch (e) {
      for (const uuid of BLE_PRINTER_SERVICES) {
        try {
          const svc = await server.getPrimaryService(uuid);
          if (svc) services.push(svc);
        } catch (err) {}
      }
    }

    for (const svc of services) {
      try {
        const chars = await svc.getCharacteristics();
        const preferred = chars.find((c) => c.properties.writeWithoutResponse);
        if (preferred) return preferred;
        const fallback = chars.find((c) => c.properties.write);
        if (fallback) return fallback;
      } catch (e) {}
    }
    return null;
  }

  async function connectBluetoothPrinter() {
    if (!navigator.bluetooth) {
      throw new Error(
        window.isSecureContext
          ? 'Browser ini tidak mendukung Web Bluetooth. Gunakan Chrome/Edge Android/Laptop atau tombol Print RawBT (Android).'
          : 'Web Bluetooth membutuhkan koneksi HTTPS (buka lewat link online https://... atau localhost).'
      );
    }

    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: BLE_PRINTER_SERVICES
    });

    device.addEventListener('gattserverdisconnected', () => {
      bleState.characteristic = null;
    });

    const server = await device.gatt.connect();
    const char = await findWritableCharacteristic(server);
    if (!char) {
      throw new Error(
        'Printer tidak menyediakan layanan BLE GATT. Jika printer Anda Bluetooth Classic (SPP), gunakan tombol "Print RawBT (Android)" atau "Print Struk".'
      );
    }

    bleState = {
      device,
      characteristic: char,
      name: device.name || 'Printer Thermal BLE'
    };
    return { name: bleState.name };
  }

  function disconnectBluetoothPrinter() {
    try {
      if (bleState.device && bleState.device.gatt && bleState.device.gatt.connected) {
        bleState.device.gatt.disconnect();
      }
    } catch (e) {}
    bleState = { device: null, characteristic: null, name: '' };
  }

  async function writeBleChunks(char, bytes) {
    const chunkSize = 20;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.slice(i, i + chunkSize);
      if (char.properties.writeWithoutResponse && char.writeValueWithoutResponse) {
        await char.writeValueWithoutResponse(slice);
      } else {
        await char.writeValue(slice);
      }
      await new Promise((r) => setTimeout(r, 14));
    }
  }

  function hasNativeAndroidPrinter() {
    return Boolean(window.AndroidPrinter);
  }

  function getNativeAndroidStatus() {
    if (!window.AndroidPrinter) return null;
    try {
      return JSON.parse(window.AndroidPrinter.getStatus());
    } catch (e) {
      return { supported: false, hasPermission: false, enabled: false, connected: false, name: '', address: '' };
    }
  }

  function listNativeAndroidDevices() {
    if (!window.AndroidPrinter) return [];
    try {
      return JSON.parse(window.AndroidPrinter.listDevices());
    } catch (e) {
      return [];
    }
  }

  function connectNativeAndroidPrinter(address) {
    if (!window.AndroidPrinter) return { ok: false, error: 'Hanya tersedia di aplikasi Android APK' };
    try {
      return JSON.parse(window.AndroidPrinter.connect(address));
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  async function printViaBluetooth(tx, settings) {
    if (window.AndroidPrinter) {
      try {
        const st = getNativeAndroidStatus();
        if (!st || !st.connected) {
          showToast('Hubungkan printer Bluetooth terlebih dahulu di Pengaturan -> Printer', 'error');
          return false;
        }
        const bytes = await buildEscPosBytes(tx, settings);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        const b64 = btoa(bin);
        const res = JSON.parse(window.AndroidPrinter.printBase64(b64));
        if (!res.ok) throw new Error(res.error || 'Gagal mencetak');
        showToast(`Struk + logo dicetak ke ${st.name}`, 'success');
        return true;
      } catch (err) {
        showToast('Printer Bluetooth: ' + err.message, 'error');
        return false;
      }
    }

    try {
      const status = getBluetoothStatus();
      if (!status.connected) {
        await connectBluetoothPrinter();
      }
      const bytes = await buildEscPosBytes(tx, settings);
      await writeBleChunks(bleState.characteristic, bytes);
      showToast(`Struk + logo dikirim ke ${bleState.name}`, 'success');
      return true;
    } catch (err) {
      if (err.name !== 'NotFoundError') {
        showToast('Printer Bluetooth: ' + err.message, 'error');
      }
      return false;
    }
  }

  function printViaRawBT(tx, settings) {
    try {
      // Synchronous call keeps Android Chrome user gesture intact!
      const bytes = buildEscPosBytesSync(tx, settings, cachedCompactLogoRaster);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i]);
      }
      const b64 = btoa(bin);
      const fallback = encodeURIComponent('https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter');
      const isAndroid = /Android/i.test(navigator.userAgent || '');
      if (isAndroid) {
        window.location.href = `intent:base64,${b64}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;S.browser_fallback_url=${fallback};end;`;
      } else {
        window.location.href = 'rawbt:base64,' + b64;
      }
      showToast('Membuka aplikasi RawBT...', 'info');
    } catch (err) {
      showToast('Gagal menyiapkan data RawBT: ' + err.message, 'error');
    }
  }

  function getSerialStatus() {
    const supported = Boolean(navigator.serial);
    const connected = Boolean(serialState.port && serialState.port.writable);
    return {
      supported,
      connected,
      name: connected ? serialState.name || 'Port COM / USB Thermal' : ''
    };
  }

  async function connectSerialPrinter() {
    if (!navigator.serial) {
      throw new Error('Port Serial/COM hanya tersedia di Chrome/Edge Laptop (Windows/Mac) lewat HTTPS atau localhost.');
    }
    const port = await navigator.serial.requestPort();
    if (!port.readable && !port.writable) {
      try {
        await port.open({ baudRate: 9600 });
      } catch (e) {
        await port.open({ baudRate: 115200 });
      }
    }
    const info = port.getInfo ? port.getInfo() : {};
    serialState = {
      port,
      name: info.usbProductId ? `Printer USB (${info.usbProductId})` : 'Port COM Bluetooth / Serial'
    };
    return { name: serialState.name };
  }

  async function disconnectSerialPrinter() {
    try {
      if (serialState.port) await serialState.port.close();
    } catch (e) {}
    serialState = { port: null, name: '' };
  }

  async function printViaSerial(tx, settings) {
    try {
      const st = getSerialStatus();
      if (!st.connected) {
        await connectSerialPrinter();
      }
      const bytes = await buildEscPosBytes(tx, settings);
      const writer = serialState.port.writable.getWriter();
      try {
        for (let i = 0; i < bytes.length; i += 512) {
          await writer.write(bytes.slice(i, i + 512));
          await new Promise((r) => setTimeout(r, 20));
        }
      } finally {
        writer.releaseLock();
      }
      showToast(`Struk + logo dikirim ke ${serialState.name}`, 'success');
    } catch (err) {
      if (err.name !== 'NotFoundError') {
        showToast('Printer Serial/COM: ' + err.message, 'error');
      }
    }
  }

  return {
    DEFAULT_LOGO_SVG,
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
  };
})();
