// Shared fixtures for the portfolio end-to-end suite.
// Copy strings mirror js/script.js (formCopy, describeResults) and the HTML,
// so a wording change in the site is caught by the tests.
import { expect } from "@playwright/test";

export const TOTAL = 5;

// Project slugs in page order; each card's <details> id is `${slug}-details`.
export const SLUGS = [
  "fix-my-bad-resume",
  "sanad",
  "unis-market",
  "refit",
  "last-trial",
];

export const CATEGORY_PROJECTS = {
  all: SLUGS,
  web: ["fix-my-bad-resume", "sanad", "unis-market"],
  mobile: ["refit"],
  games: ["last-trial"],
  ai: ["fix-my-bad-resume"],
};

// Arabic-Indic digits, written out so the test does not reuse the site's Intl call.
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const toArabicDigits = (n) =>
  String(n).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);

const en = {
  file: "en.html",
  lang: "en",
  dir: "ltr",
  otherFile: "index.html",
  chips: { all: "All", web: "Web", mobile: "Mobile", games: "Games", ai: "AI" },
  searchLabel: "Search projects",
  resetLabel: "Reset filters",
  menuLabel: "Menu",
  themeLabel: "Dark theme",
  submitLabel: "Check message",
  navLinks: ["Projects", "About", "Let’s talk"],
  contactButton: "Contact me",
  skipLink: "Skip to content",
  summary: "Behind the project",
  cover: (title) => `Explore ${title}`,
  titles: { sanad: "Sanad", refit: "Refit: Reset Your Life" },
  countText: (shown) =>
    shown === TOTAL
      ? `Showing all ${TOTAL} projects`
      : `Showing ${shown} of ${TOTAL} projects`,
  noMatch: (query, category) =>
    `No projects match “${query}”${category ? ` in ${category}` : ""}.`,
  form: {
    required: {
      name: "Please enter your name.",
      email: "Please enter your email address.",
      message: "Please write a message.",
    },
    invalidEmail: "Enter a valid email address, such as you@example.com.",
    invalid:
      "Please check the highlighted fields. Your message has not been sent.",
    valid:
      "Your message passes the form checks. This is a frontend demo — nothing has been sent or stored. Use the direct email link to get in touch.",
    notSentPhrase: "nothing has been sent",
    sample: { name: "Ada Lovelace", email: "ada@example.com", message: "Hello there!" },
  },
  noscriptNote: "Enable JavaScript to try form validation.",
};

const ar = {
  file: "index.html",
  lang: "ar",
  dir: "rtl",
  otherFile: "en.html",
  chips: {
    all: "الكل",
    web: "الويب",
    mobile: "الجوال",
    games: "الألعاب",
    ai: "الذكاء الاصطناعي",
  },
  searchLabel: "ابحث في المشاريع",
  resetLabel: "إعادة ضبط التصفية",
  menuLabel: "القائمة",
  themeLabel: "الوضع الداكن",
  submitLabel: "تحقق من الرسالة",
  navLinks: ["المشاريع", "عني", "لنتحدث"],
  contactButton: "تواصل معي",
  skipLink: "انتقل إلى المحتوى",
  summary: "عن المشروع",
  cover: (title) => `عن مشروع ${title}`,
  titles: { sanad: "سند", refit: "Refit: Reset Your Life" },
  countText: (shown) =>
    `المشاريع المعروضة: ${toArabicDigits(shown)} من ${toArabicDigits(TOTAL)}`,
  noMatch: (query, category) =>
    `لا توجد مشاريع تطابق «${query}»${category ? ` في فئة ${category}` : ""}.`,
  form: {
    required: {
      name: "يرجى إدخال اسمك.",
      email: "يرجى إدخال بريدك الإلكتروني.",
      message: "يرجى كتابة رسالة.",
    },
    invalidEmail: "يرجى إدخال بريد إلكتروني صالح، مثل you@example.com.",
    invalid: "يرجى مراجعة الحقول الموضّحة. لم تُرسل رسالتك.",
    valid:
      "بيانات رسالتك صالحة. هذا نموذج تجريبي، ولم تُرسل أو تُحفظ أي معلومات. للتواصل، استخدم رابط البريد الإلكتروني المباشر.",
    notSentPhrase: "لم تُرسل أو تُحفظ",
    sample: { name: "بهاء", email: "bahaa@example.com", message: "مرحبًا، كيف حالك؟" },
  },
  noscriptNote: "فعّل JavaScript لتجربة التحقق من النموذج.",
};

export const LOCALES = [en, ar];

export const COLORS = {
  light: { canvas: "#f7f7f7", body: "rgb(247, 247, 247)" },
  dark: { canvas: "#121212", body: "rgb(18, 18, 18)" },
};

/** True when the page uses the < 768px layout (nav behind the menu button). */
export const isMobileLayout = (page) => page.viewportSize().width < 768;

/** script.js un-hides the theme toggle as its last statement, so this means "enhanced". */
export async function waitForEnhancement(page) {
  await expect(page.locator(".theme-toggle")).toBeVisible();
}

export async function openPage(page, file, hash = "") {
  await page.goto(`/${file}${hash}`);
  await waitForEnhancement(page);
}

/** Collects console errors and uncaught page errors from the moment it is called. */
export function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

export const projectCard = (page, slug) =>
  page.locator("article.project").filter({ has: page.locator(`#${slug}-details`) });

/** Asserts exactly the given projects are visible, and every other card is hidden. */
export async function expectProjects(page, shown) {
  for (const slug of SLUGS) {
    const card = projectCard(page, slug);
    if (shown.includes(slug)) await expect(card, `${slug} shown`).toBeVisible();
    else await expect(card, `${slug} hidden`).toBeHidden();
  }
}

export const chip = (page, locale, key) =>
  page.getByRole("button", { name: locale.chips[key], exact: true });

export const searchBox = (page, locale) =>
  page.getByRole("searchbox", { name: locale.searchLabel });

/** Asserts that only the chip for `key` has aria-pressed="true". */
export async function expectPressedChip(page, key) {
  for (const filter of Object.keys(CATEGORY_PROJECTS)) {
    await expect(page.locator(`.chip[data-filter="${filter}"]`)).toHaveAttribute(
      "aria-pressed",
      String(filter === key),
    );
  }
}

/**
 * Key that moves focus to the next link or button. WebKit follows Safari's
 * default of Tab visiting only text fields (Option+Tab reaches every control;
 * users can change this in settings), so Alt+Tab is used there.
 */
export const tabKey = (browserName) => (browserName === "webkit" ? "Alt+Tab" : "Tab");
