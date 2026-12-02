import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import { describe, expect, it } from "vitest";
import {
  supplementaryBenefitSchema,
  supplementaryComparisonInputSchema,
  supplementaryComparisonSchema,
  type SupplementaryBenefit,
  type SupplementaryCatalog,
  type SupplementaryProduct,
} from "@coverview/contracts/supplementary-insurance";
import { compareSupplementaryBenefits } from "./supplementary.comparison.js";
import { registerSupplementaryComparison } from "./supplementary.comparison-route.js";

const benefit = (over: Partial<SupplementaryBenefit> = {}) =>
  supplementaryBenefitSchema.parse({
    id: "b",
    tags: ["glasses_lenses"],
    label: "Lunettes",
    variant: null,
    coverage: "Garantie du jeu de test",
    ratePercent: 90,
    maxAmountMinor: 20000,
    maxPeriod: "year",
    unlimited: false,
    waitingPeriod: null,
    conditions: null,
    sourceUrl: null,
    ...over,
  });
const product = (key: string, benefits: SupplementaryBenefit[]): SupplementaryProduct => ({
  key,
  benefits,
  name: key,
  insurer: "test",
  category: "ambulatory_bundle",
  audience: "all",
  summary: "Jeu de test",
  prerequisites: null,
  variants: [],
  factors: [],
  ageBands: null,
  discounts: null,
  conditionsDoc: null,
  sourceUrls: [],
  tags: ["glasses_lenses"],
  families: ["vision"],
  publishedPrices: [],
  priced: false,
});
const catalog = (products: SupplementaryProduct[]): SupplementaryCatalog => ({
  id: "test-catalog",
  year: 2027,
  retrievedAt: "2026-11-22",
  products,
  tags: [{ key: "glasses_lenses", family: "vision", label: "Lunettes" }],
  insurers: [],
  categories: [],
  families: [],
  localities: [],
});
const compare = (benefits: SupplementaryBenefit[][]) => {
  const data = catalog(benefits.map((items, i) => product(`p${i}`, items)));
  return supplementaryComparisonSchema.parse(
    compareSupplementaryBenefits(data, {
      products: data.products.map((item) => ({ key: item.key, variant: null })),
    }),
  ).rows[0];
};

describe("per-row supplementary comparison", () => {
  it("highlights a dominating benefit, preserving ties among up to four products", () => {
    expect(compare([[benefit()], [benefit({ maxAmountMinor: 30000 })]])).toMatchObject({
      status: "best",
      productKeys: ["p1"],
      basis: "rate_limit",
    });
    expect(
      compare([[benefit()], [benefit()], [benefit({ maxAmountMinor: 10000 })], []]),
    ).toMatchObject({
      status: "tie",
      productKeys: ["p0", "p1"],
    });
    expect(
      compare([[benefit()], [benefit({ unlimited: true, maxAmountMinor: null })]]),
    ).toMatchObject({
      status: "best",
      productKeys: ["p1"],
    });
  });
  it("names the figure compared when only rates or only limits are known", () => {
    expect(
      compare([
        [benefit({ ratePercent: null })],
        [benefit({ ratePercent: null, maxAmountMinor: 30000 })],
      ]),
    ).toMatchObject({ status: "best", basis: "limit" });
    expect(
      compare([
        [benefit({ maxAmountMinor: null })],
        [benefit({ maxAmountMinor: null, ratePercent: 100 })],
      ]),
    ).toMatchObject({ status: "best", basis: "rate" });
    // A real zero rate is not missing information.
    expect(compare([[benefit({ ratePercent: 0 })], [benefit()]])).toMatchObject({
      productKeys: ["p1"],
    });
  });
  it("keeps real rate/ceiling trade-offs neutral and uses rates alone across different periods", () => {
    expect(
      compare([[benefit()], [benefit({ ratePercent: 75, maxAmountMinor: 50000 })]])?.status,
    ).toBe("incomparable");
    expect(
      compare([[benefit()], [benefit({ maxPeriod: "3_years", maxAmountMinor: 90000 })]]),
    ).toMatchObject({ status: "tie", basis: "rate", productKeys: ["p0", "p1"] });
    expect(compare([[benefit({ maxPeriod: null })], [benefit()]])).toMatchObject({
      status: "tie",
      basis: "rate",
    });
    expect(
      compare([
        [benefit()],
        [benefit({ ratePercent: 75, maxPeriod: "3_years", maxAmountMinor: 90000 })],
      ]),
    ).toMatchObject({ status: "best", basis: "rate", productKeys: ["p0"] });
  });
  it.each([
    { conditions: "Accidents uniquement" },
    { waitingPeriod: "12 mois" },
    { label: "Lunettes pour enfants" },
    { tags: ["other", "glasses_lenses"] },
  ])("compares the figures even when wording or conditions differ: %j", (over) => {
    expect(compare([[benefit()], [benefit({ ...over, maxAmountMinor: 30000 })]])).toMatchObject({
      status: "best",
      basis: "rate_limit",
      productKeys: ["p1"],
    });
  });
  it("uses only the common known dimension, without guessing missing figures", () => {
    expect(compare([[benefit()], [benefit({ ratePercent: null })]])).toMatchObject({
      status: "tie",
      basis: "limit",
    });
    expect(
      compare([[benefit()], [benefit({ maxAmountMinor: null, ratePercent: 25 })]]),
    ).toMatchObject({ status: "best", basis: "rate", productKeys: ["p0"] });
    expect(
      compare([[benefit({ ratePercent: null })], [benefit({ maxAmountMinor: null })]])?.status,
    ).toBe("incomparable");
  });
  it("distinguishes the only recorded product from a numeric winner; never sums sub-benefits", () => {
    expect(compare([[benefit(), benefit({ id: "b2" })], []])).toMatchObject({
      status: "only",
      productKeys: ["p0"],
      basis: null,
    });
    expect(compare([[benefit(), benefit({ id: "b2" })], [benefit()]])).toMatchObject({
      status: "tie",
      productKeys: ["p0", "p1"],
    });
    expect(
      compare([
        [benefit({ maxAmountMinor: null, ratePercent: null })],
        [benefit({ maxAmountMinor: null, ratePercent: null })],
      ])?.status,
    ).toBe("incomparable");
  });
  it("compares multiple sub-benefits without inventing a combined rate and ceiling", () => {
    expect(
      compare([
        [
          benefit({ ratePercent: 90, maxAmountMinor: 20000 }),
          benefit({ id: "b2", ratePercent: 50, maxAmountMinor: 50000 }),
        ],
        [
          benefit({ ratePercent: 75, maxAmountMinor: 20000 }),
          benefit({ id: "b3", ratePercent: 75, maxAmountMinor: 10000 }),
        ],
      ]),
    ).toMatchObject({ status: "best", basis: "rate_limit", productKeys: ["p0"] });
    expect(
      compare([
        [
          benefit({ ratePercent: 90, maxAmountMinor: 10000 }),
          benefit({ id: "b2", ratePercent: 50, maxAmountMinor: 50000 }),
        ],
        [benefit({ ratePercent: 75, maxAmountMinor: 30000 })],
      ])?.status,
    ).toBe("incomparable");
  });
  it("honors variants while treating prerequisites as separate from the numeric indicator", () => {
    const p0 = product("p0", [benefit()]);
    const p1 = product("p1", [benefit({ variant: "plus", maxAmountMinor: 30000 })]);
    p1.variants = [{ key: "plus", name: "Plus", description: "" }];
    const data = catalog([p0, p1]);
    const input = {
      products: [
        { key: "p0", variant: null },
        { key: "p1", variant: null as string | null },
      ],
    };
    expect(compareSupplementaryBenefits(data, input).rows[0]?.status).toBe("incomparable");
    input.products[1]!.variant = "plus";
    expect(compareSupplementaryBenefits(data, input).rows[0]?.productKeys).toEqual(["p1"]);
    p1.prerequisites = "Avec un autre produit obligatoire";
    expect(compareSupplementaryBenefits(data, input).rows[0]?.productKeys).toEqual(["p1"]);
    input.products[1]!.variant = "unknown";
    expect(() => compareSupplementaryBenefits(data, input)).toThrow(
      "SUPPLEMENTARY_VARIANT_UNKNOWN",
    );
    input.products[1]!.key = "unknown";
    expect(() => compareSupplementaryBenefits(data, input)).toThrow(
      "SUPPLEMENTARY_PRODUCT_UNKNOWN",
    );
  });
});

describe("comparison public transport", () => {
  it("validates inputs, bounds requests and returns no-store on the anonymous route", async () => {
    const app = Fastify();
    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);
    await app.register(rateLimit);
    const data = catalog([
      product("a", [benefit()]),
      product("b", [benefit({ maxAmountMinor: 30000 })]),
    ]);
    registerSupplementaryComparison(app, () => Promise.resolve(data));
    const input = {
      products: [
        { key: "a", variant: null },
        { key: "b", variant: null },
      ],
    };
    try {
      const response = await app.inject({
        method: "POST",
        url: "/supplementary-insurance/comparison",
        payload: input,
      });
      expect(response.statusCode).toBe(200);
      expect(response.headers["cache-control"]).toBe("no-store");
      expect(supplementaryComparisonSchema.parse(response.json()).rows[0]?.productKeys).toEqual([
        "b",
      ]);
      for (const payload of [
        { products: [input.products[0], input.products[0]] },
        { products: Array(5).fill(input.products[0]) },
        { ...input, unknown: true },
      ]) {
        expect(supplementaryComparisonInputSchema.safeParse(payload).success).toBe(false);
        expect(
          (
            await app.inject({
              method: "POST",
              url: "/supplementary-insurance/comparison",
              payload,
            })
          ).statusCode,
        ).toBe(400);
      }
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/supplementary-insurance/comparison",
            payload: { products: [{ key: "x", variant: null }, input.products[0]] },
          })
        ).statusCode,
      ).toBe(422);
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/supplementary-insurance/comparison",
            payload: { text: "x".repeat(3000) },
          })
        ).statusCode,
      ).toBe(413);
      let limited = false;
      for (let attempt = 0; attempt < 61; attempt++) {
        const result = await app.inject({
          method: "POST",
          url: "/supplementary-insurance/comparison",
          payload: input,
        });
        if (result.statusCode === 429) {
          limited = true;
          break;
        }
      }
      expect(limited).toBe(true);
    } finally {
      await app.close();
    }
  });
});
