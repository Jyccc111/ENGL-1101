const progress = document.querySelector(".progress");
let frame = 0;

function updateProgress() {
  frame = 0;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = scrollable > 0 ? window.scrollY / scrollable : 0;
  progress.style.transform = `scaleX(${Math.max(0, Math.min(1, fraction))})`;
  updateStories();
}

function scheduleProgressUpdate() {
  if (!frame) frame = window.requestAnimationFrame(updateProgress);
}

window.addEventListener("scroll", scheduleProgressUpdate, { passive: true });
window.addEventListener("resize", scheduleProgressUpdate);
window.addEventListener("pageshow", scheduleProgressUpdate);
scheduleProgressUpdate();

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!reducedMotion.matches) {
        entry.target.animate(
          [{ opacity: 0.72, transform: "translateY(12px)" },
           { opacity: 1, transform: "translateY(0)" }],
          { duration: 420, easing: "ease-out" }
        );
      }
    }
  });

  document.querySelectorAll(".exhibit-card").forEach((card) => reveal.observe(card));
}

const preview = document.querySelector("#image-preview");

if (typeof preview.showModal === "function") {
  const previewImage = preview.querySelector("img");
  const previewCaption = preview.querySelector("figcaption");

  for (const figure of document.querySelectorAll(".exhibit-image")) {
    const image = figure.querySelector("img");
    const caption = figure.querySelector("figcaption");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "image-trigger";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", `Enlarge photograph: ${image.alt}`);
    image.before(button);
    button.append(image);
    const label = document.createElement("span");
    label.textContent = "Enlarge photograph";
    button.append(label);

    button.addEventListener("click", () => {
      previewImage.src = image.src;
      previewImage.alt = image.alt;
      previewCaption.replaceChildren(...caption.cloneNode(true).childNodes);
      preview.showModal();
    });
  }
}

const stories = [...document.querySelectorAll(".minutes-track")].map((track) => {
  const stage = track.querySelector(".minutes-stage");
  return { track, stage, scenes: [...stage.children], active: -1 };
});
const stickyStory = window.matchMedia("(min-height: 42rem) and (prefers-reduced-motion: no-preference)");

function updateStories() {
  for (const story of stories) {
    const { track, stage, scenes } = story;
    if (!stickyStory.matches) {
      if (story.active === -1) continue;
      track.classList.remove("is-sticky");
      stage.style.removeProperty("background");
      story.fade?.cancel();
      scenes.forEach((scene) => { scene.hidden = false; });
      story.active = -1;
      continue;
    }

    if (!track.getClientRects().length) continue;

    track.classList.add("is-sticky");
    const top = parseFloat(getComputedStyle(stage).top);
    const distance = track.offsetHeight - stage.offsetHeight;
    const progress = distance > 0 && Number.isFinite(top)
      ? (top - track.getBoundingClientRect().top) / distance
      : 0;
    const next = Math.max(0, Math.min(scenes.length - 1, Math.floor(progress * scenes.length)));
    if (next === story.active) continue;

    const incoming = scenes[next];
    const outgoing = scenes[story.active];
    story.fade?.cancel();

    if (outgoing && typeof incoming.animate === "function") {
      stage.style.background = getComputedStyle(outgoing).background;
    }
    scenes.forEach((scene) => { scene.hidden = scene !== incoming; });
    story.active = next;

    if (outgoing && typeof incoming.animate === "function") {
      story.fade = incoming.animate(
        [{ opacity: 0 }, { opacity: 1 }],
        { duration: 560, easing: "ease-in-out" }
      );
      story.fade.onfinish = () => stage.style.removeProperty("background");
    }

    const reading = incoming.querySelector(".minutes-reading");
    const paragraphs = [...reading.querySelectorAll(":scope > p:not([class])")];
    paragraphs.forEach((paragraph, index) => {
      paragraph.animate?.(
        [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 500, delay: index * 160, easing: "ease-out", fill: "backwards" }
      );
    });
  }
}

stickyStory.addEventListener("change", scheduleProgressUpdate);

if (typeof preview.showModal === "function") {
  for (const link of document.querySelectorAll(".minutes-open")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const image = preview.querySelector("img");
      image.src = link.href;
      image.alt = link.dataset.alt;
      preview.querySelector("figcaption").textContent = link.dataset.alt;
      preview.showModal();
    });
  }
}

const hero = document.querySelector(".hero");
const heroToggle = hero.querySelector(".hero-toggle");

function configureHeroMotion() {
  hero.classList.toggle("is-playing", !reducedMotion.matches);
  heroToggle.hidden = reducedMotion.matches;
}

heroToggle.addEventListener("click", () => {
  const paused = hero.classList.toggle("is-paused");
  heroToggle.textContent = paused ? "Play background" : "Pause background";
});

reducedMotion.addEventListener("change", configureHeroMotion);
configureHeroMotion();

function showPage(moveFocus) {
  const hash = window.location.hash;
  const onCover = !hash || hash === "#cover";
  document.body.classList.toggle("cover-view", onCover);
  document.body.classList.toggle("exhibition-view", !onCover);

  if (moveFocus) {
    const heading = document.getElementById(onCover ? "cover-title" : "collection");
    if (onCover || hash === "#collection") {
      heading.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }
  scheduleProgressUpdate();
}

const intro = document.querySelector(".exhibition-intro");
const introCrawl = intro.querySelector(".intro-crawl");
const introToggle = intro.querySelector(".intro-toggle");

function configureIntro() {
  const hash = window.location.hash;
  const play = stickyStory.matches && hash === "#collection";
  if (play === intro.classList.contains("is-crawling")) return;

  intro.classList.toggle("is-crawling", play);
  intro.classList.remove("is-paused");
  introToggle.hidden = !play;
  introToggle.textContent = "Pause introduction";
}

introToggle.addEventListener("click", () => {
  if (introToggle.textContent === "Replay introduction") {
    intro.classList.remove("is-crawling");
    void introCrawl.offsetHeight;
    configureIntro();
    return;
  }
  const paused = intro.classList.toggle("is-paused");
  introToggle.textContent = paused ? "Resume introduction" : "Pause introduction";
});

introCrawl.addEventListener("animationend", () => {
  introToggle.textContent = "Replay introduction";
});

stickyStory.addEventListener("change", configureIntro);
window.addEventListener("hashchange", () => {
  showPage(true);
  configureIntro();
});
showPage(false);
configureIntro();
