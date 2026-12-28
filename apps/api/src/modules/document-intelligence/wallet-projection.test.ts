import { describe, it, expect } from "vitest";
import {
  nitroPolicy,
  walletPreferences,
  walletTermRow,
  walletForecast,
} from "@coverview/contracts";
import { project } from "./wallet-projection.js";
import { withPillarBenefits } from "./wallet-coverage.js";

const at = "2026-06-30";
const settings = walletPreferences.parse({
  profileId: "self",
  revision: 0,
  values: { goalMinor: 5000000, goalYear: 2036 },
});
function make(index: number, kind: "3a" | "3b", bps = 100) {
  const id = "00000000-0000-4000-8000-" + String(index).padStart(12, "0");
  const policy = nitroPolicy.parse({
    profileId: "self",
    id,
    theme: "prevoyance",
    title: kind,
    company: "Test",
    subject: null,
    number: null,
    startsOn: "2021-01-01",
    endsOn: null,
    premium: null,
    annualMinor: null,
    documentIds: [],
    source: "manual",
    state: "active",
  });
  const row = walletTermRow.parse({
    policyId: id,
    revision: 1,
    terms: {
      source: "Relevé annuel",
      assistance: null,
      documentId: null,
      clauses: [],
      pillar: {
        kind,
        asOf: at,
        capitalMinor: 500000,
        totalPaidMinor: 490000,
        monthlyMinor: 10000,
        annualFeeBps: 100,
        waiverMinor: 500,
        deathMinor: 500,
        disabilityMinor: null,
        maturityYear: 2036,
        series: Array.from({ length: 10 }, (_, i) => ({
          year: 2016 + i,
          returnBps: bps,
          paidMinor: null,
          valueMinor: null,
        })),
      },
    },
  });
  return { policy, row };
}
describe("Projection de prévoyance par profil", () => {
  it.each(["3a", "3b"] as const)(
    "respecte une exclusion renommée et distingue le décès accidentel en %s",
    (kind) => {
      const { row } = make(1, kind);
      row.terms.clauses.push(
        { kind: "excluded", risk: "Exonération du paiement des primes", detail: "Exclue", page: 2 },
        { kind: "conditional", risk: "Décès accidentel", detail: "Voir conditions", page: 3 },
      );
      const projected = withPillarBenefits(row);
      expect(projected.terms.clauses.map(({ risk }) => risk)).toEqual([
        "Exonération du paiement des primes",
        "Décès accidentel",
        "Capital décès",
      ]);
      expect(withPillarBenefits(projected)).toEqual(projected);
      expect(row.terms.clauses).toHaveLength(2);
    },
  );
  it("affiche les montants documentés du relevé et conserve les clauses corrigées", () => {
    const { row } = make(1, "3a");
    const correction = {
      kind: "conditional",
      risk: "Capital décès",
      detail: "Voir conditions",
      page: 4,
    } as const;
    row.terms.clauses.push(correction);
    expect(withPillarBenefits(row).terms.clauses).toEqual([
      correction,
      {
        kind: "included",
        risk: "Libération des primes",
        detail: "5 CHF / mois",
        page: null,
        values: [{ label: "Montant", value: "5 CHF / mois" }],
      },
    ]);
    expect(row.terms.clauses).toEqual([correction]);
  });
  it("agrège 3a et 3b, distingue versements, capital et frais et segmente la médiane", () => {
    const a = make(1, "3a"),
      b = make(2, "3b");
    const f = walletForecast.parse(project([a.policy, b.policy], [a.row, b.row], settings, at));
    expect(f.targetMinor).toEqual(Math.round(5000000 * 1.04 ** 10));
    expect(f.medianMinor).toEqual(3160000);
    expect(f.probability).toEqual(0);
    expect(f.extraMinor).toEqual(Math.ceil((f.targetMinor! - 3160000) / 120));
    expect(f.solutions.map((s) => s.contributionMinor)).toEqual([1580000, 1580000]);
    expect(f.solutions[1]?.projected.median.at(-1)).toEqual({
      paidMinor: 1690000,
      valueMinor: 1580000,
      year: 2036,
    });
    expect(f.solutions[0]?.annualBps).toBe(0);
  });
  it("ne fournit aucune probabilité pour un portefeuille incomplet ou un relevé périmé", () => {
    const a = make(1, "3a"),
      b = make(2, "3b");
    b.row.terms.pillar!.asOf = "2025-12-31";
    const f = project([a.policy, b.policy], [a.row, b.row], settings, at);
    expect(f.missing).toEqual([b.policy.id]);
    expect(f.probability).toBeNull();
    expect(f.extraMinor).toBeNull();
    a.row.terms.pillar!.series.splice(2);
    expect(project([a.policy], [a.row], settings, at).samples).toBe(0);
  });
  it("respecte l'échéance anticipée et l'objectif sans inflation", () => {
    const a = make(1, "3b");
    a.row.terms.pillar!.maturityYear = 2027;
    const result = project(
      [a.policy],
      [a.row],
      { ...settings, values: { ...settings.values, inflation: false, goalMinor: 608000 } },
      at,
    );
    expect(result.medianMinor).toBe(608000);
    expect(result.probability).toBe(1);
    expect(result.extraMinor).toBeNull();
  });
  it("ne fabrique pas de moyenne décennale et exclut les contrats échus", () => {
    const a = make(1, "3a"),
      b = make(2, "3b", 1400);
    b.policy.state = "expired";
    a.row.terms.pillar!.series.pop();
    const f = project([a.policy, b.policy], [a.row, b.row], settings, at);
    expect(f.solutions).toHaveLength(1);
    expect(f.solutions[0]?.annualBps).toBeNull();
    expect(f.samples).toEqual(1000);
  });
  it("utilise des années communes et reproduit les trajectoires à données constantes", () => {
    const a = make(1, "3a"),
      b = make(2, "3b");
    for (const p of [a, b]) p.row.terms.pillar!.series[4]!.returnBps = -1500;
    const f = project([a.policy, b.policy], [a.row, b.row], settings, at);
    expect(f.solutions[0]?.projected).toEqual(f.solutions[1]?.projected);
    expect(f).toEqual(project([a.policy, b.policy], [a.row, b.row], settings, at));
    expect(f.solutions[0]!.projected.low.at(-1)!.valueMinor).toBeLessThan(
      f.solutions[0]!.projected.high.at(-1)!.valueMinor,
    );
  });
});

it("compare à budget égal, écarte les années absentes et les produits sous le seuil", () => {
  const a = make(1, "3a"),
    b = make(2, "3b");
  const candidate = {
    name: "Essai",
    source: "Historique de test",
    startingMinor: 500000,
    monthlyNetMinor: 9000,
    feeBps: 100,
    annual: Array.from({ length: 10 }, (_, i) => ({ year: 2016 + i, bps: 1300 })),
  };
  a.row.terms.pillar!.alternatives = [
    candidate,
    { ...candidate, name: "Incomplet", annual: candidate.annual.slice(1) },
    { ...candidate, name: "Hors budget", monthlyNetMinor: 40000 },
    { ...candidate, name: "Sous le seuil", feeBps: 1300 },
  ];
  const result = project(
    [a.policy, b.policy],
    [a.row, b.row],
    { ...settings, values: { ...settings.values, goalMinor: 3800000, inflation: false } },
    at,
  );
  expect(result.probability).toBe(0);
  expect(result.solutions[0]?.alternatives).toMatchObject([{ name: "Essai", probability: 1 }]);
  expect(result.solutions[1]?.alternatives).toEqual([]);
});
