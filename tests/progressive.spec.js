// Progressive enhancement: the page must be complete and honest without JavaScript.
import { test, expect } from "@playwright/test";
import { LOCALES, SLUGS, expectProjects } from "./helpers.js";

test.use({ javaScriptEnabled: false });

for (const locale of LOCALES) {
  test.describe(`without JavaScript (${locale.file})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/${locale.file}`);
    });

    test("all projects are listed and the filter tools stay hidden", async ({ page }) => {
      await expectProjects(page, SLUGS);
      await expect(page.locator("article.project")).toHaveCount(SLUGS.length);
      await expect(page.locator("#project-tools")).toBeHidden();
      await expect(page.locator("#project-empty")).toBeHidden();
    });

    test("the theme toggle is hidden", async ({ page }) => {
      await expect(page.locator(".theme-toggle")).toBeHidden();
      // The language switch is a plain link and still works.
      await expect(page.locator(".language-switch")).toBeVisible();
      await expect(page.locator(".language-switch")).toHaveAttribute("href", locale.otherFile);
    });

    test("the form cannot be submitted and explains why", async ({ page }) => {
      await expect(page.getByRole("button", { name: locale.submitLabel })).toBeDisabled();
      // Playwright's javaScriptEnabled:false still parses <noscript> as raw text,
      // so check the fallback note's markup rather than its rendering.
      await expect(page.locator("#contact-form noscript")).toHaveCount(1);
      expect(await page.locator("#contact-form noscript").textContent()).toContain(
        locale.noscriptNote,
      );
    });

    test("project notes still open natively", async ({ page }) => {
      const details = page.locator("#refit-details");
      await details.locator("summary").click();
      await expect(details).toHaveAttribute("open", "");
      await expect(details.getByRole("link")).toBeVisible();
    });

    test("nav links are visible at mobile width with no menu button", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(page.locator(".menu-toggle")).toBeHidden();
      for (const name of locale.navLinks) {
        await expect(
          page.locator("#navigation").getByRole("link", { name, exact: true }),
        ).toBeVisible();
      }
      // And they still work as plain anchors.
      await page
        .locator("#navigation")
        .getByRole("link", { name: locale.navLinks[1], exact: true })
        .click();
      await expect(page).toHaveURL(/#about$/);
    });

    test("no horizontal overflow at mobile width", async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}
