const Renderer = (() => {

  // Classic ASCII density ramp — 10 levels from darkest to lightest
  const CLASSIC_RAMP = ' .:-=+*#%@';

  // Block elements — smooth vertical gradient
  const BLOCK_RAMP = ' ▁▂▃▄▅▆▇█';

  // Edge detection characters based on gradient direction
  const EDGE_CHARS = { h: '─', v: '│', d1: '/', d2: '\\', corner: '+', none: ' ' };

  // Sobel kernels
  const SOBEL_X = [[-1,0,1],[-2,0,2],[-1,0,1]];
  const SOBEL_Y = [[-1,-2,-1],[0,0,0],[1,2,1]];

  // Braille base and dot positions: each braille char is a 2x4 grid
  // Dot numbering: 1(0,0) 4(1,0) | 2(0,1) 5(1,1) | 3(0,2) 6(1,2) | 7(0,3) 8(1,3)
  const BRAILLE_BASE = 0x2800;
  const BRAILLE_DOTS = [
    [0x01, 0x08],
    [0x02, 0x10],
    [0x04, 0x20],
    [0x40, 0x80]
  ];

  // Matrix rain state
  let matrixColumns = [];
  const MATRIX_CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789';

  // Emoji palette with average perceptual colors (LAB-ish)
  const EMOJI_MAP = [
    { ch: '🔴', r: 220, g: 40, b: 40 },
    { ch: '🟠', r: 240, g: 150, b: 30 },
    { ch: '🟡', r: 240, g: 220, b: 50 },
    { ch: '🟢', r: 50, g: 180, b: 60 },
    { ch: '🔵', r: 50, g: 80, b: 220 },
    { ch: '🟣', r: 160, g: 60, b: 200 },
    { ch: '🟤', r: 140, g: 90, b: 50 },
    { ch: '⚫', r: 30, g: 30, b: 30 },
    { ch: '⚪', r: 230, g: 230, b: 230 },
    { ch: '🩵', r: 100, g: 200, b: 230 },
    { ch: '🩷', r: 240, g: 150, b: 180 },
    { ch: '💛', r: 250, g: 220, b: 50 },
    { ch: '💚', r: 50, g: 200, b: 80 },
    { ch: '💙', r: 60, g: 100, b: 230 },
    { ch: '💜', r: 140, g: 60, b: 180 },
    { ch: '🖤', r: 20, g: 20, b: 20 },
    { ch: '🤍', r: 245, g: 245, b: 245 },
    { ch: '🧡', r: 240, g: 140, b: 40 },
    { ch: '❤️', r: 200, g: 30, b: 30 },
    { ch: '💗', r: 230, g: 100, b: 150 },
    { ch: '🌊', r: 50, g: 120, b: 200 },
    { ch: '🌿', r: 60, g: 160, b: 60 },
    { ch: '🌞', r: 250, g: 200, b: 50 },
    { ch: '🍊', r: 240, g: 130, b: 30 },
    { ch: '🍇', r: 120, g: 50, b: 160 },
    { ch: '🍋', r: 240, g: 230, b: 60 },
    { ch: '🍎', r: 210, g: 40, b: 40 },
    { ch: '🫐', r: 60, g: 60, b: 140 },
    { ch: '🥝', r: 120, g: 180, b: 60 },
    { ch: '🧊', r: 180, g: 220, b: 240 },
    { ch: '🌑', r: 40, g: 40, b: 50 },
    { ch: '🌕', r: 240, g: 230, b: 180 },
    { ch: '☁️', r: 200, g: 200, b: 210 },
    { ch: '🔥', r: 240, g: 100, b: 20 },
    { ch: '💎', r: 100, g: 180, b: 240 },
    { ch: '🩸', r: 180, g: 20, b: 20 },
    { ch: '🍀', r: 40, g: 150, b: 40 },
    { ch: '🌸', r: 240, g: 180, b: 200 },
    { ch: '🧱', r: 160, g: 80, b: 50 },
    { ch: '💨', r: 180, g: 190, b: 200 },
    { ch: '⬛', r: 15, g: 15, b: 15 },
    { ch: '⬜', r: 240, g: 240, b: 240 },
    { ch: '🟥', r: 200, g: 50, b: 50 },
    { ch: '🟧', r: 230, g: 140, b: 40 },
    { ch: '🟨', r: 240, g: 220, b: 60 },
    { ch: '🟩', r: 60, g: 180, b: 70 },
    { ch: '🟦', r: 60, g: 100, b: 220 },
    { ch: '🟪', r: 150, g: 60, b: 190 },
  ];

  function luminance(r, g, b) {
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  // Perceptual color distance (weighted euclidean in RGB — faster than full LAB)
  function colorDist(r1, g1, b1, r2, g2, b2) {
    const rMean = (r1 + r2) / 2;
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt((2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db);
  }

  function renderClassic(pixels, width, height, cols, colorMode) {
    const cellW = width / cols;
    const aspect = 0.5;
    const cellH = cellW / aspect;
    const rows = Math.floor(height / cellH);
    const rampLen = CLASSIC_RAMP.length;
    let html = '';

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = Math.floor(col * cellW);
        const py = Math.floor(row * cellH);
        const idx = (py * width + px) * 4;
        const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
        const lum = luminance(r, g, b);
        const ci = Math.min(Math.floor((lum / 255) * rampLen), rampLen - 1);
        const ch = CLASSIC_RAMP[ci];

        if (colorMode && lum > 10) {
          html += `<span style="color:rgb(${r},${g},${b})">${ch === ' ' ? '&nbsp;' : escapeChar(ch)}</span>`;
        } else {
          html += ch === ' ' ? '&nbsp;' : escapeChar(ch);
        }
      }
      html += '\n';
    }
    return html;
  }

  function renderBlocks(pixels, width, height, cols, colorMode) {
    const cellW = width / cols;
    const aspect = 0.5;
    const cellH = cellW / aspect;
    const rows = Math.floor(height / cellH);
    const rampLen = BLOCK_RAMP.length;
    let html = '';

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = Math.floor(col * cellW);
        const py = Math.floor(row * cellH);
        const idx = (py * width + px) * 4;
        const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
        const lum = luminance(r, g, b);
        const ci = Math.min(Math.floor((lum / 255) * rampLen), rampLen - 1);
        const ch = BLOCK_RAMP[ci];

        if (colorMode && lum > 10) {
          html += `<span style="color:rgb(${r},${g},${b})">${ch === ' ' ? '&nbsp;' : ch}</span>`;
        } else {
          html += ch === ' ' ? '&nbsp;' : ch;
        }
      }
      html += '\n';
    }
    return html;
  }

  function renderBraille(pixels, width, height, cols, colorMode) {
    const cellW = width / cols;
    const dotCellW = cellW / 2;
    const dotCellH = cellW / 2;
    const rows = Math.floor(height / (dotCellH * 4));
    let html = '';

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let bits = 0;
        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        const baseX = Math.floor(col * cellW);
        const baseY = Math.floor(row * dotCellH * 4);

        for (let dy = 0; dy < 4; dy++) {
          for (let dx = 0; dx < 2; dx++) {
            const sx = Math.min(baseX + Math.floor(dx * dotCellW), width - 1);
            const sy = Math.min(baseY + Math.floor(dy * dotCellH), height - 1);
            const idx = (sy * width + sx) * 4;
            const lum = luminance(pixels[idx], pixels[idx + 1], pixels[idx + 2]);
            if (lum > 80) {
              bits |= BRAILLE_DOTS[dy][dx];
              rSum += pixels[idx];
              gSum += pixels[idx + 1];
              bSum += pixels[idx + 2];
              count++;
            }
          }
        }

        const ch = String.fromCharCode(BRAILLE_BASE + bits);
        if (colorMode && count > 0) {
          const cr = Math.round(rSum / count);
          const cg = Math.round(gSum / count);
          const cb = Math.round(bSum / count);
          html += `<span style="color:rgb(${cr},${cg},${cb})">${ch}</span>`;
        } else {
          html += ch;
        }
      }
      html += '\n';
    }
    return html;
  }

  function renderEdge(pixels, width, height, cols, colorMode) {
    const cellW = width / cols;
    const aspect = 0.5;
    const cellH = cellW / aspect;
    const rows = Math.floor(height / cellH);
    const grayBuf = new Float32Array(width * height);

    for (let i = 0; i < width * height; i++) {
      grayBuf[i] = luminance(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]);
    }

    let html = '';
    const threshold = 30;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cx = Math.floor(col * cellW + cellW / 2);
        const cy = Math.floor(row * cellH + cellH / 2);

        let gx = 0, gy = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const sx = Math.min(Math.max(cx + kx, 0), width - 1);
            const sy = Math.min(Math.max(cy + ky, 0), height - 1);
            const val = grayBuf[sy * width + sx];
            gx += val * SOBEL_X[ky + 1][kx + 1];
            gy += val * SOBEL_Y[ky + 1][kx + 1];
          }
        }

        const mag = Math.sqrt(gx * gx + gy * gy);
        let ch;
        if (mag < threshold) {
          ch = ' ';
        } else {
          const angle = Math.atan2(gy, gx) * 180 / Math.PI;
          const absAngle = ((angle % 180) + 180) % 180;
          if (absAngle < 22.5 || absAngle >= 157.5) ch = '─';
          else if (absAngle < 67.5) ch = '/';
          else if (absAngle < 112.5) ch = '│';
          else ch = '\\';
        }

        if (colorMode && mag >= threshold) {
          const idx = (cy * width + cx) * 4;
          const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
          html += `<span style="color:rgb(${r},${g},${b})">${escapeChar(ch)}</span>`;
        } else {
          html += ch === ' ' ? '&nbsp;' : escapeChar(ch);
        }
      }
      html += '\n';
    }
    return html;
  }

  function renderMatrix(pixels, width, height, cols, colorMode) {
    const cellW = width / cols;
    const aspect = 0.5;
    const cellH = cellW / aspect;
    const rows = Math.floor(height / cellH);

    while (matrixColumns.length < cols) {
      matrixColumns.push({
        pos: Math.floor(Math.random() * rows),
        speed: 0.5 + Math.random() * 1.5,
        len: 5 + Math.floor(Math.random() * 15)
      });
    }
    matrixColumns.length = cols;

    let html = '';
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = Math.floor(col * cellW);
        const py = Math.floor(row * cellH);
        const idx = (py * width + px) * 4;
        const lum = luminance(pixels[idx], pixels[idx + 1], pixels[idx + 2]);

        const mc = matrixColumns[col];
        const dist = ((row - mc.pos) % rows + rows) % rows;

        if (lum > 30 && dist < mc.len) {
          const fade = 1 - dist / mc.len;
          const brightness = Math.floor(80 + 175 * fade);
          const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];

          if (colorMode) {
            const r = pixels[idx], g = pixels[idx + 1], b = pixels[idx + 2];
            const mr = Math.floor(r * 0.3);
            const mg = Math.floor(Math.min(255, g * 0.4 + brightness * 0.6));
            const mb = Math.floor(b * 0.3);
            html += `<span style="color:rgb(${mr},${mg},${mb})">${ch}</span>`;
          } else {
            html += `<span style="color:rgb(0,${brightness},0)">${ch}</span>`;
          }
        } else if (lum > 60) {
          const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
          const dim = Math.floor(lum * 0.15);
          html += `<span style="color:rgb(0,${dim},0)">${ch}</span>`;
        } else {
          html += '&nbsp;';
        }
      }
      html += '\n';
    }

    for (let i = 0; i < matrixColumns.length; i++) {
      matrixColumns[i].pos = (matrixColumns[i].pos + matrixColumns[i].speed) % rows;
    }

    return html;
  }

  function renderEmoji(pixels, width, height, cols, _colorMode) {
    const cellW = width / cols;
    const aspect = 1.0;
    const cellH = cellW / aspect;
    const rows = Math.floor(height / cellH);
    let html = '';

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = Math.floor(col * cellW);
        const py = Math.floor(row * cellH);

        let rSum = 0, gSum = 0, bSum = 0;
        let count = 0;
        const sampleSize = Math.max(1, Math.floor(cellW / 3));
        for (let sy = 0; sy < sampleSize && py + sy < height; sy++) {
          for (let sx = 0; sx < sampleSize && px + sx < width; sx++) {
            const idx = ((py + sy) * width + (px + sx)) * 4;
            rSum += pixels[idx];
            gSum += pixels[idx + 1];
            bSum += pixels[idx + 2];
            count++;
          }
        }
        const r = Math.round(rSum / count);
        const g = Math.round(gSum / count);
        const b = Math.round(bSum / count);

        let bestEmoji = EMOJI_MAP[0].ch;
        let bestDist = Infinity;
        for (let i = 0; i < EMOJI_MAP.length; i++) {
          const e = EMOJI_MAP[i];
          const d = colorDist(r, g, b, e.r, e.g, e.b);
          if (d < bestDist) {
            bestDist = d;
            bestEmoji = e.ch;
          }
        }
        html += bestEmoji;
      }
      html += '\n';
    }
    return html;
  }

  function escapeChar(ch) {
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    if (ch === '&') return '&amp;';
    return ch;
  }

  const engines = {
    classic: renderClassic,
    blocks: renderBlocks,
    braille: renderBraille,
    edge: renderEdge,
    matrix: renderMatrix,
    emoji: renderEmoji,
  };

  function render(engine, pixels, width, height, cols, colorMode) {
    const fn = engines[engine];
    if (!fn) return '';
    return fn(pixels, width, height, cols, colorMode);
  }

  function resetMatrixState() {
    matrixColumns = [];
  }

  return {
    render,
    resetMatrixState,
    luminance,
    colorDist,
    CLASSIC_RAMP,
    BLOCK_RAMP,
    BRAILLE_BASE,
    BRAILLE_DOTS,
    SOBEL_X,
    SOBEL_Y,
    EMOJI_MAP,
    engines,
  };
})();

if (typeof module !== 'undefined') module.exports = Renderer;
