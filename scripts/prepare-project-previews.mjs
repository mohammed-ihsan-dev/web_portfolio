#!/usr/bin/env node
/**
 * Project preview images (supplied renders of the three client sites).
 *
 *   npm run assets:previews
 *
 * Sources stay untouched in assets-src/projects/previews/. Outputs, at native
 * resolution (never upscaled), in public/images/projects/<slug>/:
 *   wide.webp      16:10   detail-page hero, /work and "Next project" thumbnails
 *   tall.webp      4:5     gallery (and PRESS'D's homepage cover)
 *   standard.webp  4:3     mobile homepage card, gallery
 *
 * `erase` removes regions that must not be published (e.g. statistics that do
 * not match the live site): the area is refilled from its surroundings.
 * `crop` takes a region of the source (no stretching).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'assets-src/projects/previews');
const OUT = path.join(ROOT, 'public/images/projects');

const JOBS = [
  { slug: 'halima-trading', name: 'wide', src: 'halima-trading-16x10.png' },
  { slug: 'halima-trading', name: 'tall', src: 'halima-trading-4x5.png' },
  // Supplied as a 1058×1487 portrait (not 4:3): its top part, cropped to 4:3 (no stretching).
  { slug: 'halima-trading', name: 'standard', src: 'halima-trading-portrait.png', crop: [0, 70, 1058, 794] },
  { slug: 'press-d-cafe', name: 'wide', src: 'press-d-cafe-16x10.png' },
  { slug: 'press-d-cafe', name: 'tall', src: 'press-d-cafe-4x5.png' },
  { slug: 'press-d-cafe', name: 'standard', src: 'press-d-cafe-4x3.png' },
  // Zinda Learn: the generated statistic rows do not match the live site (3 students, 2+ courses,
  // 2+ experts, 5.0) — they are removed rather than published.
  { slug: 'zinda-learn', name: 'wide', src: 'zinda-learn-16x10.png', erase: [[340, 806, 1252, 937]] },
  { slug: 'zinda-learn', name: 'tall', src: 'zinda-learn-4x5.png' },
  { slug: 'zinda-learn', name: 'standard', src: 'zinda-learn-4x3.png', erase: [[66, 906, 1380, 1040]] },
];

/** Smooth fill of the masked pixels from everything around them (multi-resolution pull-push). */
function pullPush(rgb, known, W, H) {
  const levels = [{ rgb: new Float32Array(W * H * 3), w: new Float32Array(W * H), W, H }];
  for (let i = 0; i < W * H; i++) {
    levels[0].w[i] = known[i];
    for (let c = 0; c < 3; c++) levels[0].rgb[i * 3 + c] = rgb[i * 3 + c] * known[i];
  }
  while (levels.at(-1).W > 1 || levels.at(-1).H > 1) {
    const p = levels.at(-1);
    const nW = Math.max(1, Math.ceil(p.W / 2));
    const nH = Math.max(1, Math.ceil(p.H / 2));
    const n = { rgb: new Float32Array(nW * nH * 3), w: new Float32Array(nW * nH), W: nW, H: nH };
    for (let y = 0; y < p.H; y++)
      for (let x = 0; x < p.W; x++) {
        const s = y * p.W + x;
        const d = (y >> 1) * nW + (x >> 1);
        n.w[d] += p.w[s];
        for (let c = 0; c < 3; c++) n.rgb[d * 3 + c] += p.rgb[s * 3 + c];
      }
    levels.push(n);
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const p = levels[l + 1];
    const q = levels[l];
    const norm = (i, c) => p.rgb[i * 3 + c] / (p.w[i] || 1e-9);
    for (let y = 0; y < q.H; y++)
      for (let x = 0; x < q.W; x++) {
        const i = y * q.W + x;
        if (q.w[i] >= 1) continue;
        const fx = Math.min(p.W - 1, Math.max(0, (x + 0.5) / 2 - 0.5));
        const fy = Math.min(p.H - 1, Math.max(0, (y + 0.5) / 2 - 0.5));
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const x1 = Math.min(p.W - 1, x0 + 1);
        const y1 = Math.min(p.H - 1, y0 + 1);
        const tx = fx - x0;
        const ty = fy - y0;
        const k = 1 - q.w[i];
        for (let c = 0; c < 3; c++) {
          const v = (norm(y0 * p.W + x0, c) * (1 - tx) + norm(y0 * p.W + x1, c) * tx) * (1 - ty) + (norm(y1 * p.W + x0, c) * (1 - tx) + norm(y1 * p.W + x1, c) * tx) * ty;
          q.rgb[i * 3 + c] += v * k;
        }
        q.w[i] = 1;
      }
  }
  const L = levels[0];
  const out = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) out[i * 3 + c] = L.rgb[i * 3 + c] / (L.w[i] || 1);
  return out;
}

const report = [];
for (const job of JOBS) {
  let img = sharp(path.join(SRC, job.src)).removeAlpha();
  if (job.crop) {
    const [left, top, width, height] = job.crop;
    img = img.extract({ left, top, width, height });
  }
  let { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  if (job.erase) {
    const known = new Float32Array(W * H).fill(1);
    for (const [x0, y0, x1, y1] of job.erase) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) known[y * W + x] = 0;
    const filled = pullPush(data, known, W, H);
    const out = Buffer.from(data);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (known[i]) continue;
        // feather the rectangle's edge so no seam shows; fine grain so the fill isn't plasticky
        let edge = 1;
        for (const [x0, y0, x1, y1] of job.erase) if (x >= x0 && x < x1 && y >= y0 && y < y1) edge = Math.min(1, Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y) / 10);
        const grain = ((((x * 73856093) ^ (y * 19349663)) >>> 0) % 5) - 2;
        for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.max(0, Math.min(255, Math.round(data[i * 3 + c] * (1 - edge) + (filled[i * 3 + c] + grain) * edge)));
      }
    data = out;
  }
  fs.mkdirSync(path.join(OUT, job.slug), { recursive: true });
  const file = path.join(OUT, job.slug, `${job.name}.webp`);
  // quality high enough for small UI text to stay crisp
  await sharp(data, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 86, effort: 6, smartSubsample: true }).toFile(file);
  report.push(`${job.slug.padEnd(15)} ${job.name.padEnd(9)} ${W}×${H}  ${Math.round(fs.statSync(file).size / 1024)} KB`);
}
console.log(report.join('\n'));
