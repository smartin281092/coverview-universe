import type {
  SupplementaryAssistantNeed,
  SupplementaryAssistantPack,
  SupplementaryPrice,
  SupplementaryProduct,
} from "@coverview/contracts/supplementary-insurance";
import type { Interpretation } from "./supplementary.interpret.js";
import { compatiblePack, packRequirements } from "./supplementary.pack-rules.js";
import {
  coverageReason,
  coverageValue,
  type CatalogIndex,
  type Coverage,
  type Level,
} from "./supplementary.ranking.js";

export function assistantNeeds(
  index: CatalogIndex,
  interpretation: Pick<Interpretation, "tags" | "needs">,
): SupplementaryAssistantNeed[] {
  const declared = interpretation.needs?.length
    ? interpretation.needs
    : interpretation.tags.map((tag) => ({ tag, priority: "required" as const }));
  const unique = new Map<string, SupplementaryAssistantNeed>();
  for (const need of declared) if (index.tagLabels.has(need.tag)) unique.set(need.tag, need);
  return [...unique.values()].slice(0, 30);
}

const roomAlternatives = [
  "hospital_room_upgrade",
  "hospital_semi_private",
  "hospital_private",
  "hospital_flex",
];
function needCoverage(level: Level, tag: string) {
  const comfort = tag === "hospital_room_upgrade" || tag === "hospital_flex";
  const candidates = (comfort ? roomAlternatives : [tag])
    .map((actual) => level.coverage.get(actual))
    // A Flex benefit explicitly naming a ward also applies to that ward. Other secondary
    // or accident-only tags cannot fulfil a core need by themselves.
    .filter((item): item is Coverage =>
      Boolean(
        item &&
        (item.weight === 1 ||
          (roomAlternatives.includes(tag) &&
            item.weight === 0.6 &&
            item.benefit.tags[0] === "hospital_flex")),
      ),
    )
    // The ward named by Flex is direct coverage of that need, rather than an ancillary perk.
    .map((item) => (item.weight === 0.6 ? { ...item, weight: 1 } : item))
    .filter((item) => tag !== "hospital_flex" || item.benefit.tags.includes("hospital_flex"))
    .filter(
      (item) =>
        !comfort ||
        !item.benefit.tags.includes("hospital_general_ch") ||
        item.benefit.tags.some((actual) => roomAlternatives.slice(0, 3).includes(actual)),
    );
  // A Flex product may describe common and superior wards separately. Its most generous common
  // ward benefit must not become the explanation of the requested improvement in room comfort.
  const superior = candidates.filter((item) =>
    item.benefit.tags.some((actual) => roomAlternatives.slice(0, 3).includes(actual)),
  );
  return (comfort && superior.length ? superior : candidates).sort(
    (a, b) => coverageValue(b) - coverageValue(a),
  )[0];
}
type Candidate = {
  product: SupplementaryProduct;
  level: Level;
  price: SupplementaryPrice | null;
  matched: Map<string, Coverage>;
  requirements: string[][];
};
type Evaluated = {
  pack: SupplementaryAssistantPack;
  budgetExcess: number;
  requiredQuality: number;
  optionalQuality: number;
  key: string;
};
const seedLimit = 24,
  closureLimit = 8,
  maxPackItems = 4;
const budgetOrder = { within: 0, not_set: 0, range: 1, over: 2, unknown: 3 };
const candidateCost = (item: Candidate) => item.price?.maxMinor ?? Infinity;
const itemKey = (item: Candidate) => `${item.product.key}:${item.level.key ?? ""}`;
function budgetStatus(
  low: number | null,
  high: number | null,
  budget: number | null,
): SupplementaryAssistantPack["budgetStatus"] {
  if (low === null || high === null) return "unknown";
  if (budget === null) return "not_set";
  return high <= budget ? "within" : low <= budget ? "range" : "over";
}
function compare(a: Evaluated, b: Evaluated) {
  return (
    a.pack.missingRequiredTags.length - b.pack.missingRequiredTags.length ||
    budgetOrder[a.pack.budgetStatus] - budgetOrder[b.pack.budgetStatus] ||
    a.budgetExcess - b.budgetExcess ||
    a.pack.missingOptionalTags.length - b.pack.missingOptionalTags.length ||
    b.requiredQuality - a.requiredQuality ||
    b.optionalQuality - a.optionalQuality ||
    (a.pack.maxMonthlyMinor ?? Infinity) - (b.pack.maxMonthlyMinor ?? Infinity) ||
    a.pack.items.length - b.pack.items.length ||
    a.key.localeCompare(b.key)
  );
}

/** Same-insurer set cover, bounded to 24 seeds and three seed products plus prerequisites. */
export function buildAssistantPacks(
  index: CatalogIndex,
  needs: SupplementaryAssistantNeed[],
  prices: SupplementaryPrice[],
  age: number,
  insurers: string[],
  budget: number | null,
  excludedInsurers: string[] = [],
): SupplementaryAssistantPack[] {
  const wanted = needs
    .filter((need) => need.priority !== "ignored")
    .sort((a, b) => Number(b.priority === "required") - Number(a.priority === "required"));
  if (!wanted.length) return [];
  const byProduct = new Map<string, SupplementaryPrice[]>();
  for (const price of prices)
    byProduct.set(price.productKey, [...(byProduct.get(price.productKey) ?? []), price]);
  const all: Candidate[] = [];
  for (const product of index.catalog.products) {
    if (excludedInsurers.includes(product.insurer)) continue;
    if (insurers.length && !insurers.includes(product.insurer)) continue;
    const own = byProduct.get(product.key) ?? [];
    if (
      product.priced
        ? !own.length
        : (product.audience === "child" && age > 18) || (product.audience === "adult" && age < 19)
    )
      continue;
    const requirements = packRequirements(product, index.catalog);
    if (!requirements) continue;
    for (const level of index.levels.get(product.key) ?? []) {
      const attributed = own.filter((price) => {
        if (!product.variants.length) return true;
        const keys = index.matcher(product, price.variant, price.option);
        // No unattributed/ambiguous quote may stand for a more generous formula.
        return keys.length === 1 && keys[0] === level.key;
      });
      const matching = (
        attributed.some((price) => price.option === "")
          ? attributed.filter((price) => price.option === "")
          : attributed
      ).sort(
        (a, b) =>
          a.maxMinor - b.maxMinor ||
          a.minMinor - b.minMinor ||
          a.variant.localeCompare(b.variant) ||
          a.option.localeCompare(b.option),
      );
      const matched = new Map<string, Coverage>();
      for (const need of wanted) {
        const coverage = needCoverage(level, need.tag);
        if (coverage) matched.set(need.tag, coverage);
      }
      all.push({ product, level, matched, price: matching[0] ?? null, requirements });
    }
  }
  const results: Evaluated[] = [];
  for (const insurer of index.catalog.insurers) {
    const candidates = all.filter((item) => item.product.insurer === insurer.key);
    const active = candidates.filter((item) => item.matched.size > 0);
    if (!active.length) continue;
    const chosen = new Map<string, Candidate>();
    const take = (items: Candidate[], count: number) =>
      items.slice(0, count).forEach((item) => chosen.set(itemKey(item), item));
    for (const need of wanted) {
      const matching = active.filter((item) => item.matched.has(need.tag));
      take(
        [...matching].sort((a, b) => candidateCost(a) - candidateCost(b)),
        1,
      );
      take(
        [...matching].sort(
          (a, b) =>
            Number(
              budgetStatus(a.price?.minMinor ?? null, a.price?.maxMinor ?? null, budget) !==
                "within",
            ) -
              Number(
                budgetStatus(b.price?.minMinor ?? null, b.price?.maxMinor ?? null, budget) !==
                  "within",
              ) ||
            coverageValue(b.matched.get(need.tag)!) - coverageValue(a.matched.get(need.tag)!) ||
            candidateCost(a) - candidateCost(b),
        ),
        2,
      );
    }
    take(
      [...active].sort(
        (a, b) => b.matched.size - a.matched.size || candidateCost(a) - candidateCost(b),
      ),
      seedLimit,
    );
    const seeds = [...chosen.values()].slice(0, seedLimit);
    const close = (initial: Candidate[]): Candidate[][] => {
      let states = [initial];
      for (let depth = 0; depth <= maxPackItems; depth++) {
        const next: Candidate[][] = [];
        let changed = false;
        for (const state of states) {
          const missing = state
            .flatMap((item) => item.requirements)
            .find((group) => !state.some((item) => group.includes(item.product.key)));
          if (!missing) {
            next.push(state);
            continue;
          }
          changed = true;
          if (state.length >= maxPackItems) continue;
          const choices = candidates
            .filter(
              (item) =>
                missing.includes(item.product.key) &&
                !state.some((existing) => existing.product.key === item.product.key),
            )
            .sort((a, b) => candidateCost(a) - candidateCost(b) || b.matched.size - a.matched.size)
            .slice(0, 4);
          for (const choice of choices)
            if (compatiblePack([...state.map((item) => item.product), choice.product]))
              next.push([...state, choice]);
        }
        states = next.slice(0, closureLimit);
        if (!changed || !states.length) break;
      }
      return states.filter((state) =>
        state.every((item) =>
          item.requirements.every((group) =>
            state.some((other) => group.includes(other.product.key)),
          ),
        ),
      );
    };
    const quality = (items: Candidate[], tag: string) =>
      Math.max(
        0,
        ...items.map((item) => {
          const coverage = item.matched.get(tag);
          return coverage ? coverageValue(coverage) : 0;
        }),
      );
    let best: Evaluated | undefined;
    const seen = new Set<string>();
    const consider = (selection: Candidate[]) => {
      if (!compatiblePack(selection.map((item) => item.product))) return;
      for (const items of close(selection)) {
        const key = items.map(itemKey).sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        // Don't buy a redundant product, unless another selected product requires it.
        if (
          items.some((item, position) => {
            const rest = items.filter((_, other) => other !== position);
            const required = rest.some((other) =>
              other.requirements.some(
                (group) =>
                  group.includes(item.product.key) &&
                  !rest.some((alt) => group.includes(alt.product.key)),
              ),
            );
            return (
              !required &&
              wanted.every((need) => quality(rest, need.tag) >= quality(items, need.tag))
            );
          })
        )
          continue;
        const matched = wanted.filter((need) => quality(items, need.tag) > 0);
        const known = items.every((item) => item.price !== null);
        const low = known ? items.reduce((sum, item) => sum + item.price!.minMinor, 0) : null;
        const high = known ? items.reduce((sum, item) => sum + item.price!.maxMinor, 0) : null;
        const warnings = items
          .filter((item) => item.product.prerequisites)
          .map((item) => `${item.product.name} : ${item.product.prerequisites}`.slice(0, 2600));
        const flex = items.some(
          (item) =>
            item.level.coverage.has("hospital_flex") &&
            wanted.some((need) => need.tag.startsWith("hospital_")),
        );
        const pack: SupplementaryAssistantPack = {
          insurer: insurer.key,
          items: items.map((item) => ({
            productKey: item.product.key,
            variant: item.level.key,
            minMonthlyMinor: item.price?.minMinor ?? null,
            maxMonthlyMinor: item.price?.maxMinor ?? null,
            priceNote: item.price?.note ?? null,
            priceVariant: item.price?.variant ?? null,
            priceOption: item.price?.option ?? null,
            matchedTags: [...item.matched.keys()],
            reasons: [...item.matched].slice(0, 6).map(([tag, coverage]) => {
              // Keep the actual allowance: a capped upgrade is not a fully paid superior room.
              const reason = tag.startsWith("hospital_")
                ? `${index.tagLabels.get(tag)!} : ${coverage.benefit.coverage || coverage.benefit.label}`
                : coverageReason(index.tagLabels.get(tag)!, coverage.benefit);
              return reason.length > 300 ? `${reason.slice(0, 297)}…` : reason;
            }),
          })),
          minMonthlyMinor: low,
          maxMonthlyMinor: high,
          budgetStatus: budgetStatus(low, high, budget),
          matchedTags: matched.map((need) => need.tag),
          missingRequiredTags: wanted
            .filter((need) => need.priority === "required" && !matched.includes(need))
            .map((need) => need.tag),
          missingOptionalTags: wanted
            .filter((need) => need.priority === "optional" && !matched.includes(need))
            .map((need) => need.tag),
          costNotice: flex
            ? "La formule Flex peut impliquer une participation aux coûts selon la division et l’option choisies ; ces frais ne sont pas compris dans les primes mensuelles. Consultez les prestations du produit."
            : null,
          warnings: warnings.slice(0, 6),
        };
        const evaluated: Evaluated = {
          pack,
          budgetExcess: budget === null ? 0 : high === null ? Infinity : Math.max(0, high - budget),
          key,
          requiredQuality: wanted
            .filter((need) => need.priority === "required")
            .reduce((sum, need) => sum + quality(items, need.tag), 0),
          optionalQuality: wanted
            .filter((need) => need.priority === "optional")
            .reduce((sum, need) => sum + quality(items, need.tag), 0),
        };
        if (!best || compare(evaluated, best) < 0) best = evaluated;
      }
    };
    for (let i = 0; i < seeds.length; i++) {
      const a = seeds[i]!;
      consider([a]);
      for (let j = i + 1; j < seeds.length; j++) {
        const b = seeds[j]!;
        if (a.product.category === b.product.category) continue;
        consider([a, b]);
        for (let k = j + 1; k < seeds.length; k++) {
          const c = seeds[k]!;
          if ([a.product.category, b.product.category].includes(c.product.category)) continue;
          consider([a, b, c]);
        }
      }
    }
    if (best) results.push(best);
  }
  return results
    .sort(compare)
    .slice(0, 12)
    .map((result) => result.pack);
}
