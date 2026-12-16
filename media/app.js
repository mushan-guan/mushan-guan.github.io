function refreshGallery(page = 0) {
  const input = document.querySelector("#lookup");
  if (!input) return;
  const grp = document.querySelector("[data-filter][aria-pressed=true]").dataset
    .filter;
  const q = input.value.trim().toLowerCase(),
    all = [...document.querySelectorAll(".photo")];
  const found = all.filter(
    (b) =>
      (grp === "all" || grp === b.dataset.set) &&
      b.dataset.key.toLowerCase().includes(q),
  );
  const pages = Math.ceil(found.length / 18),
    nav = document.querySelector(".paging");
  all.forEach((b) => (b.hidden = true));
  found.slice(page * 18, page * 18 + 18).forEach((b) => (b.hidden = false));
  nav.hidden = pages < 2;
  nav.dataset.current = page;
  nav.querySelector("span").textContent = page + 1 + " / " + pages;
  nav.firstElementChild.disabled = page === 0;
  nav.lastElementChild.disabled = page >= pages - 1;
  document.querySelector(".count").textContent =
    document.documentElement.lang === "en"
      ? found.length + " photographs"
      : found.length + " 张照片";
}
document.addEventListener("input", (e) => {
  if (e.target.id === "lookup") refreshGallery();
});
window.addEventListener("hashchange", () => refreshGallery());
refreshGallery();
document.addEventListener("click", async (e) => {
  const button = e.target.closest("button"),
    find = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  if (!button) return;
  if (button.matches(".menu"))
    button.setAttribute("aria-expanded", find("nav").classList.toggle("open"));
  if (button.hasAttribute("data-filter")) {
    all("[data-filter]").forEach((b) =>
      b.setAttribute("aria-pressed", b === button),
    );
    refreshGallery();
  }
  if (button.dataset.page) {
    refreshGallery(
      Number(find(".paging").dataset.current) + Number(button.dataset.page),
    );
    find("#collection").scrollIntoView();
  }
  if (button.dataset.record) {
    let d = find("dialog"),
      p = d.querySelector("img");
    p.src = button.dataset.full || button.querySelector("img").src;
    p.alt = button.querySelector("img").alt;
    d.querySelector("p").replaceChildren(
      button.querySelector("em").cloneNode(true),
      button.querySelector("span").cloneNode(true),
      "© 管牧山 / CC BY-NC",
    );
    d.querySelector("a").href = button.dataset.record;
    d.showModal();
  }
  if (button.matches(".close")) find("dialog").close();
  if (button.dataset.cite) {
    const t = button.textContent;
    try {
      await navigator.clipboard.writeText(button.dataset.cite);
      button.textContent =
        document.documentElement.lang === "en" ? "Copied ✓" : "已复制 ✓";
      setTimeout(() => (button.textContent = t), 1900);
    } catch {
      window.prompt(t, button.dataset.cite);
    }
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelector("nav").classList.remove("open");
    document.querySelector(".menu").setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("click", (event) => {
  const b = event.target.closest(".mapbutton"),
    d = document.querySelector("dialog");
  if (b) {
    d.classList.add("mapview");
    let pic = d.querySelector("img");
    pic.src = b.querySelector("img").src;
    pic.alt = b.querySelector("img").alt;
    d.showModal();
    d.scrollTo(0, 0);
  }
  if (event.target.matches("dialog.mapview img")) {
    const x = event.offsetX / event.target.clientWidth,
      y = event.offsetY / event.target.clientHeight;
    d.classList.toggle("zoom");
    d.scrollTo(
      d.scrollWidth * x - d.clientWidth / 2,
      d.scrollHeight * y - d.clientHeight / 2,
    );
  }
  if (event.target.closest(".jump")) {
    event.preventDefault();
    document.getElementById("collection").scrollIntoView();
  }
});
document.addEventListener(
  "close",
  (e) => {
    if (e.target.tagName === "DIALOG")
      e.target.classList.remove("mapview", "zoom");
  },
  true,
);

async function syncNaturalist() {
  const fields = document.querySelectorAll(".stats b");
  if (fields.length !== 2) return;
  const key = "inat-6364475-v1";
  function render(data) {
    if (
      !data ||
      ![data.observations_count, data.species_count].every(
        (n) => Number.isSafeInteger(n) && n > 0,
      )
    )
      return false;
    fields[0].textContent = data.observations_count.toLocaleString("en-US");
    fields[1].textContent = data.species_count.toLocaleString("en-US");
    return true;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (render(saved) && Date.now() - saved.time < 900000) return;
  } catch {}
  try {
    const response = await fetch(
      "https://api.inaturalist.org/v1/users/6364475",
      { signal: AbortSignal.timeout(20000), cache: "no-cache" },
    );
    if (!response.ok) return;
    const user = (await response.json()).results[0];
    if (user.id === 6364475 && render(user))
      localStorage.setItem(
        key,
        JSON.stringify({
          time: Date.now(),
          observations_count: user.observations_count,
          species_count: user.species_count,
        }),
      );
  } catch {}
}
syncNaturalist();
window.addEventListener("hashchange", syncNaturalist);
setInterval(syncNaturalist, 1800000);
