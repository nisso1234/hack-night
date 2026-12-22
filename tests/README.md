# Issue #1 acceptance contract

Source: https://github.com/nisso1234/hack-night/issues/1

The requested deliverable is a simple static Hebrew homepage, with no server or
build step. The tests open the root `index.html` directly in Chromium. They do
not start an application server or generate application files.

Acceptance criteria:

1. A root `index.html` opens directly and renders a visible H1 `המגדל` and the
   exact tagline `כל קומה היא קוד שעבר מבחן`. The document declares Hebrew and
   renders right to left.
2. One semantic character list contains exactly five items, in DOM/reading
   order: `הבוחן`, `הזריז`, `השומר`, `המומחה`, `המפקח`. Each name appears once
   and is visible. Each item includes its own Hebrew explanatory sentence,
   beyond an icon or a name. The tests require at least three Hebrew words,
   one sentence, and distinct explanations; a reviewer still checks that an
   eight-year-old can understand the wording.
3. There is a visible empty ground region for the future tower. Give the region
   an accessible name containing `קרקע` (for example via `aria-label`). It has
   nonzero dimensions and initially contains no visible text or images.
4. The page fits desktop (1280px) and phone (390px and 320px) viewports without
   horizontal scrolling. The title is at least 28px and the tagline/character
   labels at least 16px. Required content remains visible and within the width.
5. The standalone page has no uncaught JavaScript errors. Colorful, cheerful
   styling and the quality of illustrations remain visual review criteria.

Use semantic HTML (`ul`/`ol` and `li`, or equivalent accessibility roles) so the
character list is available to assistive technology. These tests describe the
public rendered page and do not prescribe application functions or filenames
other than the required `index.html`.

Run `npm ci`, then `npm test`. The test command invokes Node's built-in runner
directly on protected files. Playwright is a test-only dependency. If Chromium
is not already cached, provision it with `npx playwright install chromium`
before testing. A browser-installation or runner error does not count as a
missing-behavior failure.
