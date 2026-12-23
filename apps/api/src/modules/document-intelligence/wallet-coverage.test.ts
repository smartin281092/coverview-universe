import { expect, it } from "vitest";
import { walletCoverageChecklist, walletThemes } from "@coverview/contracts";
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
    expect(read("Prime annuelle : CHF 400")).toHaveLength(0);
    expect(
      read([...list, "Garantie libre"].map((label) => label + " : incluse").join("\n")).map(
        (c) => c.risk,
      ),
    ).toEqual([...list, "Garantie libre"]);
  },
);
