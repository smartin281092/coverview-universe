// Pièces officielles consultées le 23 novembre 2026. Revue du sens et calculs :
// roadmap/plans/fiscal-guides-2027.plan.md. Ce registre n'autorise pas la publication.
export const editorialProofs = [
  {
    slug: "articles/deductions-3b-geneve-2027",
    claim: {
      id: "ge-3b-2027",
      text: "2’362 CHF ; 4’724 CHF ; 3’544 CHF ; 5’316 CHF ; 7’088 CHF ; 966 CHF ; 1’450 CHF ; 1’932 CHF",
      source: "https://test.silgeneve.ch/legis/program/books/avenir/htm/D308p05.htm",
      date: "2026-10-14",
      currency: "CHF",
      fees: "Sans objet : plafonds de déduction fiscale, pas un rendement.",
      periodStart: "2027-01-01",
      periodEnd: "2027-12-31",
      methodology:
        "RCEPF art. 8 : bases 2362/3544, doublement ou facteur 1,5 selon affiliation ; suppléments explicites 966/1450 et double de 966 = 1932. Art. 20 : entrée en vigueur.",
      universe:
        "ICC Genève ; primes d'assurance-vie et intérêts échus des capitaux d'épargne ; LIPP art. 31 d et charges de famille légales.",
    },
  },
  {
    slug: "articles/deductions-3a-2027",
    claim: {
      id: "ch-3a-2027",
      text: "7’373 CHF ; 36’864 CHF ; 20 %",
      source: "https://www.ge.ch/taux-donnees-fiscales/deduction-cotisations-au-3e-pilier",
      date: "2026-11-09",
      currency: "CHF",
      fees: "Sans objet : cotisations ordinaires déductibles, pas un rendement.",
      periodStart: "2027-01-01",
      periodEnd: "2027-12-31",
      methodology:
        "Ligne 2027 du tableau officiel et note sur le revenu déterminant ; affiliation au 2e pilier, art. 7 OPP 3.",
      universe:
        "Prévoyance individuelle liée ; plafond annuel ordinaire par personne, impôt fédéral direct et impôts cantonaux et communaux.",
    },
  },
] as const;
