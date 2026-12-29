/**
 * KinetiCodec — Browser Universal Media, Image & RIFF-WAV Audio Batch Transcoder
 * Created by Lucas Brito Maia & Lukie Labs (https://lukie.com.br)
 */
(function (root) {
  "use strict";

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZipArchive(entries) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = enc.encode(entry.name);
      const data = entry.bytes instanceof Uint8Array ? entry.bytes : new Uint8Array(entry.bytes);
      const sum = crc32(data);

      const local = new Uint8Array(30 + nameBytes.length + data.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(8, 0, true); // store uncompressed
      lv.setUint32(14, sum, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      local.set(nameBytes, 30);
      local.set(data, 30 + nameBytes.length);
      localParts.push(local);

      const central = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint32(16, sum, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      central.set(nameBytes, 46);
      centralParts.push(central);

      offset += local.length;
    }

    const centralSize = centralParts.reduce((a, b) => a + b.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);

    const out = new Uint8Array(offset + centralSize + 22);
    let pos = 0;
    for (const p of localParts) { out.set(p, pos); pos += p.length; }
    for (const p of centralParts) { out.set(p, pos); pos += p.length; }
    out.set(eocd, pos);
    return out;
  }

  function encodePcmWav(floatSamples, sampleRate) {
    const numChannels = 1;
    const bytesPerSample = 2;
    const dataSize = floatSamples.length * bytesPerSample;
    const buf = new ArrayBuffer(44 + dataSize);
    const v = new DataView(buf);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };

    writeStr(0, "RIFF");
    v.setUint32(4, 36 + dataSize, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); // PCM
    v.setUint16(22, numChannels, true);
    v.setUint32(24, sampleRate, true);
    v.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
    v.setUint16(32, numChannels * bytesPerSample, true);
    v.setUint16(34, 16, true);
    writeStr(36, "data");
    v.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < floatSamples.length; i++) {
      const clamped = Math.max(-1, Math.min(1, floatSamples[i]));
      v.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
    return new Uint8Array(buf);
  }

  function resampleMono(samples, srcRate, dstRate) {
    if (srcRate === dstRate) return samples;
    const ratio = srcRate / dstRate;
    const outLen = Math.max(1, Math.floor(samples.length / ratio));
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const a = samples[idx] || 0;
      const b = samples[Math.min(samples.length - 1, idx + 1)] || 0;
      out[i] = a + (b - a) * frac;
    }
    return out;
  }

  const KinetiCodecCore = { crc32, buildZipArchive, encodePcmWav, resampleMono };
  if (typeof module !== "undefined" && module.exports) module.exports = KinetiCodecCore;
  root.KinetiCodecCore = KinetiCodecCore;

  if (typeof document === "undefined") return;

  const jobs = [];
  const queueEl = document.getElementById("kc-queue-list");
  const countEl = document.getElementById("kc-count");
  const savingsEl = document.getElementById("kc-savings");
  const qualEl = document.getElementById("kc-quality");
  const qualValEl = document.getElementById("kc-quality-val");

  qualEl.addEventListener("input", () => { qualValEl.textContent = `${qualEl.value}%`; });

  function fmtBytes(n) {
    if (n < 1024) return `${n} B`;
    if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / 1048576).toFixed(2)} MB`;
  }

  function renderQueue() {
    countEl.textContent = String(jobs.length);
    let inBytes = 0, outBytes = 0;
    jobs.forEach((j) => {
      inBytes += j.inputSize;
      if (j.outputBytes) outBytes += j.outputBytes.length;
    });
    if (inBytes > 0 && outBytes > 0) {
      const pct = Math.round(((outBytes - inBytes) / inBytes) * 100);
      savingsEl.textContent = `${pct > 0 ? "+" : ""}${pct}% (${fmtBytes(outBytes)})`;
    } else {
      savingsEl.textContent = "Ready";
    }

    if (!jobs.length) {
      queueEl.innerHTML = `<div style="color:var(--ink-muted); font-size:0.86rem;">Queue empty. Drop files or click "Load 4 Sample Media &amp; Audio Assets" to test batch transcoding.</div>`;
      return;
    }

    queueEl.innerHTML = jobs
      .map(
        (j, i) => `
      <div class="kc-job">
        <div>
          <div style="font-weight:600; color:var(--ink-primary);">${j.name}</div>
          <div class="ll-mono" style="font-size:0.73rem; color:var(--ink-muted);">Source: ${j.kind.toUpperCase()} • ${fmtBytes(j.inputSize)}</div>
        </div>
        <div>
          ${
            j.outputBytes
              ? `<span class="ll-tag ll-tag-emerald">READY • ${j.outputName} (${fmtBytes(j.outputBytes.length)})</span>`
              : `<span class="ll-tag ll-tag-amber">${j.status}</span>`
          }
        </div>
        <div style="display:flex; gap:0.45rem;">
          ${
            j.outputBytes
              ? `<button class="ll-btn ll-btn-primary" data-dl="${i}" type="button" style="padding:0.35rem 0.7rem; font-size:0.76rem;">Save ↓</button>`
              : `<button class="ll-btn" data-run="${i}" type="button" style="padding:0.35rem 0.7rem; font-size:0.76rem;">Convert</button>`
          }
        </div>
      </div>`
      )
      .join("");
  }

  async function transcodeJob(job) {
    job.status = "Transcoding...";
    renderQueue();

    if (job.kind === "audio") {
      const dstRate = Number(document.getElementById("kc-wav-rate").value);
      let mono = job.rawSamples;
      let srcRate = job.sampleRate || 44100;
      if (!mono && job.blob) {
        const actx = new (window.AudioContext || window.webkitAudioContext)();
        const decoded = await actx.decodeAudioData(await job.blob.arrayBuffer());
        srcRate = decoded.sampleRate;
        mono = new Float32Array(decoded.getChannelData(0));
        actx.close();
      }
      const resampled = resampleMono(mono, srcRate, dstRate);
      job.outputBytes = encodePcmWav(resampled, dstRate);
      const base = job.name.replace(/\.[^.]+$/, "");
      job.outputName = `${base}-${dstRate}Hz.wav`;
      job.mime = "audio/wav";
      job.status = "Done";
      return;
    }

    const fmt = document.getElementById("kc-img-format").value;
    const quality = Number(qualEl.value) / 100;
    const maxW = Number(document.getElementById("kc-max-width").value) || 1600;
    const ext = fmt === "image/png" ? "png" : fmt === "image/jpeg" ? "jpg" : "webp";

    const imgUrl = URL.createObjectURL(job.blob);
    const img = await new Promise((res, rej) => {
      const el = new Image();
      el.onload = () => res(el);
      el.onerror = rej;
      el.src = imgUrl;
    });
    URL.revokeObjectURL(imgUrl);

    const scale = img.width > maxW ? maxW / img.width : 1;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    const cctx = c.getContext("2d");
    if (fmt === "image/jpeg") {
      cctx.fillStyle = "#0b0f17";
      cctx.fillRect(0, 0, c.width, c.height);
    }
    cctx.drawImage(img, 0, 0, c.width, c.height);
    const outBlob = await new Promise((r) => c.toBlob(r, fmt, quality));
    job.outputBytes = new Uint8Array(await outBlob.arrayBuffer());
    job.outputName = `${job.name.replace(/\.[^.]+$/, "")}.${ext}`;
    job.mime = fmt;
    job.status = "Done";
  }

  async function seedSampleAssets() {
    jobs.length = 0;
    // 1. High-res procedural photo canvas
    const c1 = document.createElement("canvas");
    c1.width = 1280; c1.height = 800;
    const g1 = c1.getContext("2d");
    const grad = g1.createLinearGradient(0, 0, 1280, 800);
    grad.addColorStop(0, "#0b192c"); grad.addColorStop(1, "#14d4f4");
    g1.fillStyle = grad; g1.fillRect(0, 0, 1280, 800);
    g1.fillStyle = "#090d14"; g1.fillRect(90, 90, 1100, 620);
    g1.fillStyle = "#16d39a"; g1.font = "700 44px sans-serif";
    g1.fillText("LUKIE LABS — TELEMETRY CAPTURE FRAME", 150, 380);
    const b1 = await new Promise((r) => c1.toBlob(r, "image/png"));
    jobs.push({ name: "telemetry-capture-1280p.png", kind: "image", inputSize: b1.size, blob: b1, status: "Queued" });

    // 2. Vector SVG Diagram
    const svgText = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600"><rect width="900" height="600" fill="#090d14"/><circle cx="450" cy="300" r="190" fill="none" stroke="#14d4f4" stroke-width="10"/><polygon points="450,150 590,390 310,390" fill="none" stroke="#16d39a" stroke-width="8"/></svg>`;
    const b2 = new Blob([svgText], { type: "image/svg+xml" });
    jobs.push({ name: "architecture-badge.svg", kind: "image", inputSize: b2.size, blob: b2, status: "Queued" });

    // 3. Uncompressed 44.1kHz Synth Audio Clip (2.5 sec)
    const sr = 44100;
    const samples = new Float32Array(sr * 2.5);
    for (let i = 0; i < samples.length; i++) {
      const t = i / sr;
      samples[i] = 0.45 * Math.sin(2 * Math.PI * 220 * t) * Math.exp(-t * 0.8) + 0.25 * Math.sin(2 * Math.PI * 440 * t);
    }
    const wavRaw = encodePcmWav(samples, sr);
    jobs.push({ name: "podcast-intro-44k.wav", kind: "audio", inputSize: wavRaw.length, rawSamples: samples, sampleRate: sr, status: "Queued" });

    // 4. Product Card PNG
    const c4 = document.createElement("canvas");
    c4.width = 1000; c4.height = 1000;
    const g4 = c4.getContext("2d");
    g4.fillStyle = "#101826"; g4.fillRect(0, 0, 1000, 1000);
    g4.strokeStyle = "#f5a623"; g4.lineWidth = 14; g4.strokeRect(120, 120, 760, 760);
    g4.fillStyle = "#f0f5fa"; g4.font = "700 48px monospace"; g4.fillText("KINETICODEC BATCH", 230, 515);
    const b4 = await new Promise((r) => c4.toBlob(r, "image/png"));
    jobs.push({ name: "catalog-square-1000.png", kind: "image", inputSize: b4.size, blob: b4, status: "Queued" });

    for (const j of jobs) await transcodeJob(j);
    renderQueue();
  }

  document.getElementById("kc-file-input").addEventListener("change", async (e) => {
    for (const f of e.target.files) {
      const kind = f.type.startsWith("audio/") || f.name.endsWith(".wav") ? "audio" : "image";
      jobs.push({ name: f.name, kind, inputSize: f.size, blob: f, status: "Queued" });
    }
    renderQueue();
  });

  document.getElementById("kc-seed-btn").addEventListener("click", seedSampleAssets);
  document.getElementById("kc-run-all").addEventListener("click", async () => {
    for (const j of jobs) await transcodeJob(j);
    renderQueue();
  });
  document.getElementById("kc-clear-btn").addEventListener("click", () => {
    jobs.length = 0;
    renderQueue();
  });

  queueEl.addEventListener("click", async (e) => {
    const runIdx = e.target.getAttribute("data-run");
    if (runIdx !== null) {
      await transcodeJob(jobs[Number(runIdx)]);
      renderQueue();
    }
    const dlIdx = e.target.getAttribute("data-dl");
    if (dlIdx !== null) {
      const j = jobs[Number(dlIdx)];
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([j.outputBytes], { type: j.mime }));
      a.download = j.outputName;
      a.click();
    }
  });

  document.getElementById("kc-download-zip").addEventListener("click", async () => {
    for (const j of jobs) {
      if (!j.outputBytes) await transcodeJob(j);
    }
    renderQueue();
    if (!jobs.length) return;
    const zipBytes = buildZipArchive(jobs.map((j) => ({ name: j.outputName, bytes: j.outputBytes })));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([zipBytes], { type: "application/zip" }));
    a.download = "kineticodec-batch-output.zip";
    a.click();
  });

  seedSampleAssets();
})(typeof globalThis !== "undefined" ? globalThis : window);
