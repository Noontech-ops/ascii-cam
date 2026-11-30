# ASCII Cam

Transform your webcam feed into real-time ASCII art. Six rendering engines, full color support, runs entirely in your browser.

**[Live Demo](https://noontech-ops.github.io/ascii-cam/)**

## Engines

| Engine | How it works |
|--------|-------------|
| **Classic** | Maps pixel brightness to a 10-character density ramp (` .:-=+*#%@`) |
| **Blocks** | Unicode block elements (▁▂▃▄▅▆▇█) for smooth vertical gradients |
| **Braille** | Each Unicode braille character encodes a 2×4 pixel grid — ultra-high resolution |
| **Edge** | Sobel operator detects edges, renders with directional line characters |
| **Matrix** | Falling katakana characters shaped by your silhouette |
| **Emoji** | Perceptual color matching maps each cell to the nearest emoji from a 48-emoji palette |

## Features

- Full color mode (CSS colored characters) or monochrome
- Adjustable density: 40–200 columns
- Mirror toggle for natural selfie view
- Screenshot capture as PNG
- Real-time FPS counter
- Dark/light theme
- Mobile responsive — works with phone cameras
- Zero data leaves your browser

## Technical Details

- Canvas API samples webcam at ~30fps, downsamples to character grid
- Braille dots: each character encodes 8 threshold decisions in a 2×4 block
- Edge detection: 3×3 Sobel convolution with gradient direction → character mapping
- Color distance: weighted Euclidean with red-mean correction for perceptual accuracy
- Matrix rain: per-column state machine with velocity, trail length, and luminance gating

## Privacy

All processing happens locally. No video data is transmitted anywhere.

## License

MIT
