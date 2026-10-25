# Bahaa Najjar — Interactive Portfolio (SWE363 Assignment 2)

A responsive, bilingual (Arabic/English) personal portfolio built with plain HTML, CSS, and JavaScript. Assignment 2 extends the Assignment 1 site with interactive project browsing, a saved light/dark theme, animated feedback, and an automated cross-browser test suite.

| | |
| --- | --- |
| **Student** | Bahaa Mamdouh Najjar · ID `<STUDENT_ID>` |
| **Course** | SWE363 — Assignment 2: Interactive Features |
| **Repository** | `<STUDENT_ID>-BahaaNajjar-assignment2` (public) |
| **Live demo** | Not deployed yet. Optional: add a GitHub Pages link here. |

## What's new in Assignment 2

| Requirement | Feature |
| --- | --- |
| **Dynamic content** | Filter projects with category chips (All, Web, Mobile, Games, AI) and a **live search** that updates while you type. It searches titles, descriptions, technologies and notes in both languages, and ignores accents and Arabic diacritics and hamza variants. |
| **Data handling** | **Light/dark theme saved in `localStorage`.** The first visit follows your OS setting; your choice is remembered across visits and across both languages, with no flash on load. |
| **Animation** | Filtered cards fade in with a short stagger, the theme cross-fades, and form messages slide in. Hero entrance, scroll reveals and hover effects carry over from A1. All of it respects "reduce motion". |
| **Error handling & feedback** | Live result count, a "no projects match" empty state with **Reset filters**, field-level form errors with focus on the first problem, and a clear confirmation that the demo form sent nothing. |
| **AI enhancement** | Claude Code assisted with planning, implementation, tests and documentation. See [AI use](#ai-use). |
| **Brand identity** | Elements from my own brand guidelines: the brand dark palette, the *Echo* pattern (my logo's frame) in the hero, diamond markers in the filters and Experience timeline, an app icon, and link-preview images. |
| **Testing** | Playwright end-to-end tests on Chromium, Firefox and WebKit, desktop and mobile. |

Carried over from Assignment 1: Arabic (default) and English pages with a section-preserving language switch, accessible mobile menu, expandable project notes, responsive WebP screenshots, and a skip link.

## Run locally

The site has **no dependencies and no build step**.

**Option A: just open it.** Double-click `index.html` (Arabic) or `en.html` (English).

**Option B: local server** (recommended; matches how it's hosted). Node.js 18+:

```sh
git clone https://github.com/<your-username>/<STUDENT_ID>-BahaaNajjar-assignment2.git
cd <STUDENT_ID>-BahaaNajjar-assignment2
npm start                  # node scripts/serve.mjs 4173 — no install needed
```

Or with Python: `python3 -m http.server 4173`. Then open <http://127.0.0.1:4173>. Stop with <kbd>Ctrl</kbd>+<kbd>C</kbd>.

## Using the site

- **Browse projects:** pick a category chip, or type in **Search projects** (try `Flutter`, `game`, `Supabase`, or `لعبة`). The count under the toolbar updates as you go. If nothing matches, press **Reset filters**.
- **Project details:** select a cover image or **Behind the project** to expand its notes and links.
- **Theme:** the moon/sun button at the top right switches light and dark. Your choice is saved.
- **Language:** the `EN` / `ع` button switches language and keeps your place on the page.
- **Contact:** the form checks your input in the browser only; **nothing is sent**. Use the email link to actually get in touch.

## Run the tests

```sh
npm install              # installs Playwright (dev only)
npx playwright install   # downloads the three browser engines, once
npm test                 # all browsers and device profiles
npm run test:chromium    # faster: one browser
npm run test:report      # open the HTML report
```

Playwright starts the local server automatically. What each spec covers is listed in [technical documentation §10](docs/technical-documentation.md#10-testing).

## Project structure

```text
├── index.html                 Arabic page (default)
├── en.html                    English page
├── css/styles.css             Design tokens (light + dark), components, responsive rules
├── js/script.js               Menu, disclosures, filters/search, form, theme, motion
├── assets/
│   ├── images/                Portrait, brand logos, project screenshots (WebP)
│   └── font/                  Local Thmanyah fonts for Arabic
├── tests/                     Playwright end-to-end specs
├── scripts/
│   ├── serve.mjs              Zero-dependency static server
│   ├── make-og-images.mjs     Renders link-preview images from og-image.html
│   └── optimize_screenshots.py  Regenerates WebP variants (needs Pillow)
├── docs/
│   ├── ai-usage-report.md     AI usage report, usage log and declaration
│   ├── technical-documentation.md
│   ├── design-docs.md         Design system decisions (soft-mono)
│   ├── website-structure.md
│   ├── course/                Assignment guidelines
│   └── archive/               Assignment 1 reports
├── playwright.config.js
└── package.json               Dev-only (tests); the site needs nothing installed
```

## Deploying

The site is static: GitHub Pages, Netlify or Vercel can serve the repository root as-is. After deploying, change the two `og:image` tags to absolute URLs (for example `https://<you>.github.io/<repo>/assets/images/brand/og-en.png`), so LinkedIn and WhatsApp show the preview image.

## Editing content

Project facts, links and translations live in the HTML. **Edit both `index.html` and `en.html`.** To add a project, copy an `<article class="project">`, set its `data-categories` (any of `web mobile games ai`, space-separated), and give the cover link and `<details>` a matching id. The filter and search pick it up automatically.

To replace a screenshot, follow [`assets/images/projects/README.md`](assets/images/projects/README.md) and regenerate the WebP files with `scripts/optimize_screenshots.py`.

## AI use

I used **Claude Code (Claude Opus 5.5)** in the terminal, together with my own Claude Code skills and agents (the *soft-mono-design* design-system skill, and *test-engineer* and *code-reviewer* agents):

- **Planning:** checking the Assignment 1 site against every Assignment 2 requirement and listing the gaps.
- **Code:** implementing the filter and search, the theme, and the status animation.
- **Tests:** writing the Playwright suite.
- **Review and docs:** reviewing the code and drafting these docs.

I made each product decision myself when asked: which features, categories, theme behavior, test tooling and git workflow to use. The full log, my edits and verification, and the declaration are in **[docs/ai-usage-report.md](docs/ai-usage-report.md)**. AI-assisted commits carry an `Assisted-by:` trailer.

## Documentation

- [Technical documentation](docs/technical-documentation.md): architecture, how each feature works, accessibility, performance, compatibility, testing
- [Design decisions](docs/design-docs.md): tokens, components, the Assignment 2 additions (§18) and brand integration (§19)
- [AI usage report](docs/ai-usage-report.md)
