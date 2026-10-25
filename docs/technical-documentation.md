# Technical documentation

Bahaa Najjar's portfolio for SWE363 Assignment 2. The Assignment 1 version of this document is kept in [`archive/assignment1-technical-documentation.md`](archive/assignment1-technical-documentation.md).

## 1. Architecture

A static, two-locale, single-page site with no runtime dependencies and no build step.

| Layer | File | Responsibility |
| --- | --- | --- |
| Content | `index.html` (Arabic, default, `dir="rtl"`), `en.html` (English) | All text, projects, and links. Both pages share one structure and must be edited together. |
| Presentation | `css/styles.css` | Design tokens (light + dark), components, RTL rules, breakpoints, motion. |
| Behavior | `js/script.js` | Progressive enhancement: menu, disclosures, project filter and search, form validation, theme, reveals. |
| Pre-paint | Inline `<script>` in each `<head>` | Applies the saved or OS theme before the stylesheet paints. |
| Tooling (dev only) | `package.json`, `playwright.config.js`, `scripts/serve.mjs`, `tests/` | Local server and the end-to-end test suite. Not needed to view the site. |

**Progressive enhancement is the main rule.** HTML holds all content, so the site is fully readable and navigable without JavaScript. Controls that only work with JavaScript (filter toolbar, theme toggle, form submit) ship `hidden` or `disabled` and are revealed by `script.js`.

`script.js` is a classic deferred script. It runs after the DOM is parsed, in this order: header/menu, disclosures, project filters, project hash links, active-section observer, contact form, scroll reveals, language links, theme. Each block is commented. `isArabic` (from `<html lang>`) selects every user-facing string, so one script serves both pages.

## 2. Dynamic content: project filter and live search (§2)

**Markup.** Each `article.project` has a `data-categories` attribute (for example `"web ai"`). Above the grid, `#project-tools` contains:

- a `role="group"` of `.chip` buttons with `data-filter` and `aria-pressed`
- a labelled `type="search"` input
- `#filter-status`, a `role="status"` live region

`#project-empty` follows the grid.

**Flow.**

1. On load, `searchIndex` maps each card to its categories and one normalized string: the title, caption, tags, project notes, and the category keys plus their localized chip names. Typing "games" or "الألعاب" therefore finds Last Trial.
2. `applyFilters()` runs on every chip click and every `input` event. A card is shown when it matches the active category and contains every search term (multi-word queries use AND). It sets `hidden` on cards and toggles the empty state.
3. The status text is written through `announceResults()`. Chip clicks and Reset write it at once. While the visitor types, it waits for a 450ms pause, so screen readers hear one announcement instead of one per keystroke.
4. Newly revealed cards fade in with a 60ms stagger (Web Animations API), unless reduced motion is requested. The card is also removed from the scroll-reveal observer, so the two animations never fight.
5. **Reset filters** clears the query, selects All, and moves focus to the search field, because the reset button itself disappears.
6. If a hash link targets a project that is currently filtered out (for example `#refit-details`), `openProjectDetails()` resets the filters first, so the link never lands on a hidden card.

**Search normalization (`normalizeSearch`).**

- `normalize("NFKD")` splits accented Latin letters, and Arabic hamza forms (أ إ آ ؤ ئ), into a base letter plus a combining mark.
- A regex then removes Latin combining marks, Arabic diacritics (harakat, shadda, sukun, superscript alef) and tatweel.
- `ى` maps to `ي` and `ة` to `ه`, followed by lowercasing.

So "resume" finds "résumé", and "اداره" finds "إدارة". Queries are only ever written with `textContent`, never as HTML, so arbitrary input cannot inject markup.

**Status wording.** English: "Showing all 5 projects", "Showing 3 of 5 projects", "No projects match “rust” in Web.". Arabic uses a grammar-neutral form with Western digits, following the brand's voice rules: "المشاريع المعروضة: 3 من 5". The echoed query is wrapped in Unicode isolates (U+2068/U+2069), so a Latin query like `C++` keeps its order inside Arabic text, and vice versa.

## 3. Data handling: theme saved in localStorage (§3)

| Step | Where | What happens |
| --- | --- | --- |
| Before paint | inline `<head>` script | Reads `localStorage.theme`. `"dark"` and `"light"` are honored; anything else, or a storage error, falls back to `prefers-color-scheme`. Sets `<html data-theme>`. |
| Styles | `styles.css` | `:root[data-theme="dark"]` overrides the semantic tokens with the brand's dark palette (Black, Chalk, Soot, Carbon, Ash). Components never reference raw colors. The hero pattern image is a token too (`--hero-pattern`). |
| Toggle | `script.js` | Flips the theme, saves it, updates `aria-pressed` and `<meta name="theme-color">`. Uses `document.startViewTransition` for a cross-fade where available and motion is allowed. The current theme is tracked in a variable, because the transition applies the change asynchronously; rapid clicks each flip it. |
| OS change | `script.js` | Listens to `prefers-color-scheme`; follows it only while no explicit choice is saved. |

Storage failures are expected in some private modes. Every `localStorage` access is wrapped in `try`/`catch`, and the theme still applies for the current visit. The stored value is validated, so a corrupted key can't produce an unknown theme.

The contact form (§3, "simple form with validation and a confirmation message") still validates locally. See section 5.

## 4. Animation and transitions (§4)

| Motion | Implementation |
| --- | --- |
| Hero entrance | CSS keyframes, staggered 80ms, after JS adds `.motion-ready` |
| Section reveal (once) | `IntersectionObserver` + Web Animations API, 650ms |
| Filter results | Fade + 12px rise, 400ms, 60ms stagger, new cards only |
| Theme switch | View Transitions cross-fade (progressive) |
| Form status | 200ms fade/slide when a success or error message appears |
| Menu, disclosures | Height and opacity animations that reverse smoothly on rapid toggles |
| Hover | Buttons lift 2px, covers zoom to 1.02, tags get a charcoal fill and a shine sweep (precise pointers only) |

Content is never hidden waiting for an animation. `prefers-reduced-motion: reduce` disables CSS animations and transitions globally, and each JS animation checks `reducedMotion.matches` first.

## 5. Error handling and user feedback (§5)

| Situation | Feedback |
| --- | --- |
| Empty or whitespace-only field | Field-specific message, `aria-invalid="true"`, linked by `aria-describedby` |
| Malformed email | "Enter a valid email address, such as you@example.com." |
| Invalid submit | Summary in the polite status region; focus moves to the first invalid field |
| Valid submit | Confirmation that the checks passed and that **nothing was sent**, plus a pointer to the direct email link |
| No projects match | Status names the query and category; empty panel says what to try and offers Reset |
| Storage unavailable | Theme still works for the session; nothing breaks |
| JavaScript unavailable | All content visible; `<noscript>` note in the form; JS-only controls stay hidden |

The form is a frontend demo. There is no network request, so there is no loading or network-failure state, and the site never claims a message was delivered.

## 6. Brand identity

Elements from the owner's brand guidelines are integrated without changing the soft-mono look. Details and rationale are in `docs/design-docs.md` §19.

- **Echo pattern:** a CSS `::after` on the hero, shown from 1280px. It is masked toward the text and mirrored in RTL.
- **Diamond markers:** pure CSS (`::before`), in the filter chips and the Experience timeline (`.experience-row.is-current`).
- **Touch icon and link previews:** `apple-touch-icon`, Open Graph and Twitter tags per locale. Regenerate the preview images with `node scripts/make-og-images.mjs` after changing the hero text.

## 7. Accessibility

- One `h1`, landmark elements, a skip link, and logical heading order.
- Every control has a visible label or an accessible name. Chips and the theme toggle use `aria-pressed`; the theme toggle keeps a constant name ("Dark theme" / "الوضع الداكن").
- Focus is always visible (2px outline). Targets are at least 44×44px.
- Live regions announce form status and filter results politely.
- Arabic page: `lang="ar" dir="rtl"`, logical CSS properties, isolated Latin text, mirrored directional arrows.
- Contrast is AA in both themes; measured values are in `docs/design-docs.md` §18.

## 8. Performance

- No frameworks, no third-party scripts, and no web fonts on the English page. Arabic loads three local WOFF2 files with `font-display: swap`.
- Project screenshots are WebP in four widths with `srcset`/`sizes`, explicit `width`/`height` (no layout shift), `loading="lazy"` and `decoding="async"`.
- One stylesheet and one deferred script; the only inline code is a tiny pre-paint theme script.
- Filtering 5 cards is a linear scan over a precomputed index (no DOM re-querying while typing).

## 9. Compatibility

The site relies on widely supported features: CSS Grid/Flexbox, custom properties, logical properties, `:is()`, `inert`, `matchMedia`, `IntersectionObserver`, the Web Animations API, and `localStorage`. Newer features are optional and feature-detected, with a working fallback:

| Feature | Used for | Fallback |
| --- | --- | --- |
| `subgrid` | Aligning rows of neighboring project cards | Cards still lay out; rows may not align |
| View Transitions | Theme cross-fade | Instant switch |
| `element.animate` | Motion | No animation; final state applied |
| `IntersectionObserver` | Reveals, active nav link | Content shown without reveal |

The automated suite runs on Chromium, Firefox and WebKit (Safari's engine), at desktop size and on Pixel 7 and iPhone 14 profiles. See section 10.

## 10. Testing

End-to-end tests use [Playwright](https://playwright.dev/) and run against the real pages through `scripts/serve.mjs`.

```sh
npm install                 # once
npx playwright install      # once: downloads Chromium, Firefox, WebKit
npm test                    # all browsers and device profiles
npm run test:chromium       # quicker single-browser run
npm run test:report         # open the last HTML report
```

**Results (2026-10-25, Playwright 1.64.1):** 1,205 tests, **1,076 passed, 0 failed, 0 flaky**, identical across two consecutive full runs. The 129 skips are deliberate: layout-specific tests skip on the other layout, the overflow matrix runs in Chromium only, and Arabic-only checks skip on the English page.

| Project | Engine / device | Passed | Skipped |
| --- | --- | --- | --- |
| chromium | Desktop Chrome | 224 | 17 |
| firefox | Desktop Firefox | 214 | 27 |
| webkit | Desktop Safari | 214 | 27 |
| mobile-chrome | Pixel 7 | 212 | 29 |
| mobile-safari | iPhone 14 | 212 | 29 |

| Spec | Covers |
| --- | --- |
| `filter.spec.js` | Each chip's cards and count in both locales; search by title, caption, tag and notes; AND, case and accent folding; Arabic normalization (hamza, diacritics, tatweel, ة/ه); category-name search; chip + search; empty state and Reset focus; hash links to filtered-out projects (regression: scrolls into view); keyboard. |
| `theme.spec.js` | OS default; toggle state, storage, body color and theme-color; persistence across reload and languages; saved choice beats OS; live OS changes; invalid stored value; correct first paint before `script.js` runs; `localStorage` throwing; theme-color with a slow stylesheet (WebKit regression). |
| `form.spec.js` | Empty, whitespace and malformed-email errors with `aria-invalid` and focus; blur validation; maxlength; valid submission sends nothing and keeps input; errors clear on correction. |
| `navigation.spec.js` | `lang`/`dir`; desktop nav focus; mobile menu (button, Escape, outside click, link); cover and summary disclosures; language switch keeps the hash; skip link; footer year. |
| `progressive.spec.js` | JavaScript disabled: all projects visible, JS-only controls hidden, submit disabled, native details work, no overflow. |
| `motion.spec.js` | Reduced motion: no animations through every interaction. Motion allowed: revealed cards animate and finish. |
| `quality.spec.js` | No overflow at 360–1440px in both locales and themes; no console or page errors or failed requests; images load; alt text, link targets, `rel=noopener`, one h1, unique ids, accessible names, 44px targets. |
| `brand.spec.js` | Chip diamonds; timeline markers and rail; Western digits in Arabic; touch icon and 1200×630 previews; the Echo pattern stays on the end side, hidden below 1280px, never overlapping hero text (mutation-checked), and follows the theme; logo-only header below 390px; one announcement per typing pause; bidi-isolated query; rapid theme toggles. |

**Bugs found by the suite and fixed:** in Firefox and WebKit, following a link to a filtered-out project didn't scroll to it. In WebKit, the theme-color tag could be left empty on load. Both are now regression tests.

## 11. Known limitations

- The contact form doesn't send messages (no backend, by design for this assignment). Direct email is the real channel.
- Without JavaScript the theme is always light, because the dark palette is applied by the pre-paint script.
- Content lives in two HTML files and must be kept in sync by hand.
- `og:image` uses a relative path until the site is deployed. Social crawlers need an absolute URL, so prefix it with the live address after deploying.
- Below 390px the header shows the logo without the name, because three controls leave no room. The full name is the hero heading right below.
- Automated tests don't replace a manual screen-reader pass or testing on physical devices.
