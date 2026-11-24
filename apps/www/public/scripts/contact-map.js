/* global document */
const map = document.querySelector("[data-contact-map]");
map?.querySelector("[data-load-map]")?.addEventListener("click", () => {
  const frame = document.createElement("iframe");
  frame.src = map.dataset.mapUrl;
  frame.title = map.dataset.mapTitle;
  frame.referrerPolicy = "no-referrer";
  frame.loading = "lazy";
  map.replaceChildren(frame);
});
