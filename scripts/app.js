const menuButton = document.getElementById("menu-button");
const navLinks = document.getElementById("nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";

  menuButton.setAttribute("aria-expanded", String(!isOpen));

  menuButton.setAttribute(
    "aria-label",
    isOpen ? "Open navigation menu" : "Close navigation menu"
  );

  navLinks.classList.toggle("hidden");
  navLinks.classList.toggle("flex");
});

// Close the mobile menu when a navigation link is selected.
navLinks.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    navLinks.classList.add("hidden");
    navLinks.classList.remove("flex");

    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
  }
});