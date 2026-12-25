/**
 * The drawn 3D scenes on project pages (src/components/Scene.astro). three.js and the scene load only
 * when the visitor presses the button, or straight away from a link such as sem5.html?3d#model
 * (?3d=section opens it already sliced; Semester 2 opens any of its views by name, such as ?3d=footing, and Semester 6 does too: walk, shops, section, court, night).
 */
const scenes = {
  sem2: () => import("./scenes/sem2.js"),
  sem3: () => import("./scenes/sem3.js"),
  sem4: () => import("./scenes/sem4.js"),
  sem5: () => import("./scenes/sem5.js"),
  sem6: () => import("./scenes/sem6.js"),
};

const asked = new URLSearchParams(location.search).get("3d");
for (const fig of document.querySelectorAll("[data-scene]")) {
  const button = fig.querySelector("[data-mv-load]");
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
    const { start: open } = await scenes[fig.dataset.scene]();
    if (asked === "section") slider.value = 1;
    await open({
      stage,
      slider,
      say,
      label: fig.dataset.label,
      tilt: fig.querySelector("[data-mv-tilt]"),
      note: fig.querySelector("[data-mv-note]"),
      play: fig.querySelector("[data-mv-play]"), // these two only where the scene tells a story
      whole: fig.querySelector("[data-mv-whole]"),
      bar: fig.querySelector(".model-viewer__bar"), // a scene may put rows of its own above it
      night: fig.querySelector("[data-mv-night]"), // shown by the scenes that have a night
    });
  } catch (error) {
    console.error(error);
    fig.classList.replace("is-loading", "is-failed");
    say("The 3D scene couldn't open here. The picture above shows it.");
    return;
  }
  fig.classList.remove("is-loading");
  fig.classList.add("is-live");
  say("");
  const full = fig.querySelector("[data-mv-full]");
  if (stage.requestFullscreen) {
    full.hidden = false;
    full.addEventListener("click", () => stage.requestFullscreen());
  }
}
