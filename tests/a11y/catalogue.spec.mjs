// Every component on its own: axe on each story in the component catalogue (/storybook), in both
// themes. A page audit names the page; this names the component, and covers the states and
// variants a page doesn't show (an open dialog, each block tone, both case-study cards).
import { stories } from '../stories.mjs';
import { test, settle } from './axe.mjs';

// Listed from the local build, so only when testing it. Against the live site (BASE_URL, the weekly
// run) there's no build to list: the same catalogue was checked in CI before it was deployed.
const list = process.env.BASE_URL ? [] : stories();

for (const scheme of /** @type {const} */ (['dark', 'light'])) {
  test.describe(`components, ${scheme} @desktop`, () => {
    test.use({ colorScheme: scheme });
    for (const s of list) {
      test(s.name, async ({ page, axe }) => {
        await page.goto(s.path);
        await settle(page);
        await page.evaluate(() => document.fonts.ready);
        await axe(`component ${s.name} (${scheme})`);
      });
    }
  });
}
