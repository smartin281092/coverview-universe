import type { SupplementaryProduct } from "@coverview/api-client/supplementary-insurance";
import { supplementaryCopy as copy } from "../../content/fr/supplementary";
import { HealthIcon } from "../health-insurance/HealthIcon";
import { PriceTag } from "./PriceTag";
import { ProductImage } from "./ProductImage";
import { ScInsurerLogo, ScPartnerTag } from "./ScIdentity";
import {
  categoryLabel,
  coverageShort,
  interpolate,
  tagLabel,
  tableBenefit,
  type CatalogIndex,
  type PriceSummary,
  type Sort,
} from "./supplementary-model";

const text = copy.table;
// A coverage breaks only after its rate: « 60 %, » then « max. 250 CHF / an » in one piece.
const unbroken = (value: string) => {
  const comma = value.lastIndexOf(", ");
  return comma < 0
    ? value.replaceAll(" ", "\u00a0")
    : value.slice(0, comma + 2) + value.slice(comma + 2).replaceAll(" ", "\u00a0");
};

/**
 * The table view: one row per product, its price for the profile, and one column per benefit the
 * visitor filtered on (before any filter, the coverages asked most often). Header and first
 * column stay in view; the table scrolls inside its frame.
 */
export function ProductTable({
  index,
  products,
  prices,
  tags,
  sort,
  onSort,
  compared,
  compareFull,
  onOpen,
  onCompare,
}: {
  index: CatalogIndex;
  products: SupplementaryProduct[];
  prices: Map<string, PriceSummary>;
  tags: string[];
  sort: Sort;
  onSort: (sort: Sort) => void;
  compared: string[];
  compareFull: boolean;
  onOpen: (product: SupplementaryProduct) => void;
  onCompare: (product: SupplementaryProduct) => void;
}) {
  const columns = tags.length
    ? tags
    : Object.keys(text.defaultColumns).filter((tag) => index.tags.has(tag));
  const header = (
    column: string,
    label: string,
    option: { asc: Sort; desc: Sort },
    benefit = false,
  ) => {
    const active = sort === option.asc || sort === option.desc;
    const descending = sort === option.desc;
    const next = active
      ? descending
        ? option.asc
        : option.desc
      : benefit
        ? option.desc
        : option.asc;
    return (
      <th
        key={column}
        scope="col"
        title={benefit ? index.tags.get(column)?.label : undefined}
        aria-sort={active ? (descending ? "descending" : "ascending") : undefined}
        className={benefit ? "sc-table-tag" : column === "price" ? "is-number" : undefined}
      >
        <button
          type="button"
          className={`sc-sort${active ? " is-active" : ""}`}
          title={interpolate(text.sortBy, { column: label })}
          aria-describedby={benefit ? "sc-table-sort-help" : undefined}
          onClick={() => onSort(next)}
        >
          {label}
          <span className={`sc-sort-mark${descending ? " is-desc" : ""}`} aria-hidden="true">
            <HealthIcon name="chevron" size={12} />
          </span>
        </button>
      </th>
    );
  };
  return (
    <>
      <p id="sc-table-sort-help" className="sc-table-sort-help">
        {text.sortHelp}
      </p>
      <div className="sc-table-frame" tabIndex={0} role="region" aria-label={text.caption}>
        <table className="sc-table">
          <caption className="hi-sr-only">{text.caption}</caption>
          <thead>
            <tr>
              <th scope="col" className="sc-table-check">
                <span className="hi-sr-only">{text.compare}</span>
              </th>
              {header("product", text.product, { asc: "name", desc: "name-desc" })}
              {header("price", text.price, { asc: "price-asc", desc: "price-desc" })}
              {columns.map((tag) =>
                header(
                  tag,
                  tags.length
                    ? tagLabel(index, tag)
                    : (text.defaultColumns[tag] ?? tagLabel(index, tag)),
                  { asc: `coverage:${tag}:asc`, desc: `coverage:${tag}:desc` },
                  true,
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const insurer = index.insurers.get(product.insurer);
              const isCompared = compared.includes(product.key);
              return (
                <tr key={product.key} onClick={() => onOpen(product)}>
                  <td className="sc-table-check" onClick={(event) => event.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`${text.compare} ${product.name}`}
                      checked={isCompared}
                      disabled={compareFull && !isCompared}
                      onChange={() => onCompare(product)}
                    />
                  </td>
                  <th scope="row">
                    <button
                      type="button"
                      className="sc-table-product"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpen(product);
                      }}
                    >
                      <ProductImage
                        product={product}
                        brand={insurer?.name ?? product.insurer}
                        variant="thumbnail"
                        fallback={<ScInsurerLogo insurer={insurer} />}
                      />
                      <span className="sc-table-name">
                        <span>
                          <span className="hi-sr-only">{insurer?.name} </span>
                          {product.name}
                          {insurer?.partner && index.partnerTags && <ScPartnerTag />}
                        </span>
                        <small>{categoryLabel(index, product.category)}</small>
                      </span>
                    </button>
                  </th>
                  <td className="is-number">
                    <PriceTag price={prices.get(product.key) ?? { kind: "none" }} compact />
                  </td>
                  {columns.map((tag) => {
                    const benefit = tableBenefit(product, tag);
                    return (
                      <td key={tag} className={benefit ? undefined : "sc-table-none"}>
                        {benefit ? unbroken(coverageShort(benefit)) : copy.dash}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
