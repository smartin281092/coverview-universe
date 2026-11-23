import { describe, expect, it } from "vitest";
import {
  supplementaryAssistantInputSchema,
  supplementaryAssistantResultSchema,
  type SupplementaryAssistantNeed,
  type SupplementaryBenefit,
  type SupplementaryCatalog,
  type SupplementaryPrice,
  type SupplementaryProduct,
} from "@coverview/contracts/supplementary-insurance";
import type { LlmTextProvider } from "../../platform/llm-provider.js";
import { runAssistant } from "./supplementary.assistant.js";
import { interpretWithRules } from "./supplementary.interpret.js";
import { createLlmInterpreter } from "./supplementary.llm.js";
import { compatiblePack, packRequirements } from "./supplementary.pack-rules.js";
import { buildAssistantPacks } from "./supplementary.packs.js";
import { buildCatalogIndex } from "./supplementary.ranking.js";

// Synthetic products and premiums: no personal anecdote and no external model call.
const psy = "psychotherapy_non_medical",
  room = "hospital_room_upgrade",
  glasses = "glasses_lenses",
  dental = "dental_treatment";
const needs: SupplementaryAssistantNeed[] = [
  { tag: psy, priority: "required" },
  { tag: room, priority: "required" },
  { tag: glasses, priority: "optional" },
  { tag: dental, priority: "ignored" },
];
const benefit = (tag: string, over: Partial<SupplementaryBenefit> = {}): SupplementaryBenefit => ({
  id: tag,
  tags: [tag],
  label: tag,
  variant: null,
  coverage: "Prestation synthétique",
  ratePercent: 80,
  maxAmountMinor: 50000,
  maxPeriod: "year",
  unlimited: false,
  waitingPeriod: null,
  conditions: null,
  sourceUrl: null,
  ...over,
});
const product = (
  key: string,
  category: string,
  tags: string[],
  over: Partial<SupplementaryProduct> = {},
): SupplementaryProduct => ({
  key,
  name: key,
  insurer: "a",
  category,
  audience: "all",
  summary: "Jeu de test",
  benefits: tags.map((tag) => benefit(tag)),
  prerequisites: null,
  variants: [],
  factors: [],
  ageBands: null,
  discounts: null,
  conditionsDoc: null,
  sourceUrls: [],
  tags,
  families: [],
  publishedPrices: [],
  priced: true,
  ...over,
});
const catalog = (products: SupplementaryProduct[] = []): SupplementaryCatalog => ({
  id: "test",
  year: 2027,
  retrievedAt: "2026-11-22",
  products,
  tags: [
    psy,
    room,
    glasses,
    dental,
    "hospital_flex",
    "hospital_semi_private",
    "hospital_private",
    "hospital_general_ch",
  ].map((key) => ({ key, family: key.startsWith("hospital") ? "hospital" : key, label: key })),
  insurers: [...new Set(["a", ...products.map((item) => item.insurer)])].map((key) => ({
    key,
    name: key,
    partner: false,
    website: null,
    calculatorUrl: null,
    bagInsurerId: null,
  })),
  categories: ["ambulatory_bundle", "hospital", "dental", "vision"].map((key) => ({
    key,
    label: key,
  })),
  families: [],
  localities: [{ canton: "VD", postalCode: "1003", locality: "Lausanne" }],
});
const price = (
  productKey: string,
  minMinor: number,
  over: Partial<SupplementaryPrice> = {},
): SupplementaryPrice => ({
  productKey,
  variant: "",
  option: "",
  accident: null,
  minMinor,
  maxMinor: minMinor,
  note: null,
  ...over,
});
const build = (
  products: SupplementaryProduct[],
  prices: SupplementaryPrice[],
  wanted = needs,
  budget: number | null = 5000,
) => buildAssistantPacks(buildCatalogIndex(catalog(products)), wanted, prices, 37, [], budget);

describe("grouped needs interpretation", () => {
  it("keeps psy and hospital comfort required, glasses optional and dental ignored", () => {
    const result = interpretWithRules(
      "Le dentaire n’est pas une priorité. Les lunettes coûtent cher mais pourquoi pas. Surtout les suivis psy et une prestation plus sympa qu’une chambre à 10 si je suis hospitalisé, autour des 50.-.",
      catalog(),
    );
    expect(result.needs).toEqual(expect.arrayContaining(needs));
    expect(result.needs).toHaveLength(4);
    expect(result.tags).not.toContain(dental);
    expect(result.tags).not.toContain("hospital_general_ch");
    expect(result.maxMonthlyMinor).toBe(5000);
    expect(result.birthYear).toBeNull();
    expect(result.child).toBe(false);
  });
  it("limits a negation to its need and does not treat low expense as refusal", () => {
    expect(interpretWithRules("Pas de dentaire mais lunettes et psy", catalog()).needs).toEqual([
      { tag: dental, priority: "ignored" },
      { tag: glasses, priority: "required" },
      { tag: psy, priority: "required" },
    ]);
    expect(
      interpretWithRules("Les dents ne coûtent pas trop cher", catalog()).needs,
    ).toContainEqual({ tag: dental, priority: "required" });
    expect(interpretWithRules("Pas de chambre commune, suivi psy", catalog()).tags).toContain(room);
  });
});

describe("same-insurer product packs", () => {
  const ambulatory = product("a-ambulatory", "ambulatory_bundle", [psy, glasses]);
  const hospital = product("a-hospital", "hospital", ["hospital_flex"]);
  it("adds real premiums and shows optional coverage without buying ignored dental", () => {
    const packs = build(
      [ambulatory, hospital, product("a-dental", "dental", [dental])],
      [price(ambulatory.key, 1800), price(hospital.key, 2500), price("a-dental", 500)],
    );
    expect(packs).toHaveLength(1);
    expect(packs[0]).toMatchObject({
      insurer: "a",
      minMonthlyMinor: 4300,
      maxMonthlyMinor: 4300,
      budgetStatus: "within",
      matchedTags: [psy, room, glasses],
      missingRequiredTags: [],
      missingOptionalTags: [],
    });
    expect(packs[0]!.items.map((item) => item.productKey)).toEqual(
      expect.arrayContaining([ambulatory.key, hospital.key]),
    );
    expect(packs[0]!.items).toHaveLength(2);
    expect(packs[0]!.costNotice).toContain("participation aux coûts");
  });
  it("never combines insurers to pretend both priorities are covered", () => {
    const other = { ...hospital, insurer: "b" };
    const packs = build([ambulatory, other], [price(ambulatory.key, 1800), price(other.key, 2500)]);
    expect(packs).toHaveLength(2);
    expect(
      packs.every((pack) => pack.items.length === 1 && pack.missingRequiredTags.length === 1),
    ).toBe(true);
  });
  it("uses the whole sex range to assess the budget, and never publishes a partial total", () => {
    expect(
      build(
        [ambulatory, hospital],
        [price(ambulatory.key, 1800, { maxMinor: 2600 }), price(hospital.key, 2500)],
      )[0],
    ).toMatchObject({ minMonthlyMinor: 4300, maxMonthlyMinor: 5100, budgetStatus: "range" });
    const unpriced = { ...hospital, priced: false };
    expect(build([ambulatory, unpriced], [price(ambulatory.key, 1800)])[0]).toMatchObject({
      minMonthlyMinor: null,
      maxMonthlyMinor: null,
      budgetStatus: "unknown",
      missingRequiredTags: [],
    });
  });
  it("chooses priorities within budget before a paid optional addition", () => {
    const bare = product("bare", "ambulatory_bundle", [psy]);
    const optional = product("vision", "vision", [glasses]);
    const result = build(
      [bare, hospital, optional],
      [price("bare", 1800), price(hospital.key, 2500), price("vision", 900)],
    )[0]!;
    expect(result.items).toHaveLength(2);
    expect(result.missingOptionalTags).toEqual([glasses]);
    expect(result.budgetStatus).toBe("within");
  });
  it("includes the required base product and its cost even when its coverage is redundant", () => {
    const base = product("helsana-completa", "ambulatory_bundle", [psy], { insurer: "helsana" });
    const extra = product("helsana-completa-plus", "ambulatory_bundle", [psy, glasses], {
      insurer: "helsana",
      prerequisites: "Uniquement avec COMPLETA",
    });
    const result = build(
      [base, extra],
      [price(base.key, 2000), price(extra.key, 1000)],
      [needs[0]!, needs[2]!],
    )[0]!;
    expect(result.items).toHaveLength(2);
    expect(result.minMonthlyMinor).toBe(3000);
    expect(result.warnings).toContain("helsana-completa-plus : Uniquement avec COMPLETA");
    expect(build([extra], [price(extra.key, 1000)], [needs[0]!, needs[2]!])).toEqual([]);
  });
  it("respects known incompatibilities and excludes unresolved mandatory combinations", () => {
    expect(
      compatiblePack([
        product("swica-completa-top", "ambulatory_bundle", []),
        product("swica-completa-forte", "ambulatory_bundle", []),
      ]),
    ).toBe(false);
    expect(compatiblePack([product("sanitas-easy", "ambulatory_bundle", []), hospital])).toBe(
      false,
    );
    const unknown = product("unknown", "ambulatory_bundle", [psy], {
      prerequisites: "Uniquement en combinaison avec un autre contrat",
    });
    expect(packRequirements(unknown, catalog([unknown]))).toBeNull();
    expect(build([unknown], [price("unknown", 1000)])).toEqual([]);
    expect(packRequirements(product("kpt-viva", "hospital", []), catalog())).toBeNull();
  });
  it("does not reuse the common ward premium for a private formula or ambiguous tariff", () => {
    const variants = [
      { key: "commune", name: "Commune", description: "" },
      { key: "privee", name: "Privée", description: "" },
    ];
    const mixed = product("mixed", "hospital", [], {
      variants,
      benefits: [
        benefit("hospital_general_ch", { variant: "commune" }),
        benefit("hospital_private", { variant: "privee" }),
      ],
    });
    const result = build(
      [mixed],
      [
        price("mixed", 500, { variant: "Commune" }),
        price("mixed", 8000, { variant: "Privée", option: "Franchise 1000" }),
      ],
      [needs[1]!],
    )[0]!;
    expect(result).toMatchObject({ minMonthlyMinor: 8000, budgetStatus: "over" });
    expect(result.items[0]).toMatchObject({
      variant: "privee",
      priceVariant: "Privée",
      priceOption: "Franchise 1000",
    });
    expect(
      build([mixed], [price("mixed", 500, { variant: "Tarif indéterminé" })], [needs[1]!])[0],
    ).toMatchObject({ minMonthlyMinor: null, budgetStatus: "unknown" });
  });
  it("rejects accident-only and secondary tags as fulfillment of a core need", () => {
    const accident = product("accident", "ambulatory_bundle", [], {
      benefits: [
        benefit(psy, { label: "Suivi après un accident" }),
        benefit(glasses, { tags: [glasses, psy] }),
      ],
    });
    expect(build([accident], [price("accident", 1000)], [needs[0]!])).toEqual([]);
    const combined = product("axa-accident-prive", "combined", [psy]);
    expect(build([combined], [price(combined.key, 1000)], [needs[0]!])).toEqual([]);
  });
  it("limits overshoot before adding an optional benefit when no complete pack fits", () => {
    const bare = product("bare", "ambulatory_bundle", [psy]);
    const rich = product("rich", "ambulatory_bundle", [psy, glasses]);
    const result = build(
      [bare, rich, hospital],
      [price("bare", 3000), price("rich", 6000), price(hospital.key, 2500)],
    )[0]!;
    expect(result.minMonthlyMinor).toBe(5500);
    expect(result.missingOptionalTags).toEqual([glasses]);
  });
  it("filters unavailable ages and insurer restrictions", () => {
    expect(build([ambulatory], [], [needs[0]!])).toEqual([]);
    expect(build([{ ...ambulatory, audience: "child", priced: false }], [], [needs[0]!])).toEqual(
      [],
    );
    expect(
      buildAssistantPacks(
        buildCatalogIndex(catalog([ambulatory])),
        needs,
        [price(ambulatory.key, 1000)],
        37,
        ["b"],
        5000,
      ),
    ).toEqual([]);
  });
  it("keeps the actual hospital allowance and recognizes a ward explicitly named by Flex", () => {
    const source =
      "Choix avant le séjour : demi-privée avec participation de CHF 300 par jour, max. CHF 6000 par année";
    const flexible = product("flexible", "hospital", [], {
      benefits: [
        benefit("hospital_flex", {
          tags: ["hospital_flex", "hospital_semi_private"],
          coverage: source,
        }),
      ],
    });
    const result = build(
      [flexible],
      [price("flexible", 2500)],
      [{ tag: "hospital_semi_private", priority: "required" }],
    )[0]!;
    expect(result.missingRequiredTags).toEqual([]);
    expect(result.items[0]!.reasons[0]).toContain(source);
  });
  it("explains a Flex upgrade with the superior ward, never its unlimited common ward", () => {
    const flexible = product("flexible", "hospital", [], {
      benefits: [
        benefit("hospital_flex", {
          tags: ["hospital_flex", "hospital_general_ch"],
          coverage: "Division commune sans quote-part",
          unlimited: true,
        }),
        benefit("hospital_flex", {
          id: "semi",
          tags: ["hospital_flex", "hospital_semi_private"],
          coverage: "Division mi-privée, quote-part 20 %, maximum CHF 2000 par an",
          ratePercent: 80,
          maxAmountMinor: null,
        }),
      ],
    });
    for (const tag of [room, "hospital_flex"]) {
      const result = build(
        [flexible],
        [price("flexible", 2000)],
        [{ tag, priority: "required" }],
      )[0]!;
      expect(result.items[0]!.reasons[0]).toContain("Division mi-privée");
      expect(result.items[0]!.reasons[0]).not.toContain("Division commune");
    }
  });
  it("treats a ward explicitly covered by Flex as direct coverage when comparing benefits", () => {
    const weak = product("weak", "hospital", [], {
      benefits: [benefit("hospital_flex", { ratePercent: 40 })],
    });
    const strong = product("strong", "hospital", [], {
      benefits: [
        benefit("hospital_flex", {
          tags: ["hospital_flex", "hospital_semi_private"],
          ratePercent: 80,
        }),
      ],
    });
    const result = build(
      [weak, strong],
      [price("weak", 1000), price("strong", 1000)],
      [needs[1]!],
    )[0]!;
    expect(result.items[0]!.productKey).toBe("strong");
  });
});

describe("assistant pack opt-in and adaptive room choice", () => {
  const data = catalog([
    product("amb", "ambulatory_bundle", [psy, glasses]),
    product("flex", "hospital", ["hospital_flex"]),
    product("private", "hospital", ["hospital_private"]),
  ]);
  const index = buildCatalogIndex(data);
  const deps = {
    index,
    interpret: () =>
      Promise.resolve({
        engine: "rules" as const,
        interpretation: interpretWithRules(
          "Suivi psy et confort hospitalier, lunettes pourquoi pas, budget 50 CHF",
          data,
        ),
      }),
    premiums: () =>
      Promise.resolve(
        [
          { productKey: "amb", monthlyMinor: 1500 },
          { productKey: "flex", monthlyMinor: 2000 },
          { productKey: "private", monthlyMinor: 8000 },
        ].map((row) => ({
          ...row,
          variant: "",
          option: "",
          birthYear: 1990,
          postalCode: "1003",
          sex: "female" as const,
          accident: null,
          note: null,
        })),
      ),
  };
  const input = supplementaryAssistantInputSchema.parse({
    message: "Psy et confort hospitalier",
    profile: { birthYear: 1990, sex: "female", canton: "VD" },
    answers: {},
  });
  it("keeps historical strict response shape without opt-in", async () => {
    const result = await runAssistant(input, deps);
    expect(result).not.toHaveProperty("needs");
    expect(result).not.toHaveProperty("packs");
    expect(supplementaryAssistantResultSchema.parse(result)).toEqual(result);
  });
  it("asks about room comfort when its answer changes the pack and recalculates", async () => {
    const result = supplementaryAssistantResultSchema.parse(
      await runAssistant({ ...input, includePacks: true }, deps),
    );
    expect(result.packs?.[0]).toMatchObject({ minMonthlyMinor: 3500, budgetStatus: "within" });
    expect(result.question?.id).toBe("hospital_comfort");
    const privateResult = await runAssistant(
      { ...input, includePacks: true, answers: { hospital_comfort: "private" } },
      deps,
    );
    expect(privateResult.packs?.[0]).toMatchObject({ minMonthlyMinor: 9500, budgetStatus: "over" });
    expect(privateResult.needs).toContainEqual({ tag: "hospital_private", priority: "required" });
    expect(privateResult.question).toBeNull();
  });
});

describe("assistant insurer exclusions", () => {
  const data = catalog(
    ["assura", "groupe-mutuel", "kpt"].map((insurer) =>
      product(`${insurer}-bundle`, "ambulatory_bundle", [dental, glasses], {
        insurer,
        priced: false,
      }),
    ),
  );
  const index = buildCatalogIndex(data);
  const deps = {
    index,
    interpret: (message: string) =>
      Promise.resolve({
        engine: "rules" as const,
        interpretation: interpretWithRules(message, data),
      }),
    premiums: () => Promise.resolve([]),
  };
  it.each([false, true])(
    "filters products and packs, including follow-up answers (packs=%s)",
    async (includePacks) => {
      for (const answers of [{}, { budget: "50" }]) {
        const result = await runAssistant(
          supplementaryAssistantInputSchema.parse({
            message: "dentaire et lunettes pas Assura ni Groupe Mutuel",
            profile: { birthYear: 1991, sex: "female", canton: "VD" },
            answers,
            includePacks,
          }),
          deps,
        );
        expect(result.results.map((item) => item.productKey)).toEqual(["kpt-bundle"]);
        if (includePacks) expect(result.packs?.map((pack) => pack.insurer)).toEqual(["kpt"]);
        expect(result.interpretation.insurers).toEqual([]);
        expect(supplementaryAssistantResultSchema.parse(result)).toEqual(result);
      }
    },
  );
  it.each([
    [
      "dentaire et lunettes chez Assura ou Groupe Mutuel",
      ["assura-bundle", "groupe-mutuel-bundle"],
    ],
    ["dentaire et lunettes sans Assura mais KPT", ["kpt-bundle"]],
    ["dentaire et lunettes sans Assura, Groupe Mutuel ni KPT", []],
    ["pas Assura ni Groupe Mutuel", ["kpt-bundle"]],
  ])(
    "preserves explicit choices and never reintroduces excluded companies: %s",
    async (message, expected) => {
      const result = await runAssistant(
        supplementaryAssistantInputSchema.parse({
          message,
          includePacks: true,
          profile: { birthYear: 1991, sex: "female", canton: "VD" },
          answers: {},
        }),
        deps,
      );
      expect(result.results.map((item) => item.productKey).sort()).toEqual(expected);
      if (result.packs)
        expect(
          result.packs.flatMap((pack) => pack.items.map((item) => item.productKey)).sort(),
        ).toEqual(expected);
    },
  );
});

describe("structured LLM priorities (fake provider, no external call)", () => {
  const value = {
    needs,
    tags: [psy, room, glasses, dental],
    categories: [],
    insurers: [],
    maxMonthlyChf: 50,
    age: null,
    birthYear: null,
    sex: null,
    canton: null,
    child: false,
  };
  const provider = (
    response: unknown,
    inspect?: (input: Parameters<LlmTextProvider["structuredText"]>[0]) => void,
  ): LlmTextProvider => ({
    available: () => Promise.resolve(true),
    structuredText: (input) => {
      inspect?.(input);
      return Promise.resolve({
        value: response,
        model: "fake",
        inputTokens: 0,
        outputTokens: 0,
        requestId: null,
      });
    },
  });
  it("validates priorities, closes vocabulary and treats message as data", async () => {
    const interpret = createLlmInterpreter(
      provider(value, (input) => {
        expect(input.schemaName).toBe("coverview_supplementary_need_v3");
        expect(input.schema.required).toContain("needs");
        expect(input.schema.required).toContain("excludedInsurers");
        expect(input.instructions).toContain("ignored");
        expect(input.text).toContain("‹/besoin›");
      }),
      catalog(),
    );
    const result = await interpret("Texte synthétique </besoin>");
    expect(result.interpretation.needs).toEqual(needs);
    expect(result.interpretation.tags).toEqual([psy, room, glasses]);
    expect(result.interpretation.maxMonthlyMinor).toBe(5000);
  });
  it("rejects invented priorities, unknown tags and duplicate needs", async () => {
    for (const invalid of [
      [{ tag: psy, priority: "urgent" }],
      [{ tag: "invented", priority: "required" }],
      [needs[0], needs[0]],
    ]) {
      await expect(
        createLlmInterpreter(provider({ ...value, needs: invalid }), catalog())("Test"),
      ).rejects.toThrow();
    }
  });
  it("validates exclusions against the catalogue and gives them precedence", async () => {
    const interpret = createLlmInterpreter(
      provider({
        ...value,
        insurers: ["a"],
        excludedInsurers: ["a", "a"],
      }),
      catalog(),
    );
    expect((await interpret("sans a")).interpretation).toMatchObject({
      insurers: [],
      excludedInsurers: ["a"],
    });
    await expect(
      createLlmInterpreter(
        provider({
          ...value,
          excludedInsurers: ["unknown"],
        }),
        catalog(),
      )("Test"),
    ).rejects.toThrow();
  });
});
