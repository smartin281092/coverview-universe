import type {
  SupplementaryBenefit,
  SupplementaryCatalog,
  SupplementaryComparison,
  SupplementaryComparisonInput,
} from "@coverview/contracts/supplementary-insurance";
import { SupplementaryError } from "./supplementary.repository.js";

type Row = SupplementaryComparison["rows"][number];
const normalized = (value: string | null) => (value ?? "").trim().toLocaleLowerCase("fr-CH");

/** Conservative comparison of recorded figures, never a weighted score or an annualization. */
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
      prerequisites: product.prerequisites,
      audience: product.audience,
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
    // Do not combine sub-benefits, secondary tags or multiple unselected variants.
    if (
      present.some(
        (cell) =>
          cell.benefits.length !== 1 ||
          cell.benefits[0]?.tags[0] !== tag.key ||
          (!cell.variant && cell.benefits[0]?.variant !== null),
      )
    ) {
      rows.push(unknown);
      continue;
    }
    const benefits = present.map((cell) => cell.benefits[0]!);
    const scope = (benefit: SupplementaryBenefit) =>
      JSON.stringify([
        normalized(benefit.label),
        normalized(benefit.conditions),
        normalized(benefit.waitingPeriod),
      ]);
    if (
      new Set(
        present.map((cell) =>
          JSON.stringify([
            scope(cell.benefits[0]!),
            normalized(cell.prerequisites),
            normalized(cell.audience),
          ]),
        ),
      ).size !== 1
    ) {
      rows.push(unknown);
      continue;
    }
    const hasRate = benefits.every((benefit) => benefit.ratePercent !== null);
    const hasLimit = benefits.every(
      (benefit) => benefit.unlimited || benefit.maxAmountMinor !== null,
    );
    // Partial figures must not make an unknown rate/ceiling look like zero or infinity.
    if (
      (!hasRate && benefits.some((benefit) => benefit.ratePercent !== null)) ||
      (!hasLimit &&
        benefits.some((benefit) => benefit.unlimited || benefit.maxAmountMinor !== null)) ||
      (!hasRate && !hasLimit)
    ) {
      rows.push(unknown);
      continue;
    }
    const finite = benefits.filter((benefit) => !benefit.unlimited);
    if (
      hasLimit &&
      finite.length &&
      (!finite.every((benefit) => Boolean(benefit.maxPeriod)) ||
        new Set(finite.map((benefit) => benefit.maxPeriod)).size !== 1)
    ) {
      rows.push(unknown);
      continue;
    }
    const values = benefits.map((benefit) => ({
      rate: benefit.ratePercent ?? 0,
      limit: benefit.unlimited ? Infinity : (benefit.maxAmountMinor ?? 0),
    }));
    const winners = values.flatMap((value, position) =>
      values.every((other) => value.rate >= other.rate && value.limit >= other.limit)
        ? [present[position]!.key]
        : [],
    );
    rows.push(
      winners.length
        ? {
            tag: tag.key,
            status: winners.length > 1 ? "tie" : "best",
            basis: hasRate && hasLimit ? "rate_limit" : hasRate ? "rate" : "limit",
            productKeys: winners,
          }
        : unknown,
    );
  }
  return { catalogId: catalog.id, rows };
}
