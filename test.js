const TestRunner = (() => {
  let passed = 0;
  let failed = 0;
  const results = [];

  function assert(condition, name) {
    if (condition) {
      passed++;
      results.push({ name, status: 'PASS' });
    } else {
      failed++;
      results.push({ name, status: 'FAIL' });
      console.error(`FAIL: ${name}`);
    }
  }

  function assertClose(a, b, tolerance, name) {
    assert(Math.abs(a - b) <= tolerance, name);
  }

  function run() {
    passed = 0;
    failed = 0;
    results.length = 0;

    // 1. Luminance calculation
    assert(Renderer.luminance(0, 0, 0) === 0, 'Luminance: black = 0');
    assertClose(Renderer.luminance(255, 255, 255), 255, 1, 'Luminance: white ≈ 255');
    assertClose(Renderer.luminance(255, 0, 0), 76.245, 1, 'Luminance: pure red ≈ 76');
    assertClose(Renderer.luminance(0, 255, 0), 149.685, 1, 'Luminance: pure green ≈ 150');
    assertClose(Renderer.luminance(0, 0, 255), 29.07, 1, 'Luminance: pure blue ≈ 29');

    // 2. Classic ramp covers full range
    assert(Renderer.CLASSIC_RAMP.length === 10, 'Classic ramp has 10 levels');
    assert(Renderer.CLASSIC_RAMP[0] === ' ', 'Classic ramp starts with space (darkest)');
    assert(Renderer.CLASSIC_RAMP[9] === '@', 'Classic ramp ends with @ (brightest)');

    // 3. Block ramp
    assert(Renderer.BLOCK_RAMP.length === 9, 'Block ramp has 9 levels');
    assert(Renderer.BLOCK_RAMP[0] === ' ', 'Block ramp starts with space');
    assert(Renderer.BLOCK_RAMP[8] === '█', 'Block ramp ends with full block');

    // 4. Braille encoding
    assert(Renderer.BRAILLE_BASE === 0x2800, 'Braille base is U+2800');
    const emptyBraille = String.fromCharCode(0x2800);
    assert(emptyBraille === '⠀', 'Empty braille char is correct');

    // 5. Braille dot positions are powers of 2
    const allDots = Renderer.BRAILLE_DOTS.flat();
    assert(allDots.length === 8, 'Braille has 8 dot positions');
    assert(allDots.every(d => (d & (d - 1)) === 0), 'Each braille dot is a single bit');
    const totalBits = allDots.reduce((a, b) => a | b, 0);
    assert(totalBits === 0xFF, 'All 8 braille bits cover 0xFF');

    // 6. Sobel kernels
    assert(Renderer.SOBEL_X.length === 3, 'Sobel X is 3x3');
    assert(Renderer.SOBEL_Y.length === 3, 'Sobel Y is 3x3');
    const sumX = Renderer.SOBEL_X.flat().reduce((a, b) => a + b, 0);
    const sumY = Renderer.SOBEL_Y.flat().reduce((a, b) => a + b, 0);
    assert(sumX === 0, 'Sobel X kernel sums to 0');
    assert(sumY === 0, 'Sobel Y kernel sums to 0');

    // 7. Color distance
    assert(Renderer.colorDist(0, 0, 0, 0, 0, 0) === 0, 'Color distance: same color = 0');
    assert(Renderer.colorDist(255, 0, 0, 0, 0, 0) > 0, 'Color distance: different colors > 0');
    const dRB = Renderer.colorDist(255, 0, 0, 0, 0, 255);
    const dRG = Renderer.colorDist(255, 0, 0, 0, 255, 0);
    assert(dRB > 0 && dRG > 0, 'Color distance: R-B and R-G both positive');

    // 8. Emoji map coverage
    assert(Renderer.EMOJI_MAP.length >= 40, 'Emoji map has 40+ entries');
    assert(Renderer.EMOJI_MAP.every(e => e.ch && typeof e.r === 'number'), 'All emoji have ch, r, g, b');

    // 9. All 6 engines exist
    const engineNames = ['classic', 'blocks', 'braille', 'edge', 'matrix', 'emoji'];
    for (const name of engineNames) {
      assert(typeof Renderer.engines[name] === 'function', `Engine "${name}" exists`);
    }

    // 10. Render with synthetic pixel data
    const w = 8, h = 8;
    const pixels = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const v = Math.floor((i / (w * h)) * 255);
      pixels[i * 4] = v;
      pixels[i * 4 + 1] = v;
      pixels[i * 4 + 2] = v;
      pixels[i * 4 + 3] = 255;
    }

    for (const name of engineNames) {
      const result = Renderer.render(name, pixels, w, h, 4, false);
      assert(typeof result === 'string' && result.length > 0, `Engine "${name}" produces output`);
    }

    // 11. Color mode produces spans
    const colorResult = Renderer.render('classic', pixels, w, h, 4, true);
    assert(colorResult.includes('<span'), 'Color mode produces colored spans');

    // Summary
    console.log(`\nTest Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
    return { passed, failed, total: passed + failed, results };
  }

  return { run };
})();

if (typeof window !== 'undefined' && window.runTests === undefined) {
  window.runTests = TestRunner.run;
}
