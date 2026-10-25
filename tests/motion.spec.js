// Reduced motion: every feature works and nothing animates.
import { test, expect } from "@playwright/test";
import {
  CATEGORY_PROJECTS,
  COLORS,
  LOCALES,
  chip,
  expectProjects,
  isMobileLayout,
  openPage,
  searchBox,
} from "./helpers.js";

const runningAnimations = (page) =>
  page.evaluate(() => document.getAnimations().length);

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const locale of LOCALES) {
    test.describe(locale.file, () => {
      test.beforeEach(async ({ page }) => {
        await openPage(page, locale.file);
      });

      test("the page does not opt into entrance motion", async ({ page }) => {
        await expect(page.locator("html")).not.toHaveClass(/motion-ready/);
        expect(await runningAnimations(page)).toBe(0);
      });

      test("filtering and search work without animating cards", async ({ page }) => {
        await chip(page, locale, "games").click();
        await expectProjects(page, CATEGORY_PROJECTS.games);
        await chip(page, locale, "all").click();
        await expectProjects(page, CATEGORY_PROJECTS.all);
        expect(await runningAnimations(page)).toBe(0);

        await searchBox(page, locale).fill("flutter");
        await expectProjects(page, ["refit"]);
        await searchBox(page, locale).fill("");
        await expect(page.locator("#filter-status")).toHaveText(locale.countText(5));
        expect(await runningAnimations(page)).toBe(0);
      });

      test("the theme toggle switches instantly", async ({ page }) => {
        const before = await page.locator("html").getAttribute("data-theme");
        const next = before === "dark" ? "light" : "dark";
        await page.locator(".theme-toggle").click();
        // No view transition: the attribute is already updated when click() resolves.
        expect(await page.locator("html").getAttribute("data-theme")).toBe(next);
        await expect(page.locator("body")).toHaveCSS("background-color", COLORS[next].body);
        expect(await runningAnimations(page)).toBe(0);
      });

      test("project notes open and close immediately", async ({ page }) => {
        const details = page.locator("#sanad-details");
        await details.locator("summary").click();
        expect(await details.evaluate((el) => el.open)).toBe(true);
        expect(await runningAnimations(page)).toBe(0);
        await expect(details.getByRole("link")).toBeVisible();

        await details.locator("summary").click();
        expect(await details.evaluate((el) => el.open)).toBe(false);
        expect(await runningAnimations(page)).toBe(0);
      });

      test("the form status appears without animating", async ({ page }) => {
        await page.getByRole("button", { name: locale.submitLabel }).click();
        await expect(page.locator("#form-status")).toHaveText(locale.form.invalid);
        expect(await runningAnimations(page)).toBe(0);
      });

      test("the mobile menu opens and closes without animating", async ({ page }) => {
        test.skip(!isMobileLayout(page), "mobile layout only");
        const button = page.getByRole("button", { name: locale.menuLabel });
        await button.click();
        expect(await page.locator("#navigation").evaluate((el) => el.hidden)).toBe(false);
        expect(await runningAnimations(page)).toBe(0);
        await button.click();
        expect(await page.locator("#navigation").evaluate((el) => el.hidden)).toBe(true);
      });
    });
  }
});

test.describe("with motion allowed", () => {
  test.use({ reducedMotion: "no-preference" });

  // The filter's fade-in starts at translateY(12px); the scroll reveal uses 24px.
  const filterFades = (page, state) =>
    page.evaluate(
      (playState) =>
        document.getAnimations().filter((animation) => {
          const target = animation.effect?.target;
          const [first] = animation.effect?.getKeyframes?.() ?? [];
          return (
            target?.matches?.("article.project") &&
            first?.transform === "translateY(12px)" &&
            (!playState || animation.playState === playState)
          );
        }).length,
      state,
    );

  test("the page opts into entrance motion and revealed cards fade in", async ({ page }) => {
    const locale = LOCALES[0];
    await openPage(page, locale.file);
    await expect(page.locator("html")).toHaveClass(/motion-ready/);

    await chip(page, locale, "games").click();
    await chip(page, locale, "all").click();
    // The four cards that were hidden each get a fade-in...
    expect(await filterFades(page)).toBe(4);
    // ...which finishes with every card fully visible.
    await expect.poll(() => filterFades(page, "running")).toBe(0);
    await expectProjects(page, CATEGORY_PROJECTS.all);
  });
});
