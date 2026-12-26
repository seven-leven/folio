/** The page's own pieces round a scene: its canvas, rows of buttons, and the Night switch. */

/** Names a renderer's canvas for the stylesheet and for screen readers. */
export function dress(canvas, label) {
  canvas.className = "model-viewer__canvas";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
}

/** A named row for a scene's own buttons, above the page's row. */
export function buttonRow(name, before) {
  const row = document.createElement("div");
  row.className = "model-viewer__row";
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", name);
  before.before(row);
  return row;
}

/** Shows the Night button and lets it switch; the scene reads its aria-pressed on every frame. */
export function nightSwitch(button) {
  if (!button) return;
  button.hidden = false;
  button.addEventListener("click", () =>
    button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true"),
  );
}
