import { Suspense, lazy, useEffect, useState } from "react";
import { hyperionUi } from "../../content/fr/hyperion-ui";
import { HealthGradient } from "../health-insurance/HealthGradient";
import { HyperionFields, bounds } from "./HyperionFields";
import { ArrowIcon } from "./HyperionIcons";
import {
  annualisedReturn,
  formatFrancs,
  historicalProjection,
  netReturns,
  yearsUntilRetirement,
} from "./hyperion-model";
import { ORDER_EVENT, updateConfig, useHyperionConfig } from "./hyperion-store";
import { OFFER_HASH, takeOffer } from "./offer-handoff";

const copy = hyperionUi.buy;
// The order dialog and its texts load at the first opening, then stay mounted with their state.
const HyperionOrderDialog = lazy(() => import("./HyperionOrderDialog"));
const rate = annualisedReturn(netReturns());
const interpolate = (template: string, values: Record<string, string>) =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{{${key}}}`, value),
    template,
  );

/** The hero's buy box: the parameters, the capital they lead to and the order. */
export default function HyperionBuy({
  apiUrl,
  currentYear,
}: {
  apiUrl: string;
  currentYear: number;
}) {
  const config = useHyperionConfig();
  const [open, setOpen] = useState(false);
  const [requested, setRequested] = useState(false);
  useEffect(() => {
    if (open) setRequested(true);
  }, [open]);
  useEffect(() => {
    const handler = () => setOpen(true);
    document.addEventListener(ORDER_EVENT, handler);
    return () => document.removeEventListener(ORDER_EVENT, handler);
  }, []);
  // Arriving from the audit's "Demander une offre Hyperion": its figures, within the fields'
  // bounds, then the order dialog; the hash is removed so that a reload does not reopen it.
  useEffect(() => {
    if (window.location.hash !== OFFER_HASH) return;
    const offer = takeOffer();
    if (offer) {
      const clamp = (value: number, min: number, max: number) =>
        Math.min(max, Math.max(min, Math.round(value)));
      updateConfig({
        frequency: "monthly",
        investment: clamp(offer.investment, bounds.monthly.min, bounds.monthly.max),
        birthYear: clamp(offer.birthYear, currentYear - 80, currentYear - 16),
        initialCapital: clamp(offer.initialCapital, 0, 10_000_000),
      });
    }
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setOpen(true);
  }, [currentYear]);
  const years = yearsUntilRetirement(config.birthYear, currentYear);
  const projection =
    years >= 1
      ? historicalProjection(
          {
            investment: config.investment,
            frequency: config.frequency,
            years,
            initialCapital: config.initialCapital,
          },
          rate,
        )
      : null;
  return (
    <div className="hp-buy">
      <h2 className="hp-buy-title">{copy.title}</h2>
      <HyperionFields
        config={config}
        onChange={updateConfig}
        currentYear={currentYear}
        prefix="hp-buy"
      />
      <div className="hp-buy-result" aria-live="polite">
        {projection ? (
          <>
            <p className="hp-buy-horizon">{interpolate(copy.horizon, { years: String(years) })}</p>
            <p className="hp-buy-label">{copy.projected}</p>
            <p className="hp-buy-amount">
              <span>{formatFrancs(projection.finalCapital)}</span>
              <small>{copy.currency}</small>
            </p>
            <p className="hp-buy-invested">
              {interpolate(copy.invested, { amount: formatFrancs(projection.totalInvested) })}
            </p>
            <p className="hp-buy-note">{copy.projectedNote}</p>
          </>
        ) : (
          <p className="hp-buy-note">{copy.horizonShort}</p>
        )}
      </div>
      <button type="button" className="lp-button hp-cta hp-cta-main" onClick={() => setOpen(true)}>
        <HealthGradient />
        {copy.cta}
        <ArrowIcon />
      </button>
      <a href="#simulateur" className="hp-buy-alternative">
        {copy.simulate}
        <span aria-hidden="true">↓</span>
      </a>
      <ul className="hp-assurances">
        {copy.assurances.map((text) => (
          <li key={text}>
            <span aria-hidden="true">✓</span>
            {text}
          </li>
        ))}
      </ul>
      {requested && (
        <Suspense fallback={null}>
          <HyperionOrderDialog
            open={open}
            onClose={() => setOpen(false)}
            config={config}
            apiUrl={apiUrl}
          />
        </Suspense>
      )}
    </div>
  );
}
