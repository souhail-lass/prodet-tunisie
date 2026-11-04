#!/usr/bin/env node
/**
 * Homepage hero fold check on real phone viewports. For each width it saves a
 * first-screen screenshot and reports what a visitor sees before scrolling:
 *  - H1 and lead line counts
 *  - whether the hero product imagery and the primary CTA are inside the fold
 *    (the fold ends above the mobile dock when it is shown)
 *  - horizontal overflow
 *  - failed network requests (4xx/5xx or aborted) and console errors
 *
 *   node scripts/responsive-check.mjs
 *   CHECK_SITE=https://www.prodet.com.tn CHECK_PATH=/fr node scripts/responsive-check.mjs
 *
 * Screenshots land in .responsive-check/ (gitignored).
 */
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const SITE = process.env.CHECK_SITE || 'http://localhost:3004';
const PATH = process.env.CHECK_PATH || '/fr';
const OUT = '.responsive-check';

/** Common phone CSS viewports: small Android, iPhone 14/15, iPhone Pro Max. */
const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
];

/** Runs in the page. Line counts use the rendered line-height, not guesses. */
function probe() {
  const lines = (el) => {
    if (!el) return null;
    const style = getComputedStyle(el);
    const lh = Number.parseFloat(style.lineHeight);
    const box = el.getBoundingClientRect();
    const pad = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
    return Number.isFinite(lh) && lh > 0 ? Math.round((box.height - pad) / lh) : null;
  };
  const dock = document.querySelector('.mdock');
  const dockTop = dock && dock.offsetParent !== null ? dock.getBoundingClientRect().top : null;
  const vh = dockTop ?? window.innerHeight;
  const inFold = (el, minVisible = 0.5) => {
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    if (r.height === 0) return 'hidden';
    const limit = dock?.contains(el) ? window.innerHeight : vh;
    const visible = Math.max(0, Math.min(r.bottom, limit) - Math.max(r.top, 0));
    return visible / r.height >= minVisible ? 'yes' : `no (top=${Math.round(r.top)})`;
  };
  const h1 = document.querySelector('.hero h1');
  const lead = document.querySelector('.hero__sub');
  // Phones replace the hero photo with the famille list just below the hero.
  const shot = [
    ...document.querySelectorAll('.hero__shot, .home-familles .famille-card__media'),
  ].find((el) => el.getBoundingClientRect().height > 0);
  // Phones hide the hero buttons; the devis entry point is the tab bar.
  const cta = [
    ...document.querySelectorAll('.hero__cta .pds-btn--primary, .mdock__item--quote'),
  ].find((el) => el.getBoundingClientRect().height > 0);
  const stats = [...document.querySelectorAll('.hero__stats > *')];
  const statRows = new Set(stats.map((s) => Math.round(s.getBoundingClientRect().top))).size;
  return {
    h1Lines: lines(h1),
    leadLines: lines(lead),
    imageInFold: inFold(shot, 0.6),
    ctaInFold: inFold(cta, 1),
    statRows: stats.length ? statRows : null,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  };
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
let failures = 0;

for (const vp of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const failed = [];
  const consoleErrors = [];
  page.on('response', (res) => {
    if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`);
  });
  page.on('requestfailed', (req) => {
    const reason = req.failure()?.errorText ?? 'failed';
    if (reason.includes('ERR_ABORTED')) return;
    failed.push(`${reason} ${req.url()}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 200));
  });

  await page.goto(`${SITE}${PATH}`, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const r = await page.evaluate(probe);
  const file = `${OUT}/hero-fold-${vp.width}.png`;
  await page.screenshot({ path: file });

  const problems = [];
  if (r.h1Lines != null && r.h1Lines > 3) problems.push(`H1 ${r.h1Lines} lines (max 3)`);
  if (r.leadLines != null && r.leadLines > 2) problems.push(`lead ${r.leadLines} lines (max 2)`);
  if (r.imageInFold !== 'yes') problems.push(`image in fold: ${r.imageInFold}`);
  if (r.ctaInFold !== 'yes') problems.push(`primary CTA in fold: ${r.ctaInFold}`);
  if (r.statRows != null && r.statRows > 1) problems.push(`stats wrap onto ${r.statRows} rows`);
  if (r.overflow > 1) problems.push(`horizontal overflow +${r.overflow}px`);
  for (const f of [...new Set(failed)]) problems.push(`request ${f}`);
  for (const e of [...new Set(consoleErrors)]) problems.push(`console ${e}`);
  failures += problems.length;

  console.log(
    `${problems.length ? 'FAIL' : 'ok  '} ${vp.width}x${vp.height}  h1=${r.h1Lines} lead=${r.leadLines} image=${r.imageInFold} cta=${r.ctaInFold} statRows=${r.statRows ?? '-'}  -> ${file}`,
  );
  for (const p of problems) console.log(`       - ${p}`);
  await context.close();
}

await browser.close();
process.exit(failures ? 1 : 0);
