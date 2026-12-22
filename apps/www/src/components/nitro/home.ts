import { mountArt } from "./art";

// Keep bookmarks to the previous home page's tools working.
if (["#simuler", "#inflation", "#comprendre", "#resultats", "#methode"].includes(location.hash)) {
  location.replace("/bilan-3e-pilier" + location.hash);
}

const preference = matchMedia("(prefers-reduced-motion: reduce)");
const still = () => preference.matches || document.documentElement.classList.contains("motion-off");
const motion = document.querySelector<HTMLButtonElement>("[data-motion]");
function updateMotion() {
  if (motion) {
    motion.disabled = preference.matches;
    motion.setAttribute("aria-pressed", String(still()));
    motion.querySelector(".motion-icon")!.textContent = still() ? "▷" : "Ⅱ";
    motion.querySelector(".motion-label")!.textContent =
      (still() && !preference.matches ? motion.dataset.resume : motion.dataset.pause) ?? "";
  }
  document.dispatchEvent(new Event("nitro-motion"));
}
motion?.addEventListener("click", () => {
  document.documentElement.classList.toggle("motion-off");
  updateMotion();
});
preference.addEventListener("change", updateMotion);
updateMotion();

const banner = document.querySelector<HTMLElement>(".n-banner");
const bar = document.querySelector(".n-bar");
if (banner && bar) {
  const pin = () =>
    bar.classList.toggle("is-pinned", scrollY >= banner.offsetTop + banner.offsetHeight - 20);
  window.addEventListener("scroll", pin, { passive: true });
  window.addEventListener("resize", pin);
  pin();
}

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const id = target.closest<HTMLElement>("[data-open]")?.dataset.open;
  if (id) {
    const dialog = document.getElementById(id);
    if (dialog instanceof HTMLDialogElement) {
      event.preventDefault();
      dialog.showModal();
      dialog.scrollTop = 0;
    }
  }
  target.closest("[data-close]")?.closest("dialog")?.close();
  if (target instanceof HTMLDialogElement) {
    const box = target.getBoundingClientRect();
    if (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
      target.close();
  }
});

const calculator = document.querySelector<HTMLElement>("#assurances .estimate");
const format = new Intl.NumberFormat("fr-CH", { maximumFractionDigits: 2 });
calculator?.addEventListener("input", () => {
  const monthly = calculator.querySelector<HTMLInputElement>("#mensuel");
  const annual = calculator.querySelector<HTMLInputElement>("#annuel");
  const output = calculator.querySelector("output");
  if (!monthly || !annual || !output) return;
  const total = 12 * Number(monthly.value) + Number(annual.value);
  output.value =
    monthly.validity.valid && annual.validity.valid && Number.isFinite(total)
      ? format.format(total) + " CHF"
      : (calculator.dataset.error ?? "");
});

const counters = document.querySelector(".n-bars");
if (counters) {
  const observer = new IntersectionObserver((records) => {
    if (!records.some((item) => item.isIntersecting)) return;
    observer.disconnect();
    const start = performance.now();
    const stats = counters.querySelectorAll<HTMLElement>("[data-count]");
    function step(now: number) {
      const progress = still() ? 1 : Math.min(1, Math.max(0, (now - start) / 1250));
      for (const stat of stats) {
        const amount = Number(stat.dataset.count);
        stat.textContent = String(Math.round(amount * (1 - (1 - progress) ** 3))).padStart(
          String(amount).length,
          "0",
        );
      }
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
  observer.observe(counters);
}

function profiles(root: HTMLElement) {
  const cards = root.querySelector<HTMLElement>(".n-cv-doors");
  const art = root.querySelector<HTMLElement>(".n-cv-mark");
  const person = art?.querySelector<HTMLImageElement>(".n-cv-person");
  if (!cards || !art || !person) return;
  const links = [...cards.querySelectorAll<HTMLAnchorElement>(".n-profile-card")];
  const linked = () => links.find((link) => link.hash === location.hash);
  let chosen = linked() ?? links[0];
  let transition: Animation | undefined;
  const show = (link?: HTMLAnchorElement) => {
    if (!link || document.body.hasAttribute("data-cv-composing")) return;
    const image = link.querySelector("img");
    art.dataset.skin = link.hash.slice(1);
    if (!image || image.src === person.src) return;
    transition?.cancel();
    person.src = image.src;
    if (!still())
      transition = person.animate(
        [
          { opacity: 0.12, transform: "translate(3%,3%) scale(.975)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 310, easing: "cubic-bezier(.18,.75,.27,1)" },
      );
  };
  const select = (link?: HTMLAnchorElement) => {
    if (!link) return;
    chosen = link;
    for (const card of links) {
      if (card === link) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
    }
    show(link);
  };
  for (const link of links) {
    link.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") show(link);
    });
    link.addEventListener("focus", () => show(link));
    link.addEventListener("click", () => select(link));
  }
  cards.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "touch")
      show(links.find((link) => link.matches(":focus-visible")) ?? chosen);
  });
  cards.addEventListener("focusout", (e) => {
    if (!(e.relatedTarget instanceof Node && cards.contains(e.relatedTarget))) show(chosen);
  });
  let start: Touch | undefined;
  art.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : undefined;
    },
    { passive: true },
  );
  art.addEventListener("touchcancel", () => {
    start = undefined;
  });
  art.addEventListener(
    "touchend",
    (e) => {
      const end = e.changedTouches[0];
      if (!start || !end || !chosen) return;
      const dx = end.clientX - start.clientX,
        dy = end.clientY - start.clientY;
      start = undefined;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4)
        select(links[(links.indexOf(chosen) + links.length - Math.sign(dx)) % links.length]);
    },
    { passive: true },
  );
  window.addEventListener("hashchange", () => select(linked()));
  select(chosen);
}
const hero = document.querySelector<HTMLElement>(".n-hero");
if (hero) {
  profiles(hero);
  // The CSS silhouette stays visible if WebGL or the skin is unavailable.
  void mountArt(hero, still).catch(() => hero.classList.add("art-fallback"));
}
