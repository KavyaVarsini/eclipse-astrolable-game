import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { initPwaInstall } from '../src/ui/pwaInstall.js';

const ROOT = process.cwd();

describe('Mobile PWA Manifest, Icons & App Shell', () => {
  it('provides a valid manifest.webmanifest with existing icon assets', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8');
    const manifest = JSON.parse(raw);

    assert.equal(manifest.name, 'G1721 – Eclipse Astrolabe');
    assert.equal(manifest.short_name, 'Eclipse Astrolabe');
    assert.equal(manifest.display, 'standalone');
    assert.ok(manifest.start_url);
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);

    for (const icon of manifest.icons) {
      const iconPath = path.join(ROOT, icon.src);
      assert.ok(fs.existsSync(iconPath), `Missing manifest icon: ${icon.src}`);
    }
  });

  it('generates valid 192x192 and 512x512 PNG icons', () => {
    for (const [file, expectedSize] of [
      ['assets/icon-192.png', 192],
      ['assets/icon-512.png', 512],
    ]) {
      const buf = fs.readFileSync(path.join(ROOT, file));
      // PNG magic header
      assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      // IHDR width and height (big-endian uint32 at offsets 16 and 20)
      assert.equal(buf.readUInt32BE(16), expectedSize);
      assert.equal(buf.readUInt32BE(20), expectedSize);
    }
  });

  it('wires manifest, icons, menu logo, install button, and fullscreen toggles in index.html', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.match(html, /rel="manifest"\s+href="manifest\.webmanifest"/);
    assert.match(html, /href="assets\/icon\.svg"/);
    assert.match(html, /href="assets\/icon-192\.png"/);
    assert.match(html, /src="assets\/logo\.png"/);
    assert.match(html, /id="btn-install"/);
    assert.match(html, /id="btn-hud-fullscreen"/);
    assert.match(html, /id="btn-menu-fullscreen"/);
    assert.match(html, /id="btn-toggle-fullscreen"/);
  });

  it('shows Install App button on beforeinstallprompt and prompts on click', async () => {
    const winListeners = {};
    const btnListeners = {};
    let hidden = false;
    let prompted = false;
    let installedCount = 0;

    const fakeWin = {
      matchMedia: () => ({ matches: false }),
      navigator: {},
      addEventListener: (ev, fn) => { winListeners[ev] = fn; },
      removeEventListener: (ev) => { delete winListeners[ev]; },
    };
    const fakeBtn = {
      classList: {
        toggle: (cls, force) => {
          if (cls === 'hidden') hidden = Boolean(force);
        },
      },
      addEventListener: (ev, fn) => { btnListeners[ev] = fn; },
      removeEventListener: (ev) => { delete btnListeners[ev]; },
    };

    const controller = initPwaInstall(fakeBtn, {
      win: fakeWin,
      onInstalled: () => { installedCount += 1; },
    });

    assert.equal(hidden, true);
    assert.equal(controller.hasPrompt(), false);

    let prevented = false;
    winListeners.beforeinstallprompt({
      preventDefault: () => { prevented = true; },
      prompt: async () => { prompted = true; },
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    });

    assert.equal(prevented, true);
    assert.equal(hidden, false);
    assert.equal(controller.hasPrompt(), true);

    await btnListeners.click();
    assert.equal(prompted, true);
    assert.equal(hidden, true);
    assert.equal(controller.hasPrompt(), false);
    assert.equal(installedCount, 1);

    controller.destroy();
  });

  it('lists only existing local files in sw.js APP_SHELL', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const matches = [...sw.matchAll(/'(\.\/[^']+)'/g)].map((m) => m[1]);
    assert.ok(matches.length > 10);
    for (const rel of matches) {
      if (rel === './') continue;
      const full = path.join(ROOT, rel.slice(2));
      assert.ok(fs.existsSync(full), `Missing APP_SHELL asset in sw.js: ${rel}`);
    }
  });
});
