import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('Pages only contains the two languages, support, privacy and public assets', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'daily-pages-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  cpSync('LINE-Seed-JP-OFL.txt', join(cwd, 'LINE-Seed-JP-OFL.txt'));
  cpSync('docs', join(cwd, 'docs'), { recursive: true });
  writeFileSync(join(cwd, 'docs/assets/draft.txt'), 'Private draft');
  const run = () =>
    spawnSync(process.execPath, [fileURLToPath(new URL('./prepare-pages.mjs', import.meta.url))], {
      cwd,
    });
  assert.equal(run().status, 0);
  const list = readdirSync(join(cwd, 'page-dist'), { recursive: true, withFileTypes: true });
  const files = list
    .filter((entry) => entry.isFile())
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(join(cwd, 'page-dist').length + 1)
        .replaceAll('\\', '/'),
    )
    .sort();
  assert.deepEqual(files, [
    '.nojekyll',
    'assets/LINE-Seed-JP-OFL.txt',
    'assets/LINESeedJP-Bold.woff2',
    'assets/LINESeedJP-Regular.woff2',
    'assets/favicon.png',
    'assets/kii-dawn.jpg',
    'assets/ogp.png',
    'assets/site.css',
    'assets/theme.js',
    'contact/en/index.html',
    'contact/index.html',
    'en/index.html',
    'index.html',
    'privacy/en/index.html',
    'privacy/index.html',
  ]);
  const repo = 'https://github.com/nomuman/daily-shingon';
  for (const file of files.filter((path) => path.endsWith('.html'))) {
    const html = readFileSync(join(cwd, 'page-dist', file), 'utf8');
    const links = Array.from(
      html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi),
      (match) => match[1],
    );
    assert.ok(links.includes(repo), `Missing project link in ${file}`);
    for (const link of links) {
      const url = new URL(link, 'https://nomuman.github.io/daily-shingon/');
      if (url.origin === 'https://nomuman.github.io') continue;
      assert.ok(
        [repo, `${repo}/issues`, `${repo}/issues/new`].includes(url.href),
        `Unexpected external link in ${file}`,
      );
    }
    if (file.startsWith('contact/')) assert.ok(links.includes(`${repo}/issues/new`));
  }
  writeFileSync(join(cwd, 'page-dist/old.txt'), 'Stale build');
  assert.notEqual(run().status, 0);
});
