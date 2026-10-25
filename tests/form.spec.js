// Contact form: client-side validation, error messages, and the animated status.
import { test, expect } from "@playwright/test";
import { LOCALES, openPage } from "./helpers.js";

const FIELDS = ["name", "email", "message"];

for (const locale of LOCALES) {
  const copy = locale.form;

  test.describe(`contact form (${locale.file})`, () => {
    test.beforeEach(async ({ page }) => {
      await openPage(page, locale.file, "#contact");
    });

    const submit = (page) => page.getByRole("button", { name: locale.submitLabel });
    const status = (page) => page.locator("#form-status");

    async function fillValid(page) {
      await page.locator("#name").fill(copy.sample.name);
      await page.locator("#email").fill(copy.sample.email);
      await page.locator("#message").fill(copy.sample.message);
    }

    test("is enabled by JavaScript and starts without errors", async ({ page }) => {
      await expect(submit(page)).toBeEnabled();
      await expect(page.locator("#contact-form")).toHaveJSProperty("noValidate", true);
      for (const field of FIELDS) {
        await expect(page.locator(`#${field}-error`)).toBeEmpty();
        await expect(page.locator(`#${field}`)).not.toHaveAttribute("aria-invalid", /.*/);
      }
      await expect(status(page)).toBeEmpty();
    });

    test("an empty submit flags all three fields and focuses the first", async ({ page }) => {
      await submit(page).click();

      for (const field of FIELDS) {
        await expect(page.locator(`#${field}-error`)).toHaveText(copy.required[field]);
        await expect(page.locator(`#${field}`)).toHaveAttribute("aria-invalid", "true");
        // The error is wired to the field, so screen readers announce it.
        await expect(page.locator(`#${field}`)).toHaveAccessibleDescription(
          copy.required[field],
        );
      }
      await expect(page.locator("#name")).toBeFocused();
      await expect(status(page)).toHaveAttribute("data-state", "invalid");
      await expect(status(page)).toHaveText(copy.invalid);
      await expect(status(page)).toHaveAttribute("role", "status");
    });

    test("a whitespace-only name counts as empty", async ({ page }) => {
      await fillValid(page);
      await page.locator("#name").fill("    ");
      await submit(page).click();

      await expect(page.locator("#name-error")).toHaveText(copy.required.name);
      await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "true");
      await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "false");
      await expect(page.locator("#message")).toHaveAttribute("aria-invalid", "false");
      await expect(page.locator("#name")).toBeFocused();
      await expect(status(page)).toHaveAttribute("data-state", "invalid");
    });

    for (const badEmail of ["not-an-email", "user@", "@example.com", "a b@example.com"]) {
      test(`a malformed email (${badEmail}) shows the email error`, async ({ page }) => {
        await fillValid(page);
        await page.locator("#email").fill(badEmail);
        await submit(page).click();

        await expect(page.locator("#email-error")).toHaveText(copy.invalidEmail);
        await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#email")).toBeFocused();
        await expect(page.locator("#name-error")).toBeEmpty();
        await expect(status(page)).toHaveText(copy.invalid);
      });
    }

    test("an email error appears on blur, before submitting", async ({ page }) => {
      await page.locator("#email").fill("nope");
      await page.locator("#email").blur();
      await expect(page.locator("#email-error")).toHaveText(copy.invalidEmail);
      await expect(page.locator("#email")).toHaveAttribute("aria-invalid", "true");
      // Untouched empty fields are not flagged just by tabbing past them.
      await page.locator("#message").focus();
      await page.locator("#message").blur();
      await expect(page.locator("#message-error")).toBeEmpty();
    });

    test("maxlength caps over-long input, so the form still validates", async ({ page }) => {
      const limits = { name: 100, email: 254, message: 5000 };
      for (const [field, limit] of Object.entries(limits)) {
        await expect(page.locator(`#${field}`)).toHaveAttribute("maxlength", String(limit));
      }
      await fillValid(page);
      await page.locator("#name").fill("x".repeat(150));
      await page.locator("#message").fill("y".repeat(5100));

      const lengths = await page.evaluate(() => ({
        name: document.querySelector("#name").value.length,
        message: document.querySelector("#message").value.length,
      }));
      expect(lengths.name).toBeLessThanOrEqual(limits.name);
      expect(lengths.message).toBeLessThanOrEqual(limits.message);

      await submit(page).click();
      await expect(status(page)).toHaveAttribute("data-state", "valid");
      await expect(page.locator("#name-error")).toBeEmpty();
      await expect(page.locator("#message-error")).toBeEmpty();
    });

    test("a valid submission shows the success status and sends nothing", async ({ page }) => {
      const requests = [];
      page.on("request", (request) => {
        if (request.method() !== "GET") requests.push(request.url());
      });
      const urlBefore = page.url();
      await fillValid(page);
      await submit(page).click();

      await expect(status(page)).toHaveAttribute("data-state", "valid");
      await expect(status(page)).toHaveText(copy.valid);
      await expect(status(page)).toContainText(copy.notSentPhrase);
      for (const field of FIELDS) {
        await expect(page.locator(`#${field}`)).toHaveAttribute("aria-invalid", "false");
        await expect(page.locator(`#${field}-error`)).toBeEmpty();
      }
      // Input is preserved; the page does not navigate or post anywhere.
      await expect(page.locator("#name")).toHaveValue(copy.sample.name);
      await expect(page.locator("#email")).toHaveValue(copy.sample.email);
      await expect(page.locator("#message")).toHaveValue(copy.sample.message);
      expect(page.url()).toBe(urlBefore);
      expect(requests).toEqual([]);
    });

    test("pressing Enter in a field submits through the same validation", async ({ page }) => {
      await page.locator("#email").fill("bad");
      await page.locator("#email").press("Enter");
      await expect(status(page)).toHaveAttribute("data-state", "invalid");
      await expect(page.locator("#name")).toBeFocused();
      await expect(page.locator("#email-error")).toHaveText(copy.invalidEmail);
    });

    test("correcting a field clears its error and the stale status", async ({ page }) => {
      await submit(page).click();
      await expect(status(page)).toHaveAttribute("data-state", "invalid");

      await page.locator("#name").fill(copy.sample.name);
      await expect(page.locator("#name-error")).toBeEmpty();
      await expect(page.locator("#name")).toHaveAttribute("aria-invalid", "false");
      // Other fields keep their errors until they are fixed.
      await expect(page.locator("#email-error")).toHaveText(copy.required.email);
      await expect(status(page)).toBeEmpty();
      await expect(status(page)).not.toHaveAttribute("data-state", /.*/);

      await page.locator("#email").fill("typo@");
      await expect(page.locator("#email-error")).toHaveText(copy.invalidEmail);
      await page.locator("#email").fill(copy.sample.email);
      await expect(page.locator("#email-error")).toBeEmpty();
    });

    test("resubmitting after fixing everything switches the status to valid", async ({ page }) => {
      await submit(page).click();
      await expect(status(page)).toHaveAttribute("data-state", "invalid");
      await fillValid(page);
      await submit(page).click();
      await expect(status(page)).toHaveAttribute("data-state", "valid");
      await expect(status(page)).toHaveText(copy.valid);
    });
  });
}
