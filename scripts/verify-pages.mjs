import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('Pages only contains the two languages, support, privacy and public assets', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'daily-pages-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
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
  writeFileSync(join(cwd, 'page-dist/old.txt'), 'Stale build');
  assert.notEqual(run().status, 0);
});
