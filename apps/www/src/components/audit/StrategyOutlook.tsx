import type { ReactNode } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  HandCoins,
  Hourglass,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { auditCopy as copy } from "../../content/fr/audit";
import { LaurelIcon } from "../health-insurance/LaurelIcon";
import type { Outcome } from "./audit-compute";
import { chf, interpolate, pct, toneOf } from "./format";
import { InfoTip } from "./InfoTip";
import { MAX_YEARS_NEEDED } from "./projection";

const r = copy.results.synthesis;
/** Plafond 3a avec un 2e pilier : 7’258 CHF par an. */
const MONTHLY_CAP = 7258 / 12;

function yearsLabel(years: number | null) {
  if (years === null) return copy.results.compare.never;
  if (years === 1) return r.year;
  return interpolate(r.years, {
    count: years >= MAX_YEARS_NEEDED ? `> ${MAX_YEARS_NEEDED}` : years,
  });
}

/** Le tag de la stratégie CoverView : la couronne de laurier du comparateur maladie. */
export function TopTag({ tip = true }: { tip?: boolean }) {
  return (
    <span className="audit-top-tag">
      <LaurelIcon />
      {copy.results.compare.top}
      {tip && <InfoTip text={copy.results.tips.topOne} label={copy.info} />}
    </span>
  );
}

/** Une ligne de faits, avec son icône teintée. */
export function Fact({
  icon,
  tint,
  label,
  tip,
  children,
}: {
  icon: ReactNode;
  tint: "blue" | "violet" | "teal" | "orange";
  label: string;
  tip?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt>
        <span className={`audit-fact-icon is-${tint}`} aria-hidden="true">
          {icon}
        </span>
        {label}
        {tip && <InfoTip text={tip} label={copy.info} />}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Demi-jauge de la chance d’atteindre le capital nécessaire, repère à 50 %. */
function ChanceGauge({ probability }: { probability: number }) {
  const tone = toneOf(probability, 1);
  return (
    <div className={`audit-chance ${tone}`}>
      <div className="audit-chance-gauge">
        <svg viewBox="0 0 140 80" aria-hidden="true">
          <path className="audit-chance-track" d="M 14 72 A 56 56 0 0 1 126 72" />
          <path
            className="audit-chance-arc"
            d="M 14 72 A 56 56 0 0 1 126 72"
            pathLength={100}
            style={{ ["--chance" as string]: Math.max(0.005, Math.min(1, probability)) }}
          />
          <line className="audit-chance-tick" x1="70" y1="5" x2="70" y2="27" />
        </svg>
        <strong>{pct(probability, 1)}</strong>
      </div>
      <p>
        {r.probability}
        <small>{r.chanceHint}</small>
      </p>
    </div>
  );
}

/** Le capital médian face au capital nécessaire, en deux barres à la même échelle. */
function CapitalBars({ median, need }: { median: number; need: number }) {
  const scale = Math.max(median, need, 1);
  const tone = toneOf(need > 0 ? median / need : 1);
  return (
    <div className="audit-bars" role="group" aria-label={r.capitalVsNeed}>
      <div className={`audit-bar ${tone}`}>
        <span>{r.median}</span>
        <strong>{chf(median)} CHF</strong>
        <span className="audit-bar-track" aria-hidden="true">
          <span style={{ width: `${(median / scale) * 100}%` }} />
        </span>
      </div>
      <div className="audit-bar is-need">
        <span>{copy.results.kpis.needed}</span>
        <strong>{chf(need)} CHF</strong>
        <span className="audit-bar-track" aria-hidden="true">
          <span style={{ width: `${(need / scale) * 100}%` }} />
        </span>
      </div>
    </div>
  );
}

/** L’effort mensuel qui atteint la cible au taux annualisé de la stratégie. */
function Effort({ effort, monthly }: { effort: number | null; monthly: number }) {
  return (
    <div className="audit-effort">
      <span className="audit-effort-icon" aria-hidden="true">
        <HandCoins />
      </span>
      <div>
        <p className="audit-effort-label">
          {r.effort}
          <InfoTip text={copy.results.tips.effort} label={copy.info} />
        </p>
        {effort === null ? (
          <p className="audit-effort-value is-text">{r.effortNone}</p>
        ) : effort === 0 ? (
          <p className="audit-effort-value is-text">{r.effortZero}</p>
        ) : (
          <>
            <p className="audit-effort-value">
              {chf(effort)} <small>{r.effortUnit}</small>
            </p>
            <p className={`audit-effort-delta ${effort > monthly ? "is-low" : "is-good"}`}>
              {effort > monthly
                ? interpolate(r.effortMore, {
                    amount: chf(effort - monthly),
                    current: chf(monthly),
                  })
                : interpolate(r.effortLess, { current: chf(monthly) })}
            </p>
          </>
        )}
        {effort !== null && effort > MONTHLY_CAP && (
          <p className="audit-effort-cap">
            <TriangleAlert aria-hidden="true" />
            {r.effortCap}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Une stratégie à la retraite (4 novembre 2026) : la chance d’atteindre la cible en vert ou en
 * rouge, le capital médian face au capital nécessaire, la projection, l’éventail, les années et
 * l’effort nécessaires. La vôtre à gauche, Hyperion à droite dans la synthèse.
 */
export function StrategyOutlook({
  outcome,
  title,
  icon,
  monthly,
  need,
  tag,
  gain,
  accent = false,
  children,
}: {
  outcome: Outcome;
  title: string;
  icon: ReactNode;
  monthly: number;
  need: number;
  tag?: ReactNode;
  /** Capital médian de plus que votre stratégie, affiché s’il est positif. */
  gain?: number;
  accent?: boolean;
  children?: ReactNode;
}) {
  const { simulation } = outcome;
  const median = simulation?.percentiles.p50 ?? outcome.deterministic.final;
  const probability = simulation?.probabilityAtOrAbove ?? null;
  return (
    <article className={`audit-card audit-outlook ${accent ? "audit-card-hyperion" : ""}`}>
      <div className="audit-outlook-head">
        <h3>
          <span className="audit-card-icon" aria-hidden="true">
            {icon}
          </span>
          {title}
        </h3>
        {tag}
      </div>
      {probability !== null && <ChanceGauge probability={probability} />}
      <CapitalBars median={median} need={need} />
      {gain !== undefined && gain > 0 && (
        <p className="audit-gain">
          <ArrowUpRight aria-hidden="true" />
          {interpolate(r.gain, { amount: chf(gain) })}
        </p>
      )}
      <dl className="audit-facts">
        <Fact
          icon={<TrendingUp />}
          tint="blue"
          label={r.deterministic}
          tip={copy.results.tips.cagr}
        >
          {chf(outcome.deterministic.final)} CHF{" "}
          <small>{interpolate(r.perYear, { rate: pct(outcome.cagr, 2) })}</small>
        </Fact>
        {simulation && (
          <Fact
            icon={<ArrowLeftRight />}
            tint="violet"
            label={r.range}
            tip={copy.results.tips.percentile}
          >
            {chf(simulation.percentiles.p10)} {r.and} {chf(simulation.percentiles.p90)} CHF
          </Fact>
        )}
        <Fact
          icon={<Hourglass />}
          tint="orange"
          label={r.yearsNeeded}
          tip={copy.results.tips.yearsNeeded}
        >
          {outcome.yearsNeeded === 0 ? r.effortZero : yearsLabel(outcome.yearsNeeded)}
        </Fact>
      </dl>
      <Effort effort={outcome.effort} monthly={monthly} />
      {children}
    </article>
  );
}
