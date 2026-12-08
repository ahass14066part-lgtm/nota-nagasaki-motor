window.QrSvg = (function () {
  // Minimal standard QR Code Model 2 generator (Byte mode, ECC Level L, Version 1-6)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Array(data.length + ecCount).fill(0);
    for (let i = 0; i < data.length; i++) res[i] = data[i];
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version 1..6 ECC Level L specs: [totalDataCodewords, ecPerBlock, numBlocks, alignPositions]
  const VERSIONS = {
    1: { data: 19, ec: 7, align: [] },
    2: { data: 34, ec: 10, align: [6, 18] },
    3: { data: 55, ec: 15, align: [6, 22] },
    4: { data: 80, ec: 20, align: [6, 26] },
    5: { data: 108, ec: 26, align: [6, 30] },
    6: { data: 136, ec: 18, blocks: 2, align: [6, 34] }
  };

  function encodeData(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 1;
    while (ver <= 6 && bytes.length + 2 > VERSIONS[ver].data) ver++;
    if (ver > 6) throw new Error('Text terlalu panjang untuk QR');

    const spec = VERSIONS[ver];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    // Byte mode = 0100, length = 8 bits (for ver 1..9)
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = spec.data * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (bits.length < maxBits) {
      pushBits(padBytes[pIdx % 2], 8);
      pIdx++;
    }

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      codewords.push(v);
    }

    const blocks = spec.blocks || 1;
    const blockLen = Math.floor(codewords.length / blocks);
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < blocks; b++) {
      const slice = codewords.slice(b * blockLen, (b + 1) * blockLen);
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, spec.ec));
    }

    const finalBytes = [];
    for (let i = 0; i < blockLen; i++) {
      for (let b = 0; b < blocks; b++) finalBytes.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ec; i++) {
      for (let b = 0; b < blocks; b++) finalBytes.push(ecBlocks[b][i]);
    }

    const finalBits = [];
    for (const b of finalBytes) {
      for (let i = 7; i >= 0; i--) finalBits.push((b >> i) & 1);
    }
    return { ver, finalBits, align: spec.align };
  }

  function buildMatrix(text) {
    const { ver, finalBits, align } = encodeData(text);
    const size = ver * 4 + 17;
    const mat = Array.from({ length: size }, () => new Array(size).fill(null));
    const reserved = Array.from({ length: size }, () => new Array(size).fill(false));

    function setMod(r, c, val, isRes = true) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mat[r][c] = val ? 1 : 0;
        if (isRes) reserved[r][c] = true;
      }
    }

    function placeFinder(r0, c0) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r, cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const dark =
            r >= 0 && r <= 6 && c >= 0 && c <= 6 &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setMod(rr, cc, dark, true);
        }
      }
    }

    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // Alignment patterns
    for (const r of align) {
      for (const c of align) {
        if (reserved[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setMod(r + dr, c + dc, dark, true);
          }
        }
      }
    }

    // Dark module & reserve format info areas
    setMod(4 * ver + 9, 8, true, true);
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        reserved[8][i] = true;
        reserved[i][8] = true;
      }
    }
    for (let i = 0; i < 8; i++) {
      reserved[8][size - 1 - i] = true;
      reserved[size - 1 - i][8] = true;
    }

    // Place data bits (mask 0: (r + c) % 2 === 0)
    let bitIdx = 0;
    let dir = -1;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < size; i++) {
        const r = dir === -1 ? size - 1 - i : i;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (reserved[r][c]) continue;
          const bit = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
          const masked = (r + c) % 2 === 0 ? bit ^ 1 : bit;
          mat[r][c] = masked;
        }
      }
      dir = -dir;
    }

    // Format info for ECC L (01) + Mask 0 (000) -> 01000 -> BCH+mask = 0x77c4 (111011111000100)
    const fmtBits = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
    // Horizontal & vertical placement
    const hCols = [0, 1, 2, 3, 4, 5, 7, 8, size - 8, size - 7, size - 6, size - 5, size - 4, size - 3, size - 2];
    for (let i = 0; i < 15; i++) mat[8][hCols[i]] = fmtBits[i];
    const vRows = [size - 1, size - 2, size - 3, size - 4, size - 5, size - 6, size - 7, 8, 7, 5, 4, 3, 2, 1, 0];
    for (let i = 0; i < 15; i++) mat[vRows[i]][8] = fmtBits[i];
    mat[8][size - 1] = fmtBits[14];

    return mat;
  }

  function renderSvg(text, pxSize = 180) {
    try {
      const mat = buildMatrix(text);
      const n = mat.length;
      const qz = 2;
      const total = n + qz * 2;
      let paths = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (mat[r][c]) {
            paths += `<rect x="${c + qz}" y="${r + qz}" width="1" height="1" fill="#111827"/>`;
          }
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pxSize}" height="${pxSize}" style="background:#ffffff;border-radius:12px;display:block;margin:0 auto;">${paths}</svg>`;
    } catch (e) {
      return '';
    }
  }

  return { renderSvg };
})();
