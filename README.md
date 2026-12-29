<p align="center">
  <img src="./assets/logo.svg" alt="KinetiCodec Logo — Created by Lucas Brito Maia & Lukie Labs" width="460" />
</p>

<h1 align="center">KinetiCodec</h1>

<p align="center">
  <strong>Browser Universal Media, Image & RIFF-WAV Audio Batch Transcoder</strong><br/>
  Built by <strong>Lucas Brito Maia &amp; Lukie Labs</strong> •
  <a href="https://lukie.com.br">lukie.com.br</a> •
  <a href="https://github.com/lucasbritomaia">GitHub (@lucasbritomaia)</a> •
  <a href="https://www.linkedin.com/in/lucasbritomaia/">LinkedIn</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Lukie_Labs-Project_%23003-14d4f4?style=flat-square&labelColor=090d14" alt="Lukie Labs #003" />
  <img src="https://img.shields.io/badge/License-MIT-16d39a?style=flat-square&labelColor=090d14" alt="MIT License" />
  <img src="https://img.shields.io/badge/Tests-Passing-16d39a?style=flat-square&labelColor=090d14" alt="Tests Passing" />
</p>

---

## What KinetiCodec Is & Why I Built It

**KinetiCodec** is a browser-based batch media transcoder for converting raster images and vector SVGs (`WebP`, `PNG`, `JPEG`), resampling audio into clean 16-bit PCM `.wav` streams, and bundling entire queues into a single `.zip` archive locally.

Every time I needed to batch-convert product assets to WebP or downsample voice clips to `16 kHz` / `22.05 kHz` mono WAV, commercial converters hit me with '5 files per day' paywalls, slow upload queues, and privacy risks. There is no good reason to upload 40 megabytes of local media to a remote server when modern browser APIs have hardware-accelerated codecs built right in.

I built KinetiCodec to run the entire image, audio, and PKZIP binary packaging pipeline locally on your own CPU/GPU with zero file-count caps.

---

## Key Advantages of Using KinetiCodec

- **Unlimited Batch Queue with 1-Click `.ZIP` Export:** Transcode dozens of images, SVGs, and audio files at once and bundle them through a custom JavaScript **PKZIP (`0x04034b50` + IEEE 802.3 CRC32)** archive builder.
- **Custom 44-Byte RIFF/WAVE PCM Audio Encoder:** Downsamples and normalizes stereo/multi-rate audio into crisp `16 kHz`, `22.05 kHz`, or `44.1 kHz` 16-bit mono PCM `.wav` files using linear interpolation and pure `DataView` byte packing.
- **Hardware-Accelerated Image & SVG Scaling:** Converts high-res PNGs, JPEGs, and vector SVGs into size-optimized WebP/PNG/JPEG targets with exact max-width clamping and live byte-savings readouts.
- **Zero Upload Latency or Daily Caps:** Replaces **CloudConvert ($18/mo)** and **Zamzar Pro ($25/mo)** without waiting on cloud queues.
- **Deterministic & Unit-Tested Binary Headers:** Every RIFF and PKZIP magic byte sequence is verified automatically by Node.js unit tests.

---

## Architecture & How It Works Under the Hood

**Core Stack:** `Web Audio API` • `HTML5 Canvas Codec` • `RIFF PCM WAV Encoder` • `CRC32 PKZIP Builder` • `Vanilla CSS`

- Linear-interpolation mono audio resampler paired with a dependency-free 44-byte **RIFF/WAVE 16-bit PCM binary encoder** (`encodePcmWav`).
- Hardware-accelerated Canvas raster & vector SVG transcoder outputting size-optimized WebP, PNG, and JPEG streams with configurable dimension clamping.
- Pure JavaScript **PKZIP (`0x04034b50` local headers + central directory + IEEE 802.3 CRC32)** archive compiler bundling batch conversions into a single `.zip` download.

```mermaid
flowchart LR
    FILES["Batch Images, SVGs & Audio Files"] --> IMG["Canvas Raster/Vector Codec (WebP / PNG / JPEG)"]
    FILES --> AUD["Web Audio Resampler + 44-Byte RIFF PCM WAV"]
    IMG --> ZIP["IEEE 802.3 CRC32 PKZIP Binary Bundler"]
    AUD --> ZIP
```

### Typical Workflow

1. Serve locally or open `index.html`.
2. Click **Load 4 Sample Media & Audio Assets** or drag-and-drop multiple images, SVGs, and audio files.
3. Select target format (`WebP`, `PNG`, `JPEG`), compression ratio, max pixel width, and target WAV sample rate (`16 kHz`, `22.05 kHz`, `44.1 kHz`).
4. Click **Transcode Entire Queue** and **Download All as .ZIP Archive**.

---

## Commercial SaaS vs. KinetiCodec

| Dimension | Paid Commercial SaaS (CloudConvert ($18/mo) & Zamzar Pro ($25/mo)) | KinetiCodec (Lukie Labs) |
| :--- | :--- | :--- |
| **Cost & Quotas** | Recurring monthly per-seat subscriptions & strict usage caps | **100% Free & Open-Source (MIT License)** |
| **Data Custody & Privacy** | Mandatory cloud uploads & third-party vendor data retention | **100% Local-First Client-Side Execution (`0` Server Uploads)** |
| **Onboarding Friction** | Forced account creation, trials, and paywall gates | **Instant Execution — Clone or Open & Run** |
| **Verification & Auditability** | Closed proprietary black box | **Readable Source Code + Automated `npm test` Suite** |

---

## Quickstart & Local Setup

### Option 1 — Instant Local Run
```bash
git clone https://github.com/lucasbritomaia/kineticodec.git
cd kineticodec
npm start
```
Then open `http://localhost:8003` (or open `index.html` directly in any modern Chromium, Firefox, or Safari browser).

---

## Automated Quality Gate (`npm test`)

Every repository I publish at **Lukie Labs** ships with automated structural, SVG asset, DOM accessibility, and core algorithmic unit tests executed via Node's native test runner and enforced on every push through GitHub Actions (`.github/workflows/ci.yml`):

```bash
node --check app.js
npm test
```

---

## Repository Structure

```text
kineticodec/
├── assets/
│   ├── logo.svg            # Bespoke KinetiCodec horizontal brand lockup
│   └── icon.svg            # Geometric emblem & browser favicon
├── docs/
│   ├── ARCHITECTURE.md     # Deep dive into internal algorithms & invariants
│   ├── USAGE_GUIDE.md      # Step-by-step workflow & troubleshooting guide
│   └── GITHUB_PUBLISHING.md# Release metadata & deployment checklist
├── tests/
│   └── test_suite.mjs      # Automated unit, DOM, SVG & guardrail tests
├── .github/workflows/
│   └── ci.yml              # GitHub Actions CI quality gate
├── index.html              # Semantic WCAG 2.1 AA studio interface
├── styles.css              # High-contrast aerospace-instrument design tokens
├── app.js                  # Core domain engine & UI controller
├── repo-manifest.json      # Structured project & portfolio metadata
├── package.json            # Scripts & package configuration
└── LICENSE                 # MIT License — Lucas Brito Maia & Lukie Labs
```

## Documentation

- [**Technical Architecture & Internals**](./docs/ARCHITECTURE.md)
- [**Installation & Complete Usage Guide**](./docs/USAGE_GUIDE.md)
- [**Publishing & Release Runbook**](./docs/GITHUB_PUBLISHING.md)

---

## About Me — Lucas Brito Maia

Hi! I'm **Lucas Brito Maia**, a **QA Automation Engineer (SDET) & Full-Stack Software Engineer** and the founder of [**Lukie Labs**](https://lukie.com.br).

I have **8+ years of hands-on experience** building, testing, and securing production web applications — including nearly **6 years working on-site and hybrid in California** at [**Sauce Labs**](https://saucelabs.com) (San Francisco), [**Checkr**](https://checkr.com) (San Francisco), and **San Diego State University (SDSU)**, before founding **Lukie Labs** in **Curitiba, Paraná, Brazil (`UTC-3`)**, where I build full-stack software, developer tooling, and automated quality/security pipelines in **Python, TypeScript, JavaScript, React/Next.js, FastAPI, PostgreSQL, and Playwright**.

When building web apps at Lukie Labs, keeping asset payloads lean directly improves Core Web Vitals. KinetiCodec gives me an instant, private workbench for optimizing media assets in bulk.

**Connect with me & explore the rest of the Lukie Labs Open-Source Suite (`#001`–`#020`):**
- **Portfolio & Software Lab:** [https://lukie.com.br](https://lukie.com.br)
- **GitHub:** [https://github.com/lucasbritomaia](https://github.com/lucasbritomaia)
- **LinkedIn:** [https://www.linkedin.com/in/lucasbritomaia/](https://www.linkedin.com/in/lucasbritomaia/)

Topics: `#media-converter` `#audio-processing` `#wav-encoder` `#zip-builder` `#webp` `#local-first` `#lukie-labs`
