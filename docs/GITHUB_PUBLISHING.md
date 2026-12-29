# GitHub & Lukie Labs Publishing Guide — KinetiCodec

> Personal release runbook by **Lucas Brito Maia & Lukie Labs** ([lukie.com.br](https://lukie.com.br))

## 1. Repository Metadata

- **Repository Name:** `kineticodec`
- **Portfolio Suite Index:** `#003`
- **Short GitHub Description:** `KinetiCodec: Browser Universal Media, Image & RIFF-WAV Audio Batch Transcoder — free open-source replacement for CloudConvert ($18/mo) & Zamzar Pro ($25/mo). Built by Lucas Brito Maia & Lukie Labs.`
- **Website / Homepage Field:** `https://lukie.com.br/tools/kineticodec`
- **Recommended GitHub Topics:** `media-converter`, `audio-processing`, `wav-encoder`, `zip-builder`, `webp`, `local-first`, `lukie-labs`
- **License:** MIT

## 2. Pre-Push Quality Gate

Run all syntax and unit checks from inside `003-kineticodec/`:

```bash
node --check app.js
npm test
```

## 3. Initialize & Push Standalone Repository to GitHub

```bash
git init -b main
git add .
git commit -m "feat: initial release of KinetiCodec v1.0.0 by Lucas Brito Maia & Lukie Labs"
gh repo create kineticodec --public \
  --description "KinetiCodec — Browser Universal Media, Image & RIFF-WAV Audio Batch Transcoder. Created by Lucas Brito Maia & Lukie Labs." \
  --homepage "https://lukie.com.br/tools/kineticodec" \
  --source=. --remote=origin --push
git tag -a v1.0.0 -m "KinetiCodec v1.0.0"
git push origin v1.0.0
```

## 4. Deploying on Lukie Labs (`lukie.com.br`)

- **Static Route (`/tools/kineticodec/`):** Copy `index.html`, `styles.css`, `app.js`, and `assets/` under `/tools/kineticodec/` on `lukie.com.br`. Note that the top navigation link `← Lukie Labs Hub` automatically resolves to `../index.html`.

