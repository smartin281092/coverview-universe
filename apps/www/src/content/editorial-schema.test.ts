import { describe, expect, it } from "vitest";
import { validateEditorial } from "./editorial-schema";
import { editorialProofs } from "./editorial-proofs";

const metadata = {
  slug: "exemple",
  title: "Une page de méthode",
  description: "Une description éditoriale de longueur suffisante.",
  date: "2026-09-06",
  updatedAt: "2026-09-06",
  author: "coverview",
  tags: ["méthode"],
  ogImage: "/og-preview.svg",
  version: "1",
  status: "preview",
  kind: "page",
  sources: [{ label: "Bible produit v1.5 · §4", anchor: "p0138" }],
};

describe("garde éditorial avant génération", () => {
  it("borne une pièce fiscale à ses valeurs vérifiées, sa source et son article", () => {
    const proof = editorialProofs[1];
    const frontmatter = { ...metadata, slug: proof.slug, quantitativeClaims: [proof.claim.id] };
    expect(
      validateEditorial(frontmatter, "# Plafonds\n\n**7’373 CHF**").quantitativeClaims[0]?.source,
    ).toBe(proof.claim.source);
    expect(() => validateEditorial(frontmatter, "# Plafonds\n\n**36’865 CHF**")).toThrow(
      /sans preuve/,
    );
    expect(() => validateEditorial(frontmatter, "# Plafonds\n\n**373 CHF**")).toThrow(
      /sans preuve/,
    );
    expect(() =>
      validateEditorial({ ...frontmatter, slug: "autre-guide" }, "# Plafonds\n\n**7’373 CHF**"),
    ).toThrow(/périmètre/);
    expect(() =>
      validateEditorial(
        { ...frontmatter, quantitativeClaims: [{ ...proof.claim, text: "36’865 CHF" }] },
        "# Plafonds",
      ),
    ).toThrow(/non validée/);
    expect(() =>
      validateEditorial(
        {
          ...frontmatter,
          quantitativeClaims: [{ ...proof.claim, source: "https://example.test" }],
        },
        "# Plafonds",
      ),
    ).toThrow(/non validée/);
  });
  it("exige que les sources externes soient lisibles dans le guide et son miroir", () => {
    const sources = [{ label: "Source officielle", url: editorialProofs[0].claim.source }];
    expect(() => validateEditorial({ ...metadata, sources }, "# Guide")).toThrow(
      /source officielle absente/,
    );
    expect(
      validateEditorial({ ...metadata, sources }, `# Guide\n\n[Source](${sources[0]!.url})`)
        .sources,
    ).toEqual(sources);
  });
  it("refuse une revendication financière sans pièce approuvée, même avec métadonnées complètes", () => {
    for (const claim of ["12 %", "CHF 100", "1’000 CHF", "12 pour cent", "100 francs suisses"]) {
      expect(() => validateEditorial(metadata, `# Résultat\n\n${claim}`)).toThrow(/preuve/);
      expect(() =>
        validateEditorial({ ...metadata, title: `Un résultat de ${claim}` }, "# Résultat"),
      ).toThrow(/preuve/);
    }
    expect(() =>
      validateEditorial({ ...metadata, quantitativeClaims: [{ id: "sans-source" }] }, "# Résultat"),
    ).toThrow();
    expect(() =>
      validateEditorial(
        {
          ...metadata,
          quantitativeClaims: [
            {
              id: "non-approuve",
              text: "12 %",
              source: "https://example.test/preuve",
              date: "2026-09-06",
              currency: "CHF",
              fees: "Net des frais décrits",
              periodStart: "2025-01-01",
              periodEnd: "2025-12-31",
              methodology: "Méthode fictive",
              universe: "Univers fictif",
            },
          ],
        },
        "# Résultat\n\n12 %",
      ),
    ).toThrow(/non validée/);
  });
  it("refuse d'activer une publication, une date invalide ou une fausse signature éditoriale", () => {
    for (const change of [
      { status: "published" },
      { date: "2026-02-30" },
      { updatedAt: "2025-01-01" },
      { author: "personne-non-validee" },
    ])
      expect(() => validateEditorial({ ...metadata, ...change }, "# Page")).toThrow();
  });
  it("exige la structure et le marquage fictif des cas et rapports", () => {
    const body =
      "# Cas fictif\n\n## Situation initiale\n\n## Analyse\n\n## Benchmark\n\n## Décision\n\n## Résultat";
    expect(() => validateEditorial({ ...metadata, kind: "case" }, body)).toThrow(/fictif/);
    expect(validateEditorial({ ...metadata, kind: "case", fictional: true }, body).fictional).toBe(
      true,
    );
    expect(() => validateEditorial({ ...metadata, kind: "report", fictional: true }, body)).toThrow(
      /dix sections/,
    );
  });
  it("refuse du code caché ou un corps non équivalent au miroir Markdown", () => {
    for (const body of [
      "# Page\n\n<script>fetch('/private')</script>",
      "# Page\n\n{secret}",
      "# Page\n\nimport X from './private'",
      "# Page\n\n# Autre titre",
    ])
      expect(() => validateEditorial(metadata, body)).toThrow();
  });
});
