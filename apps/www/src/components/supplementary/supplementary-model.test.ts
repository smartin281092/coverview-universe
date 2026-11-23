import { describe, expect, it } from "vitest";
import type {
  SupplementaryBenefit,
  SupplementaryCatalog,
  SupplementaryProduct,
} from "@coverview/api-client/supplementary-insurance";
import {
  indexCatalog,
  parseSort,
  sortProducts,
  tableBenefit,
  type Sort,
} from "./supplementary-model";

const tag = "dental_treatment";
const benefit = (over: Partial<SupplementaryBenefit> = {}): SupplementaryBenefit => ({
  id: "dental",
  tags: [tag],
  label: "Soins dentaires",
  variant: null,
  coverage: "Prestation synthétique",
  ratePercent: 50,
  maxAmountMinor: 500000,
  maxPeriod: "year",
  unlimited: false,
  waitingPeriod: null,
  conditions: null,
  sourceUrl: null,
  ...over,
});
const product = (key: string, benefits: SupplementaryBenefit[]): SupplementaryProduct => ({
  key,
  name: key,
  insurer: "test",
  category: "dental",
  audience: "all",
  summary: "Jeu de test",
  benefits,
  prerequisites: null,
  variants: [],
  factors: [],
  ageBands: null,
  discounts: null,
  conditionsDoc: null,
  sourceUrls: [],
  tags: benefits.length ? [tag] : [],
  families: [],
  publishedPrices: [],
  priced: false,
});
const catalog: SupplementaryCatalog = {
  id: "test",
  year: 2027,
  retrievedAt: "2026-11-22",
  products: [],
  tags: [{ key: tag, family: "dental", label: "Soins dentaires" }],
  insurers: [
    {
      key: "test",
      name: "Test",
      partner: false,
      website: null,
      calculatorUrl: null,
      bagInsurerId: null,
    },
  ],
  categories: [{ key: "dental", label: "Dentaire" }],
  families: [{ key: "dental", label: "Dentaire" }],
  localities: [],
};
const sorted = (products: SupplementaryProduct[], sort: Sort) =>
  sortProducts(indexCatalog({ ...catalog, products }), products, sort, new Map(), [], null).map(
    (item) => item.key,
  );

describe("table coverage sorting", () => {
  it("sorts actual percentages first, then monetary ceilings, in both directions", () => {
    const products = [
      product("50-large", [benefit()]),
      product("80-small", [benefit({ ratePercent: 80, maxAmountMinor: 200000 })]),
      product("80-large", [benefit({ ratePercent: 80 })]),
      product("100-small", [benefit({ ratePercent: 100, maxAmountMinor: 10000 })]),
    ];
    expect(sorted(products, `coverage:${tag}:desc`)).toEqual([
      "100-small",
      "80-large",
      "80-small",
      "50-large",
    ]);
    expect(sorted(products, `coverage:${tag}:asc`)).toEqual([
      "50-large",
      "80-small",
      "80-large",
      "100-small",
    ]);
    expect(products[0]?.key).toBe("50-large");
  });
  it.each(["asc", "desc"] as const)(
    "keeps missing figures and absent benefits last (%s)",
    (direction) => {
      const products = [
        product("absent", []),
        product("text", [benefit({ ratePercent: null, maxAmountMinor: null })]),
        product("amount", [benefit({ ratePercent: null })]),
        product("zero", [benefit({ ratePercent: 0, maxAmountMinor: 0 })]),
      ];
      expect(sorted(products, `coverage:${tag}:${direction}`)).toEqual([
        "zero",
        "amount",
        "text",
        "absent",
      ]);
    },
  );
  it("sorts ceilings without inventing a rate, and keeps unlimited distinct from unknown", () => {
    const products = [
      product("large", [benefit({ ratePercent: null })]),
      product("small", [benefit({ ratePercent: null, maxAmountMinor: 10000 })]),
      product("unlimited", [
        benefit({ ratePercent: null, unlimited: true, maxAmountMinor: null, maxPeriod: null }),
      ]),
      product("unknown", [benefit({ ratePercent: null, maxAmountMinor: null })]),
    ];
    expect(sorted(products, `coverage:${tag}:desc`)).toEqual([
      "unlimited",
      "large",
      "small",
      "unknown",
    ]);
    expect(sorted(products, `coverage:${tag}:asc`)).toEqual([
      "small",
      "large",
      "unlimited",
      "unknown",
    ]);
  });
  it.each(["asc", "desc"] as const)(
    "groups different periods without annualization or a non-transitive comparison (%s)",
    (direction) => {
      const products = [
        product("day-large", [benefit({ maxAmountMinor: 50000, maxPeriod: "day" })]),
        product("year-small", [benefit({ maxAmountMinor: 100000 })]),
        product("day-small", [benefit({ maxAmountMinor: 5000, maxPeriod: "day" })]),
        product("year-large", [benefit()]),
        product("unknown-period", [benefit({ maxAmountMinor: 900000, maxPeriod: null })]),
      ];
      const expected =
        direction === "asc"
          ? ["day-small", "day-large", "year-small", "year-large", "unknown-period"]
          : ["day-large", "day-small", "year-large", "year-small", "unknown-period"];
      for (const order of [
        products,
        [...products].reverse(),
        [...products.slice(2), ...products.slice(0, 2)],
      ])
        expect(sorted(order, `coverage:${tag}:${direction}`)).toEqual(expected);
    },
  );
  it("uses the displayed guarantee instead of combining separate variants", () => {
    const displayed = benefit({ ratePercent: 50, maxAmountMinor: 10000, variant: "basic" });
    const products = [
      product("multi", [displayed, benefit({ ratePercent: 100, variant: "premium" })]),
      product("single", [benefit({ ratePercent: 80 })]),
    ];
    expect(tableBenefit(products[0]!, tag)).toBe(displayed);
    expect(sorted(products, `coverage:${tag}:desc`)).toEqual(["single", "multi"]);
  });
  it("sorts the entire filtered list before pagination and preserves assistant filtering", () => {
    const products = Array.from({ length: 60 }, (_, i) =>
      product(`p-${i}`, [benefit({ ratePercent: i })]),
    );
    const index = indexCatalog({ ...catalog, products });
    const order = new Map(products.map((item, i) => [item.key, i]));
    const result = sortProducts(index, products, `coverage:${tag}:desc`, new Map(), [], order);
    expect(result.slice(0, 50)[0]?.key).toBe("p-59");
    expect(result.at(-1)?.key).toBe("p-0");
    expect(
      sortProducts(index, products.slice(0, 3), `coverage:${tag}:desc`, new Map(), [], order),
    ).toHaveLength(3);
  });
  it("restores shareable sorts and rejects malformed values", () => {
    expect(parseSort(`coverage:${tag}:asc`)).toBe(`coverage:${tag}:asc`);
    expect(parseSort("name-desc")).toBe("name-desc");
    for (const value of [
      null,
      "nonsense",
      "coverage::asc",
      "coverage:dental:up",
      "coverage:<script>:desc",
    ])
      expect(parseSort(value)).toBe("relevance");
    const products = [product("alpha", []), product("zeta", [])];
    expect(sorted(products, "name-desc")).toEqual(["zeta", "alpha"]);
  });
});
