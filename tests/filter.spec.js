// Project filter chips + live search: dynamic content and user feedback.
import { test, expect } from "@playwright/test";
import {
  CATEGORY_PROJECTS,
  LOCALES,
  SLUGS,
  TOTAL,
  chip,
  expectPressedChip,
  expectProjects,
  openPage,
  projectCard,
  searchBox,
  tabKey,
} from "./helpers.js";

// Queries that should work on both pages (Latin tags and titles are shared).
const SHARED_QUERIES = [
  { name: "a tag", query: "godot", shown: ["last-trial"] },
  { name: "a title", query: "Unis Market", shown: ["unis-market"] },
  { name: "case-insensitively", query: "FLUTTER", shown: ["refit"] },
  { name: "mixed case", query: "gOdOt", shown: ["last-trial"] },
  { name: "every word (AND)", query: "next.js supabase", shown: ["sanad"] },
  { name: "words in any order", query: "supabase next.js", shown: ["sanad"] },
  { name: "extra whitespace", query: "  flutter    ios  ", shown: ["refit"] },
  { name: "a shared tag", query: "supabase", shown: ["sanad", "unis-market"] },
  { name: "accented Latin (résumé)", query: "résumé", shown: ["fix-my-bad-resume"] },
  { name: "the category key", query: "games", shown: ["last-trial"] },
];

const LOCALE_QUERIES = {
  "en.html": [
    { name: "a caption", query: "marketplace", shown: ["unis-market"] },
    { name: "project notes only", query: "Ramadan", shown: ["refit"] },
    { name: "a title (Sanad)", query: "sanad", shown: ["sanad"] },
    // Card text says "résumés"; the plain query must fold the accents away.
    { name: "unaccented query for accented text", query: "resumes", shown: ["fix-my-bad-resume"] },
    { name: "a category name", query: "Mobile", shown: ["refit"] },
  ],
  "index.html": [
    { name: "an Arabic title", query: "سند", shown: ["sanad"] },
    { name: "project notes only", query: "رمضان", shown: ["refit"] },
    // Text has "لإدارة": hamza-below alef and ta marbuta must both fold.
    { name: "folded hamza and ta marbuta (اداره)", query: "اداره", shown: ["sanad"] },
    { name: "a query with hamza (إدارة)", query: "إدارة", shown: ["sanad"] },
    { name: "a query with diacritics (إِدَارَة)", query: "إِدَارَة", shown: ["sanad"] },
    { name: "a query with tatweel (ســند)", query: "ســند", shown: ["sanad"] },
    // Text has "أداة"; the query drops the hamza.
    { name: "hamza-less alef (اداة)", query: "اداة", shown: ["fix-my-bad-resume"] },
    { name: "the Arabic category name (الألعاب)", query: "الألعاب", shown: ["last-trial"] },
    { name: "the category name without hamza (الالعاب)", query: "الالعاب", shown: ["last-trial"] },
    { name: "the mobile category name", query: "الجوال", shown: ["refit"] },
  ],
};

for (const locale of LOCALES) {
  test.describe(`project filter (${locale.file})`, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, locale.file);
    });

    test("reveals the tools with All pressed and every project counted", async ({ page }) => {
      await expect(page.locator("#project-tools")).toBeVisible();
      await expectPressedChip(page, "all");
      await expectProjects(page, SLUGS);
      await expect(page.locator("#filter-status")).toHaveText(locale.countText(TOTAL));
      await expect(page.locator("#filter-status")).toHaveAttribute("role", "status");
      await expect(page.locator("#project-empty")).toBeHidden();
    });

    for (const [key, shown] of Object.entries(CATEGORY_PROJECTS)) {
      test(`the ${key} chip shows ${shown.length} project(s) and the matching count`, async ({ page }) => {
        // Start from another chip so the "all" case is a real transition too.
        await chip(page, locale, key === "games" ? "web" : "games").click();
        await chip(page, locale, key).click();
        await expectPressedChip(page, key);
        await expectProjects(page, shown);
        await expect(page.locator("#filter-status")).toHaveText(
          locale.countText(shown.length),
        );
      });
    }

    test("keeps exactly one chip pressed while switching", async ({ page }) => {
      for (const key of ["web", "games", "ai", "mobile", "all", "web"]) {
        await chip(page, locale, key).click();
        await expectPressedChip(page, key);
        await expect(page.locator('.chip[aria-pressed="true"]')).toHaveCount(1);
      }
    });

    for (const { name, query, shown } of [
      ...SHARED_QUERIES,
      ...LOCALE_QUERIES[locale.file],
    ]) {
      test(`search matches ${name}: "${query}"`, async ({ page }) => {
        await searchBox(page, locale).fill(query);
        await expectProjects(page, shown);
        await expect(page.locator("#filter-status")).toHaveText(
          locale.countText(shown.length),
        );
        await expect(page.locator("#project-empty")).toBeHidden();
      });
    }

    test("search and chip combine (both must match)", async ({ page }) => {
      await searchBox(page, locale).fill("supabase");
      await chip(page, locale, "web").click();
      await expectProjects(page, ["sanad", "unis-market"]);
      await expect(page.locator("#filter-status")).toHaveText(locale.countText(2));

      await chip(page, locale, "mobile").click();
      await expectProjects(page, []);
      await expect(page.locator("#project-empty")).toBeVisible();
    });

    test("clearing the search restores the chip's results", async ({ page }) => {
      await chip(page, locale, "web").click();
      await searchBox(page, locale).fill("zzz");
      await expectProjects(page, []);
      await searchBox(page, locale).fill("");
      await expectProjects(page, CATEGORY_PROJECTS.web);
      await expect(page.locator("#filter-status")).toHaveText(locale.countText(3));
    });

    test("empty state quotes the query when no category is active", async ({ page }) => {
      await searchBox(page, locale).fill("  zzzz  ");
      await expectProjects(page, []);
      await expect(page.locator("#project-empty")).toBeVisible();
      // The query is trimmed before it is quoted back.
      await expect(page.locator("#filter-status")).toHaveText(locale.noMatch("zzzz"));
      await expect(page.getByRole("button", { name: locale.resetLabel })).toBeVisible();
    });

    test("empty state names the active category", async ({ page }) => {
      await chip(page, locale, "games").click();
      await searchBox(page, locale).fill("flutter");
      await expectProjects(page, []);
      await expect(page.locator("#filter-status")).toHaveText(
        locale.noMatch("flutter", locale.chips.games),
      );
    });

    test("Reset clears search, re-selects All, shows all and focuses the search", async ({ page }) => {
      await chip(page, locale, "ai").click();
      await searchBox(page, locale).fill("steam");
      await expect(page.locator("#project-empty")).toBeVisible();

      await page.getByRole("button", { name: locale.resetLabel }).click();

      await expect(searchBox(page, locale)).toHaveValue("");
      await expectPressedChip(page, "all");
      await expect(page.locator("#project-empty")).toBeHidden();
      await expectProjects(page, SLUGS);
      await expect(page.locator("#filter-status")).toHaveText(locale.countText(TOTAL));
      await expect(searchBox(page, locale)).toBeFocused();
    });

    test("a hash link to a filtered-out project resets filters and opens its notes", async ({ page }) => {
      await chip(page, locale, "games").click();
      await searchBox(page, locale).fill("godot");
      await expect(projectCard(page, "refit")).toBeHidden();

      await page.evaluate(() => {
        location.hash = "refit-details";
      });

      await expect(searchBox(page, locale)).toHaveValue("");
      await expectPressedChip(page, "all");
      await expectProjects(page, SLUGS);
      await expect(page.locator("#refit-details")).toHaveAttribute("open", "");
      await expect(page.locator("#refit-details > div")).toBeVisible();
    });

    test("a hash link to a filtered-out project scrolls its notes into view", async ({ page, browserName }) => {
      // SITE BUG (js/script.js:302-309, openProjectDetails): the browser tries to
      // scroll to the fragment while the card is still display:none, then the
      // hashchange handler un-hides it but never scrolls. Chromium re-applies the
      // fragment scroll after layout; Firefox and WebKit leave the opened notes
      // far below the viewport.
      test.fail(
        browserName !== "chromium",
        "Firefox/WebKit do not scroll to a project un-hidden by the hashchange reset",
      );
      await chip(page, locale, "games").click();
      await searchBox(page, locale).scrollIntoViewIfNeeded();
      await page.evaluate(() => {
        location.hash = "refit-details";
      });
      await expect(page.locator("#refit-details")).toHaveAttribute("open", "");
      await expect(page.locator("#refit-details summary")).toBeInViewport({ timeout: 3000 });
    });

    test("clicking an in-page link to a filtered-out project opens it", async ({ page }) => {
      await chip(page, locale, "web").click();
      await expect(projectCard(page, "refit")).toBeHidden();
      // Simulate a link elsewhere on the page (e.g. shared notes) pointing at Refit.
      await page.evaluate(() => {
        const link = Object.assign(document.createElement("a"), {
          href: "#refit-details",
          id: "test-refit-link",
          textContent: "Refit notes",
        });
        document.querySelector("#project-tools").prepend(link);
      });
      await page.locator("#test-refit-link").click();

      await expect(page).toHaveURL(/#refit-details$/);
      await expectPressedChip(page, "all");
      await expectProjects(page, SLUGS);
      await expect(page.locator("#refit-details")).toHaveAttribute("open", "");
    });

    test("loading the page with a project hash opens that project's notes", async ({ page }) => {
      await openPage(page, locale.file, "#refit-details");
      await expect(page.locator("#refit-details")).toHaveAttribute("open", "");
      await expect(page.locator("#refit-details > div")).toBeVisible();
    });

    test("chips are reachable with Tab and toggle with Enter and Space", async ({ page, browserName }) => {
      const tab = tabKey(browserName);
      await chip(page, locale, "all").focus();
      await page.keyboard.press(tab);
      await expect(chip(page, locale, "web")).toBeFocused();
      await page.keyboard.press("Enter");
      await expectPressedChip(page, "web");
      await expectProjects(page, CATEGORY_PROJECTS.web);

      await page.keyboard.press(tab);
      await expect(chip(page, locale, "mobile")).toBeFocused();
      await page.keyboard.press("Space");
      await expectPressedChip(page, "mobile");
      await expectProjects(page, CATEGORY_PROJECTS.mobile);

      // The search field follows the chips in tab order.
      await page.keyboard.press(tab);
      await page.keyboard.press(tab);
      await page.keyboard.press(tab);
      await expect(searchBox(page, locale)).toBeFocused();
    });
  });
}
