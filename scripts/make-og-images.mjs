// Renders the link-preview images (Open Graph / Twitter) from og-image.html.
// Usage: node scripts/make-og-images.mjs   (needs the dev dependencies)
import { chromium } from "@playwright/test";
import { fileURLToPath, pathToFileURL } from "node:url";

const template = pathToFileURL(
  fileURLToPath(new URL("og-image.html", import.meta.url)),
);
const output = (lang) =>
  fileURLToPath(new URL(`../assets/images/brand/og-${lang}.png`, import.meta.url));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const lang of ["en", "ar"]) {
  await page.goto(`${template}?lang=${lang}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: output(lang) });
  console.log(`Wrote ${output(lang)}`);
}
await browser.close();
