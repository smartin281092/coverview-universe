// Shared product packs, indexed by the catalogue's stable product key, like the base model packs.
const assets = import.meta.glob<string>("./supplementary-products/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const images = new Map(
  Object.entries(assets).map(([path, url]) => [
    path
      .split("/")
      .pop()
      ?.replace(/\.webp$/u, ""),
    url,
  ]),
);

export const supplementaryProductImage = (productKey: string) => images.get(productKey);
