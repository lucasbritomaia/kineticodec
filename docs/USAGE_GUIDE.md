# KinetiCodec — Installation & Usage Guide

> Created by **Lucas Brito Maia & Lukie Labs** ([lukie.com.br](https://lukie.com.br))

## Prerequisites

- Any modern evergreen browser (Chromium, Firefox, Safari) for the web studio.
- **Node.js 22+** to run the automated test suite (`npm test`).


## Step-by-Step Workflow

1. Serve locally or open `index.html`.
2. Click **Load 4 Sample Media & Audio Assets** or drag-and-drop multiple images, SVGs, and audio files.
3. Select target format (`WebP`, `PNG`, `JPEG`), compression ratio, max pixel width, and target WAV sample rate (`16 kHz`, `22.05 kHz`, `44.1 kHz`).
4. Click **Transcode Entire Queue** and **Download All as .ZIP Archive**.

## Keyboard & Accessibility Notes

- Every interactive button, selector, and form control is reachable via `Tab` / `Shift+Tab` with a high-visibility cyan `:focus-visible` ring.
- Status readouts use `JetBrains Mono` tabular numerals to prevent layout jitter during live updates.

## Troubleshooting

- **Clipboard / Media Permissions:** Browser APIs such as `navigator.clipboard` or `getDisplayMedia` require either `http://localhost` or `https://` (`lukie.com.br`). Running `npm start` serves the workspace over `localhost` automatically.
- **Running Tests Before Modifying Core Logic:** Always execute `npm test` after updating `app.js` or `styles.css` to ensure zero regressions.
