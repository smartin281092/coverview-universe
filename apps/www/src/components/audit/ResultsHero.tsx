import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CircleCheck,
  Flag,
  Link2,
  Pencil,
  PiggyBank,
  Settings2,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { auditCopy as copy } from "../../content/fr/audit";
import { SceneBackdrop } from "../scene/SceneBackdrop";
import { AnimatedNumber } from "./AnimatedNumber";
import type { AuditReport } from "./audit-compute";
import { chf, interpolate, pct, toneOf } from "./format";
import { InfoTip } from "./InfoTip";
import { MAX_YEARS_NEEDED } from "./projection";
import { providerLogos } from "./provider-logos";
import { MONTHLY_SLIDER, PILLAR_MONTHLY_MAX, withPlanned, type Answers } from "./audit-state";

const percentOf = (value: number) => `${Math.round(value * 100)} %`;
/** Délai après le dernier mouvement du curseur avant de relancer les calculs. */
const SLIDER_DEBOUNCE_MS = 300;

/** Le titre, sa part mise en valeur dans un `mark` quand elle s’y trouve. */
function Headline({ text, mark }: { text: string; mark: string }) {
  const at = mark ? text.indexOf(mark) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="audit-headline-mark">{mark}</mark>
      {text.slice(at + mark.length)}
    </>
  );
}

/**
 * Le versement mensuel en curseur (4 novembre 2026) : l’affichage suit le pouce, les calculs
 * repartent après une courte pause, avec les mêmes réponses et le nouveau versement.
 */
function MonthlySlider({
  answers,
  busy,
  onRevise,
}: {
  answers: Answers;
  busy: boolean;
  onRevise: (answers: Answers) => void;
}) {
  const r = copy.results.kpis;
  const current = answers.planned ?? answers.monthly ?? MONTHLY_SLIDER.min;
  const [draft, setDraft] = useState(current);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => setDraft(current), [current]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const min = Math.min(MONTHLY_SLIDER.min, current);
  const max = Math.max(MONTHLY_SLIDER.max, current);
  const at = (value: number) => ((value - min) / (max - min)) * 100;
  const change = (value: number) => {
    setDraft(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (value !== current) onRevise(withPlanned(answers, value));
    }, SLIDER_DEBOUNCE_MS);
  };
  return (
    <div className="audit-slider">
      <div className="audit-slider-head">
        <label htmlFor="audit-monthly-slider">
          <span className="audit-kpi-icon" aria-hidden="true">
            <PiggyBank />
          </span>
          {r.monthly}
        </label>
        <span className="audit-slider-status" aria-live="polite">
          {busy ? r.updating : ""}
        </span>
      </div>
      <p className="audit-slider-value">
        {chf(draft)} <small>{r.monthlyUnit}</small>
      </p>
      <div className="audit-slider-track">
        <span
          className="audit-slider-marker"
          style={{ left: `${at(PILLAR_MONTHLY_MAX)}%` }}
          aria-hidden="true"
        >
          {interpolate(r.sliderMarker, { amount: PILLAR_MONTHLY_MAX })}
        </span>
        <input
          id="audit-monthly-slider"
          type="range"
          min={min}
          max={max}
          step={1}
          value={draft}
          aria-valuetext={`${chf(draft)} ${r.monthlyUnit}`}
          style={{ ["--fill" as string]: `${at(draft)}%` }}
          onChange={(event) => change(event.target.valueAsNumber)}
        />
      </div>
      <div className="audit-slider-scale" aria-hidden="true">
        <span>{chf(min)} CHF</span>
        <span>{chf(max)} CHF</span>
      </div>
      <p className="audit-slider-hint">{r.sliderHint}</p>
    </div>
  );
}

/**
 * Le bandeau des résultats : la scène de l’accueil, l’objectif atteint en premier (4 novembre
 * 2026 : une carte comme les autres, vert dès 50 %, rouge et alerte en dessous), le verdict en
 * années, la stratégie, les capitaux espéré et nécessaire, puis le versement en curseur.
 */
export function ResultsHero({
  report,
  answers,
  busy,
  onRevise,
  onRestart,
  onOpenAssumptions,
}: {
  report: AuditReport;
  answers: Answers;
  busy: boolean;
  onRevise: (answers: Answers) => void;
  onRestart: () => void;
  onOpenAssumptions: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const { inputs } = report;
  const own = report.outcomes[0];
  if (!own) return null;
  const expected = own.simulation?.percentiles.p50 ?? own.deterministic.final;
  const needed = inputs.need.atRetirement;
  const reached = needed > 0 ? expected / needed : 1;
  const tone = toneOf(reached);
  const years = own.yearsNeeded;
  const r = copy.results;
  const [headline, mark] =
    years === null
      ? [r.headline.never, r.headline.marks.never]
      : years === 0
        ? [r.headline.reached, r.headline.marks.reached]
        : years >= MAX_YEARS_NEEDED
          ? [
              interpolate(r.headline.beyond, { max: MAX_YEARS_NEEDED }),
              interpolate(r.headline.marks.beyond, { max: MAX_YEARS_NEEDED }),
            ]
          : years === 1
            ? [r.headline.year, r.headline.marks.year]
            : [
                interpolate(r.headline.years, { years }),
                interpolate(r.headline.marks.years, { years }),
              ];
  const sub = interpolate(years === null ? r.headline.subNone : r.headline.sub, {
    age: answers.retirementAge,
    rate: pct(own.cagr, 2),
    left: inputs.yearsToRetirement,
  });
  const logo = answers.provider ? providerLogos[answers.provider] : undefined;
  const strategyLine = own.solution.provider
    ? interpolate(r.strategyLine, { provider: own.solution.provider, strategy: own.solution.label })
    : own.solution.label;
  const share = () => {
    void navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      })
      .catch(() => setCopied(false));
  };
  return (
    <section className="audit-hero" aria-labelledby="audit-headline">
      <SceneBackdrop />
      <div className="audit-container audit-hero-inner">
        <div className="audit-hero-top">
          <button type="button" className="audit-hero-back" onClick={onRestart}>
            <ArrowLeft aria-hidden="true" />
            {copy.nav.restart}
          </button>
          <button type="button" className="audit-hero-back" onClick={onOpenAssumptions}>
            <Settings2 aria-hidden="true" />
            {r.assumptions}
          </button>
        </div>
        <div className="audit-hero-cards">
          <div className={`audit-goal ${tone}`}>
            <span className="audit-goal-icon" aria-hidden="true">
              {tone === "is-good" ? <CircleCheck /> : <TriangleAlert />}
            </span>
            <p>
              <span className="audit-goal-label">{r.kpis.reached}</span>
              <span className="audit-goal-value">
                <AnimatedNumber value={reached} format={percentOf} />
              </span>
            </p>
          </div>
        </div>
        <p className="audit-eyebrow audit-eyebrow-light">{r.eyebrow}</p>
        <h1 id="audit-headline" className="audit-headline">
          <Headline text={headline} mark={mark} />
        </h1>
        <p className="audit-hero-sub">
          {sub} <InfoTip text={r.tips.yearsNeeded} label={copy.info} />
        </p>
        <div className="audit-hero-strategy">
          {logo && (
            <span
              className="audit-hero-logo"
              style={logo.background ? { background: logo.background } : undefined}
            >
              <img src={logo.src} alt="" width="48" height="24" />
            </span>
          )}
          <span>{strategyLine}</span>
        </div>
        <button type="button" className="audit-hero-change" onClick={onOpenAssumptions}>
          <Pencil aria-hidden="true" />
          {r.change}
        </button>
        <dl className="audit-kpis audit-hero-cards">
          <div>
            <dt>
              <span className="audit-kpi-icon" aria-hidden="true">
                <TrendingUp />
              </span>
              {interpolate(r.kpis.expected, { age: answers.retirementAge })}
              <InfoTip text={r.tips.median} label={copy.info} />
            </dt>
            <dd className={tone}>
              <AnimatedNumber value={expected} format={chf} />
              <small>{r.kpis.chf}</small>
            </dd>
            <p>{r.kpis.expectedHint}</p>
          </div>
          <div>
            <dt>
              <span className="audit-kpi-icon" aria-hidden="true">
                <Flag />
              </span>
              {r.kpis.needed}
              <InfoTip text={r.tips.inflation} label={copy.info} />
            </dt>
            <dd>
              <AnimatedNumber value={needed} format={chf} />
              <small>{r.kpis.chf}</small>
            </dd>
            <p>{interpolate(r.kpis.neededHint, { inflation: pct(answers.inflation, 1) })}</p>
          </div>
        </dl>
        <div className="audit-hero-cards">
          <MonthlySlider answers={answers} busy={busy} onRevise={onRevise} />
        </div>
        <div className="audit-hero-share">
          <button type="button" className="audit-hero-back" onClick={share}>
            <Link2 aria-hidden="true" />
            {copied ? r.shared : r.share}
          </button>
          <span>{r.shareNote}</span>
        </div>
      </div>
    </section>
  );
}
