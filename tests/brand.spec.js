// Brand identity elements (docs/design-docs.md §19) and the behaviors added after
// the code review: narrow header, debounced announcements, rapid theme toggles.
import { test, expect } from "@playwright/test";
import { LOCALES, chip, searchBox, openPage, trackErrors } from "./helpers.js";

/** Computed style of a pseudo-element, since Playwright can't locate ::before/::after. */
const pseudoStyle = (locator, pseudo, property) =>
  locator.evaluate(
    (element, [pseudo, property]) =>
      getComputedStyle(element, pseudo).getPropertyValue(property),
    [pseudo, property],
  );

const TRANSPARENT = "rgba(0, 0, 0, 0)";

for (const locale of LOCALES) {
  test.describe(`brand elements (${locale.file})`, () => {
    test("chips carry a diamond: hollow at rest, filled when selected", async ({ page }) => {
      await openPage(page, locale.file);
      const all = page.locator('.chip[data-filter="all"]');
      const web = page.locator('.chip[data-filter="web"]');
      // The marker is a rotated square, so selection isn't shown by fill color alone.
      expect(await pseudoStyle(web, "::before", "transform")).not.toBe("none");
      expect(await pseudoStyle(all, "::before", "background-color")).not.toBe(TRANSPARENT);
      expect(await pseudoStyle(web, "::before", "background-color")).toBe(TRANSPARENT);

      // Selecting must not change the chip's width (the marker is always there).
      const widthBefore = (await web.boundingBox()).width;
      await chip(page, locale, "web").click();
      await expect(web).toHaveAttribute("aria-pressed", "true");
      expect(await pseudoStyle(web, "::before", "background-color")).not.toBe(TRANSPARENT);
      expect(await pseudoStyle(all, "::before", "background-color")).toBe(TRANSPARENT);
      expect((await web.boundingBox()).width).toBeCloseTo(widthBefore, 0);
    });

    test("experience timeline fills the diamond only for current roles", async ({ page }) => {
      await openPage(page, locale.file);
      const present = locale.lang === "ar" ? "حتى الآن" : "Present";
      const rows = page.locator(".experience-row");
      const count = await rows.count();
      expect(count).toBeGreaterThan(1);
      for (let i = 0; i < count; i += 1) {
        const row = rows.nth(i);
        const period = await row.locator(".metadata").first().textContent();
        const current = period.includes(present);
        // The text says "Present" too, so the marker is never the only signal.
        await expect(row).toHaveClass(current ? /is-current/ : /^(?!.*is-current)/);
        const fill = await pseudoStyle(row, "::before", "background-color");
        const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        if (current) expect(fill).not.toBe(canvas);
        else expect(fill).toBe(canvas);
      }
      // The rail joins markers and stops at the last one.
      expect(await pseudoStyle(rows.last(), "::after", "content")).toBe("none");
      expect(await pseudoStyle(rows.first(), "::after", "content")).not.toBe("none");
    });

    test("the Arabic page uses Western digits only (brand voice rule)", async ({ page }) => {
      test.skip(locale.lang !== "ar", "Arabic page only");
      await openPage(page, locale.file);
      const text = await page.locator("body").innerText();
      expect(text).not.toMatch(/[٠-٩۰-۹]/);
    });

    test("touch icon and link-preview tags point at real files", async ({ page, request }) => {
      await openPage(page, locale.file);
      const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
      expect((await request.get(`/${touch}`)).status()).toBe(200);

      const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
      expect(ogImage).toBe(`assets/images/brand/og-${locale.lang}.png`);
      const png = await (await request.get(`/${ogImage}`)).body();
      // PNG IHDR stores width and height as big-endian integers at bytes 16–23.
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
      await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
      await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute("content", "630");
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
        "content",
        locale.lang === "ar" ? "ar_SA" : "en_US",
      );
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    });
  });

  test.describe(`hero Echo pattern (${locale.file})`, () => {
    test.skip(({ isMobile }) => isMobile, "Desktop widths only");

    test("hidden below 1280px, where it would reach the text", async ({ page }) => {
      await page.setViewportSize({ width: 1279, height: 900 });
      await openPage(page, locale.file);
      expect(await pseudoStyle(page.locator(".hero"), "::after", "display")).toBe("none");
    });

    for (const width of [1280, 1440, 1920]) {
      test(`at ${width}px it shows on the end side and never overlaps hero text`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await openPage(page, locale.file);
        const hero = page.locator(".hero");
        expect(await pseudoStyle(hero, "::after", "display")).toBe("block");

        const box = await hero.evaluate((element) => {
          const style = getComputedStyle(element, "::after");
          const heroRect = element.getBoundingClientRect();
          const width = parseFloat(style.width);
          const height = parseFloat(style.height);
          const offset = parseFloat(
            document.documentElement.dir === "rtl" ? style.left : style.right,
          );
          const left =
            document.documentElement.dir === "rtl"
              ? heroRect.left + offset
              : heroRect.right - offset - width;
          return { left, right: left + width, top: heroRect.bottom - height, bottom: heroRect.bottom };
        });
        // End side: right half in LTR, left half in RTL.
        const middle = width / 2;
        if (locale.dir === "rtl") expect(box.right).toBeLessThan(middle);
        else expect(box.left).toBeGreaterThan(middle);

        for (const selector of ["h1", ".hero-role", ".hero-description", ".action-group .button"]) {
          for (const rect of await page.locator(`.hero ${selector}`).evaluateAll((elements) =>
            elements.map((element) => {
              // Measure the text itself, not the full-width block.
              const range = document.createRange();
              range.selectNodeContents(element);
              const r = range.getBoundingClientRect();
              return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
            }),
          )) {
            const overlaps =
              rect.left < box.right && rect.right > box.left &&
              rect.top < box.bottom && rect.bottom > box.top;
            expect(overlaps, `pattern overlaps ${selector}`).toBe(false);
          }
        }
      });
    }

    test("the pattern file follows the theme", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openPage(page, locale.file);
      const hero = page.locator(".hero");
      const theme = await page.evaluate(() => document.documentElement.dataset.theme);
      expect(await pseudoStyle(hero, "::after", "background-image")).toContain(`echo-${theme}.svg`);
      await page.locator(".theme-toggle").click();
      const other = theme === "dark" ? "light" : "dark";
      await expect.poll(() => pseudoStyle(hero, "::after", "background-image")).toContain(`echo-${other}.svg`);
    });
  });

  test.describe(`narrow header (${locale.file})`, () => {
    for (const width of [320, 360]) {
      test(`at ${width}px shows the logo only and keeps one 44px row`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await openPage(page, locale.file);
        const identity = page.locator(".identity");
        await expect(identity.locator("span").last()).toBeHidden();
        // The link's accessible name still carries the full name.
        await expect(identity).toHaveAccessibleName(locale.lang === "ar" ? /بهاء نجار/ : /Bahaa Najjar/);
        expect((await identity.boundingBox()).height).toBeLessThanOrEqual(44);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      });
    }

    test("from 390px the name is visible again", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await openPage(page, locale.file);
      await expect(page.locator(".identity span").last()).toBeVisible();
      expect((await page.locator(".identity").boundingBox()).height).toBeLessThanOrEqual(44);
    });
  });

  test.describe(`review fixes (${locale.file})`, () => {
    test("typing announces the result once, after the visitor pauses", async ({ page }) => {
      await openPage(page, locale.file);
      // Count every change to the live region while typing a 7-letter word.
      await page.evaluate(() => {
        window.__statusChanges = 0;
        new MutationObserver(() => (window.__statusChanges += 1)).observe(
          document.querySelector("#filter-status"),
          { childList: true, characterData: true, subtree: true },
        );
      });
      await searchBox(page, locale).pressSequentially("flutter", { delay: 40 });
      await expect(page.locator("#filter-status")).toHaveText(locale.countText(1));
      expect(await page.evaluate(() => window.__statusChanges)).toBe(1);
    });

    test("the empty state isolates a Latin query so C++ keeps its order", async ({ page }) => {
      await openPage(page, locale.file);
      await searchBox(page, locale).fill("C++");
      await expect(page.locator("#filter-status")).toHaveText(locale.noMatch("C++"));
    });

    test("two quick theme clicks return to the starting theme", async ({ page }) => {
      const errors = trackErrors(page);
      await openPage(page, locale.file);
      const start = await page.evaluate(() => document.documentElement.dataset.theme);
      const toggle = page.locator(".theme-toggle");
      await toggle.click();
      await toggle.click();
      await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe(start);
      await expect(toggle).toHaveAttribute("aria-pressed", String(start === "dark"));
      expect(errors).toEqual([]);
    });
  });
}
