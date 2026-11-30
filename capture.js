const Capture = (() => {
  function screenshotToCanvas(asciiEl, canvas) {
    const text = asciiEl.innerText || asciiEl.textContent;
    const lines = text.split('\n').filter(l => l.length > 0);
    if (lines.length === 0) return null;

    const ctx = canvas.getContext('2d');
    const fontSize = 10;
    const lineHeight = fontSize;
    const fontFamily = "'SF Mono', 'Fira Code', 'Cascadia Code', 'Courier New', monospace";
    ctx.font = `${fontSize}px ${fontFamily}`;

    const maxLineLen = Math.max(...lines.map(l => l.length));
    const charWidth = ctx.measureText('M').width;
    const totalWidth = Math.ceil(maxLineLen * charWidth) + 16;
    const totalHeight = lines.length * lineHeight + 16;

    canvas.width = totalWidth;
    canvas.height = totalHeight;

    const computedStyle = getComputedStyle(asciiEl);
    ctx.fillStyle = computedStyle.backgroundColor || '#08080d';
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    ctx.font = `${fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'top';

    const spans = asciiEl.querySelectorAll('span');
    if (spans.length > 0) {
      let charIndex = 0;
      let lineIndex = 0;
      let colIndex = 0;

      const allText = asciiEl.innerHTML;
      const lineBreaks = allText.split('\n');
      let globalX = 8, globalY = 8;

      for (const span of spans) {
        const color = span.style.color || computedStyle.color || '#00ff88';
        const content = span.textContent;
        ctx.fillStyle = color;
        for (const ch of content) {
          if (ch === '\n') {
            globalX = 8;
            globalY += lineHeight;
            continue;
          }
          ctx.fillText(ch, globalX, globalY);
          globalX += charWidth;
        }
      }

      const textNodes = getTextNodes(asciiEl);
      globalX = 8;
      globalY = 8;
      for (const node of textNodes) {
        const isSpan = node.parentElement.tagName === 'SPAN';
        if (isSpan) continue;
        ctx.fillStyle = computedStyle.color || '#e8e8f0';
        for (const ch of node.textContent) {
          if (ch === '\n') {
            globalX = 8;
            globalY += lineHeight;
            continue;
          }
          ctx.fillText(ch, globalX, globalY);
          globalX += charWidth;
        }
      }
    } else {
      ctx.fillStyle = computedStyle.color || '#00ff88';
      lines.forEach((line, i) => {
        ctx.fillText(line, 8, 8 + i * lineHeight);
      });
    }

    return canvas;
  }

  function getTextNodes(el) {
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while ((node = walker.nextNode())) {
      nodes.push(node);
    }
    return nodes;
  }

  function download(canvas, filename) {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'ascii-cam-capture.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function renderToCanvas(asciiEl, canvas) {
    const result = screenshotToCanvas(asciiEl, canvas);
    if (!result) return false;
    return true;
  }

  return { renderToCanvas, download };
})();

if (typeof module !== 'undefined') module.exports = Capture;
