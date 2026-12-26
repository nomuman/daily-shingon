import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const project = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(project, 'page-dist/app');
const output = resolve(project, 'preview-screenshots');
const origin = 'https://preview.invalid';
const base = '/daily-shingon/app';
const ja = JSON.parse(readFileSync(join(project, 'src/locales/ja/common.json'), 'utf8'));
const lessons = JSON.parse(
  readFileSync(join(project, 'content/explore/questions.ja.json'), 'utf8'),
);
const purpose = lessons.find((lesson) => lesson.id === 'purpose');
assert.ok(purpose, 'The purpose lesson must exist.');

const pages = new Map();
for (const item of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!item.isFile()) continue;
  const file = join(item.parentPath, item.name);
  const path = base + '/' + relative(root, file).split(sep).join('/');
  pages.set(path, file);
  if (path.endsWith('.html')) pages.set(path.slice(0, -5), file);
  if (path.endsWith('/index.html')) pages.set(path.slice(0, -10), file);
}

mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
});
try {
  const context = await browser.newContext({
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    colorScheme: 'light',
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const file = url.origin === origin && pages.get(decodeURIComponent(url.pathname));
    if (file) return route.fulfill({ path: file });
    errors.push(`Blocked request: ${url.origin}${url.pathname}`);
    await route.abort();
  });

  const screenshots = [
    { name: 'home-ja-light.png', path: '/', heading: ja.home.exploreQuestion },
    { name: 'questions-ja-light.png', path: '/explore', heading: ja.explore.title },
    { name: 'purpose-ja-light.png', path: '/explore?topic=purpose', heading: purpose.question },
  ];
  for (const screenshot of screenshots) {
    await page.goto(origin + base + screenshot.path);
    await page.getByRole('heading', { name: screenshot.heading, exact: true }).waitFor();
    if (screenshot.path === '/') {
      await page.getByRole('button', { name: ja.home.nextAction.morning, exact: true }).waitFor();
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.waitForFunction(() =>
      Array.from(document.images).every((image) => image.complete && image.naturalWidth > 0),
    );
    assert.deepEqual(errors, [], 'The preview must render without missing assets or page errors.');
    await page.screenshot({ path: join(output, screenshot.name), type: 'png', fullPage: false });
    assert.deepEqual(errors, [], 'The preview must render without missing assets or page errors.');
    console.log(`Saved preview-screenshots/${screenshot.name}`);
  }
  // Save from the actual reading screen, then reopen Home in the same browser.
  const next = lessons.find((lesson) => lesson.id === purpose.nextId);
  assert.ok(next);
  await page.getByRole('button', { name: ja.explore.addBookmark, exact: true }).click();
  await page.getByText(ja.explore.bookmarkSaved, { exact: true }).waitFor();
  await page.goto(origin + base + '/');
  await page.getByText(next.bookmarkHint, { exact: true }).waitFor();
  await page.getByRole('button', { name: ja.home.nextAction.morning, exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() =>
    Array.from(document.images).every((image) => image.complete && image.naturalWidth > 0),
  );
  assert.deepEqual(errors, []);
  await page.screenshot({ path: join(output, 'bookmark-ja-light.png') });
} finally {
  await browser.close();
}
