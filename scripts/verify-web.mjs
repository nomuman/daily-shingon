import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';

const ja = JSON.parse(readFileSync('src/locales/ja/common.json', 'utf8'));
const en = JSON.parse(readFileSync('src/locales/en/common.json', 'utf8'));
const exploreJa = JSON.parse(readFileSync('content/explore/questions.ja.json', 'utf8'));
const exploreEn = JSON.parse(readFileSync('content/explore/questions.en.json', 'utf8'));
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
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  });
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
  await text(ja.home.nextAction.morning).waitFor();
  return { page, text, errors };
}

test('本文と見出しは端末書体に頼らず、同梱したLINE Seed JPで描画する', async (t) => {
  const { page, errors } = await open(t);
  await page.waitForFunction(() =>
    ['LINESeedJP-Regular', 'LINESeedJP-Bold'].every((name) =>
      [...document.fonts].some((face) => face.family === name && face.status === 'loaded'),
    ),
  );
  const families = await page.evaluate(async () => {
    await document.fonts.ready;
    const labels = [...document.querySelectorAll('body *')].filter(
      (el) =>
        el.getClientRects().length &&
        [...el.childNodes].some(
          (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
        ),
    );
    return [
      ...new Set(labels.map((el) => getComputedStyle(el).fontFamily.replaceAll('"', ''))),
    ].sort();
  });
  assert.deepEqual(families, ['LINESeedJP-Bold', 'LINESeedJP-Regular']);
  for (const family of families) {
    const loaded = await page.evaluate(async (name) => {
      const faces = await document.fonts.load('16px "' + name + '"', '真言Aa');
      return faces.some((face) => face.status === 'loaded');
    }, family);
    assert.ok(loaded, family);
  }
  assert.deepEqual(errors, []);
});

test('書体が届かない間は代替書体を表示せず、再試行で復帰する', async (t) => {
  const { page, text, errors } = await open(t);
  await page.route('**/*.woff2', (route) => route.abort());
  await page.reload();
  const retry = page.getByRole('button', { name: /Retry loading fonts/ });
  await retry.waitFor();
  assert.equal(await text(ja.home.nextAction.morning).count(), 0);
  await page.unroute('**/*.woff2');
  await retry.click();
  await text(ja.home.nextAction.morning).waitFor();
  assert.deepEqual(errors, []);
});

async function openMenu(page) {
  await page.getByRole('button', { name: ja.home.menu, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: ja.home.closeMenu }).waitFor();
}

async function savedReadingState(page) {
  return page.evaluate(async () => {
    const local = Object.entries(localStorage).sort(([left], [right]) => left.localeCompare(right));
    const entries = {};
    for (const { name } of await indexedDB.databases()) {
      if (!name) continue;
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        for (const store of db.objectStoreNames) {
          entries[name + '/' + store] = await new Promise((resolve, reject) => {
            const request = db.transaction(store, 'readonly').objectStore(store).getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        }
      } finally {
        db.close();
      }
    }
    return { local, entries };
  });
}

async function visibleSources(page, text, lesson, locale) {
  await page.getByRole('heading', { name: locale.explore.source, exact: true }).waitFor();
  for (const source of lesson.sources) {
    const link = page
      .getByRole('link')
      .filter({ has: page.getByText(source.title, { exact: true }) });
    await link.waitFor();
    assert.equal(await link.evaluate((el) => el.tagName), 'A');
    assert.equal(await link.getAttribute('href'), source.url);
    await link.getByText(new URL(source.url).hostname, { exact: true }).waitFor();
    assert.equal(await text(source.supports).count(), 0);
  }
  const details = page.getByRole('button', { name: locale.explore.sourceDetails, exact: true });
  assert.equal(await details.getAttribute('aria-expanded'), 'false');
  await details.press('Enter');
  assert.equal(await details.getAttribute('aria-expanded'), 'true');
  await text(locale.explore.sourceNote).waitFor();
  for (const source of lesson.sources) {
    await text(locale.explore.sourceSection.replace('{{section}}', source.section)).waitFor();
    await text(source.supports).waitFor();
    await text(locale.explore.sourceAccessed.replace('{{date}}', source.accessed)).waitFor();
  }
  await details.press('Enter');
}

test('ホームの三問から直接読める。日常例や関連カードの閲覧では行いや記録を保存しない', async (t) => {
  const { page, text, errors } = await open(t);
  const before = await savedReadingState(page);
  for (const lesson of exploreJa) {
    await page.getByRole('button', { name: lesson.shortQuestion, exact: true }).press('Enter');
    await page.getByRole('heading', { name: lesson.question, exact: true }).waitFor();
    await text(lesson.paragraphs[0]).waitFor();
    await visibleSources(page, text, lesson, ja);
    assert.equal(await text(lesson.lead).count(), 0);
    await text(ja.explore.adaptation).waitFor();
    await text(lesson.connection).waitFor();
    await text(lesson.reflection).waitFor();
    await text(exploreJa.find((item) => item.id === lesson.nextId).shortQuestion).waitFor();
    await page.getByRole('button', { name: lesson.related.label, exact: true }).click();
    await page.waitForURL((url) =>
      url.pathname.endsWith(`/learn/cards/${lesson.related.packId}/${lesson.related.cardId}`),
    );
    assert.equal(await text(ja.notFound.title).count(), 0);
    await page.getByRole('button', { name: ja.common.back, exact: true }).click();
    await page.getByRole('heading', { name: lesson.question, exact: true }).waitFor();
    await page.getByRole('button', { name: ja.explore.allQuestions, exact: true }).first().click();
    await text(ja.home.nextAction.morning).waitFor();
  }

  await openMenu(page);
  await page.getByRole('button', { name: ja.home.exploreCta, exact: true }).press('Enter');
  await page.getByRole('heading', { name: ja.explore.title, exact: true }).waitFor();
  await page.getByRole('button', { name: ja.explore.home, exact: true }).click();
  await text(ja.home.nextAction.morning).waitFor();
  assert.deepEqual(await savedReadingState(page), before);
  assert.deepEqual(errors, []);
});

test('次の問いをしおりに残し、翌日も同じ位置から選び直せる。読んでも30日は始まらない', async (t) => {
  const { page, text, errors } = await open(t);
  const button = (name) => page.getByRole('button', { name, exact: true }).first();
  const [purpose, voice, mandala] = exploreJa;
  const before = await savedReadingState(page);
  const positions = async () =>
    Promise.all(
      [...exploreJa.map((lesson) => lesson.shortQuestion), ja.home.nextAction.morning].map(
        (label) => text(label).evaluate((el) => el.getBoundingClientRect().top),
      ),
    );
  await page.evaluate(() => document.fonts.ready);
  const originalPositions = await positions();
  await button(purpose.shortQuestion).click();
  await button(ja.explore.addBookmark).press('Enter');
  await text(ja.explore.bookmarkSaved).waitFor();
  await button(ja.explore.home).click();
  await text(voice.bookmarkHint).waitFor();
  await page.clock.setFixedTime(new Date('2026-04-07T03:00:00Z'));
  await page.reload();
  await text(voice.bookmarkHint).waitFor();
  await text(ja.home.nextAction.morning).waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.deepEqual(await positions(), originalPositions);
  await openMenu(page);
  await text(ja.home.curriculumPreview).waitFor();
  await button(ja.home.closeMenu).click();
  await text(ja.home.closeMenu).waitFor({ state: 'hidden' });
  await button(mandala.shortQuestion).click();
  await button(ja.explore.readNow).click();
  await page.getByRole('heading', { name: purpose.question, exact: true }).waitFor();
  await button(ja.explore.readNow).click();
  await page.getByRole('heading', { name: voice.question, exact: true }).waitFor();
  await text(ja.explore.bookmarkMoveNote.replace('{{question}}', voice.shortQuestion)).waitFor();
  await button(ja.explore.moveBookmark).click();
  await text(ja.explore.bookmarkSaved).waitFor();
  await button(ja.explore.home).click();
  await text(mandala.bookmarkHint).waitFor();
  await text(mandala.bookmarkHint).click();
  await page.getByRole('heading', { name: mandala.question, exact: true }).waitFor();
  await button(ja.explore.home).click();
  await button(ja.explore.removeBookmark).click();
  await text(ja.home.exploreQuestion).waitFor();
  await page.reload();
  await text(ja.home.nextAction.morning).waitFor();
  assert.equal(await text(voice.bookmarkHint).count(), 0);
  assert.equal(await text(mandala.bookmarkHint).count(), 0);
  assert.deepEqual(await savedReadingState(page), before);
  assert.deepEqual(errors, []);
});

test('読み終えた話も別の話も選べる。選び直しだけではしおりを移さない', async (t) => {
  const { page, text, errors } = await open(t);
  const [purpose, voice, mandala] = exploreJa;
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button(purpose.shortQuestion).click();
  await button(ja.explore.chooseNext).press('Enter');
  await button(mandala.shortQuestion).press('Enter');
  await button(ja.explore.addBookmark).click();
  await text(ja.explore.bookmarkSaved).waitFor();
  await button(ja.explore.chooseNext).click();
  await text(ja.explore.here).click();
  await text(ja.explore.bookmarkMoveNote.replace('{{question}}', mandala.shortQuestion)).waitFor();
  await button(ja.explore.reread).click();
  await button(ja.explore.home).click();
  await text(mandala.bookmarkHint).waitFor();
  await text(ja.home.bookmarkTitle + ' · ' + mandala.shortQuestion).click();
  await page.getByRole('heading', { name: mandala.question, exact: true }).waitFor();
  await button(ja.explore.chooseNext).click();
  await button(voice.shortQuestion).click();
  await button(ja.explore.readNow).click();
  await page.getByRole('heading', { name: voice.question, exact: true }).waitFor();
  await text(ja.explore.bookmarkSaved).waitFor();
  assert.deepEqual(errors, []);
});

test('狭い画面で同じしおりを英語で開ける。記事内で解除できる', async (t) => {
  const { page, text, errors } = await open(t);
  await page.setViewportSize({ width: 320, height: 640 });
  await text(exploreJa[0].shortQuestion).click();
  await text(ja.explore.addBookmark).click();
  await text(ja.explore.bookmarkSaved).waitFor();
  await page.goto(origin + base + '/settings');
  await page.getByRole('radio', { name: ja.settings.language.english }).click();
  await page.getByRole('radio', { name: en.settings.theme.dark }).click();
  await page.goto(origin + base + '/');
  await text(exploreEn[1].bookmarkHint).waitFor();
  for (const lesson of exploreEn) await text(lesson.shortQuestion).waitFor();
  await text(exploreEn[0].shortQuestion).click();
  await page.getByRole('heading', { name: exploreEn[0].question, exact: true }).waitFor();
  await text(en.explore.bookmarkSaved).waitFor();
  await page.getByRole('button', { name: en.explore.removeBookmark, exact: true }).click();
  await text(en.explore.addBookmark).waitFor();
  await page.reload();
  await text(en.explore.addBookmark).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('curriculum30:startDateISO')), null);
  assert.deepEqual(errors, []);
});

test('入門の直接リンクと不明な問いから戻れ、英語と暗い配色でも読める', async (t) => {
  const { page, text, errors } = await open(t);
  await page.goto(origin + base + '/explore?topic=unknown');
  await page.getByRole('heading', { name: ja.explore.missing }).waitFor();
  await page.getByRole('button', { name: ja.explore.allQuestions }).first().click();
  await page.getByRole('heading', { name: ja.explore.title }).waitFor();
  await page.goto(origin + base + '/explore?topic=purpose&topic=voice');
  await page.getByRole('heading', { name: ja.explore.missing }).waitFor();
  await page.goto(origin + base + '/settings');
  await page.getByRole('radio', { name: ja.settings.language.english }).click();
  await page.getByRole('radio', { name: en.settings.theme.dark }).click();
  for (const lesson of exploreEn) {
    await page.goto(origin + base + '/explore?topic=' + lesson.id);
    await page.getByRole('heading', { name: lesson.question, exact: true }).waitFor();
    await visibleSources(page, text, lesson, en);
    await text(lesson.reflection).waitFor();
    await text(en.explore.adaptation).waitFor();
    await text(lesson.connection).waitFor();
    assert.equal(await page.title(), en.explore.title + ' · ' + en.app.name);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
  }
  assert.deepEqual(errors, []);
});

test('未選択の朝はおすすめの行いを表示し、目次は保存せずに閉じられる', async (t) => {
  const { page, text, errors } = await open(t);
  const day = JSON.parse(readFileSync('content/curriculum/30days.ja.json', 'utf8')).days[0];
  const action = day.actionOptions.find((option) => option.key === day.recommendedActionKey);
  await text(action.text).waitFor();
  assert.equal(await text(ja.home.flowNightTitle).count(), 0);
  await openMenu(page);
  await text(day.title).waitFor();
  await text(ja.home.flowNightTitle).waitFor();
  await page.getByRole('button', { name: ja.home.closeMenu }).press('Enter');
  await text(ja.home.closeMenu).waitFor({ state: 'hidden' });
  await text(ja.home.nextAction.morning).waitFor();
  await openMenu(page);
  await page.keyboard.press('Escape');
  await text(ja.home.closeMenu).waitFor({ state: 'hidden' });
  await text(action.text).waitFor();
  assert.deepEqual(errors, []);
});

test('初回から行いだけを保存でき、次回は学びから続けられる', async (t) => {
  const { page, text, errors } = await open(t);
  await page.getByRole('button', { name: ja.home.nextAction.morning, exact: true }).press('Enter');
  const save = page.getByRole('button', { name: ja.morning.saveButton });
  await save.waitFor();
  assert.equal(await text(ja.morning.resetButton).count(), 0);
  assert.ok(await save.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight));
  const choices = page.getByRole('radiogroup', { name: ja.morning.actionTitle }).getByRole('radio');
  const current = page.getByRole('radio', { checked: true });
  const original = await current.getAttribute('aria-label');
  await current.press('ArrowDown');
  const picked = await current.getAttribute('aria-label');
  assert.equal(await choices.count(), 3);
  assert.notEqual(picked, original);
  await save.press('Enter');
  await text(ja.home.nextAction.learn).waitFor();
  await page.reload();
  await text(ja.home.nextAction.learn).waitFor();
  await text(picked).waitFor();
  await openMenu(page);
  const morning = page.getByRole('button', {
    name: ja.home.flowMorningTitle + ', 保存済み',
    exact: true,
  });
  assert.equal(await morning.count(), 1);
  assert.equal(await text(ja.common.saved).count(), 0);
  await morning.click();
  assert.equal(await current.getAttribute('aria-label'), picked);
  await text(ja.morning.resetButton).waitFor();
  await text(ja.common.back).click();
  await openMenu(page);
  await text(ja.home.flowNightTitle).click();
  const saveNight = page.getByRole('button', { name: ja.night.saveButton });
  await saveNight.waitFor();
  assert.equal(await text(ja.night.resetButton).count(), 0);
  assert.equal(await saveNight.isDisabled(), true);
  const note = page.getByRole('textbox', { name: ja.night.noteTitle });
  assert.ok(await note.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight));
  await note.fill('  ');
  assert.equal(await saveNight.isDisabled(), true);
  const pause = page.getByRole('button', {
    name: ja.night.steps.sange.title + '、' + ja.night.choices.speech,
  });
  const reflection = page.getByRole('button', { name: ja.night.stepsTitle });
  assert.equal(await pause.count(), 0);
  await reflection.press('Enter');
  await pause.click();
  assert.equal(await pause.getAttribute('aria-pressed'), 'true');
  await reflection.click();
  assert.equal(await pause.count(), 0);
  await reflection.click();
  assert.equal(await pause.getAttribute('aria-pressed'), 'true');
  assert.equal(await saveNight.isEnabled(), true);
  await pause.click();
  assert.equal(await saveNight.isDisabled(), true);
  await note.fill('今日は顔を見て挨拶できた。');
  await saveNight.click();
  await text(ja.home.nextAction.learn).waitFor();
  await openMenu(page);
  await text(ja.home.flowNightTitle).click();
  await text(ja.night.resetButton).waitFor();
  assert.equal(await note.inputValue(), '今日は顔を見て挨拶できた。');
  await text(ja.night.resetButton).click();
  await text(ja.common.cancel).click();
  assert.equal(await note.inputValue(), '今日は顔を見て挨拶できた。');
  assert.deepEqual(errors, []);
});

test('保存した夜の振り返りは開いた状態で読み直せる', async (t) => {
  const { page, text, errors } = await open(t);
  await openMenu(page);
  await text(ja.home.flowNightTitle).click();
  const reflection = page.getByRole('button', { name: ja.night.stepsTitle });
  const answer = page.getByRole('button', {
    name: ja.night.steps.hotsugan.title + '、' + ja.night.choices.body,
  });
  await reflection.click();
  await answer.click();
  await reflection.click();
  await text(ja.night.saveButton).click();
  await text(ja.home.nextAction.morning).waitFor();
  await page.reload();
  await openMenu(page);
  await text(ja.home.flowNightTitle).click();
  await text(ja.night.resetButton).waitFor();
  assert.equal(await reflection.getAttribute('aria-expanded'), 'true');
  assert.equal(await answer.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(errors, []);
});

test('ゲストの設定に同期先を出さず、削除を取り消せば記録が残る', async (t) => {
  const { page, text, errors } = await open(t);
  await openMenu(page);
  await text(ja.home.flowNightTitle).click();
  await page.getByRole('textbox', { name: ja.night.noteTitle }).fill('朝の散歩');
  await text(ja.night.saveButton).click();
  await openMenu(page);
  const settings = page.getByRole('button', { name: ja.nav.settings, exact: true });
  await settings.click();
  const remove = page.getByRole('button', { name: ja.settings.reset.button });
  await remove.waitFor();
  assert.equal(await text(ja.settings.sync.title).count(), 0);
  assert.equal(await text(ja.settings.reset.sectionBody).count(), 0);
  await text(ja.settings.reset.browserTitle).waitFor();

  const prompts = [];
  page.on('dialog', async (dialog) => {
    prompts.push(dialog.message());
    if (prompts.length === 1) await dialog.dismiss();
    else await dialog.accept();
  });
  await remove.click();
  assert.deepEqual(prompts, [ja.settings.reset.title + '\n\n' + ja.settings.reset.browserBody]);
  await page.goto(origin + base + '/night');
  const note = page.getByRole('textbox', { name: ja.night.noteTitle });
  assert.equal(await note.inputValue(), '朝の散歩');
  await page.goto(origin + base + '/settings');
  await remove.click();
  await text(ja.settings.reset.success).waitFor();
  assert.equal(prompts.length, 2);
  await page.goto(origin + base + '/night');
  assert.equal(await note.inputValue(), '');
  assert.deepEqual(errors, []);
});

test('確認に失敗したらリンクの情報を消し、設定に戻れる', async (t) => {
  const { page, text, errors } = await open(t);
  const callback = origin + base + '/auth/callback';
  await page.goto(callback + '?error=expired#sample');
  await text(ja.settings.sync.callbackUnavailable).waitFor();
  await page.waitForURL(callback);
  await page.getByRole('button', { name: ja.nav.settings, exact: true }).click();
  await text(ja.settings.reset.browserTitle).waitFor();
  assert.equal(await text(ja.settings.sync.signIn).count(), 0);
  await page.goBack();
  await text(ja.home.nextAction.morning).waitFor();
  assert.deepEqual(errors, []);
});

test('ホームの使い方を開いて戻り、設定の選択状態をキーボードで確認できる', async (t) => {
  const { page, text, errors } = await open(t);
  await openMenu(page);
  const guide = page.getByRole('button', { name: ja.onboarding.kicker });
  await guide.press('Enter');
  await text(ja.onboarding.sanmitsu.speech.body).waitFor();
  await page.getByRole('button', { name: ja.common.back, exact: true }).press('Enter');
  await text(ja.home.nextAction.morning).waitFor();

  await openMenu(page);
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
  await text(ja.home.nextHistory).waitFor();
  await page.reload();
  await text(ja.home.nextHistory).waitFor();
  await openMenu(page);
  const label = [ja.home.flowNightTitle, '保存済み', ja.home.savedNote].join(', ');
  assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 1);
  assert.equal(await text(ja.common.saved).count(), 0);
  await text(ja.home.recentCta).click();
  await text(ja.history.notes).click();
  const day = page.getByRole('button', { name: /年.*月.*日/ });
  await day.first().waitFor();
  assert.equal(await text(memo).count(), 0);
  await day.first().click();
  await text(memo).waitFor();
  assert.equal(await text('保存済み').count(), 1);
  assert.deepEqual(errors, []);
});

test('朝の解説と履歴の切り替えを開閉・選択状態から判別できる', async (t) => {
  const { page, text, errors } = await open(t);
  await text(ja.home.nextAction.morning).click();
  const info = page.getByRole('button', { name: /の解説$/ }).first();
  await info.waitFor();
  assert.equal(await info.getAttribute('aria-expanded'), 'false');
  await info.click();
  assert.equal(await info.getAttribute('aria-expanded'), 'true');
  await text(ja.common.back).click();
  await openMenu(page);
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
  await openMenu(page);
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
  await openMenu(page);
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

test('別言語で検索し、説明から一枚ずつ日英の名前を開ける', async (t) => {
  const { page, text, errors } = await open(t);
  await openMenu(page);
  await text(ja.learn.moreGlossary).click();
  const field = page.getByRole('textbox', { name: ja.glossary.search });
  await field.fill('Three Mysteries 三密');
  await text('三密').waitFor();
  await text('Three Mysteries (Sanmitsu)').waitFor();
  await text(ja.glossary.recall).click();
  await text('三密').waitFor({ state: 'hidden' });
  assert.equal(await text('Three Mysteries (Sanmitsu)').count(), 0);
  await text(ja.glossary.reveal).click();
  await text('三密').waitFor();
  await text('Three Mysteries (Sanmitsu)').waitFor();
  await text(ja.glossary.nextClue).click();
  await text('仏と修行者の身・口・意が互いに応じ合うこと。').waitFor();
  assert.equal(await text('三密加持').count(), 0);
  await text(ja.glossary.reveal).click();
  await text('三密加持').waitFor();
  await text('Sanmitsu Kaji').waitFor();
  await text(ja.glossary.backToTerm.replace('{{term}}', '三密')).click();
  await text('三密').waitFor();
  assert.equal(await field.inputValue(), 'Three Mysteries 三密');
  await field.fill('ｻﾝﾐﾂ');
  await text(ja.glossary.reveal).waitFor();
  assert.equal(await text('三密').count(), 0);
  await text(ja.glossary.browse).click();
  await text('三密').click();
  await text(ja.glossary.definition).waitFor();
  assert.deepEqual(errors, []);
});

test('未開始のまま過去日と朝・学び・夜を眺め、初めての保存でだけ開始する', async (t) => {
  const { page, text, errors } = await open(t);
  const before = await savedReadingState(page);
  await openMenu(page);
  await text(ja.home.curriculumPreview).waitFor();
  await page.getByRole('button', { name: ja.home.recentCta, exact: true }).click();
  await page.getByRole('button', { name: ja.history.previous, exact: true }).click();
  await page.getByText('1', { exact: true }).first().click();
  await page.waitForURL((url) => url.pathname.endsWith('/day/2026-03-01'));
  await text(ja.dayDetail.noteEmpty).waitFor();
  await page.getByRole('button', { name: ja.common.back, exact: true }).click();
  await page.getByRole('heading', { name: ja.history.title, exact: true }).waitFor();
  await page.getByRole('button', { name: ja.common.back, exact: true }).click();
  await text(ja.home.nextAction.morning).waitFor();
  for (const [path, saveLabel] of [
    ['/morning', ja.morning.saveButton],
    ['/night', ja.night.saveButton],
    ['/learn/', ja.learn.completeButton],
  ]) {
    await page.goto(origin + base + path);
    await page.getByRole('button', { name: saveLabel, exact: true }).waitFor();
    assert.deepEqual(await savedReadingState(page), before);
  }
  await text(ja.common.firstSaveStarts).waitFor();
  await page.getByRole('button', { name: ja.learn.completeButton, exact: true }).click();
  await text(ja.home.nextAction.morning).waitFor();
  assert.equal(
    await page.evaluate(() => localStorage.getItem('curriculum30:startDateISO')),
    '2026-04-06',
  );
  assert.deepEqual(errors, []);
});

test('出典と東寺の図のURLを確認でき、Enterで別タブに開ける', async (t) => {
  const { page, errors } = await open(t);
  for (const lesson of [exploreJa[0], exploreJa.find((item) => item.id === 'mandala')]) {
    await page.goto(origin + base + '/explore?topic=' + lesson.id);
    await page.getByRole('heading', { name: lesson.question, exact: true }).waitFor();
    const destination = lesson.observationLink ?? lesson.sources[0];
    const link = page
      .getByRole('link')
      .filter({ has: page.getByText(destination.title, { exact: true }) });
    assert.equal(await link.getAttribute('href'), destination.url);
    assert.equal(await link.getAttribute('target'), '_blank');
    await page
      .context()
      .route(destination.url, (route) =>
        route.fulfill({ contentType: 'text/html', body: '<title>Source</title>' }),
      );
    await link.focus();
    const popupOpened = page.waitForEvent('popup');
    await page.keyboard.press('Enter');
    const popup = await popupOpened;
    await popup.waitForLoadState();
    assert.equal(popup.url(), destination.url);
    await popup.close();
    assert.ok(page.url().endsWith('/explore?topic=' + lesson.id));
  }
  assert.deepEqual(errors, []);
});

test('関連する3カードは静的URLへの直接アクセスと再読み込みから戻れる', async (t) => {
  const { page, text, errors } = await open(t);
  for (const lesson of exploreJa) {
    const pack = JSON.parse(
      readFileSync(
        join(
          'content/cards',
          readdirSync('content/cards').find(
            (file) =>
              file.endsWith('.ja.json') &&
              JSON.parse(readFileSync(join('content/cards', file), 'utf8')).meta.pack_id ===
                lesson.related.packId,
          ),
        ),
        'utf8',
      ),
    );
    const card = pack.cards.find((item) => item.id === lesson.related.cardId);
    await page.goto(origin + base + '/learn/cards/' + lesson.related.packId + '/' + card.id);
    await page.getByRole('heading', { name: card.title, exact: true }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: card.title, exact: true }).waitFor();
    await page.getByRole('button', { name: ja.common.back, exact: true }).click();
    await text(ja.home.nextAction.morning).waitFor();
  }
  await page.goto(origin + base + '/learn/glossary/doctrine.sanmitsu');
  await text('三密').waitFor();
  await page.reload();
  await text('三密').waitFor();
  assert.deepEqual(errors, []);
});

for (const [unavailable, remaining] of [
  ['Regular', 'Bold'],
  ['Bold', 'Regular'],
]) {
  test(`LINE Seed JP ${unavailable}を取得できなくても${remaining}で読める`, async (t) => {
    const { page, text, errors } = await open(t);
    await page.route('**/*' + unavailable + '*.woff2', (route) => route.abort());
    await page.reload();
    await text(ja.home.nextAction.morning).waitFor();
    const families = await page.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll('body *')]
          .filter(
            (el) =>
              el.getClientRects().length &&
              [...el.childNodes].some(
                (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
              ),
          )
          .map((el) => getComputedStyle(el).fontFamily.replaceAll('"', '')),
      ),
    ]);
    assert.deepEqual(families, ['LINESeedJP-' + remaining]);
    assert.deepEqual(errors, []);
  });
}

test('複数の検索結果に含まれる関連語は一枚にまとめて元の語に戻れる', async (t) => {
  const { page, text, errors } = await open(t);
  await openMenu(page);
  await text(ja.learn.moreGlossary).click();
  const field = page.getByRole('textbox', { name: ja.glossary.search });
  await field.fill('三密');
  await text('三密').waitFor();
  await text('三密加持').waitFor();
  await text(ja.glossary.recall).click();
  await text('身密・口密・意密という三つのはたらき。').click();
  await text(ja.glossary.nextClue).click();
  const clue = page.getByText('仏と修行者の身・口・意が互いに応じ合うこと。', { exact: true });
  await text(ja.glossary.backToTerm.replace('{{term}}', '三密')).waitFor();
  assert.equal(await clue.count(), 1);
  await clue.click();
  await text('三密加持').waitFor();
  await text(ja.glossary.backToTerm.replace('{{term}}', '三密')).click();
  await text('三密').waitFor();
  assert.equal(await field.inputValue(), '三密');
  await text(ja.glossary.browse).click();
  await text('三密加持').waitFor();
  assert.deepEqual(errors, []);
});
