#!/usr/bin/env node
'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (_) {
  ({ chromium } = require('/tmp/pw-ci/node_modules/playwright'));
}

const ROOT = path.resolve(__dirname, '..');
const PAGES = [
  'index.html',
  'synthetic-gpu/index.html',
  'lnes06.html',
  'lnes06-release-notes.html',
  'explorer.html',
  'explorer-solana.html',
  'space.html',
  'space-listen.html',
  'orderbook.html',
  'ghost-witness.html',
  'voice.html',
  'certificate_physical_presence.html',
  'nodes.html',
  'proof.html',
  'apps.html',
  'exergycode.html',
  'docs.html',
  'research.html',
  'benchmarks.html',
  'benchmarks/edt-bench-009/index.html',
  'benchmarks/edt-bench-010/index.html',
  'benchmarks/edt-bench-022/index.html',
  'research/publications/index.html',
  'research/standards/index.html',
  'standards-exdf.html',
  'research/state-of-ai/2027/index.html',
  'research/authority-economy/index.html',
  'neocloud/index.html',
  'infrastructure/index.html',
  'solutions/index.html',
];

const VIEWPORTS = [
  { width: 320, height: 800, mobile: true },
  { width: 390, height: 844, mobile: true },
  { width: 768, height: 1024, mobile: true },
  { width: 1440, height: 900, mobile: false },
  { width: 1920, height: 1080, mobile: false },
];

const THEMES = ['dark', 'light'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml',
  '.yaml': 'text/yaml',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      let filePath = path.join(ROOT, reqPath === '/' ? 'index.html' : reqPath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      } else if (!fs.existsSync(filePath) && fs.existsSync(filePath + '.html')) {
        filePath = filePath + '.html';
      }
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function main() {
  const { server, baseUrl } = await startServer();
  const browser = await chromium.launch();
  const failures = [];

  try {
    const page = await browser.newPage();

    for (const rel of PAGES) {
      for (const theme of THEMES) {
        for (const vp of VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.addInitScript((t) => {
            try { localStorage.setItem('exg-theme', t); } catch (_) {}
          }, theme);
          await page.goto(`${baseUrl}/${rel}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
          await page.waitForTimeout(120);

          const res = await page.evaluate((isMobile) => {
            const vw = window.innerWidth;
            const sw = document.documentElement.scrollWidth;
            const header = document.querySelector('header.site-header');
            const logo = header ? header.querySelector(document.documentElement.getAttribute('data-theme') === 'light' ? 'img.logo-light' : 'img.logo-dark') : null;
            const logoRect = logo ? logo.getBoundingClientRect() : null;
            const navLinks = Array.from(document.querySelectorAll('header.site-header .navlinks a'));
            const clippedNav = !isMobile && navLinks.some((a) => {
              const r = a.getBoundingClientRect();
              return r.width > 0 && (r.right > vw + 1 || r.left < -1);
            });
            return {
              overflow: sw > vw + 1,
              sw,
              vw,
              hasHeader: !!header,
              hasFooter: !!document.querySelector('footer.site-footer'),
              logoVisible: !!(logoRect && logoRect.width > 10 && logoRect.height > 10),
              clippedNav,
              themeAttr: document.documentElement.getAttribute('data-theme'),
            };
          }, vp.mobile);

          if (!res.hasHeader || !res.hasFooter) {
            failures.push(`${rel} [${theme} ${vp.width}px]: missing canonical header/footer`);
          }
          if (!res.logoVisible) {
            failures.push(`${rel} [${theme} ${vp.width}px]: canonical logo not visible`);
          }
          if (res.overflow) {
            failures.push(`${rel} [${theme} ${vp.width}px]: horizontal overflow scrollWidth=${res.sw} > vw=${res.vw}`);
          }
          if (res.clippedNav) {
            failures.push(`${rel} [${theme} ${vp.width}px]: clipped header nav link`);
          }
          if (res.themeAttr !== theme) {
            failures.push(`${rel} [${theme} ${vp.width}px]: theme mismatch (${res.themeAttr})`);
          }
        }
      }

      // Interactive smoke checks (menu, search, theme toggle) on one mobile & one desktop viewport
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${baseUrl}/${rel}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(100);
      await page.click('.menu-toggle');
      const menuOpen = await page.$eval('#navlinks', (el) => el.classList.contains('open'));
      if (!menuOpen) failures.push(`${rel}: mobile menu toggle failed to open #navlinks`);

      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${baseUrl}/${rel}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(100);
      const beforeTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      await page.click('#theme-toggle');
      const afterTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      if (beforeTheme === afterTheme) failures.push(`${rel}: theme toggle did not change data-theme`);
      await page.click('#search-btn');
      const searchOpen = await page.$eval('#search-dialog', (el) => !!el.open);
      if (!searchOpen) failures.push(`${rel}: search trigger did not open #search-dialog`);
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error('RESPONSIVE / INTERACTIVE QUALIFICATION FAILED:');
    for (const f of failures) console.error('  -', f);
    process.exit(1);
  }
  console.log(`QUALIFICATION PASS: ${PAGES.length} pages x ${THEMES.length} themes x ${VIEWPORTS.length} viewports + interactive controls verified.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
