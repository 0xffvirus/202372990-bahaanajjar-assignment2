// Theme toggle: OS preference, localStorage persistence, first paint, and failure handling.
import { test, expect } from "@playwright/test";
import { COLORS, LOCALES, openPage, trackErrors, waitForEnhancement } from "./helpers.js";

const html = (page) => page.locator("html");
const toggle = (page) => page.locator(".theme-toggle");

async function expectTheme(page, theme) {
  await expect(html(page)).toHaveAttribute("data-theme", theme);
  await expect(toggle(page)).toHaveAttribute("aria-pressed", String(theme === "dark"));
  await expect(page.locator("body")).toHaveCSS("background-color", COLORS[theme].body);
}

// Checked after a toggle or OS change. The value written during page load is
// covered separately because WebKit can get it wrong (see the test.fail below).
async function expectThemeColor(page, theme) {
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    COLORS[theme].canvas,
  );
}

const savedTheme = (page) => page.evaluate(() => localStorage.getItem("theme"));

/** Seeds localStorage before any page script runs (on every navigation in this page). */
async function seedTheme(page, value) {
  await page.addInitScript((theme) => {
    localStorage.setItem("theme", theme);
  }, value);
}

for (const locale of LOCALES) {
  test.describe(`theme (${locale.file})`, () => {
    for (const scheme of ["light", "dark"]) {
      test(`first visit follows the OS ${scheme} preference`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await openPage(page, locale.file);
        await expectTheme(page, scheme);
        expect(await savedTheme(page)).toBeNull();
      });
    }

    test("the toggle switches theme, aria-pressed, colors and saves the choice", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await openPage(page, locale.file);
      await expect(page.getByRole("button", { name: locale.themeLabel })).toBeVisible();

      await toggle(page).click();
      await expectTheme(page, "dark");
      await expectThemeColor(page, "dark");
      expect(await savedTheme(page)).toBe("dark");

      await toggle(page).click();
      await expectTheme(page, "light");
      await expectThemeColor(page, "light");
      expect(await savedTheme(page)).toBe("light");
    });

    test("the choice persists across reloads", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await openPage(page, locale.file);
      await toggle(page).click();
      await expectTheme(page, "dark");

      await page.reload();
      await waitForEnhancement(page);
      await expectTheme(page, "dark");
    });

    test("the choice persists when switching language", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await openPage(page, locale.file);
      await toggle(page).click();
      await expectTheme(page, "dark");

      await page.locator(".language-switch").click();
      await expect(page).toHaveURL(new RegExp(`/${locale.otherFile}$`));
      await waitForEnhancement(page);
      await expectTheme(page, "dark");

      // Switch back on the other page and return: the new choice carries over too.
      await toggle(page).click();
      await expectTheme(page, "light");
      await page.locator(".language-switch").click();
      await expect(page).toHaveURL(new RegExp(`/${locale.file}$`));
      await waitForEnhancement(page);
      await expectTheme(page, "light");
    });
  });
}

test.describe("theme preference handling", () => {
  for (const [saved, os] of [
    ["light", "dark"],
    ["dark", "light"],
  ]) {
    test(`a saved ${saved} choice overrides an OS ${os} preference`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: os });
      await seedTheme(page, saved);
      await openPage(page, "en.html");
      await expectTheme(page, saved);
    });
  }

  test("without a saved choice the page follows live OS changes", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await openPage(page, "en.html");
    await expectTheme(page, "light");

    await page.emulateMedia({ colorScheme: "dark" });
    await expectTheme(page, "dark");
    await expectThemeColor(page, "dark");

    await page.emulateMedia({ colorScheme: "light" });
    await expectTheme(page, "light");
    await expectThemeColor(page, "light");
  });

  for (const scheme of ["light", "dark"]) {
    test(`theme-color meta matches the ${scheme} canvas on load, even with a slow stylesheet`, async ({ page, browserName }) => {
      // SITE BUG (js/script.js:456-462, applyTheme): theme-color is read from the
      // --color-canvas custom property. WebKit can run the deferred script before
      // css/styles.css has applied, so the property is "" and the meta tag is set
      // to content="" until the user toggles. Happens ~1 in 15 plain loads in
      // WebKit; delaying the stylesheet makes it deterministic.
      test.fail(
        browserName === "webkit",
        "WebKit runs script.js before the stylesheet applies; theme-color becomes empty",
      );
      await page.emulateMedia({ colorScheme: scheme });
      await page.route("**/css/styles.css", async (route) => {
        const response = await route.fetch();
        await new Promise((resolve) => setTimeout(resolve, 800));
        await route.fulfill({ response });
      });
      await openPage(page, "en.html");
      await expectTheme(page, scheme);
      await expectThemeColor(page, scheme);
    });
  }

  test("after a choice is saved, OS changes are ignored", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await openPage(page, "en.html");
    await toggle(page).click();
    await expectTheme(page, "dark");

    await page.emulateMedia({ colorScheme: "light" });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.emulateMedia({ colorScheme: "light" });
    await expectTheme(page, "dark");
  });

  for (const os of ["light", "dark"]) {
    test(`an invalid stored value falls back to the OS ${os} preference`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: os });
      await seedTheme(page, "blue");
      await openPage(page, "en.html");
      await expectTheme(page, os);
    });
  }

  for (const { saved, os, expected } of [
    { saved: "dark", os: "light", expected: "dark" },
    { saved: null, os: "dark", expected: "dark" },
    { saved: "light", os: "dark", expected: "light" },
  ]) {
    test(`first paint is ${expected} (saved: ${saved}, OS: ${os}) before script.js runs`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: os });
      if (saved) await seedTheme(page, saved);

      // Hold the deferred script so only the inline <head> script can have run.
      let release;
      const gate = new Promise((resolve) => {
        release = resolve;
      });
      let scriptRequested = false;
      await page.route("**/js/script.js", async (route) => {
        scriptRequested = true;
        await gate;
        await route.continue();
      });

      await page.goto("/en.html", { waitUntil: "commit" });
      await expect(html(page)).toHaveAttribute("data-theme", expected);
      // Stylesheet applied with the right palette while script.js is still pending.
      await expect(page.locator("body")).toHaveCSS("background-color", COLORS[expected].body);
      await expect(toggle(page)).toBeHidden();
      expect(scriptRequested).toBe(true);

      release();
      await waitForEnhancement(page);
      await expectTheme(page, expected);
    });
  }

  test("the page still works when localStorage throws", async ({ page }) => {
    const errors = trackErrors(page);
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException("Storage is blocked", "SecurityError");
      };
      Storage.prototype.getItem = blocked;
      Storage.prototype.setItem = blocked;
    });

    await openPage(page, "en.html");
    await expectTheme(page, "light");

    await toggle(page).click();
    await expectTheme(page, "dark");
    await toggle(page).click();
    await expectTheme(page, "light");

    // The rest of the page enhancement still ran.
    await expect(page.locator("#project-tools")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("the page still works when the localStorage getter itself throws", async ({ page }) => {
    const errors = trackErrors(page);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw new DOMException("Access denied", "SecurityError");
        },
      });
    });

    await openPage(page, "en.html");
    await expectTheme(page, "dark");
    await toggle(page).click();
    await expectTheme(page, "light");
    expect(errors).toEqual([]);
  });
});
