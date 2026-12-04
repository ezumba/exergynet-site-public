#!/usr/bin/env node
/**
 * Permanent Responsive & Desktop Element-Bounds Acceptance Gate
 * (EDT-NEOCLOUD-001 Mobile Remediation Closeout)
 *
 * Audits every published HTML page in the repository (or live --base-url) across:
 *   - 320x568 (narrow mobile)
 *   - 390x844 (standard mobile)
 *   - 1440x900 (desktop non-regression)
 *
 * Enforces:
 *   1. Zero unintended horizontal document/body overflow.
 *   2. Zero clipped commercial/editorial elements outside intentional horizontal
 *      scroll containers (overflow-x: auto|scroll, tables, pre/code terminals, SVGs).
 *   3. Desktop multi-column grid non-regression on canonical & simulator layouts.
 *   4. Optional (--mobile-ux) end-to-end mobile interaction check covering simulator
 *      controls, commercial CTAs, evaluation links, and developer registration pathways.
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');

function listHtmlFiles(dir, relBase = '') {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === '.git' || ent.name === 'partials' || ent.name === 'node_modules') continue;
    const full = path.join(dir, ent.name);
    const rel = relBase ? `${relBase}/${ent.name}` : ent.name;
    if (ent.isDirectory()) out = out.concat(listHtmlFiles(full, rel));
    else if (ent.name.endsWith('.html')) out.push(rel);
  }
  return out.sort();
}

function toLiveUrl(baseUrl, relPath) {
  const cleanBase = baseUrl.replace(/\/$/, '');
  if (relPath === 'index.html') return `${cleanBase}/`;
  if (relPath.endsWith('/index.html')) {
    return `${cleanBase}/${relPath.slice(0, -'index.html'.length)}`;
  }
  if (relPath.startsWith('neocloud/') || relPath.startsWith('infrastructure/') || relPath.startsWith('solutions/')) {
    return `${cleanBase}/${relPath.replace(/\.html$/, '')}`;
  }
  return `${cleanBase}/${relPath}`;
}

async function auditViewport(browser, pages, baseUrl, isLive, vpName, vp) {
  const ctx = await browser.newContext({ viewport: vp });
  const page = await ctx.newPage();
  const failures = [];

  for (const rel of pages) {
    const url = isLive ? toLiveUrl(baseUrl, rel) : `${baseUrl}/${rel}`;
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    const status = resp ? resp.status() : 0;
    if (status >= 400 || status === 0) {
      failures.push({ vp: vpName, page: rel, url, status, error: `HTTP ${status}` });
      continue;
    }
    await page.waitForTimeout(45);

    const res = await page.evaluate((checkDesktopGrids) => {
      const doc = document.documentElement;
      const cw = doc.clientWidth;
      const sw = doc.scrollWidth;
      const bw = document.body ? document.body.scrollWidth : 0;
      const clipped = [];

      const sel = 'h1,h2,h3,p,a,button,pre,table,img,.card,.btn,.button,.stat-item,.nc-kpi-box,.nc-option-card,.nc-out-stat,.nc-pillar-card';
      for (const el of document.querySelectorAll(sel)) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
        if (el.classList.contains('skip')) continue;

        let inIntentionalScroll = false;
        let p = el.parentElement;
        while (p && p !== document.body && p !== doc) {
          const pcs = getComputedStyle(p);
          if (pcs.overflowX === 'auto' || pcs.overflowX === 'scroll') {
            inIntentionalScroll = true;
            break;
          }
          p = p.parentElement;
        }
        if (inIntentionalScroll) continue;

        const tag = el.tagName;
        if ((tag === 'TABLE' || tag === 'PRE' || tag === 'SVG' || tag === 'CANVAS') &&
            (cs.overflowX === 'auto' || cs.overflowX === 'scroll')) {
          continue;
        }

        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > cw + 2) {
          const id = el.id ? '#' + el.id : '';
          const cls = typeof el.className === 'string' && el.className.trim()
            ? '.' + el.className.trim().split(/\s+/)[0]
            : '';
          clipped.push(`${tag.toLowerCase()}${id}${cls}(R=${Math.round(r.right)},W=${Math.round(r.width)})`);
          if (clipped.length >= 5) break;
        }
      }

      const desktopIssues = [];
      if (checkDesktopGrids) {
        const strip5 = document.querySelector('.result-strip-5');
        if (strip5) {
          const cols = getComputedStyle(strip5).gridTemplateColumns.split(' ').filter(Boolean).length;
          if (cols !== 5) desktopIssues.push(`result-strip-5 cols=${cols} != 5`);
        }
        const simGrid = document.querySelector('.nc-sim-grid');
        if (simGrid) {
          const cols = getComputedStyle(simGrid).gridTemplateColumns.split(' ').filter(Boolean).length;
          if (cols !== 2) desktopIssues.push(`nc-sim-grid cols=${cols} != 2`);
        }
        const evGrid = document.querySelector('.nc-evidence-grid');
        if (evGrid) {
          const cols = getComputedStyle(evGrid).gridTemplateColumns.split(' ').filter(Boolean).length;
          if (cols !== 3) desktopIssues.push(`nc-evidence-grid cols=${cols} != 3`);
        }
        const navlinks = document.getElementById('navlinks');
        if (navlinks && getComputedStyle(navlinks).display === 'none') {
          desktopIssues.push('desktop #navlinks hidden');
        }
      }

      return { cw, sw, bw, clipped, desktopIssues };
    }, vpName === 'desktop_1440');

    if (res.sw > res.cw || res.bw > res.cw || res.clipped.length > 0 || res.desktopIssues.length > 0) {
      failures.push({ vp: vpName, page: rel, url, ...res });
    }
  }

  await ctx.close();
  return failures;
}

async function verifyMobilePathways(browser, baseUrl, isLive) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));

  const urlFor = (rel) => isLive ? toLiveUrl(baseUrl, rel) : `${baseUrl}/${rel}`;

  // 1. Neocloud mobile simulator controls, commercial CTAs & evaluation links
  await page.goto(urlFor('neocloud/coreweave.html'), { waitUntil: 'networkidle' });
  const ctaEval = page.locator('a.btn-primary', { hasText: 'Request a 48-Hour Workload Assessment' }).first();
  const ctaModel = page.locator('a.btn-secondary', { hasText: 'Model Your Infrastructure' }).first();
  assert(await ctaEval.isVisible(), 'CoreWeave mobile primary CTA not visible');
  assert(await ctaModel.isVisible(), 'CoreWeave mobile secondary CTA not visible');
  assert.strictEqual((await page.locator('#out-gpu-equiv').innerText()).trim(), '12,150');

  await page.locator('.nc-preset-btn[data-preset="reference"]').click();
  assert.strictEqual((await page.locator('#out-gpu-equiv').innerText()).trim(), '60,000');
  await page.fill('#inp-fleet-gpus', '500000');
  assert.strictEqual((await page.locator('#out-gpu-equiv').innerText()).trim(), '30,000');

  await page.fill('#eval-contact', 'mobile-qa@coreweave.com');
  const evalPortalHref = await page.locator('#eval-portal-link').getAttribute('href');
  const evalMailHref = await page.locator('#eval-mailto-link').getAttribute('href');
  assert(evalPortalHref && evalPortalHref.startsWith('https://eval.exergynet.org/evaluator'), 'Invalid eval portal link');
  assert(evalMailHref && evalMailHref.startsWith('mailto:ai@exergynet.org') && evalMailHref.includes('mobile-qa%40coreweave.com'), 'Invalid eval mailto link');

  // 2. Infrastructure mobile simulator controls, Executive Summary & qualification request pathway
  await page.goto(urlFor('infrastructure/nvidia.html'), { waitUntil: 'networkidle' });
  const infraCta1 = page.locator('a.btn-primary', { hasText: 'Request Joint Infrastructure Qualification' }).first();
  const infraCta2 = page.locator('a.btn-secondary', { hasText: 'Model Infrastructure Productivity' }).first();
  assert(await infraCta1.isVisible(), 'NVIDIA mobile primary CTA not visible');
  assert(await infraCta2.isVisible(), 'NVIDIA mobile secondary CTA not visible');
  assert.strictEqual(await page.locator('#executive-summary .stat-item').count(), 4, 'Missing 4-item Executive Summary');
  await page.fill('#inp-demand-red', '50');
  assert.strictEqual((await page.locator('#out-cap-released').innerText()).trim(), '9.20%');

  // 3. Mobile navigation drawer + Developer registration pathways
  await page.goto(urlFor('developers.html'), { waitUntil: 'networkidle' });
  const menuBtn = page.locator('button.menu-toggle');
  if (await menuBtn.isVisible()) {
    await menuBtn.click();
    assert.strictEqual(await menuBtn.getAttribute('aria-expanded'), 'true', 'Mobile menu did not expand');
  }
  const portalLinks = await page.locator('a[href*="portal.exergynet.org"]').count();
  assert(portalLinks >= 1, 'developers.html missing portal.exergynet.org registration link');

  await page.goto(urlFor('epies-001-onboarding.html'), { waitUntil: 'networkidle' });
  const evalLinks = await page.locator('a[href*="eval.exergynet.org"]').count();
  assert(evalLinks >= 1, 'epies-001-onboarding.html missing eval.exergynet.org link');

  // 4. Demand-Side Authority Assessment & Agent Economics Simulator on mobile
  await page.goto(urlFor('solutions/regulated-enterprise.html'), { waitUntil: 'networkidle' });
  assert.strictEqual((await page.locator('#auth-demo-count').innerText()).trim(), '0/8');
  await page.locator('.auth-ctrl-chk[data-ctrl="machine_identity"]').check();
  await page.locator('.auth-ctrl-chk[data-ctrl="evidence_integrity"]').check();
  assert.strictEqual((await page.locator('#auth-demo-count').innerText()).trim(), '2/8');
  assert.strictEqual((await page.locator('#auth-qual-count').innerText()).trim(), '6');
  await page.fill('#inp-agents', '500');
  const netOpp = (await page.locator('#out-econ-net-opp').innerText()).trim();
  assert(netOpp.startsWith('$'), 'Agent economics sim did not compute USD: ' + netOpp);
  await page.fill('#sol-eval-contact', 'cco@enterprise.com');
  const solMail = await page.locator('#sol-eval-mailto').getAttribute('href');
  assert(solMail && solMail.startsWith('mailto:ai@exergynet.org') && solMail.includes('cco%40enterprise.com'), 'Invalid solutions mailto');

  if (isLive) {
    for (const extUrl of ['https://portal.exergynet.org/', 'https://eval.exergynet.org/evaluator']) {
      const r = await page.goto(extUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
      assert(r && r.status() === 200, `Live external pathway ${extUrl} returned ${r ? r.status() : 0}`);
    }
  }

  assert.strictEqual(errs.length, 0, 'Mobile UX JS errors: ' + errs.join('; '));
  await ctx.close();
}

(async () => {
  const args = process.argv.slice(2);
  const baseIdx = args.indexOf('--base-url');
  const explicitBase = baseIdx >= 0 ? args[baseIdx + 1] : null;
  const runMobileUx = args.includes('--mobile-ux');

  const pages = listHtmlFiles(ROOT);
  let srv = null;
  let baseUrl = explicitBase;
  const isLive = Boolean(explicitBase);

  if (!isLive) {
    const port = 18790;
    srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], {
      cwd: ROOT,
      stdio: 'ignore',
    });
    baseUrl = `http://127.0.0.1:${port}`;
    await new Promise(r => setTimeout(r, 900));
  }

  try {
    const browser = await chromium.launch();
    const viewports = [
      ['mobile_320', { width: 320, height: 568 }],
      ['mobile_390', { width: 390, height: 844 }],
      ['desktop_1440', { width: 1440, height: 900 }],
    ];

    let allFailures = [];
    for (const [vpName, vp] of viewports) {
      const fails = await auditViewport(browser, pages, baseUrl, isLive, vpName, vp);
      allFailures = allFailures.concat(fails);
      console.log(`[${vpName}] audited ${pages.length} pages -> ${fails.length} failure(s)`);
    }

    if (runMobileUx) {
      await verifyMobilePathways(browser, baseUrl, isLive);
      console.log('[mobile_ux] simulator controls, CTAs, evaluation links & developer registration pathways PASS');
    }

    await browser.close();

    if (allFailures.length > 0) {
      console.error('RESPONSIVE_BOUNDS_AUDIT_FAILED:', JSON.stringify(allFailures, null, 2));
      process.exit(1);
    }
    console.log(`RESPONSIVE_BOUNDS_AUDIT_PASS: ${pages.length} pages x ${viewports.length} viewports (${pages.length * viewports.length} checks) = 0 failures`);
  } finally {
    if (srv) srv.kill('SIGTERM');
  }
})();
