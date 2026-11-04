import { useState } from "react";
import {
  ArrowLeft,
  Flag,
  Link2,
  Pencil,
  PiggyBank,
  Settings2,
  Target,
  TrendingUp,
} from "lucide-react";
import { auditCopy as copy } from "../../content/fr/audit";
import { SceneBackdrop } from "../scene/SceneBackdrop";
import { AnimatedNumber } from "./AnimatedNumber";
import type { AuditReport } from "./audit-compute";
import { chf, interpolate, pct, toneOf } from "./format";
import { InfoTip } from "./InfoTip";
import { MAX_YEARS_NEEDED } from "./projection";
import { providerLogos } from "./provider-logos";
import type { Answers } from "./audit-state";

const percentOf = (value: number) => `${Math.round(value * 100)} %`;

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
 * Le bandeau des résultats : la scène de l’accueil, l’objectif atteint en premier (4 novembre
 * 2026, vert dès 50 %, rouge en dessous), le verdict en années, la stratégie, puis trois chiffres.
 */
export function ResultsHero({
  report,
  answers,
  onRestart,
  onOpenAssumptions,
}: {
  report: AuditReport;
  answers: Answers;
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
        <div className={`audit-goal ${tone}`}>
          <div className="audit-goal-ring" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle className="audit-goal-track" cx="60" cy="60" r="52" />
              <circle
                className="audit-goal-arc"
                cx="60"
                cy="60"
                r="52"
                pathLength={100}
                transform="rotate(-90 60 60)"
                style={{ ["--goal" as string]: Math.max(0.005, Math.min(1, reached)) }}
              />
            </svg>
            <Target />
          </div>
          <div>
            <p className="audit-goal-label">{r.kpis.reached}</p>
            <p className="audit-goal-value">
              <AnimatedNumber value={reached} format={percentOf} />
            </p>
            <p className="audit-goal-hint">
              {interpolate(r.kpis.reachedHint, {
                expected: chf(expected),
                needed: chf(needed),
                age: answers.retirementAge,
              })}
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
        <dl className="audit-kpis">
          <div>
            <dt>
              <span className="audit-kpi-icon" aria-hidden="true">
                <PiggyBank />
              </span>
              {r.kpis.monthly}
            </dt>
            <dd>
              <AnimatedNumber value={inputs.monthly} format={chf} />
              <small>{r.kpis.monthlyUnit}</small>
            </dd>
          </div>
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
