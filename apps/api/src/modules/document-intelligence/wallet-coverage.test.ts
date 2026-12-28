import { expect, it } from "vitest";
import { walletCoverageChecklist, walletCoverageFor, walletThemes } from "@coverview/contracts";
import { readPolicyClauses, withCoverageValues } from "./wallet-coverage.js";

function read(text: string) {
  return readPolicyClauses([{ page: 1, text }]);
}

it("shows amounts under the right benefit, keeping the units and manual edits", () => {
  const clauses = read(
    "RC : incluse\nSomme assurée : 5’000’000 CHF\nFranchise de 500 CHF par événement.\nVol : inclus\nFranchise : 0 CHF\nDélai de carence : 30 jours\nPrestation | Couvert | Plafond\nLunettes | oui | 300 CHF / an",
  );
  const row = {
    revision: 0,
    policyId: "test",
    terms: { clauses, documentId: null, source: "Test", pillar: null, assistance: null },
  };
  const shown = withCoverageValues(row);
  expect(shown.terms.clauses.map((c) => c.values)).toEqual([
    [
      { label: "Somme assurée", value: "5’000’000 CHF" },
      { label: "Franchise", value: "500 CHF par événement" },
    ],
    [
      { label: "Franchise", value: "0 CHF" },
      { label: "Délai de carence", value: "30 jours" },
    ],
    [{ label: "Plafond", value: "300 CHF / an" }],
  ]);
  expect(shown.terms.clauses.map((c) => c.detail)).toEqual(clauses.map((c) => c.detail));
  shown.terms.clauses[0]!.values = [];
  shown.terms.clauses[1]!.values = [{ label: "Franchise annuelle", value: "200 CHF" }];
  expect(withCoverageValues(shown)).toEqual(shown);
});

it("keeps benefits with amount-like names separate from the preceding clause", () => {
  const clauses = read(
    "RC : incluse\nIndemnité journalière : incluse\nMontant : 20 CHF\nCapital de vieillesse : non inclus",
  );
  expect(clauses.map((c) => c.risk)).toEqual([
    "RC",
    "Indemnité journalière",
    "Capital de vieillesse",
  ]);
  expect(clauses[1]?.detail).toBe("Indemnité journalière : incluse\nMontant : 20 CHF");
});

it("keeps the wording, limits, page and status of each explicit item", () => {
  expect(
    readPolicyClauses([
      {
        page: 1,
        text: "Couvertures incluses :\n• Responsabilité civile : CHF 10’000’000\nFranchise : CHF 500\n- Bris de glace\nCouvertures non incluses\n- Assistance",
      },
      {
        page: 2,
        text: "Vol | inclus sous conditions | garage fermé\nExclusions :\n• Courses sur circuit\nPrime annuelle : CHF 900",
      },
    ]),
  ).toEqual([
    {
      kind: "included",
      risk: "Responsabilité civile",
      detail: "Responsabilité civile : CHF 10’000’000\nFranchise : CHF 500",
      page: 1,
    },
    { kind: "included", risk: "Bris de glace", detail: "Bris de glace", page: 1 },
    { kind: "missing", risk: "Assistance", detail: "Assistance", page: 1 },
    {
      kind: "conditional",
      risk: "Vol",
      detail: "Vol | inclus sous conditions | garage fermé",
      page: 2,
    },
    { kind: "excluded", risk: "Courses sur circuit", detail: "Courses sur circuit", page: 2 },
  ]);
});

it("does not turn silence, conflicting clauses, examples or unknown headings into coverage", () => {
  expect(
    read(
      "Objet assuré\nSomme assurée\nPersonne assurée\nVéhicule assuré\nN’est pas inclus\nPrime annuelle",
    ),
  ).toEqual([]);
  expect(
    read("Couvertures incluses\n- Vélo : à confirmer\n- RC : facultative\n- Vol : non couvert"),
  ).toEqual([{ kind: "missing", risk: "Vol", detail: "Vol : non couvert", page: 1 }]);
  expect(
    read(
      "Assistance : à vérifier\nVol : inclus\nVOL : non inclus\nCasco : en option\nExemple : couvert\nObjet assuré : Voiture\nN’est pas couvert\nCouvertures incluses :\n\n• Unrelated",
    ),
  ).toEqual([]);
  expect(
    readPolicyClauses([
      { page: 1, text: "Exclusions" },
      { page: 2, text: "- Annulation" },
    ]),
  ).toEqual([]);
});

it("requires an explicit coverage column to classify yes/no values, never an insured name", () => {
  expect(
    read(
      "Assuré : Nom Test\nTransport : oui\nRisque | Option | Couvert ?\nVol | A | Oui\nIncendie | B | Non\n\nAutre | C | Non",
    ).map((c) => [c.risk, c.kind]),
  ).toEqual([
    ["Vol", "included"],
    ["Incendie", "missing"],
  ]);
  expect(read("Prestation\tIncluse\tPlafond\nVerres\tOui\tCHF 400\nDentaire\t-\tCHF 50")).toEqual([
    {
      kind: "included",
      risk: "Verres",
      detail: "Prestation\tIncluse\tPlafond\nVerres\tOui\tCHF 400",
      page: 1,
    },
  ]);
});

it("preserves distinctions in lists, status columns and explicit statements", () => {
  expect(
    read(
      "Garantie incluse : Frais médicaux\nCouverture non incluse : Bagages\nRapatriement est inclus",
    ).map((c) => [c.risk, c.kind]),
  ).toEqual([
    ["Frais médicaux", "included"],
    ["Bagages", "missing"],
    ["Rapatriement", "included"],
  ]);
  const rows = read(
    "Vol : non compris\nVol : non compris\nTraitements non couverts\nDentaire : inclus sous réserve d’accord\nBris de glace : exclu\nReise | nicht versichert\nDeath benefit: covered\nExclusion : Usage professionnel",
  );
  expect(rows.map((c) => [c.risk, c.kind])).toEqual([
    ["Vol", "missing"],
    ["Traitements", "missing"],
    ["Dentaire", "conditional"],
    ["Bris de glace", "excluded"],
    ["Reise", "missing"],
    ["Death benefit", "included"],
    ["Usage professionnel", "excluded"],
  ]);
});

it.each(walletThemes)(
  "provides a neutral checklist and accepts custom benefits for %s",
  (theme) => {
    const list = walletCoverageChecklist[theme];
    expect(list.length).toBeGreaterThan(0);
    expect(new Set(list).size).toBe(list.length);
    const empty = walletCoverageFor(theme, []);
    expect(empty.suggestions.map((option) => option.risk)).toEqual(list);
    const complete = walletCoverageFor(
      theme,
      list.map((risk) => ({ risk })),
    );
    expect(complete.suggestions).toEqual([]);
    for (const { risk, description, aliases } of empty.suggestions) {
      expect(description.trim().length).toBeGreaterThan(30);
      expect(complete.descriptions.get(risk)).toBe(description);
      const synonyms = walletCoverageFor(
        theme,
        aliases.map((name) => ({ risk: name })),
      );
      for (const name of aliases) expect(synonyms.descriptions.get(name)).toBe(description);
    }
    expect(read("Prime annuelle : CHF 400")).toHaveLength(0);
    expect(
      read([...list, "Garantie libre"].map((label) => label + " : incluse").join("\n")).map(
        (c) => c.risk,
      ),
    ).toEqual([...list, "Garantie libre"]);
  },
);

it("completes existing car policies without re-offering a recorded risk, whatever its status", () => {
  const clauses = [
    { risk: "RC automobile", kind: "included" },
    { risk: "Casco complète", kind: "conditional" },
    { risk: "Assurance accident occupant", kind: "excluded" },
    { risk: "Dégâts de parc", kind: "missing" },
    { risk: "Objets emportés", kind: "excluded" },
    { risk: "Option libre du courtier", kind: "included" },
  ];
  const before = structuredClone(clauses);
  const { suggestions, descriptions } = walletCoverageFor("auto", clauses);
  const risks = suggestions.map((item) => item.risk);
  expect(risks).toEqual(
    expect.arrayContaining(["Protection juridique circulation", "Assistance et dépannage"]),
  );
  for (const label of [
    "Responsabilité civile",
    "Casco partielle",
    "Casco collision",
    "Accidents des occupants",
    "Dommages de parking",
    "Effets personnels",
  ]) {
    expect(risks).not.toContain(label);
  }
  expect(descriptions.has("Option libre du courtier")).toBe(false);
  expect(clauses).toEqual(before);
  expect(walletCoverageFor("auto", []).suggestions).toHaveLength(
    walletCoverageChecklist.auto.length,
  );
});

it("distinguishes flooding, escape of water and fire, including combined labels", () => {
  const { suggestions, descriptions } = walletCoverageFor("menage", [
    { risk: "INCENDIE / événements naturels" },
    { risk: "Vol simple hors du domicile" },
  ]);
  expect(descriptions.get("INCENDIE / événements naturels")).toContain("inondations");
  const risks = suggestions.map((item) => item.risk);
  expect(risks).toEqual(expect.arrayContaining(["Dégâts d’eau", "Vol", "Bris de glace"]));
  for (const name of ["Incendie", "Éléments naturels", "Vol simple hors domicile"])
    expect(risks).not.toContain(name);
});

it("recognises combined breakdown and legal protection without equating theft with personal effects", () => {
  const { recorded } = walletCoverageFor("auto", [
    { risk: "Dépannage y compris protection juridique circulation" },
    { risk: "Vol + Assurance accidents des occupants" },
    { risk: "Bris de glaces PLUS" },
  ]);
  expect(recorded).toEqual(
    new Set([
      "Assistance et dépannage",
      "Protection juridique circulation",
      "Vol",
      "Accidents des occupants",
      "Phares et rétroviseurs",
    ]),
  );
});

it("keeps the death and disability benefits distinct from accident and lump sum riders", () => {
  const { suggestions } = walletCoverageFor("prevoyance", [
    { risk: "Capital en cas d'invalidité" },
    { risk: "Décès accidentel" },
    { risk: "Exonération du paiement des primes" },
  ]);
  const risks = suggestions.map((item) => item.risk);
  expect(risks).toEqual(
    expect.arrayContaining(["Capital décès", "Rente d’invalidité", "Rente de vieillesse"]),
  );
  expect(risks).not.toContain("Libération des primes");
  expect(risks).not.toContain("Décès accidentel");
  expect(risks).not.toContain("Capital invalidité");
});
