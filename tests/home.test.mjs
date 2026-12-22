import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';

const home = new URL('../index.html', import.meta.url);
const characters = ['הבוחן', 'הזריז', 'השומר', 'המומחה', 'המפקח'];
const normalize = (text) => text.replace(/\s+/gu, ' ').trim();
let browser;

before(async (context) => {
  browser = await chromium.launch({ channel: 'chromium', headless: true });
  context.diagnostic(`Browser harness launched Chromium ${browser.version()}`);
});

after(async () => {
  await browser?.close();
});

test('issue #1: the tower homepage works as a standalone static Hebrew site', async (t) => {
  assert.ok(
    existsSync(fileURLToPath(home)),
    'Missing requested site output: root index.html must exist and open without a server or build',
  );

  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  try {
    const response = await page.goto(home.href, { waitUntil: 'load' });
    assert.ok(response?.ok(), 'Opening index.html directly must load the homepage');

    await t.test('the title and exact tagline are visible in Hebrew and RTL', async () => {
      assert.equal(await page.getByRole('heading', { level: 1, name: 'המגדל', exact: true }).count(), 1);
      assert.ok(await page.getByRole('heading', { level: 1, name: 'המגדל', exact: true }).isVisible());
      assert.ok(await page.getByText('כל קומה היא קוד שעבר מבחן', { exact: true }).isVisible());
      const language = await page.locator('html').getAttribute('lang');
      assert.match(language ?? '', /^he(?:-|$)/iu, 'Declare Hebrew as the document language');
      assert.equal(await page.locator('body').evaluate((body) => getComputedStyle(body).direction), 'rtl');
    });

    await t.test('exactly five characters appear in the requested reading order, each with one explanation', async () => {
      // A semantic list makes the five characters and their reading order available to all readers.
      const list = page.getByRole('list').filter({ has: page.getByText(characters[0], { exact: true }) });
      assert.equal(await list.count(), 1, 'Present the characters together in one semantic list');
      const cards = list.getByRole('listitem');
      assert.equal(await cards.count(), 5, 'There must be exactly five character cards');
      const explanations = [];

      for (const [index, name] of characters.entries()) {
        const card = cards.nth(index);
        const label = card.getByText(name, { exact: true });
        assert.equal(await label.count(), 1, `Character ${index + 1} must be ${name}`);
        assert.ok(await label.isVisible(), `${name} must be visible`);
        assert.equal(await page.getByText(name, { exact: true }).count(), 1, `${name} must appear once`);

        const explanation = normalize((await card.innerText()).replace(name, ''));
        assert.ok((explanation.match(/[\u05d0-\u05ea]+/gu) ?? []).length >= 3,
          `${name} needs a meaningful Hebrew explanation, beyond its name or an icon`);
        assert.equal(explanation.split(/[.!?׃]+/u).map(normalize).filter(Boolean).length, 1,
          `${name} should have one short explanatory sentence`);
        assert.ok(!characters.some((other) => explanation.includes(other)),
          'Each explanation must belong to its own character');
        explanations.push(explanation);
      }

      assert.equal(new Set(explanations).size, 5, 'Each character needs its own explanation');
    });

    await t.test('the tower starts with an empty, accessible ground area', async () => {
      const ground = page.getByRole('region', { name: /קרקע/u });
      assert.equal(await ground.count(), 1, 'Label the initial empty ground region with קרקע');
      assert.ok(await ground.isVisible(), 'The ground must be visible');
      const bounds = await ground.boundingBox();
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0, 'Reserve visible space for the future tower');
      assert.equal(normalize(await ground.innerText()), '', 'The initial ground has no built floors or other content');
      assert.equal(await ground.getByRole('img').count(), 0, 'The initial ground must be empty');
    });

    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 740 }]) {
      await t.test(`the page remains readable without horizontal scrolling at ${viewport.width}px`, async () => {
        await page.setViewportSize(viewport);
        const dimensions = await page.evaluate(() => ({
          contentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
          viewportWidth: window.innerWidth,
        }));
        assert.ok(dimensions.contentWidth <= dimensions.viewportWidth + 1,
          `Page overflows horizontally: ${dimensions.contentWidth}px content in ${dimensions.viewportWidth}px viewport`);
        const heading = page.getByRole('heading', { level: 1, name: 'המגדל', exact: true });
        assert.ok(await heading.evaluate((element) => parseFloat(getComputedStyle(element).fontSize) >= 28),
          'The title should be large and readable');

        for (const text of ['כל קומה היא קוד שעבר מבחן', ...characters]) {
          const element = page.getByText(text, { exact: true });
          assert.ok(await element.isVisible(), `${text} must remain visible at ${viewport.width}px`);
          const bounds = await element.boundingBox();
          assert.ok(bounds && bounds.width > 0 && bounds.x >= -1 && bounds.x + bounds.width <= viewport.width + 1,
            `${text} must fit inside the viewport`);
          assert.ok(await element.evaluate((node) => parseFloat(getComputedStyle(node).fontSize) >= 16),
            `${text} must use readable text`);
        }
      });
    }

    assert.deepEqual(pageErrors, [], 'The standalone page must load without uncaught JavaScript errors');
  } finally {
    await context.close();
  }
});
