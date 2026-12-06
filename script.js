const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const panelLinks = [...document.querySelectorAll("[data-panel-link]")];
const panels = [...document.querySelectorAll(".collapsible-panel")];
const homeView = document.querySelector(".home-view");
const siteFooter = document.querySelector(".site-footer");
const projectToggles = [...document.querySelectorAll(".project-toggle")];
const panelCloseButtons = [...document.querySelectorAll("[data-panel-close]")];
const activeAnimations = new WeakMap();
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function resetAnimation(element) {
  activeAnimations.get(element)?.cancel();
  activeAnimations.delete(element);
  element.style.height = "";
  element.style.overflow = "";
  element.style.opacity = "";
  element.style.transform = "";
}

function animateVisibility(element, shouldShow) {
  resetAnimation(element);

  if (typeof element.animate !== "function" || (prefersReducedMotion && !shouldShow)) {
    element.hidden = !shouldShow;
    return;
  }

  if (shouldShow) {
    element.hidden = false;
  }

  const startHeight = shouldShow ? 0 : element.getBoundingClientRect().height;
  const endHeight = shouldShow ? element.scrollHeight : 0;
  element.style.overflow = "hidden";

  const animation = element.animate(
    [
      { height: `${startHeight}px`, opacity: shouldShow ? 0 : 1, transform: shouldShow ? "translateY(-8px)" : "translateY(0)" },
      { height: `${endHeight}px`, opacity: shouldShow ? 1 : 0, transform: shouldShow ? "translateY(0)" : "translateY(-8px)" }
    ],
    { duration: prefersReducedMotion ? 1 : 280, easing: "ease", fill: "forwards" }
  );

  activeAnimations.set(element, animation);
  animation.onfinish = () => {
    if (activeAnimations.get(element) !== animation) return;
    if (!shouldShow) element.hidden = true;
    resetAnimation(element);
  };
}

function syncPanelLinks(activePanelId = "home") {
  panelLinks.forEach((link) => {
    link.setAttribute("aria-expanded", String(link.dataset.panelLink === activePanelId));
  });
}

function closePanel(panel, { immediate = false } = {}) {
  if (panel.hidden || !panel.classList.contains("is-open")) return;
  panel.classList.remove("is-open");
  if (immediate) {
    resetAnimation(panel);
    panel.hidden = true;
  } else {
    animateVisibility(panel, false);
  }
}

function openPanel(panel, { toggle = false, scroll = true } = {}) {
  if (!panel) return;

  if (toggle && !panel.hidden && panel.classList.contains("is-open")) {
    closePanel(panel, { immediate: true });
    homeView.hidden = false;
    siteFooter.hidden = false;
    syncPanelLinks("home");
    homeView.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
    return;
  }

  panels.forEach((otherPanel) => {
    if (otherPanel !== panel) closePanel(otherPanel, { immediate: true });
  });

  homeView.hidden = true;
  siteFooter.hidden = true;
  if (panel.hidden || !panel.classList.contains("is-open")) animateVisibility(panel, true);
  panel.classList.add("is-open");
  syncPanelLinks(panel.id);

  if (scroll) {
    requestAnimationFrame(() => {
      panel.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    });
  }
}

panels.forEach((panel) => {
  panel.hidden = true;
});

document.addEventListener("click", (event) => {
  const panelLink = event.target.closest?.("[data-panel-link]");
  if (!panelLink) return;

  event.preventDefault();
  const panelId = panelLink.dataset.panelLink;

  if (panelId === "home") {
    panels.forEach((panel) => closePanel(panel, { immediate: true }));
    homeView.hidden = false;
    siteFooter.hidden = false;
    syncPanelLinks("home");
    history.pushState({ panelId: "home" }, "", `${window.location.pathname}${window.location.search}#home`);
    homeView.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  } else {
    const isActive = !document.getElementById(panelId).hidden;
    openPanel(document.getElementById(panelId), { toggle: true });
    const nextPanelId = isActive ? "home" : panelId;
    history.pushState({ panelId: nextPanelId }, "", `${window.location.pathname}${window.location.search}#${nextPanelId}`);
  }
});

projectToggles.forEach((toggle) => {
  toggle.addEventListener("click", () => {
    const details = document.getElementById(toggle.getAttribute("aria-controls"));
    const shouldShow = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(shouldShow));
    toggle.closest(".project-card").classList.toggle("is-expanded", shouldShow);
    toggle.querySelector(".project-action-label").textContent = shouldShow ? "Show Less" : "Read More";
    animateVisibility(details, shouldShow);
  });
});

panelCloseButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const panel = button.closest(".collapsible-panel");
    closePanel(panel, { immediate: true });
    homeView.hidden = false;
    siteFooter.hidden = false;
    syncPanelLinks("home");
    history.pushState({ panelId: "home" }, "", `${window.location.pathname}${window.location.search}#home`);
    homeView.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
    document.querySelector(`.nav-card[href="#${panel.id}"]`)?.focus();
  });
});

const initialPanel = panels.find((panel) => `#${panel.id}` === window.location.hash);
if (initialPanel) openPanel(initialPanel);
else if (window.location.hash === "#home") syncPanelLinks("home");

window.addEventListener("popstate", () => {
  const panel = panels.find((section) => `#${section.id}` === window.location.hash);
  if (panel) {
    openPanel(panel, { scroll: false });
  } else {
    panels.forEach((section) => closePanel(section, { immediate: true }));
    homeView.hidden = false;
    siteFooter.hidden = false;
    syncPanelLinks("home");
  }
});

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation menu" : "Close navigation menu");
  navLinks.classList.toggle("is-open", !isExpanded);
});

navLinks.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    navLinks.classList.remove("is-open");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    navLinks.classList.remove("is-open");
    menuToggle.focus();
  }
});

document.querySelector("#current-year").textContent = new Date().getFullYear();