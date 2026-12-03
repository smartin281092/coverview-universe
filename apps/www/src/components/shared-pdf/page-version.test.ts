import { describe, expect, it } from "vitest";
import { pageOutdated, pageScripts } from "./page-version";

const page = (sharing: string) =>
  `<body><astro-island uid="a" component-url="/_astro/SiteHeader.B8ZusdyC.js" client="load"></astro-island>
  <main><astro-island uid="b" prefix="r1" component-url="/_astro/PdfSharing.${sharing}.js" component-export="PdfSharing" renderer-url="/_astro/client.CWxwt19H.js" props="{}"></astro-island></main></body>`;

describe("version de la page", () => {
  it("lit les scripts d’îlot nommés par la page, sans les scripts de rendu", () => {
    expect(pageScripts(page("kz8fP7VO"))).toEqual([
      "/_astro/SiteHeader.B8ZusdyC.js",
      "/_astro/PdfSharing.kz8fP7VO.js",
    ]);
    expect(pageScripts("<html><body><p>Maintenance</p></body></html>")).toEqual([]);
  });

  it("signale une page dont un script n’est plus celui que le site sert", () => {
    const loaded = pageScripts(page("_MBjfWYA"));
    expect(pageOutdated(loaded, pageScripts(page("kz8fP7VO")))).toBe(true);
    expect(pageOutdated(loaded, pageScripts(page("_MBjfWYA")))).toBe(false);
  });

  it("ne signale rien quand l’un des deux côtés est inconnu", () => {
    expect(pageOutdated(pageScripts(page("_MBjfWYA")), [])).toBe(false);
    expect(pageOutdated([], pageScripts(page("kz8fP7VO")))).toBe(false);
  });
});
