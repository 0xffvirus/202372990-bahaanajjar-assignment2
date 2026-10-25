# AI Usage Report — Assignment 2

| | |
| --- | --- |
| **Project** | Bahaa Najjar — Interactive Portfolio (SWE363 Assignment 2) |
| **Student** | Bahaa Mamdouh Najjar |
| **Student ID** | `202372990` |
| **Report date** | 2026-10-25 |

This report covers Assignment 2 only.

## 1. AI tools used

| Tool | Model | How I used it |
| --- | --- | --- |
| **Claude Code** (Anthropic's terminal coding agent) | Claude Opus 5.5 (`claude-opus-5-5`) | Main assistant. It read the assignment spec and my A1 code, listed the gaps, asked me to decide each open question, then implemented, tested, and documented the decisions on separate git branches. |
| Claude Code sub-agent `dev-kit:test-engineer` (my own agent definition) | Claude Opus 5.5 (inherited) | Wrote and ran the Playwright end-to-end suite in `tests/`. |
| Claude Code sub-agent `dev-kit:code-reviewer` (my own agent definition) | Claude Opus 5.5 (inherited) | Reviewed the A2 changes for correctness, readability, architecture, security and performance. |
| Claude Code skill `soft-mono-design` (my own design-system skill) | n/a (instructions, not a model) | Gave the assistant my design rules: tokens, component states, accessibility checklist. The dark palette and new components follow it and are recorded in `docs/design-docs.md`. |
| My brand guidelines (`design/`, my own identity package) | n/a (reference material) | The assistant read my brand guide and proposed which elements fit the existing site. I chose which to adopt (§3). |

## 2. What AI helped with

| Area | Assistance |
| --- | --- |
| Requirements analysis | Compared the A1 site with every section of the A2 spec. Found that no *new* dynamic or data feature existed yet, that the report lacked the required Usage Log and Declaration, that the README still described A1, and that `.gitignore` didn't exclude AI evidence. |
| Bug finding | Found an unclosed `<span>` in the header identity link of both pages. Browser screenshots showed that `dir="auto"` on the Arabic search box made the native clear button cover the search icon. |
| Dynamic content | Implemented category chips + live search, the result count, the empty state with reset, and Arabic/Latin search normalization. |
| Data handling | Implemented the localStorage theme: a complete dark palette, the pre-paint script, OS-preference fallback, and storage-error handling. |
| Animation | Staggered fade-in for filtered cards, theme cross-fade (View Transitions), animated form status. |
| Testing | Playwright config, a zero-dependency static server, and the E2E specs. |
| Documentation | Drafted README, technical documentation, design-doc §18, and this report's structure and log. |
| Code review | Reviewed the diff before merging (see the log). Found 3 important issues and 5 suggestions, all fixed. |
| Brand integration | Read my brand guidelines, separated what fits the current site from what conflicts with it, and implemented the elements I approved. |

## 3. Decisions I made

Claude Code asked before every product decision; it did not choose for me. My answers:

1. **Dynamic feature:** filter chips **and** live search, rather than chips only, search only, or section tabs.
2. **Categories:** Web / Mobile / Games / AI. Only *Fix My Bad Resume* is tagged AI for now. My "Bahaa Staff" AI-agents project will be added later.
3. **Data handling:** a light/dark theme in localStorage, rather than the GitHub API, a remembered filter, or a form draft.
4. **Theme behavior:** one toggle that follows the OS on the first visit and saves an explicit choice. I chose this over a three-state control or always starting light.
5. **Tests:** Playwright E2E on Chromium, Firefox and WebKit, rather than Vitest/jsdom or a manual HTML test page.
6. **Report:** replace this file and the technical documentation with Assignment 2 versions (I later removed the archived A1 copies). Course spec files move to `docs/course/`.
7. **Git:** one branch per feature, small commits with `Assisted-by:` trailers, nothing pushed by the AI. I create and push the public repository myself.
8. **Design skill:** after the site works, update my `soft-mono-design` skill with the dark palette and the new components.
9. **Brand identity:** adopt the Echo pattern in the hero, the brand dark palette, diamond markers, the app icon and share images, and two voice fixes (Western digits in Arabic, a shorter confirmation). I declined two other copy changes ("6 weeks" and a sentence-case page title).
10. **Narrow header:** when the name didn't fit below 390px, show only the logo there.

## 4. How the main AI-generated code works

This is my explanation of the important parts, to show I understand them. *(Student: rewrite in your own words after reviewing the code.)*

- **Combined filtering:** `applyFilters()` shows a card only if it is in the active category **and** contains every search word. It hides the rest with the `hidden` attribute instead of removing them, so the HTML stays the source of truth and works without JavaScript.
- **Search normalization:** `normalizeSearch()` uses Unicode NFKD decomposition. This splits "é" into "e" + accent, and "أ" into "ا" + hamza mark; a regex then deletes the marks. That lets "resume" match "résumé" and "اداره" match "إدارة".
- **No theme flash:** the theme is chosen by a tiny inline script in `<head>` that runs *before* the CSS paints. If the theme were applied in `script.js` (which is `defer`red), dark-mode visitors would see a white flash first.
- **Accessibility:** chips and the theme button use `aria-pressed` so screen readers announce their on/off state. The result count is a polite live region. After **Reset filters**, focus moves to the search box, because the focused button disappears.
- **Safety:** the search text is shown with `textContent`, so typing HTML can't inject markup. `localStorage` is wrapped in `try`/`catch` because private browsing can block it.

## 5. Verification and my edits

**Verification performed during the session** (by Claude Code, in my terminal):

- `node --check js/script.js` after every JavaScript change.
- Headless-browser screenshots of both languages in light and dark at 1440px and 360px. No horizontal overflow, no console errors, and the header fits at 360px.
- Scripted checks of the filter (Web chip → 3 of 5), English search ("resume" → 1), Arabic search ("اداره" → 1), and the empty state ("rust").
- The Playwright suite: 1,205 tests on Chromium, Firefox, WebKit, Pixel 7 and iPhone 14. 1,076 passed, 0 failed, 0 flaky, identical on two runs; 129 deliberate skips. Details in `docs/technical-documentation.md` §10.
- The suite found two real bugs (missing scroll after a filtered hash link in Firefox/WebKit; an empty theme-color tag in WebKit). Both are fixed and now regression tests.
- A mutation check on the pattern-overlap test: widening the pattern made all 6 cases fail, proving the test can catch the problem.
- WCAG contrast ratios computed for every dark-mode token pair (all AA).

**My own edits and checks** *(Student: list what you changed in the AI output and how you checked it, e.g. "rewrote the Arabic empty-state text", "tested on my iPhone in Safari", "changed chip order")*:

- `I tested all the functionality of the website and made sure everything works great as i wanted `
- `designed my own brand identity to make the website more modern and immersive `

## 6. Benefits, challenges, and what I learned

**Benefits**

- A systematic gap analysis against the spec caught requirements I could have missed, such as the evidence files in `.gitignore` and the declaration format.
- Questions at each decision point kept me in control of the product while the AI did the repetitive work, like mirroring every change into both languages.
- The cross-browser test suite gives evidence for the Compatibility criterion that I couldn't get by clicking around manually.

**Challenges** (things that actually happened in this session)

- The Chrome DevTools tool couldn't run because Chrome wasn't installed. The AI switched to Playwright's bundled browsers.
- The first Playwright version it picked (1.48) shipped a Chromium build that failed to launch on this Mac (`spawn Unknown system error -88`). It had to be upgraded to the current release (1.64.1).
- The code review caught issues my own checks missed. Screen readers would have announced the filter count on every keystroke, and a malformed URL could crash the test server.
- Tighter gaps alone couldn't fit the name in the narrow header (it was 12–52px short). The AI measured this, stopped, and asked me instead of guessing.
- A real RTL bug (the search icon covered by the clear button) only appeared in a screenshot of the Arabic page with Latin text typed in. Code reading alone didn't catch it.
- The AI's output still needs my review: it wrote Arabic UI strings that I have to check for natural wording.

**What I learned** *(Student: write your own. Possible topics: Unicode normalization for Arabic search, preventing theme flash, `aria-pressed` and live regions, progressive enhancement, Playwright projects for cross-browser testing, View Transitions.)*

- `i learned how to make a great personal portfollio :) and i will still working on it to improve it. i really liked the outcome this is my first portfollio that i really spent my time to do a lot of research on how to make it look beautiful `

## 7. Usage Log

One row per AI conversation (`C…`) or AI-generated artifact (`A…`). Full conversations go in the evidence ZIP under `conversations/`; the AI's output before my edits goes under `artifacts/` (see section 8).

| ID | Tool (model) | Date | Purpose | Files affected | What you changed and how you verified it |
|----|--------------|------|---------|----------------|------------------------------------------|
| C01 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Main session: gap analysis vs. A2 spec; asked me to decide features, categories, theme behavior, test tool, report handling, git workflow; implemented and documented A2 | `index.html`, `en.html`, `css/styles.css`, `js/script.js`, `README.md`, `docs/*`, `.gitignore`, `package.json`, `playwright.config.js`, `scripts/serve.mjs` | Verified by browser screenshots, scripted checks, and the Playwright suite (§5). **My changes:** none to the generated code. I made every product decision listed in §3. |
| C02 | Claude Code sub-agent `dev-kit:test-engineer` (Claude Opus 5.5) | 2026-10-25 | Write and run the Playwright E2E suite (commit `23477c4`); found 2 site bugs | `tests/*.spec.js`, `tests/helpers.js` | Ran `npm test` on 5 browser/device projects twice. Brand specs and updated expectations were added later in C01 (commit `c989714`). **My changes:** None: reviewed and kept as generated. |
| C03 | Claude Code sub-agent `dev-kit:code-reviewer` (Claude Opus 5.5) | 2026-10-25 | Five-axis review of the A2 diff before merging | Review only; fixes applied in C01 | Accepted all 3 important findings and the 5 suggestions. For the narrow-header finding I chose the logo-only option after tighter gaps did not fit. |
| A01 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Header markup fix (commit `3d6ee94`) | `index.html`, `en.html` | Unclosed `<span>` closed; confirmed with grep and rendering. **My changes:** None: reviewed and kept as generated. |
| A02 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Project filter + live search (commits `9356ce6`, `6aa46ca`) | `index.html`, `en.html`, `css/styles.css`, `js/script.js` | Scripted checks + `tests/` filter specs. **My changes:** None: reviewed and kept as generated. |
| A03 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Light/dark theme with localStorage (commit `aa63063`) | `index.html`, `en.html`, `css/styles.css`, `js/script.js` | Screenshots in both themes, contrast calculation, theme specs. **My changes:** None: reviewed and kept as generated. |
| A04 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Animated form status (commit `f35eeea`) | `js/script.js` | Form specs. **My changes:** None: reviewed and kept as generated. |
| A05 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Test harness: Playwright config, static server (commit `6d35f8c`) | `package.json`, `playwright.config.js`, `scripts/serve.mjs`, `.gitignore` | Server used by every test run. **My changes:** None: reviewed and kept as generated. |
| A06 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Documentation drafts: README, technical doc, design doc §18, this report | `README.md`, `docs/*.md` | Read and checked against the code. **My changes:** filled in my student ID, repository name, the date, my own edits and learning outcomes; removed the archived A1 documents. |
| A07 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Code review fixes and approved copy changes (commit `4661e43`) | `js/script.js`, `css/styles.css`, `index.html` | Header measured at 320/360/390px; filter, theme and form specs. **My changes:** None: reviewed and kept as generated. |
| A08 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Brand identity integration: dark palette, Echo pattern, diamond markers, touch icon, OG images (commit `d59dfad`) | `css/styles.css`, `en.html`, `index.html`, `assets/images/brand/*`, `scripts/og-image.html`, `scripts/make-og-images.mjs` | 60 cross-browser layout/console checks, screenshots, contrast calculation. **My changes:** None: reviewed and kept as generated. |
| A09 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Test-server hardening from the code review, Node ≥20 (commit `f4c8b76`) | `scripts/serve.mjs`, `package.json` | Probed with curl: site files 200; `.git`, `node_modules`, traversal 404; bad escape 400 without crashing; foreign Host 421. **My changes:** None: reviewed and kept as generated. |
| A10 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Fixes for the 2 bugs the test suite found (commit `2328e2b`) | `js/script.js` | The former expected-failure tests now pass in all 5 projects. **My changes:** None: reviewed and kept as generated. |
| A11 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Brand and review-fix specs; updated test expectations (commit `c989714`) | `tests/brand.spec.js`, `tests/*.spec.js`, `tests/helpers.js` | Full suite twice: 1,076 passed, 0 failed, 0 flaky. Mutation-checked the overlap test. **My changes:** None: reviewed and kept as generated. |
| A12 | Claude Code (Claude Opus 5.5) | 2026-10-25 | Proposed updates to my `soft-mono-design` skill (dark palette, chips, search field, timeline) | Skill files outside this repo | None: reviewed and kept as generated. |

*(Add a row for every further AI conversation, including any follow-up sessions.)*

## 8. AI evidence ZIP

Submitted on Blackboard as `202372990-bahaanajjar-assignment2-ai-evidence.zip`, together with the repository link. **Not committed** to this repository (`.gitignore` excludes `conversations/`, `artifacts/` and `*-ai-evidence.zip`).

```text
202372990-bahaanajjar-assignment2-ai-evidence.zip
├── conversations/
│   ├── C01-claude-code-main-session.md       # /export from Claude Code
│   ├── C02-test-engineer-subagent.jsonl      # sub-agent transcripts saved by Claude Code
│   └── C03-code-reviewer-subagent.jsonl
└── artifacts/
    └── A01…A07 *.patch                       # AI output before my edits
```

How to collect it:

1. **Main conversation:** in the Claude Code session, run `/export` and save it as `conversations/C01-claude-code-main-session.md`. Also include the raw, unedited transcript `~/.claude/projects/-Users-bahaa-Documents-SWE363-assignment2/<session-id>.jsonl`.
2. **Sub-agent conversations:** Claude Code stores them as `agent-*.jsonl` under `~/.claude/projects/-Users-bahaa-Documents-SWE363-assignment2/<session-id>/subagents/`. Copy the test-engineer and code-reviewer transcripts unedited.
3. **Artifacts (AI output before my edits):** export each AI commit as a patch, for example
   `git format-patch -1 9356ce6 -o artifacts/` (repeat for each commit in the log). If a file was later changed by me, the patch shows the AI's original version.

## 9. Declaration

> I declare that this report and the attached evidence document all of my AI use in this assignment, with complete and unedited conversations, and that I understand and can explain all the code I submitted. I understand that undeclared AI use or a false declaration will be treated as plagiarism according to KFUPM regulations.

**Name:** Bahaa Mamdouh Najjar
**Student ID:** `202372990`
**Date:** 2026-10-25
