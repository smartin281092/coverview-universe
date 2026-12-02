import { useState } from "react";
import type {
  SupplementaryAssistantPack,
  SupplementaryProduct,
} from "@coverview/api-client/supplementary-insurance";
import { supplementaryCopy as copy } from "../../content/fr/supplementary";
import { ProductImage } from "./ProductImage";
import { ScInsurerLogo } from "./ScIdentity";
import {
  chf,
  insurerName,
  interpolate,
  plural,
  tagLabel,
  variantName,
  type CatalogIndex,
} from "./supplementary-model";

const text = copy.assistant.packs;
function Amount({ low, high }: { low: number | null; high: number | null }) {
  if (low === null || high === null) return <span>{copy.price.onRequest}</span>;
  return (
    <span>
      {copy.currency} {chf(low)}
      {low !== high ? ` – ${chf(high)}` : ""} <small>{copy.perMonth}</small>
    </span>
  );
}

export function AssistantPacks({
  index,
  packs,
  onOpen,
}: {
  index: CatalogIndex;
  packs: SupplementaryAssistantPack[];
  onOpen: (product: SupplementaryProduct) => void;
}) {
  const [all, setAll] = useState(false);
  const labels = (tags: string[]) =>
    tags
      .map((tag) => (tag === "hospital_room_upgrade" ? text.hospitalComfort : tagLabel(index, tag)))
      .join(" · ");
  return (
    <div className="sc-packs">
      <h3>{text.title}</h3>
      <p className="sc-pack-note">{text.note}</p>
      <div className="sc-pack-grid">
        {(all ? packs : packs.slice(0, 6)).map((pack) => (
          <article className="sc-pack" key={pack.insurer}>
            <header className="sc-pack-header">
              <div>
                <ScInsurerLogo insurer={index.insurers.get(pack.insurer)} />
                <h4>{insurerName(index, pack.insurer)}</h4>
              </div>
              <span>{plural(text.count, pack.items.length)}</span>
            </header>
            <div className="sc-pack-total">
              <span>{text.total}</span>
              <strong>
                <Amount low={pack.minMonthlyMinor} high={pack.maxMonthlyMinor} />
              </strong>
              <span className={`sc-pack-status is-${pack.budgetStatus}`}>
                {text.status[pack.budgetStatus]}
              </span>
            </div>
            {pack.costNotice && <p className="sc-pack-cost-notice">{pack.costNotice}</p>}
            <ul className="sc-pack-items">
              {pack.items.map((item) => {
                const product = index.products.get(item.productKey);
                if (!product) return null;
                const formula = variantName(product, item.variant);
                const tariff = [item.priceVariant, item.priceOption].filter(Boolean).join(" · ");
                return (
                  <li key={item.productKey}>
                    <div className="sc-pack-product">
                      <ProductImage
                        product={product}
                        brand={insurerName(index, pack.insurer)}
                        variant="thumbnail"
                      />
                      <div>
                        <button
                          type="button"
                          className="sc-link-button"
                          onClick={() => onOpen(product)}
                          aria-label={interpolate(copy.card.open, { name: product.name })}
                        >
                          {product.name}
                        </button>
                        {formula && <p>{formula}</p>}
                        <strong>
                          <Amount low={item.minMonthlyMinor} high={item.maxMonthlyMinor} />
                        </strong>
                      </div>
                    </div>
                    {tariff && (
                      <p className="sc-pack-tariff">
                        {text.tariff} : {tariff}
                      </p>
                    )}
                    {item.priceNote && <p className="sc-pack-tariff">{item.priceNote}</p>}
                    <ul className="sc-pack-reasons">
                      {item.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
            <div className="sc-pack-coverage">
              {pack.missingRequiredTags.length === 0 && (
                <p className="sc-pack-complete">{text.complete}</p>
              )}
              {pack.matchedTags.length > 0 && (
                <p>
                  <strong>{text.covered}</strong>
                  {labels(pack.matchedTags)}
                </p>
              )}
              {pack.missingRequiredTags.length > 0 && (
                <p className="sc-pack-missing">
                  <strong>{text.missingRequired}</strong>
                  {labels(pack.missingRequiredTags)}
                </p>
              )}
              {pack.missingOptionalTags.length > 0 && (
                <p>
                  <strong>{text.missingOptional}</strong>
                  {labels(pack.missingOptionalTags)}
                </p>
              )}
            </div>
            {pack.warnings.length > 0 && (
              <details className="sc-pack-conditions">
                <summary>{text.conditions}</summary>
                <ul>
                  {pack.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        ))}
      </div>
      {!all && packs.length > 6 && (
        <button type="button" className="hi-secondary" onClick={() => setAll(true)}>
          {interpolate(text.more, { count: packs.length - 6 })}
        </button>
      )}
    </div>
  );
}
