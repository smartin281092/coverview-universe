import type {
  SupplementaryBenefit,
  SupplementaryCatalog,
  SupplementaryComparison,
  SupplementaryComparisonInput,
} from "@coverview/contracts/supplementary-insurance";
import { SupplementaryError } from "./supplementary.repository.js";

type Row = SupplementaryComparison["rows"][number];
const atLeast = (a: number | null, b: number | null) => a !== null && b !== null && a >= b;
const limit = (benefit: SupplementaryBenefit) =>
  benefit.unlimited ? Infinity : benefit.maxAmountMinor;

/** Indicative comparison of common recorded figures, without combining separate guarantees. */
export function compareSupplementaryBenefits(
  catalog: SupplementaryCatalog,
  input: SupplementaryComparisonInput,
): SupplementaryComparison {
  const products = input.products.map((selection) => {
    const product = catalog.products.find((item) => item.key === selection.key);
    if (!product) throw new SupplementaryError("SUPPLEMENTARY_PRODUCT_UNKNOWN", 422);
    if (selection.variant && !product.variants.some((item) => item.key === selection.variant))
      throw new SupplementaryError("SUPPLEMENTARY_VARIANT_UNKNOWN", 422);
    return { product, variant: selection.variant };
  });
  const rows: Row[] = [];
  for (const tag of catalog.tags) {
    if (tag.key.startsWith("other:")) continue;
    const cells = products.map(({ product, variant }) => ({
      key: product.key,
      benefits: product.benefits.filter(
        (benefit) =>
          benefit.tags.includes(tag.key) &&
          (!variant || !benefit.variant || benefit.variant === variant),
      ),
      variant,
    }));
    const present = cells.filter((cell) => cell.benefits.length > 0);
    if (!present.length) continue;
    const unknown: Row = { tag: tag.key, status: "incomparable", basis: null, productKeys: [] };
    // A listing in one product is not a claim that the other products exclude this benefit.
    if (present.length === 1) {
      rows.push({ ...unknown, status: "only", productKeys: [present[0]!.key] });
      continue;
    }
    // Do not compare multiple unselected variants as if they were one purchased formula.
    if (
      present.some(
        (cell) => !cell.variant && cell.benefits.some((benefit) => benefit.variant !== null),
      )
    ) {
      rows.push(unknown);
      continue;
    }
    const benefits = present.flatMap((cell) => cell.benefits);
    const hasRate = benefits.every((benefit) => benefit.ratePercent !== null);
    const hasLimit = benefits.every(
      (benefit) => benefit.unlimited || benefit.maxAmountMinor !== null,
    );
    const finite = benefits.filter((benefit) => !benefit.unlimited);
    const comparableLimit =
      hasLimit &&
      finite.every((benefit) => Boolean(benefit.maxPeriod)) &&
      new Set(finite.map((benefit) => benefit.maxPeriod)).size <= 1;
    // Missing/differently timed ceilings do not block comparison of the known rates alone.
    // Unknown figures are never converted to zero, infinity or an annualized ceiling.
    if (!hasRate && !comparableLimit) {
      rows.push(unknown);
      continue;
    }
    const notLower = (a: SupplementaryBenefit, b: SupplementaryBenefit) =>
      (!hasRate || atLeast(a.ratePercent, b.ratePercent)) &&
      (!comparableLimit || atLeast(limit(a), limit(b)));
    // Every competing sub-benefit must be matched by an actual sub-benefit of the winner.
    // Taking a rate from one guarantee and a ceiling from another would invent coverage.
    const winners = present
      .filter((candidate) =>
        present.every((other) =>
          other.benefits.every((benefit) =>
            candidate.benefits.some((own) => notLower(own, benefit)),
          ),
        ),
      )
      .map((cell) => cell.key);
    rows.push(
      winners.length
        ? {
            tag: tag.key,
            status: winners.length > 1 ? "tie" : "best",
            basis: hasRate && comparableLimit ? "rate_limit" : hasRate ? "rate" : "limit",
            productKeys: winners,
          }
        : unknown,
    );
  }
  return { catalogId: catalog.id, rows };
}
