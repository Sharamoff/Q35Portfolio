const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const build = path.join(root, 'BUILD');

function files(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .sort();
}

function content(dir, file) {
  const bytes = fs.readFileSync(path.join(dir, file));
  // Git can check out text files with CRLF on Windows.
  return /\.(css|js|html|map|svg|txt|webmanifest)$|\/LICENSE$/.test(file)
    ? Buffer.from(bytes.toString().replaceAll('\r\n', '\n')) : bytes;
}

test('Gulp clean and rebuild reproduce the published tree', t => {
  // Resolve build tools from the parent project. Only vendor inputs need local copies.
  const tmp = fs.mkdtempSync(path.join(root, '.q35-test-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 }));
  for (const input of ['SRC', 'gulpfile.js', 'node_modules/gsap', 'node_modules/@splidejs/splide']) {
    fs.cpSync(path.join(root, input), path.join(tmp, input), { recursive: true });
  }
  const gulp = task => execFileSync(process.execPath, [require.resolve('gulp/bin/gulp.js'), task], {
    cwd: tmp, stdio: 'inherit'
  });
  gulp('clean');
  const fresh = path.join(tmp, 'BUILD');
  fs.mkdirSync(fresh);
  fs.writeFileSync(path.join(fresh, 'stale.txt'), 'must disappear');
  gulp('rebuild');
  assert.ok(!fs.existsSync(path.join(fresh, 'stale.txt')), 'rebuild skipped clean');
  assert.ok(fs.existsSync(path.join(tmp, 'SRC/index.html')), 'clean removed source files');
  const expected = files(fresh);
  assert.deepEqual(files(build), expected, 'Unexpected or missing BUILD files');
  const stale = expected.filter(file => !content(build, file).equals(content(fresh, file)));
  assert.deepEqual(stale, [], 'Stale output. Run npx gulp build and review BUILD');
  t.diagnostic(`Compared ${expected.length} files`);
});

test('local asset URLs, exact filename case, manifest and render sets', () => {
  const available = new Set(files(build));
  const read = file => fs.readFileSync(path.join(build, file), 'utf8');
  const base = new URL('https://local.test/_q35/');
  function check(file, url) {
    if (/^(data:|#)/.test(url)) return;
    const target = new URL(url, new URL(file, base));
    assert.ok(target.href.startsWith(base.href), `${file}: non-local URL ${url}`);
    const name = decodeURIComponent(target.pathname.slice(base.pathname.length));
    assert.ok(available.has(name), `${file}: missing file or wrong case in ${url}`);
  }
  const html = read('index.html');
  for (const [, url] of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)) check('index.html', url);
  for (const file of available) {
    if (!file.endsWith('.css')) continue;
    for (const [, url] of read(file).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) check(file, url);
  }
  const manifest = JSON.parse(read('site.webmanifest'));
  assert.equal(new URL(manifest.scope, base).href, base.href);
  check('site.webmanifest', manifest.start_url);
  for (const icon of manifest.icons) {
    check('site.webmanifest', icon.src);
    const png = fs.readFileSync(path.join(build, icon.src));
    assert.equal(icon.sizes, `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`);
  }
  for (const [prefix, count] of [['b', 27], ['r', 59], ['_r', 59]]) {
    const expected = Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, '0') + '.webp');
    const actual = [...html.matchAll(/data-src="img\/renders\/([^"]+)"/g)]
      .map(match => match[1]).filter(name => name.startsWith(prefix));
    assert.deepEqual(actual, expected);
  }
});
