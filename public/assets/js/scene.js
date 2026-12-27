/**
 * The 3D scenes on project pages (src/components/Scene.astro, and Model.astro for Semester 1). three.js and the scene
 * load only when the visitor presses the button, or straight away from a link such as sem5.html?3d#model.
 * ?3d=section opens it already sliced; Semesters 1, 2 and 6 open any of their views by name, such as ?3d=footing,
 * ?3d=night or ?3d=walk. Every scene is a folder in scenes/, laid out alike: see tools/scenes/README.md.
 */
const asked = new URLSearchParams(location.search).get("3d");
for (const fig of document.querySelectorAll("[data-scene]")) {
  const button = /** @type {HTMLButtonElement} */ (fig.querySelector("[data-mv-load]"));
  button.addEventListener("click", () => start(fig), { once: true });
  if (asked !== null) button.click();
}

async function start(fig) {
  const status = fig.querySelector("[data-mv-status]");
  const stage = fig.querySelector(".model-viewer__stage");
  const slider = fig.querySelector("[data-scene-slice]");
  const say = (text) => {
    status.textContent = text;
  };
  fig.classList.add("is-loading");
  say("Loading the scene…");
  try {
    const { start: open } = await import(`./scenes/${fig.dataset.scene}/index.js`);
    if (slider && asked === "section") slider.value = 1;
    await open({
      fig,
      stage,
      slider,
      say,
      label: fig.dataset.label,
      note: fig.querySelector("[data-mv-note]"),
      buttons: fig.querySelector(".model-viewer__bar"), // a scene may put rows of its own above it
      playButton: fig.querySelector("[data-mv-play]"), // these two only where the scene tells a story
      wholeButton: fig.querySelector("[data-mv-whole]"),
      nightButton: fig.querySelector("[data-mv-night]"), // shown by the scenes that have a night
      tiltButton: fig.querySelector("[data-mv-tilt]"), // shown on phones
    });
  } catch (error) {
    console.error(error);
    fig.classList.replace("is-loading", "is-failed");
    say(fig.dataset.failed ?? "The 3D scene couldn't open here. The picture above shows it.");
    return;
  }
  fig.classList.remove("is-loading");
  fig.classList.add("is-live");
  say("");
  const full = fig.querySelector("[data-mv-full]");
  // Semester 1 has its own full screen button, with a way back
  if (full.hidden && stage.requestFullscreen) {
    full.hidden = false;
    full.addEventListener("click", () => stage.requestFullscreen());
  }
}
