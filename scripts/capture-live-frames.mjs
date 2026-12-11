#!/usr/bin/env node
/**
 * Authentic frames of the live project websites, at the exact pixel sizes the
 * site uses (no upscaling). Needs Playwright + Chromium (already in devDependencies).
 *
 *   npm run assets:live-frames                    all projects
 *   npm run assets:live-frames -- --only cafe360  one project
 *
 * Writes the untouched captures to assets-src/projects/<slug>/raw/<frame>.png and
 * optimised WebP to public/images/projects/<slug>/<frame>.webp:
 *   wide      2400×1500  desktop (16:10)  — detail hero, /work list, "Next project"
 *   tall      1280×1600  phone or tablet portrait (4:5)
 *   standard  1920×1440  desktop (4:3)
 *
 * Frames are chosen by section text, not coordinates, and wait for fonts and
 * the page's own entrance animations. Interactions (mood selector, before/after
 * reveal) are performed as a visitor would. Sections that show placeholder
 * content on the live site are never targeted.
 */
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;

const PROJECTS = {
  cafe360: { url: 'https://www.cafe360.ae/', slug: 'cafe360', tall: 'phone', wide: { mood: 'BRUNCH MOOD' }, standard: { text: /HUNGRY/i, frac: 0.16 } },
  'shots-laundry': { url: 'https://www.shotslaundry.com/', slug: 'shots-laundry', tall: 'tablet', wide: { reveal: true, frac: 0.12 }, standard: { text: /JOURNEY/i, frac: 0.2 } },
  'yeet-resto-cafe': { url: 'https://www.yeetresto.com/', slug: 'yeet-resto-cafe', tall: 'phone', wide: {}, standard: { text: /CRUNCH/i, frac: 0.2 } },
};
const SIZE = { wide: [2400, 1500], tall: [1280, 1600], standard: [1920, 1440] };
const VIEW = {
  wide: { viewport: { width: 1200, height: 750 }, deviceScaleFactor: 2 },
  standard: { viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1.5 },
  phone: { ...devices['iPhone 13'], viewport: { width: 400, height: 500 }, deviceScaleFactor: 3.2 },
  tablet: { viewport: { width: 800, height: 1000 }, deviceScaleFactor: 1.6 },
};

/** Seek to a section, re-measuring each step because the page settles while it loads. */
async function seek(p, spec) {
  const measure = () =>
    p.evaluate((sp) => {
      let el = null;
      if (sp.wrap) el = [...document.querySelectorAll('div')].find((e) => /^BeforeTransformation/.test((e.textContent || '').trim()) && e.className.toString().includes('group/wrap'));
      else {
        const rx = new RegExp(sp.source, sp.flags);
        el = [...document.querySelectorAll('h1,h2,h3,p,span,div,a,button')].find((e) => e.childElementCount === 0 && rx.test((e.innerText || '').trim()));
      }
      return el ? el.getBoundingClientRect().top + scrollY - innerHeight * sp.frac : null;
    }, { source: spec.text?.source ?? '', flags: spec.text?.flags ?? '', wrap: !!spec.wrap, frac: spec.frac });
  for (let k = 0; k < 40; k++) {
    const y = await measure();
    if (y == null) return false;
    const cur = await p.evaluate(() => scrollY);
    if (Math.abs(y - cur) < 3) break;
    await p.evaluate((v) => window.scrollTo(0, v), cur + (y - cur) * 0.6);
    await p.waitForTimeout(160);
  }
  return true;
}

async function capture(browser, cfg, frame, kind) {
  const ctx = await browser.newContext(VIEW[kind]);
  const p = await ctx.newPage();
  await p.goto(cfg.url, { waitUntil: 'networkidle', timeout: 120000 }).catch(() => {});
  await p.waitForTimeout(6000);
  await p.evaluate(() => document.fonts && document.fonts.ready);
  const spec = cfg[frame];
  if (spec?.reveal) spec.wrap = true;
  if (spec?.text || spec?.wrap) {
    if (!(await seek(p, spec))) throw new Error(`${cfg.slug} ${frame}: section not found`);
    await p.waitForTimeout(1800);
  }
  if (spec?.mood) {
    await p.locator('button', { hasText: spec.mood }).first().click();
    await p.waitForTimeout(2200);
  }
  if (spec?.reveal) {
    const box = await p.evaluate(() => {
      const el = [...document.querySelectorAll('div')].find((e) => /^BeforeTransformation/.test((e.textContent || '').trim()) && e.className.toString().includes('group/wrap'));
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    const cx = box.x + box.w * 0.5;
    await p.mouse.move(cx, box.y + box.h * 0.2);
    await p.mouse.down();
    for (let i = 1; i <= 24; i++) {
      await p.mouse.move(cx, box.y + box.h * (0.2 + 0.25 * (i / 24)));
      await p.waitForTimeout(25);
    }
    await p.mouse.up();
    await p.mouse.move(10, 10);
    await p.waitForTimeout(1200);
  }
  const buf = await p.screenshot();
  await ctx.close();
  return buf;
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
for (const [key, cfg] of Object.entries(PROJECTS)) {
  if (only && only !== key) continue;
  const raw = path.join(ROOT, 'assets-src/projects', cfg.slug, 'raw');
  const out = path.join(ROOT, 'public/images/projects', cfg.slug);
  fs.mkdirSync(raw, { recursive: true });
  fs.mkdirSync(out, { recursive: true });
  for (const frame of ['wide', 'standard', 'tall']) {
    const kind = frame === 'tall' ? cfg.tall : frame;
    const buf = await capture(browser, cfg, frame, kind);
    fs.writeFileSync(path.join(raw, `${frame}.png`), buf);
    const [w, h] = SIZE[frame];
    const meta = await sharp(buf).metadata();
    if (meta.width !== w || meta.height !== h) throw new Error(`${cfg.slug} ${frame}: ${meta.width}x${meta.height}, expected ${w}x${h}`);
    await sharp(buf).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(path.join(out, `${frame}.webp`));
    console.log(`✓ ${cfg.slug}/${frame}  ${w}×${h}  ${Math.round(fs.statSync(path.join(out, `${frame}.webp`)).size / 1024)} KB`);
  }
}
await browser.close();
