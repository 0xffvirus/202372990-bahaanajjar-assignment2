"use strict";

const isArabic = document.documentElement.lang === "ar";
const formCopy = isArabic
  ? {
      required: {
        name: "يرجى إدخال اسمك.",
        email: "يرجى إدخال بريدك الإلكتروني.",
        message: "يرجى كتابة رسالة.",
      },
      invalidEmail: "يرجى إدخال بريد إلكتروني صالح، مثل you@example.com.",
      tooLong: (limit) => `يرجى استخدام ${limit} حرفًا أو أقل.`,
      invalid: "يرجى مراجعة الحقول الموضّحة. لم تُرسل رسالتك.",
      valid:
        "رسالتك جاهزة. هذا نموذج تجريبي لا يرسل شيئًا، لذا استخدم رابط البريد الإلكتروني بدلًا منه.",
    }
  : {
      required: {
        name: "Please enter your name.",
        email: "Please enter your email address.",
        message: "Please write a message.",
      },
      invalidEmail: "Enter a valid email address, such as you@example.com.",
      tooLong: (limit) => `Please use ${limit} characters or fewer.`,
      invalid:
        "Please check the highlighted fields. Your message has not been sent.",
      valid:
        "Your message looks good. This demo doesn’t send anything, so please use the email link instead.",
    };

// This is a nonmodal disclosure: keyboard focus follows normal page order.
const header = document.querySelector(".site-header");
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#navigation");
const mobileLayout = window.matchMedia("(max-width: 767px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let menuAnimation = null;
let menuOpen = false;

function finishMenuAnimation() {
  navigation.hidden = mobileLayout.matches && !menuOpen;
  if (menuAnimation) {
    menuAnimation.onfinish = null;
    menuAnimation.cancel();
    menuAnimation = null;
  }
}

function setMenu(open, restoreFocus = false, animate = true) {
  if (restoreFocus) menuButton.focus();
  if (animate && open === menuOpen) return;
  menuOpen = open;
  menuButton.setAttribute("aria-expanded", String(open));
  navigation.inert = mobileLayout.matches && !open;
  if (!animate || !mobileLayout.matches || reducedMotion.matches || !navigation.animate) {
    finishMenuAnimation();
    return;
  }

  // Capture the current frame so a rapid toggle reverses without jumping.
  const collapsed = { opacity: 0, transform: "translateY(-8px) scale(.98)" };
  const expanded = { opacity: 1, transform: "translateY(0) scale(1)" };
  const current = getComputedStyle(navigation);
  const from = navigation.hidden
    ? collapsed
    : { opacity: current.opacity, transform: current.transform };
  if (menuAnimation) {
    menuAnimation.onfinish = null;
    menuAnimation.cancel();
  }
  navigation.hidden = false;
  menuAnimation = navigation.animate([from, open ? expanded : collapsed], {
    duration: open ? 280 : 220,
    easing: "cubic-bezier(.2,.8,.2,1)",
    fill: "both",
  });
  menuAnimation.onfinish = finishMenuAnimation;
}
function updateNavigation() {
  menuButton.hidden = !mobileLayout.matches;
  setMenu(false, false, false);
}
header.classList.add("is-enhanced");
updateNavigation();
mobileLayout.addEventListener("change", updateNavigation);
reducedMotion.addEventListener("change", finishMenuAnimation);
menuButton.addEventListener("click", () =>
  setMenu(menuButton.getAttribute("aria-expanded") !== "true"),
);
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    mobileLayout.matches &&
    menuButton.getAttribute("aria-expanded") === "true"
  )
    setMenu(false, true);
});
document.addEventListener("click", (event) => {
  if (mobileLayout.matches && !header.contains(event.target)) setMenu(false);
});
header.addEventListener("focusout", () => {
  requestAnimationFrame(() => {
    if (mobileLayout.matches && !header.contains(document.activeElement))
      setMenu(false);
  });
});
navigation.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    setMenu(false);
    const section = document.querySelector(link.hash);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });
});

// Shared disclosure motion for any native details with a summary and content div.
const disclosures = new Map();
function enhanceDisclosure(details) {
  const summary = details.querySelector(":scope > summary");
  const panel = details.querySelector(":scope > div");
  if (!summary || !panel || !panel.animate) return null;
  let animation = null;
  let targetOpen = details.open;

  function finish() {
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
      animation = null;
    }
    details.open = targetOpen;
    details.classList.remove("is-closing");
    panel.style.removeProperty("overflow");
    panel.inert = false;
  }

  function setOpen(open) {
    if (open === targetOpen && (animation || details.open === open)) return;
    targetOpen = open;
    // Capture the current rendered height before cancelling, so rapid clicks reverse smoothly.
    const fromHeight = details.open ? panel.getBoundingClientRect().height : 0;
    if (animation) {
      animation.onfinish = null;
      animation.cancel();
      animation = null;
    }
    if (reducedMotion.matches) {
      finish();
      return;
    }
    if (!open && panel.contains(document.activeElement)) summary.focus();
    details.open = true;
    const toHeight = open ? panel.getBoundingClientRect().height : 0;
    details.classList.toggle("is-closing", !open);
    panel.inert = !open;
    panel.style.overflow = "hidden";
    animation = panel.animate(
      [{ height: `${fromHeight}px` }, { height: `${toHeight}px` }],
      { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
    animation.onfinish = finish;
  }

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    setOpen(!targetOpen);
  });
  return { setOpen, finish };
}
document.querySelectorAll("details").forEach((details) => {
  const controller = enhanceDisclosure(details);
  if (controller) disclosures.set(details, controller);
});
// Finish at natural height if the viewport or motion preference changes mid-transition.
window.addEventListener("resize", () =>
  disclosures.forEach((controller) => controller.finish()),
);
reducedMotion.addEventListener("change", () =>
  disclosures.forEach((controller) => controller.finish()),
);

// Project filters: a category chip and the live search combine, and both must match.
const projectTools = document.querySelector("#project-tools");
const projects = [...document.querySelectorAll(".project")];
const chips = [...projectTools.querySelectorAll(".chip")];
const searchInput = document.querySelector("#project-search");
const filterStatus = document.querySelector("#filter-status");
const emptyState = document.querySelector("#project-empty");
const categoryNames = new Map(
  chips.map((chip) => [chip.dataset.filter, chip.textContent.trim()]),
);
let activeCategory = "all";
let statusTimer;
// Declared here because filtering (which can run from a hash link at load) uses it.
let revealObserver;

// Fold case, Latin accents, and Arabic diacritics/letter variants, so "resume"
// finds "résumé" and "اداره" finds "إدارة". NFKD splits hamza forms from alef.
function normalizeSearch(text) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase();
}

// Index each card once: its title, caption, tags, notes, and category names.
const searchIndex = new Map(
  projects.map((project) => {
    const categories = project.dataset.categories.split(" ");
    const text = [
      ...project.querySelectorAll("h3, .project-caption, .project-details p"),
    ].map((element) => element.textContent);
    categories.forEach((key) => text.push(key, categoryNames.get(key) ?? ""));
    return [project, { categories, text: normalizeSearch(text.join(" ")) }];
  }),
);

function describeResults(shown, query) {
  const total = projects.length;
  const category =
    activeCategory === "all" ? "" : categoryNames.get(activeCategory);
  if (isArabic) {
    if (shown > 0)
      return `المشاريع المعروضة: ${shown} من ${total}`;
    const scope = category ? ` في فئة ${category}` : "";
    return query
      ? `لا توجد مشاريع تطابق «\u2068${query}\u2069»${scope}.`
      : `لا توجد مشاريع${scope} حاليًا.`;
  }
  if (shown === total) return `Showing all ${total} projects`;
  if (shown > 0) return `Showing ${shown} of ${total} projects`;
  const scope = category ? ` in ${category}` : "";
  return query
    ? `No projects match “\u2068${query}\u2069”${scope}.`
    : `No projects${scope} yet.`;
}

// Typing waits for a pause before updating the live region, so screen readers
// announce the result once instead of on every keystroke.
function announceResults(message, debounce) {
  clearTimeout(statusTimer);
  const write = () => {
    if (filterStatus.textContent !== message) filterStatus.textContent = message;
  };
  if (debounce) statusTimer = setTimeout(write, 450);
  else write();
}

function applyFilters({ animate = true, debounce = false } = {}) {
  const query = searchInput.value.trim();
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  let shown = 0;
  let revealed = 0;
  projects.forEach((project) => {
    const { categories, text } = searchIndex.get(project);
    const matches =
      (activeCategory === "all" || categories.includes(activeCategory)) &&
      terms.every((term) => text.includes(term));
    const wasHidden = project.hidden;
    project.hidden = !matches;
    if (!matches) return;
    shown += 1;
    // Fade in only cards that were hidden, staggered so the change reads clearly.
    if (animate && wasHidden && !reducedMotion.matches && project.animate) {
      revealObserver?.unobserve(project);
      project.animate(
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        {
          duration: 400,
          delay: revealed * 60,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "backwards",
        },
      );
      revealed += 1;
    }
  });
  emptyState.hidden = shown > 0;
  announceResults(describeResults(shown, query), debounce);
}

function setCategory(category) {
  activeCategory = category;
  chips.forEach((chip) =>
    chip.setAttribute("aria-pressed", String(chip.dataset.filter === category)),
  );
}

function resetFilters() {
  searchInput.value = "";
  setCategory("all");
  applyFilters();
}

chips.forEach((chip) =>
  chip.addEventListener("click", () => {
    setCategory(chip.dataset.filter);
    applyFilters();
  }),
);
searchInput.addEventListener("input", () => applyFilters({ debounce: true }));
// The reset button disappears with the empty state, so move focus to the search field.
document.querySelector("#filter-reset").addEventListener("click", () => {
  resetFilters();
  searchInput.focus();
});
projectTools.hidden = false;
applyFilters({ animate: false });

function openProjectDetails(target) {
  if (!(target instanceof HTMLDetailsElement)) return;
  // A link to a filtered-out project clears the filters so its notes are visible.
  // The browser already tried to scroll while the card was hidden, so scroll again.
  if (target.closest(".project")?.hidden) {
    resetFilters();
    target.scrollIntoView({
      block: "start",
      behavior: reducedMotion.matches ? "auto" : "smooth",
    });
  }
  const controller = disclosures.get(target);
  if (controller) controller.setOpen(true);
  else target.open = true;
}
function openProjectFromHash() {
  openProjectDetails(document.getElementById(location.hash.slice(1)));
}
window.addEventListener("hashchange", openProjectFromHash);
document.querySelectorAll(".project-cover").forEach((link) => {
  link.addEventListener("click", () =>
    openProjectDetails(document.querySelector(link.hash)),
  );
});
openProjectFromHash();

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navigation.querySelectorAll("a").forEach((link) => {
          if (link.hash === `#${entry.target.id}`)
            link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-15% 0px -55% 0px", threshold: 0 },
  );
  document
    .querySelectorAll("main > section")
    .forEach((section) => observer.observe(section));
}

const form = document.querySelector("#contact-form");
const submitButton = document.querySelector("#submit-button");
const status = document.querySelector("#form-status");
const fields = [...form.querySelectorAll("input, textarea")];
form.noValidate = true;
submitButton.disabled = false;

function validateField(field) {
  let error = "";
  if (!field.value.trim()) {
    error = formCopy.required[field.name];
  } else if (field.type === "email" && field.validity.typeMismatch) {
    error = formCopy.invalidEmail;
  } else if (field.validity.tooLong) {
    error = formCopy.tooLong(field.maxLength);
  }
  field.setAttribute("aria-invalid", String(Boolean(error)));
  document.getElementById(`${field.id}-error`).textContent = error;
  return !error;
}
fields.forEach((field) => {
  field.addEventListener("blur", () => {
    if (field.value || field.hasAttribute("aria-invalid")) validateField(field);
  });
  field.addEventListener("input", () => {
    if (field.hasAttribute("aria-invalid")) validateField(field);
    status.textContent = "";
    delete status.dataset.state;
  });
});
// Slide the status message in so a repeated result still reads as new feedback.
function showStatus(state, message) {
  status.dataset.state = state;
  status.textContent = message;
  if (reducedMotion.matches || !status.animate) return;
  status.animate(
    [
      { opacity: 0, transform: "translateY(-6px)" },
      { opacity: 1, transform: "translateY(0)" },
    ],
    { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" },
  );
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const results = fields.map(validateField);
  if (results.includes(false)) {
    showStatus("invalid", formCopy.invalid);
    fields[results.indexOf(false)].focus();
    return;
  }
  // Local checks are synchronous. Never simulate a request or claim delivery.
  showStatus("valid", formCopy.valid);
});
document.querySelector("#year").textContent = new Date().getFullYear();

// Animate once when an element enters the viewport. No permanently hidden content.
function configureMotion() {
  revealObserver?.disconnect();
  if (reducedMotion.matches) {
    document.documentElement.classList.remove("motion-ready");
    document.getAnimations().forEach((animation) => animation.cancel());
    return;
  }
  document.documentElement.classList.add("motion-ready");
  if (!("IntersectionObserver" in window)) return;
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.animate(
          [
            { opacity: 0.2, transform: "translateY(24px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" },
        );
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -32px 0px" },
  );
  document
    .querySelectorAll(
      ".section-heading, .project, .about-grid > div, .about-block, .contact-grid > div, #contact-form",
    )
    .forEach((element) => revealObserver.observe(element));
}
configureMotion();
reducedMotion.addEventListener("change", configureMotion);

function updateLanguageDestination() {
  const switcher = document.querySelector(".language-switch");
  const page = isArabic ? "en.html" : "index.html";
  switcher.href = `${page}${location.hash}`;
}
updateLanguageDestination();
window.addEventListener("hashchange", updateLanguageDestination);

// Theme: the inline <head> script already applied the saved or system theme.
// The toggle saves an explicit choice; without one, the page follows the OS.
const themeToggle = document.querySelector(".theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
// Mirrors --color-canvas per theme. Read from JS rather than computed style:
// Safari can run this deferred script before the stylesheet applies.
const themeCanvas = { light: "#f7f7f7", dark: "#000000" };
let currentTheme = document.documentElement.dataset.theme;

function readSavedTheme() {
  try {
    const saved = localStorage.getItem("theme");
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeColor.content = themeCanvas[theme];
}

themeToggle.addEventListener("click", () => {
  // View Transitions apply the change asynchronously, so read the tracked value.
  const next = currentTheme === "dark" ? "light" : "dark";
  currentTheme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage can be blocked (private mode); the theme still applies for this visit.
  }
  // Cross-fade where View Transitions are supported; otherwise switch instantly.
  if (document.startViewTransition && !reducedMotion.matches)
    document.startViewTransition(() => applyTheme(next));
  else applyTheme(next);
});
systemDark.addEventListener("change", (event) => {
  if (!readSavedTheme()) applyTheme(event.matches ? "dark" : "light");
});
applyTheme(readSavedTheme() ?? (systemDark.matches ? "dark" : "light"));
themeToggle.hidden = false;
