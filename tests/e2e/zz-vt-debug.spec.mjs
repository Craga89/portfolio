// TEMPORARY: which part of the snow stops the view transition in CI's Chrome. Removed in the next commit.
import { test } from '../fixtures.mjs';

const VARIANTS = {
  baseline: '',
  'no lane': '.c-lane::before{display:none!important}',
  'no canvases': 'body>canvas{display:none!important}',
  'no lane, no canvases': '.c-lane::before{display:none!important} body>canvas{display:none!important}',
  'no backdrop filters': '*{backdrop-filter:none!important} *::before{backdrop-filter:none!important}',
};

test.use({ bypassCSP: true });

for (const [name, css] of Object.entries(VARIANTS)) {
  test(`vt debug: ${name}`, { tag: '@desktop' }, async ({ page }) => {
    await page.addInitScript((c) => {
      addEventListener('pagereveal', (e) =>
        sessionStorage.setItem('vt', /** @type {any} */ (e).viewTransition ? 'yes' : 'no'),
      );
      if (c) {
        const add = () => {
          const s = document.createElement('style');
          s.textContent = c;
          document.head.append(s);
        };
        if (document.head) add();
        else
          new MutationObserver((_, o) => document.head && (o.disconnect(), add())).observe(document, {
            childList: true,
            subtree: true,
          });
      }
    }, css);
    await page.goto('blog/');
    await page.waitForTimeout(500);
    await page.locator('main ol a').first().click();
    await page.waitForURL(/\/blog\/[\w-]+\/$/);
    await page.waitForTimeout(500);
    console.log(`VTDEBUG ${name}: ${await page.evaluate(() => sessionStorage.getItem('vt'))}`);
  });
}
