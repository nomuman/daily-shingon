import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';

const ja = JSON.parse(readFileSync('src/locales/ja/common.json', 'utf8'));
const en = JSON.parse(readFileSync('src/locales/en/common.json', 'utf8'));
const root = resolve('page-dist/app');
const origin = 'https://preview.invalid';
const base = '/daily-shingon/app';
const pages = new Map();
for (const item of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!item.isFile()) continue;
  const file = join(item.parentPath, item.name);
  const path = base + '/' + relative(root, file).split(sep).join('/');
  pages.set(path, file);
  if (path.endsWith('.html')) pages.set(path.slice(0, -5), file);
  if (path.endsWith('/index.html')) pages.set(path.slice(0, -10), file);
}

async function open(t) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    viewport: { width: 375, height: 812 },
    serviceWorkers: 'block',
  });
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date('2026-04-06T03:00:00Z'));
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const path = url.origin === origin && pages.get(decodeURIComponent(url.pathname));
    if (path) return route.fulfill({ path });
    errors.push(url.origin === origin ? url.pathname : 'external request');
    await route.abort();
  });
  const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true }).last();
  await page.goto(origin + base + '/');
  await text(ja.common.skip).waitFor();
  return { page, text, errors };
}

test('初回の案内と設定の選択状態をキーボードで確認できる', async (t) => {
  const { page, text, errors } = await open(t);
  const progress = page.getByRole('progressbar', { name: ja.onboarding.kicker });
  assert.equal(await progress.getAttribute('aria-valuenow'), '1');
  await text(ja.common.next).click();
  assert.equal(await progress.getAttribute('aria-valuenow'), '2');
  await text(ja.common.skip).click();
  await page.getByRole('button', { name: ja.nav.settings, exact: true }).click();
  const language = page.getByRole('radiogroup', { name: ja.settings.language.title });
  const languages = language.getByRole('radio');
  await languages.first().waitFor();
  assert.equal(await languages.first().isChecked(), true);
  await languages.first().press('ArrowDown');
  await languages.nth(1).press('ArrowDown');
  await text(en.settings.language.title).waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.equal(await page.title(), en.nav.settings + ' · ' + en.app.name);
  const theme = page.getByRole('radiogroup', { name: en.settings.theme.title });
  await theme.getByRole('radio').first().press('ArrowDown');
  await theme.getByRole('radio').nth(1).press('ArrowDown');
  const dark = page.getByRole('radio', { name: en.settings.theme.dark });
  assert.equal(await dark.isChecked(), true);
  await page.reload();
  await dark.waitFor();
  assert.equal(await dark.isChecked(), true);
  assert.equal(
    await page.getByRole('radio', { name: en.settings.language.english }).isChecked(),
    true,
  );
  assert.deepEqual(errors, []);
});

test('朝の選択と夜のメモを保存し、履歴からその日を開いたときだけ本文を表示する', async (t) => {
  const { page, text, errors } = await open(t);
  await text(ja.common.skip).click();
  await text(ja.home.nextAction.morning).click();
  const checks = page.getByRole('checkbox');
  await checks.nth(2).waitFor();
  for (const check of await checks.all()) {
    assert.equal(await check.isChecked(), false);
    await check.press('Space');
    assert.equal(await check.isChecked(), true);
  }
  await text(ja.morning.saveButton).click();
  await text(ja.home.nextAction.learn).click();
  await text(ja.learn.completeButton).click();
  await text(ja.home.nextAction.night).click();
  const memo = '借りた本を返すときに、お礼を伝えた。';
  await page.getByRole('textbox', { name: ja.night.noteTitle }).fill(memo);
  await text(ja.night.saveButton).click();
  await text(ja.home.flowTitle).waitFor();
  await page.reload();
  await text(ja.home.recentCta).click();
  await text(ja.history.notes).click();
  const day = page.getByRole('button', { name: /年.*月.*日/ });
  await day.first().waitFor();
  assert.equal(await text(memo).count(), 0);
  await day.first().click();
  await text(memo).waitFor();
  assert.deepEqual(errors, []);
});

test('朝の解説と履歴の切り替えを開閉・選択状態から判別できる', async (t) => {
  const { page, text, errors } = await open(t);
  await text(ja.common.skip).click();
  await text(ja.home.nextAction.morning).click();
  const info = page.getByRole('button', { name: /の解説$/ }).first();
  await info.waitFor();
  assert.equal(await info.getAttribute('aria-expanded'), 'false');
  await info.click();
  assert.equal(await info.getAttribute('aria-expanded'), 'true');
  await text(ja.common.back).click();
  await text(ja.home.recentCta).click();
  const byMonth = page.getByRole('button', { name: ja.history.month });
  const withNotes = page.getByRole('button', { name: ja.history.notes });
  assert.equal(await byMonth.getAttribute('aria-pressed'), 'true');
  await withNotes.click();
  assert.equal(await byMonth.getAttribute('aria-pressed'), 'false');
  assert.equal(await withNotes.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(errors, []);
});

test('長い用語一覧の途中で検索すると先頭と件数が見える', async (t) => {
  const { page, text, errors } = await open(t);
  await text(ja.common.skip).click();
  await text(ja.learn.moreGlossary).click();
  const field = page.getByRole('textbox', { name: ja.glossary.search });
  const filter = page.getByRole('button', { name: '分類で絞り込む' });
  await filter.waitFor();
  await page.mouse.move(170, 630);
  await page.mouse.wheel(0, 1400);
  const visible = (element) => element.getBoundingClientRect().top >= 0;
  await page.waitForFunction(
    (element) => element.getBoundingClientRect().bottom < 0,
    await filter.elementHandle(),
  );
  await field.fill('の');
  await page.waitForFunction(visible, await filter.elementHandle());
  assert.equal(await field.evaluate((element) => document.activeElement === element), true);
  assert.deepEqual(errors, []);
});

test('用語を半角カナで探し、該当しない分類を選んだら検索条件を解除できる', async (t) => {
  const { page, text, errors } = await open(t);
  await text(ja.common.skip).click();
  await text(ja.learn.moreGlossary).click();
  const field = page.getByRole('textbox', { name: ja.glossary.search });
  await field.fill(' ｻﾝﾐﾂ ');
  await text('三密').waitFor();
  const filter = page.getByRole('button', { name: '分類で絞り込む' });
  assert.equal(await filter.getAttribute('aria-expanded'), 'false');
  await filter.press('Enter');
  const closeFilters = page.getByRole('button', { name: ja.common.hideFilters });
  assert.equal(await closeFilters.getAttribute('aria-expanded'), 'true');
  const people = page.getByRole('button', { name: '人物・系譜' });
  await people.click();
  assert.equal(await people.getAttribute('aria-pressed'), 'true');
  await text(ja.common.noResults).waitFor();
  await page.getByRole('button', { name: ja.common.resetSearch }).press('Enter');
  assert.equal(await field.inputValue(), '');
  assert.equal(await people.getAttribute('aria-pressed'), 'false');
  await text('密教（真言密教）').click();
  await text(ja.glossary.definition).waitFor();
  assert.deepEqual(errors, []);
});
