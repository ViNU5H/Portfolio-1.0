// Mobile menu
const menuButton = document.getElementById("menu-button");
const navLinks = document.getElementById("nav-links");

function closeMenu() {
  navLinks.classList.add("hidden");
  navLinks.classList.remove("flex");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation menu");
}

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";

  navLinks.classList.toggle("hidden", isOpen);
  navLinks.classList.toggle("flex", !isOpen);

  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute(
    "aria-label",
    isOpen ? "Open navigation menu" : "Close navigation menu"
  );
});

navLinks.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    closeMenu();
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth >= 768) {
    closeMenu();
  }
});

// Copy email
const copyEmailButton = document.getElementById("copy-email");
const copyFeedback = document.getElementById("copy-feedback");
let feedbackTimer;

copyEmailButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyEmailButton.dataset.email);
    copyFeedback.textContent = "Copied";
  } catch (error) {
    copyFeedback.textContent = "Copy failed";
  }

  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    copyFeedback.textContent = "";
  }, 2500);
});

// Scroll progress and section tracker
const progressBar = document.getElementById("scroll-progress");
const sections = document.querySelectorAll("[data-section]");
const trackerLinks = document.querySelectorAll("[data-tracker]");

function updateScrollState() {
  const scrollableHeight =
    document.documentElement.scrollHeight - window.innerHeight;

  const progress =
    scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;

  progressBar.style.transform = `scaleY(${Math.min(1, Math.max(0, progress))})`;

  let activeId = sections[0]?.id;

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= window.innerHeight / 3) {
      activeId = section.id;
    }
  });

  trackerLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${activeId}`;

    link.classList.toggle("text-sky-400", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

let scrollUpdatePending = false;

window.addEventListener(
  "scroll",
  () => {
    if (!scrollUpdatePending) {
      window.requestAnimationFrame(() => {
        updateScrollState();
        scrollUpdatePending = false;
      });

      scrollUpdatePending = true;
    }
  },
  { passive: true }
);

window.addEventListener("resize", updateScrollState);
updateScrollState();