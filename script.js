const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const panelLinks = [...document.querySelectorAll("[data-panel-link]")];
const panels = [...document.querySelectorAll(".collapsible-panel, .game-branch")];
const homeView = document.querySelector(".home-view");
const siteFooter = document.querySelector(".site-footer");
const zoomableImages = [...document.querySelectorAll("img.zoomable")];
const imageLightbox = document.querySelector("#image-lightbox");
const lightboxImage = document.querySelector("#lightbox-image");
const lightboxCloseButton = document.querySelector(".lightbox-close");
const projectToggles = [...document.querySelectorAll(".project-toggle")];
const panelCloseButtons = [...document.querySelectorAll("[data-panel-close]")];
const questStages = [...document.querySelectorAll(".quest-stage")];
const questProgressTrack = document.querySelector("#quest-progress");
const questProgressFill = document.querySelector("#quest-progress-fill");
const questProgressLabel = document.querySelector("#quest-progress-label");
const questXpOutput = document.querySelector("#quest-xp");
const exploredStages = new Set();
const quizSelections = new Map();
const explorerScoreOutput = document.querySelector("#explorer-score");
const matchNote = document.querySelector("#match-note");
const activeAnimations = new WeakMap();
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let lightboxTrigger = null;

function openImageLightbox(image) {
  lightboxTrigger = image;
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
  imageLightbox.hidden = false;
  document.body.classList.add("lightbox-open");
  lightboxCloseButton.focus();
}

function closeImageLightbox() {
  if (imageLightbox.hidden) return;
  imageLightbox.hidden = true;
  lightboxImage.removeAttribute("src");
  document.body.classList.remove("lightbox-open");
  lightboxTrigger?.focus();
  lightboxTrigger = null;
}

zoomableImages.forEach((image) => {
  image.setAttribute("role", "button");
  image.setAttribute("tabindex", "0");
  image.setAttribute("aria-haspopup", "dialog");
  image.setAttribute("aria-label", `View larger image: ${image.alt}`);
  image.addEventListener("click", () => openImageLightbox(image));
  image.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openImageLightbox(image);
    }
  });
});

lightboxCloseButton.addEventListener("click", closeImageLightbox);
imageLightbox.addEventListener("click", (event) => {
  if (event.target === imageLightbox) closeImageLightbox();
});

const questBriefings = {
  1: {
    title: "DIM & Code Roots",
    copy: "I have DIM-level basics in Python and HTML, and I’ve been familiar with coding for around four years. That early curiosity is where my learning started."
  },
  2: {
    title: "Hardware & Logic",
    copy: "For SITE 1101 Project 1, we built NOT, AND, and OR logic gates, then tested and demonstrated their output behavior, including lighting an LED."
  },
  3: {
    title: "Outreach & Robotics",
    copy: "This stage brings together SITE 1101 Project 2, Hour of Code, and Project 3, Team 33’s EV3 line-following robot with MakeCode JavaScript, sensor filtering, and corner recovery."
  },
  4: {
    title: "C++ & Off-Screen Focus",
    copy: "I watch C++ tutorials in my free time because it matters for my professional future. Chess helps me think ahead, table tennis clears my head with friends, and solving 3x3, 4x4, and Pyraminx cubes is super fun."
  }
};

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
  panel.style.display = "";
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

questStages.forEach((stageButton) => {
  stageButton.addEventListener("click", () => {
    const stage = stageButton.dataset.stage;
    const isNewStage = !exploredStages.has(stage);
    exploredStages.add(stage);

    questStages.forEach((button) => {
      const isActive = button === stageButton;
      button.setAttribute("aria-pressed", String(isActive));
      button.classList.toggle("is-active", isActive);
      button.classList.toggle("is-explored", exploredStages.has(button.dataset.stage));
      button.querySelector(".stage-status").textContent = isActive ? "Current stage" : exploredStages.has(button.dataset.stage) ? "Explored" : "Available";
    });

    const stageCount = exploredStages.size;
    const progress = stageCount * 25;
    questProgressTrack.setAttribute("aria-valuenow", String(progress));
    questProgressFill.style.width = `${progress}%`;
    questProgressLabel.textContent = `${stageCount} of 4 ${stageCount === 1 ? "stage" : "stages"} explored`;
    questXpOutput.textContent = `${stageCount * 25} XP`;

    const briefing = questBriefings[stage];
    document.querySelector("#briefing-level").textContent = `Level ${stage}`;
    document.querySelector("#briefing-xp").textContent = isNewStage ? "+25 XP earned" : "Checkpoint revisited";
    document.querySelector("#briefing-title").textContent = briefing.title;
    document.querySelector("#briefing-copy").textContent = briefing.copy;
    document.querySelector("#quest-briefing").hidden = false;
  });
});

document.querySelectorAll(".match-question").forEach((question) => {
  question.querySelectorAll(".match-choice").forEach((choice) => {
    choice.addEventListener("click", () => {
      const newScore = Number(choice.dataset.score);
      quizSelections.set(question.dataset.question, newScore);
      explorerScoreOutput.textContent = `${[...quizSelections.values()].reduce((total, score) => total + score, 0)} / 30`;

      question.querySelectorAll(".match-choice").forEach((option) => {
        const isSelected = option === choice;
        const isCorrect = Number(option.dataset.score) > 0;
        option.setAttribute("aria-pressed", String(isSelected));
        option.classList.toggle("is-correct", isSelected && isCorrect);
        option.classList.toggle("is-incorrect", isSelected && !isCorrect);
      });
      matchNote.textContent = choice.dataset.note;
      matchNote.classList.toggle("is-correct", newScore > 0);
      matchNote.classList.toggle("is-incorrect", newScore === 0);
    });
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
  if (event.key === "Escape" && !imageLightbox.hidden) {
    closeImageLightbox();
    return;
  }

  if (event.key === "Tab" && !imageLightbox.hidden) {
    event.preventDefault();
    lightboxCloseButton.focus();
    return;
  }

  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    navLinks.classList.remove("is-open");
    menuToggle.focus();
  }
});

document.querySelector("#current-year").textContent = new Date().getFullYear();