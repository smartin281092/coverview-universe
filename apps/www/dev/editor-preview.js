/* global window, document, requestAnimationFrame */
// Preserve the unedited page for the editor's responsive srcdoc canvas.
if (window === window.top && !new URLSearchParams(window.location.search).has("apercu")) {
  window.cvSourceMaquette = "<!doctype html>" + document.documentElement.outerHTML;
}

// Let React finish hydrating the original attributes before adding editor identifiers.
window.cvEditorReady = (async () => {
  const islands = [...document.querySelectorAll('main astro-island[client="load"]')];
  if (!islands.length) return;
  await Promise.all(
    islands.map(
      (island) =>
        new Promise((resolve) => {
          if (!island.hasAttribute("ssr")) return resolve();
          const timeout = setTimeout(resolve, 5000);
          island.addEventListener(
            "astro:hydrate",
            () => {
              clearTimeout(timeout);
              resolve();
            },
            { once: true },
          );
        }),
    ),
  );
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
})();
