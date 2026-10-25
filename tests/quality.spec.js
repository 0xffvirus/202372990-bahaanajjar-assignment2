// Responsive layout, runtime health, and markup / accessibility hygiene.
import { test, expect } from "@playwright/test";
import { LOCALES, isMobileLayout, openPage, trackErrors } from "./helpers.js";

const WIDTHS = [360, 390, 768, 1024, 1440];

for (const locale of LOCALES) {
  test.describe(`responsive layout (${locale.file})`, () => {
    for (const width of WIDTHS) {
      test(`no horizontal overflow at ${width}px in light and dark`, async ({ page }, testInfo) => {
        // Layout is engine-independent enough; one engine keeps the matrix fast.
        test.skip(testInfo.project.name !== "chromium", "layout matrix runs in chromium only");
        await page.setViewportSize({ width, height: 900 });
        await openPage(page, locale.file);
        // Open every project's notes so their content is measured too.
        await page.evaluate(() => {
          document.querySelectorAll("details").forEach((details) => {
            details.open = true;
          });
        });

        for (const theme of ["light", "dark"]) {
          if ((await page.locator("html").getAttribute("data-theme")) !== theme) {
            await page.locator(".theme-toggle").click();
          }
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

          const result = await page.evaluate(() => {
            const root = document.documentElement;
            const limit = root.clientWidth;
            const offenders = [...document.querySelectorAll("body *")]
              .filter((element) => {
                const box = element.getBoundingClientRect();
                return box.width > 0 && (box.right > limit + 1 || box.left < -1);
              })
              .filter((element) => !element.closest(".skip-link"))
              .slice(0, 5)
              .map((element) => element.outerHTML.slice(0, 80));
            return { overflow: root.scrollWidth - limit, offenders };
          });
          expect(result.overflow, `${theme}: ${result.offenders.join("\n")}`).toBeLessThanOrEqual(0);
        }
      });
    }
  });

  test.describe(`page health (${locale.file})`, () => {
    test("loads with no console errors, page errors or failed requests", async ({ page }) => {
      const errors = trackErrors(page);
      const failed = [];
      page.on("requestfailed", (request) => failed.push(`${request.url()} ${request.failure()?.errorText}`));
      page.on("response", (response) => {
        if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
      });

      await openPage(page, locale.file);
      // Scroll through the page so lazy images and late resources load as well.
      for (const image of await page.locator("img").all()) {
        await image.scrollIntoViewIfNeeded();
      }
      await page.waitForLoadState("load");

      expect(errors).toEqual([]);
      expect(failed).toEqual([]);
    });

    test("every image loads once scrolled into view", async ({ page }) => {
      await openPage(page, locale.file);
      const images = await page.locator("img").all();
      expect(images).toHaveLength(8);
      for (const image of images) {
        await image.scrollIntoViewIfNeeded();
        const src = await image.getAttribute("src");
        await expect
          .poll(() => image.evaluate((img) => img.complete && img.naturalWidth), {
            message: `${src} should load`,
          })
          .toBeGreaterThan(0);
      }
    });

    test("content images have alt text; decorative ones are hidden", async ({ page }) => {
      await openPage(page, locale.file);
      for (const image of await page.locator("img").all()) {
        const alt = await image.getAttribute("alt");
        expect(alt, await image.getAttribute("src")).not.toBeNull();
        if (alt === "") {
          // Empty alt is only acceptable inside an aria-hidden decoration.
          expect(await image.evaluate((img) => Boolean(img.closest('[aria-hidden="true"]')))).toBe(true);
        }
      }
    });

    test("links are real: no href=\"#\" and every in-page target exists", async ({ page }) => {
      await openPage(page, locale.file);
      await expect(page.locator('a[href="#"]')).toHaveCount(0);
      await expect(page.locator("a:not([href])")).toHaveCount(0);
      const missing = await page.evaluate(() =>
        [...document.querySelectorAll('a[href^="#"]')]
          .map((link) => link.getAttribute("href").slice(1))
          .filter((id) => !document.getElementById(id)),
      );
      expect(missing).toEqual([]);
    });

    test("external links open safely with rel=noopener", async ({ page }) => {
      await openPage(page, locale.file);
      const links = await page.locator('a[href^="http"], a[target="_blank"]').all();
      expect(links.length).toBeGreaterThan(0);
      for (const link of links) {
        const href = await link.getAttribute("href");
        await expect(link, href).toHaveAttribute("rel", /\bnoopener\b/);
        await expect(link, href).toHaveAttribute("target", "_blank");
      }
    });

    test("there is exactly one h1", async ({ page }) => {
      await openPage(page, locale.file);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test("element ids are unique and every id reference resolves", async ({ page }) => {
      await openPage(page, locale.file);
      const report = await page.evaluate(() => {
        const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
        const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
        const broken = [];
        for (const attribute of ["for", "aria-controls", "aria-labelledby", "aria-describedby"]) {
          document.querySelectorAll(`[${attribute}]`).forEach((element) => {
            element
              .getAttribute(attribute)
              .split(/\s+/)
              .filter((id) => !document.getElementById(id))
              .forEach((id) => broken.push(`${attribute}="${id}"`));
          });
        }
        return { duplicates, broken };
      });
      expect(report.duplicates).toEqual([]);
      expect(report.broken).toEqual([]);
    });

    test("every visible interactive control has an accessible name", async ({ page }) => {
      await openPage(page, locale.file);
      const controls = page
        .locator('a[href], button, input, textarea, select, summary, [tabindex]:not([tabindex="-1"])')
        .filter({ visible: true });
      const count = await controls.count();
      expect(count).toBeGreaterThan(20);
      for (let index = 0; index < count; index += 1) {
        const control = controls.nth(index);
        const html = await control.evaluate((element) => element.outerHTML.slice(0, 80));
        await expect(control, html).toHaveAccessibleName(/\S/);
      }
    });

    test("chips and header controls are at least 44×44px", async ({ page }) => {
      await openPage(page, locale.file);
      const selectors = [".chip", ".header-control"];
      if (isMobileLayout(page)) selectors.push(".menu-toggle");
      else await expect(page.locator(".menu-toggle")).toBeHidden();

      for (const selector of selectors) {
        const targets = await page.locator(selector).all();
        expect(targets.length, selector).toBeGreaterThan(0);
        for (const target of targets) {
          await expect(target).toBeVisible();
          const box = await target.boundingBox();
          const label = `${selector} "${(await target.textContent()).trim()}"`;
          expect(box.width, `${label} width`).toBeGreaterThanOrEqual(44);
          expect(box.height, `${label} height`).toBeGreaterThanOrEqual(44);
        }
      }
    });

    test("the alternate-language link points at the other page", async ({ page }) => {
      await openPage(page, locale.file);
      await expect(page.locator('link[rel="alternate"]')).toHaveAttribute("href", locale.otherFile);
      await expect(page.locator(".language-switch")).toHaveAttribute("hreflang", /^(ar|en)$/);
    });
  });
}
