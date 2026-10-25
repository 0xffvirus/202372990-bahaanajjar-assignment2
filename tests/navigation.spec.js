// Header navigation, mobile menu, project disclosures, language switch, skip link, footer.
import { test, expect } from "@playwright/test";
import { LOCALES, isMobileLayout, openPage, tabKey } from "./helpers.js";

for (const locale of LOCALES) {
  test.describe(`navigation (${locale.file})`, () => {
    const menuButton = (page) => page.getByRole("button", { name: locale.menuLabel });
    const nav = (page) => page.locator("#navigation");
    const navLink = (page, index) =>
      nav(page).getByRole("link", { name: locale.navLinks[index], exact: true });

    test.beforeEach(async ({ page }) => {
      await openPage(page, locale.file);
    });

    test("page language and direction are set", async ({ page }) => {
      await expect(page.locator("html")).toHaveAttribute("lang", locale.lang);
      await expect(page.locator("html")).toHaveAttribute("dir", locale.dir);
    });

    test.describe("desktop", () => {
      test.beforeEach(async ({ page }) => {
        test.skip(isMobileLayout(page), "desktop layout only");
      });

      test("shows the nav links and hides the menu button", async ({ page }) => {
        await expect(page.locator(".menu-toggle")).toBeHidden();
        for (let i = 0; i < locale.navLinks.length; i += 1) {
          await expect(navLink(page, i)).toBeVisible();
        }
      });

      for (const [index, id] of [
        [0, "projects"],
        [1, "about"],
        [2, "contact"],
      ]) {
        test(`the "${locale.navLinks[index]}" link scrolls to #${id} and focuses it`, async ({ page }) => {
          await navLink(page, index).click();
          await expect(page).toHaveURL(new RegExp(`#${id}$`));
          await expect(page.locator(`#${id}`)).toBeInViewport();
          await expect(page.locator(`#${id}`)).toBeFocused();
          // The header stays usable after navigating.
          await expect(navLink(page, index)).toBeVisible();
        });
      }
    });

    test.describe("mobile menu", () => {
      test.beforeEach(async ({ page }) => {
        test.skip(!isMobileLayout(page), "mobile layout only");
      });

      test("starts closed with the nav hidden", async ({ page }) => {
        await expect(menuButton(page)).toBeVisible();
        await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
        await expect(menuButton(page)).toHaveAttribute("aria-controls", "navigation");
        await expect(nav(page)).toBeHidden();
      });

      test("the button opens and closes the menu", async ({ page }) => {
        await menuButton(page).click();
        await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
        await expect(nav(page)).toBeVisible();
        for (let i = 0; i < locale.navLinks.length; i += 1) {
          await expect(navLink(page, i)).toBeVisible();
        }

        await menuButton(page).click();
        await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
        await expect(nav(page)).toBeHidden();
      });

      test("Escape closes the menu and returns focus to the button", async ({ page }) => {
        await menuButton(page).click();
        await expect(nav(page)).toBeVisible();
        await navLink(page, 1).focus();

        await page.keyboard.press("Escape");
        await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
        await expect(nav(page)).toBeHidden();
        await expect(menuButton(page)).toBeFocused();
      });

      test("clicking outside the header closes the menu", async ({ page }) => {
        await menuButton(page).click();
        await expect(nav(page)).toBeVisible();

        const { width, height } = page.viewportSize();
        await page.mouse.click(width / 2, height - 24);
        await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
        await expect(nav(page)).toBeHidden();
      });

      test("a nav link closes the menu and moves focus to its section", async ({ page }) => {
        await menuButton(page).click();
        await navLink(page, 1).click();

        await expect(page).toHaveURL(/#about$/);
        await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
        await expect(nav(page)).toBeHidden();
        await expect(page.locator("#about")).toBeFocused();
      });

      test.describe("with reduced motion (instant scroll)", () => {
        // Smooth scrolling under parallel load is timing-dependent in WebKit, so the
        // scroll destination is checked with scroll-behavior: auto.
        test.use({ reducedMotion: "reduce" });

        test("a nav link lands on its section", async ({ page }) => {
          await menuButton(page).click();
          await navLink(page, 1).click();
          await expect(nav(page)).toBeHidden();
          await expect(page.locator("#about")).toBeInViewport();
        });
      });

      test("Tab from the menu button reaches the open nav links", async ({ page, browserName }) => {
        await menuButton(page).click();
        await expect(nav(page)).toBeVisible();
        await menuButton(page).focus();
        await page.keyboard.press(tabKey(browserName));
        await expect(navLink(page, 0)).toBeFocused();
      });
    });

    test("a project cover link opens the matching notes", async ({ page }) => {
      const cover = page.getByRole("link", { name: locale.cover(locale.titles.sanad) });
      await expect(page.locator("#sanad-details")).not.toHaveAttribute("open", "");
      await cover.click();
      await expect(page).toHaveURL(/#sanad-details$/);
      await expect(page.locator("#sanad-details")).toHaveAttribute("open", "");
      await expect(page.locator("#sanad-details > div")).toBeVisible();
      // Only the matching project opens.
      await expect(page.locator("details[open]")).toHaveCount(1);
    });

    test("clicking a summary toggles its notes open and closed", async ({ page }) => {
      const details = page.locator("#last-trial-details");
      const summary = details.locator("summary");
      await expect(summary).toContainText(locale.summary);

      await summary.click();
      await expect(details).toHaveAttribute("open", "");
      await expect(details.getByRole("link")).toBeVisible();

      await summary.click();
      await expect(details).not.toHaveAttribute("open", "");
      await expect(details.locator(":scope > div")).toBeHidden();
    });

    test("summaries toggle from the keyboard", async ({ page }) => {
      const details = page.locator("#unis-market-details");
      await details.locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(details).toHaveAttribute("open", "");
      await page.keyboard.press("Space");
      await expect(details).not.toHaveAttribute("open", "");
    });

    test("the language switch keeps the current hash", async ({ page }) => {
      const switcher = page.locator(".language-switch");
      await expect(switcher).toHaveAttribute("href", locale.otherFile);

      await page.getByRole("link", { name: locale.contactButton, exact: true }).click();
      await expect(page).toHaveURL(/#contact$/);
      await expect(switcher).toHaveAttribute("href", `${locale.otherFile}#contact`);

      await switcher.click();
      await expect(page).toHaveURL(new RegExp(`/${locale.otherFile}#contact$`));
      await expect(page.locator(".language-switch")).toHaveAttribute(
        "href",
        `${locale.file}#contact`,
      );
    });

    test("the language switch includes a hash present on load", async ({ page }) => {
      await openPage(page, locale.file, "#contact");
      await expect(page.locator(".language-switch")).toHaveAttribute(
        "href",
        `${locale.otherFile}#contact`,
      );
    });

    test("the skip link is the first Tab stop and targets #main", async ({ page, browserName }) => {
      const skip = page.getByRole("link", { name: locale.skipLink });
      await expect(skip).toHaveAttribute("href", "#main");
      await expect(page.locator("#main")).toHaveCount(1);

      await page.keyboard.press(tabKey(browserName));
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();

      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#main$/);
    });

    test("the footer shows the current year", async ({ page }) => {
      await expect(page.locator("#year")).toHaveText(String(new Date().getFullYear()));
    });
  });
}
