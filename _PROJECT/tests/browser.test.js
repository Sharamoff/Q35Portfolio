const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const serve = require('serve-static')(path.resolve(__dirname, '../BUILD'));

let browser, origin;
const server = http.createServer((req, res) => {
  req.url = req.url.replace(/^\/_q35\//, '/');
  serve(req, res, () => { res.writeHead(404).end(); });
});

before(async () => {
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  await browser?.close();
  server.close();
});

async function openPage(t, mobile) {
  const viewport = mobile ? { width: 430, height: 932 } : { width: 1440, height: 900 };
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(10000);
  const errors = [];
  const images = new Set();
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.origin !== origin) errors.push(request.url());
    if (url.pathname.includes('/renders/')) images.add(path.basename(url.pathname));
  });
  await page.goto(origin + (mobile ? '/_q35/index.html' : '/index.html'));
  await ready(page);
  assert.equal(images.size, 0, 'Hero downloaded deferred renders');
  assert.equal(await page.locator('#q35video').getAttribute('preload'), 'metadata');
  assert.deepEqual(await page.evaluate(() => [...document.fonts]
    .filter(font => font.status === 'loaded').map(font => font.family).sort()), ['League Gothic', 'Nunito']);
  return { page, images };
}

async function ready(page) {
  await page.waitForFunction(() => window.ScrollTrigger?.getAll().length === 4 &&
    ScrollTrigger.getAll().every(trigger => trigger.end > trigger.start + 100));
  await page.evaluate(() => document.fonts.ready);
}

async function go(page, section, progress) {
  await page.evaluate(([i, value]) => {
    const pin = ScrollTrigger.getAll()[i];
    scrollTo(0, pin.start + value * (pin.end - pin.start));
  }, [section, progress]);
  await page.waitForFunction(([i, value]) =>
    Math.abs(ScrollTrigger.getAll()[i].animation.progress() - value) < 0.001, [section, progress]);
}

async function checkStage(page, progress, frame) {
  await go(page, 1, progress);
  await page.waitForFunction(target => {
    const video = document.querySelector('video');
    return video.paused && video.readyState >= 2 && !video.seeking &&
      video.preload === 'auto' && Math.round(video.currentTime * 30) === target;
  }, frame);
}

async function fits(page, selector) {
  const box = await page.locator(selector).boundingBox();
  const { width, height } = page.viewportSize();
  assert.ok(box && box.width > 0 && box.height > 0 && box.x >= -1 && box.y >= -1 &&
    box.x + box.width <= width + 1 && box.y + box.height <= height + 1,
  `${selector} clipped at ${width}x${height}: ${JSON.stringify(box)}`);
}

test('desktop: video seeks, resize, reload and Gallery visibility', async t => {
  const { page, images } = await openPage(t, false);
  await go(page, 0, 0.92);
  await fits(page, '.block--tools');
  await checkStage(page, 0.5, 242);
  await checkStage(page, 0.22, 107);
  await go(page, 2, 0.8);
  await page.waitForFunction(() => [...document.querySelectorAll('.scenes-slide')].every(i => i.naturalWidth));
  assert.equal([...images].filter(name => name.startsWith('b')).length, 27);
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.waitForFunction(() => Math.abs(scrollY - 16160) <= 1);
  await page.reload();
  await ready(page);
  await page.waitForFunction(() => Math.abs(ScrollTrigger.getAll()[2].progress - 0.8) < 0.001);
  await go(page, 3, 0.96);
  await fits(page, '.gallery-splide__thumbs');
  const gallery = page.locator('.gallery-splide');
  assert.equal(await gallery.getAttribute('data-index'), '0');
  await page.waitForFunction(() => document.querySelector('.gallery-splide').dataset.index === '1');
  await go(page, 2, 0.8);
  // Wait longer than one autoplay interval while the carousel is hidden.
  await page.waitForTimeout(3300);
  assert.equal(await gallery.getAttribute('data-index'), '1');
});

async function swipe(page, direction) {
  const session = await page.context().newCDPSession(page);
  const { x, y, width, height } = await page.locator('.scenes-carousel').boundingBox();
  const touch = (type, fraction) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + width * fraction, y: y + height / 2 }]
  });
  await touch('touchStart', 0.5 - direction * 0.3);
  for (let i = 1; i <= 6; i++) {
    await touch('touchMove', 0.5 + direction * (i / 10 - 0.3));
    await page.waitForTimeout(22);
  }
  await touch('touchEnd');
  await session.detach();
}

test('touch: retry, five screenshots, loop swipes, rotation and compact Gallery', async t => {
  const { page, images } = await openPage(t, true);
  await page.route('**/b01.webp', route => route.abort(), { times: 1 });
  await checkStage(page, 0.5, 291);
  await go(page, 2, 0.9);
  const active = page.locator('.scenes-carousel .is-visible img');
  const expectSlide = file => page.waitForFunction(name => {
    const img = document.querySelector('.scenes-carousel .is-visible:not(.splide__slide--clone) img');
    return img?.naturalWidth && img.src.endsWith(name);
  }, file);
  await expectSlide('b01.webp?retry=1');
  const scenes = () => [...images].filter(name => name.startsWith('b')).sort();
  assert.deepEqual(scenes(), ['b01.webp', 'b02.webp', 'b03.webp', 'b26.webp', 'b27.webp']);
  await swipe(page, 1);
  await expectSlide('b27.webp');
  assert.equal(scenes().length, 6);
  await page.setViewportSize({ width: 932, height: 430 });
  await page.waitForFunction(() => ScrollTrigger.getAll()[2]?.end === 16 * innerHeight);
  await fits(page, '.scenes-carousel');
  assert.match(await active.getAttribute('src'), /b27\.webp$/);
  await swipe(page, -1);
  await expectSlide('b01.webp?retry=1');
  assert.equal(scenes().length, 6);
  await go(page, 3, 0.96);
  await fits(page, '.gallery-splide__main');
  assert.equal(await page.locator('.gallery-splide__thumbs').isVisible(), false);
  assert.equal([...images].filter(name => name.startsWith('_r')).length, 0);
  assert.equal([...images].filter(name => name.startsWith('r')).length, 7);
});

test('phone width enables Scenes without touch, short desktop windows keep scroll navigation', async t => {
  const page = await browser.newPage({ viewport: { width: 577, height: 900 } });
  t.after(() => page.close());
  await page.goto(origin + '/_q35/');
  await ready(page);
  const slider = page.locator('.scenes-carousel.is-initialized');
  await slider.waitFor({ state: 'attached' });
  await page.setViewportSize({ width: 1200, height: 550 });
  await slider.waitFor({ state: 'detached' });
  await page.waitForFunction(() => ScrollTrigger.getAll()[2]?.end === 22 * innerHeight);
});

test('phone toolbars: all four backgrounds cover the same screen before and after pinning', async t => {
  const page = await browser.newPage({ isMobile: true, hasTouch: true });
  t.after(() => page.close());
  // Simulate a touch phone whose pen is reported as the primary pointer.
  await page.addInitScript(() => {
    const match = window.matchMedia.bind(window);
    window.matchMedia = query => match(query
      .replace(/\(hover:\s*none\)/g, '(hover: hover)')
      .replace(/\(pointer:\s*coarse\)/g, '(pointer: fine)'));
  });
  const session = await page.context().newCDPSession(page);
  // Keep the physical display fixed while only the browser's visible area changes.
  const resize = height => session.send('Emulation.setDeviceMetricsOverride', {
    mobile: true, width: 412, height, screenWidth: 412, screenHeight: 892, deviceScaleFactor: 2.625
  });
  await resize(710);
  await page.goto(origin + '/_q35/', { waitUntil: 'domcontentloaded' });
  const heights = () => page.locator('section').evaluateAll(sections =>
    sections.map(section => section.getBoundingClientRect().height));
  assert.deepEqual(await heights(), [892, 892, 892, 892]);
  await ready(page);
  assert.equal(await page.locator('.scenes-carousel.is-initialized').count(), 1);
  const centered = async selector => {
    const box = await page.locator(selector).boundingBox();
    const delta = box.y + box.height / 2 - await page.evaluate(() => innerHeight / 2);
    assert.ok(Math.abs(delta) <= 1, `${selector} offset by ${delta}px`);
  };
  for (const index of [0, 1, 2, 3]) {
    await go(page, index, index === 3 ? 1 : 0.8);
    for (const height of [760, 808, 710]) {
      await resize(height);
      await page.waitForFunction(h => innerHeight === h, height);
      const box = await page.locator('section').nth(index).boundingBox();
      assert.equal(box.height, 892);
      assert.ok(Math.abs(box.y) <= 1 && box.y + box.height >= height);
      if (index === 2) await centered('.scenes-slides');
      if (index === 3) {
        await centered('.gallery-splide');
        await centered('.gallery-splide__main');
        const tail = await page.evaluate(() =>
          document.documentElement.scrollHeight - innerHeight - ScrollTrigger.getAll()[3].end);
        assert.ok(Math.abs(tail) <= 1, `Extra scroll after Gallery: ${tail}px`);
      }
    }
  }
  await session.send('Emulation.setDeviceMetricsOverride', {
    mobile: true, width: 892, height: 330, screenWidth: 892, screenHeight: 412, deviceScaleFactor: 2.625
  });
  await page.waitForFunction(() => document.querySelector('.gallery-screen').offsetHeight === 412);
  assert.deepEqual(await heights(), [412, 412, 412, 412]);
  await go(page, 3, 1);
  await centered('.gallery-splide');
  await go(page, 2, 0.9);
  await centered('.scenes-slides');
});

test('short screens: Hero tools, Stage and Gallery stay inside the viewport', async t => {
  for (const [width, height] of [[1280, 800], [1024, 600], [844, 390], [568, 320], [320, 568]]) {
    const page = await browser.newPage({
      viewport: { width, height }, isMobile: width < 1000, hasTouch: width < 1000
    });
    try {
      await page.goto(origin + '/_q35/index.html');
      await ready(page);
      await go(page, 0, 0.92);
      await fits(page, '.block--tools');
      await go(page, 1, 0.4);
      await fits(page, '#q35video');
      await go(page, 3, 1);
      await fits(page, '.gallery-splide__main');
      if (width > 769 && height > 769) await fits(page, '.gallery-splide__thumbs');
      t.diagnostic(`Checked ${width}x${height}`);
    } finally {
      await page.close();
    }
  }
});
