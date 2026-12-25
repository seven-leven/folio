// The twelve-week chart on sem5-build.html: the slider picks a week, a trade's
// name picks that trade, and the picture shows the house as it stands by then.
(() => {
  const root = document.querySelector("[data-weeks]");
  if (!root) return;
  const slider = root.querySelector("input[type=range]");
  const chart = root.querySelector(".bd-chart");
  const pictures = [...root.querySelectorAll("[data-trade]")];
  const trades = [...root.querySelectorAll("[data-pick]")].map((button) => ({
    button,
    name: button.firstChild.textContent,
    from: Number(button.dataset.from),
    to: Number(button.dataset.to),
    say: button.dataset.say,
  }));
  const weekNumber = root.querySelector("[data-week]");
  const when = root.querySelector("[data-when]");
  const what = root.querySelector("[data-what]");

  // The house at the end of that week. Deck, walls and floors all start in week 5
  // and only the deck finishes in it, so a trade counts once it is done, or
  // from its first week if nothing else is newer.
  const pictureFor = (week) => {
    const done = trades.findLastIndex((t) => t.to <= week);
    const begun = trades.findIndex((t) => t.from <= week && week < t.to);
    return begun > done ? (done < 0 || trades[begun].from > trades[done].to ? begun : done) : done;
  };

  function show(week, picked) {
    const n = picked ?? pictureFor(week);
    const working = trades.filter((t) => t.from <= week && week <= t.to);
    slider.value = week;
    weekNumber.textContent = week;
    slider.setAttribute("aria-valuetext", `Week ${week}`);
    chart.style.setProperty("--week", week);
    pictures.forEach((img, i) => {
      img.classList.toggle("is-on", i === n);
      img.setAttribute("aria-hidden", String(i !== n));
    });
    trades.forEach((t) => {
      t.button.setAttribute("aria-pressed", String(picked === undefined ? working.includes(t) : t === trades[n]));
    });
    if (picked !== undefined) {
      const { name, from, to, say } = trades[n];
      when.textContent = `${from === to ? `Week ${from}` : `Weeks ${from}–${to}`}: ${name}`;
      what.textContent = say;
    } else if (working.length) {
      when.textContent = `Week ${week}: ${working.map((t) => t.name).join(", ")}`;
      what.textContent = trades[n].say;
    } else {
      when.textContent = `Week ${week}`;
      what.textContent = "No trade is booked this week. The roof starts in week 10.";
    }
  }

  slider.addEventListener("input", () => show(Number(slider.value)));
  trades.forEach((t, i) => {
    t.button.addEventListener("click", () => show(t.to, i));
  });
  show(1);
})();
