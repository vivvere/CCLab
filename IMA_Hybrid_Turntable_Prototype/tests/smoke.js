// Optional local smoke test: requires Playwright and Chromium installed.
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');
const path = require('node:path');

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function main() {
  const project = path.resolve(__dirname, '..');
  const server = spawn('python3', ['-m', 'http.server', '8941', '--bind', '127.0.0.1'], {
    cwd: project, stdio: 'ignore'
  });
  let browser;
  try {
    let responding = false;
    for (let i = 0; i < 30; i++) {
      try {
        const response = await fetch('http://127.0.0.1:8941/');
        if (response.ok) { responding = true; break; }
      } catch (_) { /* server not ready */ }
      await sleep(100);
    }
    if (!responding) throw new Error('Local server did not start');

    browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium',
      args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 930 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://127.0.0.1:8941/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => typeof window.p5 === 'function' &&
      document.querySelector('#visualization canvas'), { timeout: 30000 });

    await page.click('#playButton');
    await page.waitForTimeout(800);
    await page.click('[data-record="2"]');
    await page.locator('#distance').fill('22');
    await page.locator('#light').fill('910');
    await page.click('#clapButton');
    await page.waitForTimeout(300);

    const result = await page.evaluate(() => ({
      audioActive, currentRecord, distanceCm, lightLevel,
      loopIsPlaying: tracks[2].isPlaying(),
      librariesLoaded: !!(window.p5 && window.createSerial),
      soundStatus: document.querySelector('#soundStatus').textContent
    }));
    await page.screenshot({ path: '/tmp/ima-hybrid-turntable-smoke.png', fullPage: true });
    console.log(JSON.stringify({ result, errors }, null, 2));
    if (!result.audioActive || !result.loopIsPlaying || result.currentRecord !== 2 ||
        result.distanceCm !== 22 || result.lightLevel !== 910 || errors.length) process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
}

main().catch(err => { console.error(err); process.exitCode = 1; });
