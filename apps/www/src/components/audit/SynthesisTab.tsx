import {
  ArrowRight,
  CalendarClock,
  Coins,
  Flag,
  Landmark,
  PiggyBank,
  Scale,
  Sparkles,
  User,
  Wallet,
} from "lucide-react";
import { auditCopy as copy } from "../../content/fr/audit";
import { HyperionMark } from "../hyperion/HyperionMark";
import { OFFER_URL, leaveOffer } from "../hyperion/offer-handoff";
import type { AuditReport } from "./audit-compute";
import type { Answers } from "./audit-state";
import { chf, interpolate, pct } from "./format";
import { providerLogos } from "./provider-logos";
import { Fact, StrategyOutlook, TopTag } from "./StrategyOutlook";
import { HYPERION_ID, LAST_YEAR } from "./strategies";

const r = copy.results.synthesis;

/** Le logo d’Hyperion, blanc sur la pastille marine des cartes. */
const hyperionBadge = (
  <span className="audit-card-icon is-hyperion" aria-hidden="true">
    <HyperionMark size={18} />
  </span>
);

/**
 * La synthèse (4 novembre 2026) : votre stratégie à gauche et Hyperion à droite, chacune avec sa
 * chance d’atteindre la cible et l’effort nécessaire, puis ce qu’il vous faut et, tout en bas,
 * votre situation.
 */
export function SynthesisTab({
  report,
  answers,
  walletUrl,
  onCompare,
  onSimulate,
}: {
  report: AuditReport;
  answers: Answers;
  walletUrl: string;
  onCompare: () => void;
  onSimulate: (monthly: number) => void;
}) {
  const { inputs } = report;
  const own = report.outcomes[0];
  if (!own) return null;
  const hyperion =
    own.solution.strategyId === HYPERION_ID
      ? null
      : report.outcomes.find((outcome) => outcome.solution.strategyId === HYPERION_ID);
  const medianOf = (outcome: NonNullable<typeof hyperion>) =>
    outcome.simulation?.percentiles.p50 ?? outcome.deterministic.final;
  const since = answers.startYear ? LAST_YEAR - answers.startYear + 1 : 0;
  const profileLabel = own.solution.profile
    ? copy.steps.profile.options[own.solution.profile].label.toLowerCase()
    : null;
  const age = answers.retirementAge;
  // La carte de votre stratégie porte le logo de votre compagnie (4 novembre 2026), celui
  // d’Hyperion si c’est la vôtre, une icône à défaut de logo.
  const logo = answers.provider ? providerLogos[answers.provider] : undefined;
  const ownBadge =
    own.solution.strategyId === HYPERION_ID ? (
      hyperionBadge
    ) : logo ? (
      <span
        className="audit-card-logo"
        style={logo.background ? { background: logo.background } : undefined}
        aria-hidden="true"
      >
        <img src={logo.src} alt="" width="48" height="24" />
      </span>
    ) : (
      <span className="audit-card-icon" aria-hidden="true">
        <Landmark />
      </span>
    );
  const requestOffer = () =>
    leaveOffer({
      investment: inputs.monthly,
      birthYear: answers.birthYear ?? LAST_YEAR - inputs.age,
      initialCapital: inputs.initial,
    });
  const links = (
    <p className="audit-more-links">
      <a className="audit-link" href={walletUrl}>
        <Wallet aria-hidden="true" />
        {r.walletCta}
      </a>
      <a className="audit-link" href="/contact">
        {r.contactCta}
      </a>
    </p>
  );
  const needCard = (
    <article className={`audit-card ${hyperion ? "audit-card-wide" : ""}`}>
      <h3>
        <span className="audit-card-icon" aria-hidden="true">
          <Flag />
        </span>
        {r.need}
      </h3>
      <dl className={`audit-facts ${hyperion ? "audit-facts-grid" : ""}`}>
        <Fact icon={<Scale />} tint="orange" label={r.gap} tip={copy.results.tips.replacement}>
          {chf(inputs.need.gapMonthly)} CHF
          <small>{interpolate(r.gapHint, { share: pct(1 - answers.replacement, 1) })}</small>
        </Fact>
        <Fact icon={<PiggyBank />} tint="teal" label={r.needToday}>
          {chf(inputs.need.today)} CHF
          <small>
            {interpolate(r.needHint, {
              years: answers.retirementYears,
              age,
              end: age + answers.retirementYears,
            })}
          </small>
        </Fact>
        <Fact
          icon={<Flag />}
          tint="blue"
          label={interpolate(r.needAtRetirement, { age })}
          tip={copy.results.tips.inflation}
        >
          {chf(inputs.need.atRetirement)} CHF
          <small>
            {interpolate(r.needAtRetirementHint, {
              inflation: pct(answers.inflation, 1),
              left: inputs.yearsToRetirement,
            })}
          </small>
        </Fact>
      </dl>
    </article>
  );
  return (
    <div className="audit-grid">
      <StrategyOutlook
        outcome={own}
        title={interpolate(r.retirement, { age })}
        badge={ownBadge}
        monthly={inputs.monthly}
        need={inputs.need.atRetirement}
        onSimulate={onSimulate}
      >
        {!hyperion && (
          <>
            <div className="audit-actions">
              <button type="button" className="audit-button" onClick={onCompare}>
                {r.compareCta}
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
            {links}
          </>
        )}
      </StrategyOutlook>
      {hyperion ? (
        <StrategyOutlook
          outcome={hyperion}
          title={interpolate(r.retirementHyperion, { age })}
          badge={hyperionBadge}
          monthly={inputs.monthly}
          need={inputs.need.atRetirement}
          tag={<TopTag />}
          gain={medianOf(hyperion) - medianOf(own)}
          accent
          onSimulate={onSimulate}
        >
          <p className="audit-card-text">{r.hyperionText}</p>
          <div className="audit-actions">
            <a className="audit-button" href={OFFER_URL} onClick={requestOffer}>
              {r.hyperionCta}
              <ArrowRight aria-hidden="true" />
            </a>
            <button type="button" className="audit-button audit-button-light" onClick={onCompare}>
              {r.compareCta}
            </button>
          </div>
          {links}
        </StrategyOutlook>
      ) : (
        needCard
      )}
      {hyperion && needCard}
      <article className="audit-card audit-card-wide">
        <h3>
          <span className="audit-card-icon" aria-hidden="true">
            <User />
          </span>
          {r.situation}
        </h3>
        <dl className="audit-facts audit-facts-grid">
          {own.solution.provider && (
            <Fact icon={<Landmark />} tint="blue" label={r.provider}>
              {own.solution.provider}
            </Fact>
          )}
          <Fact icon={<Sparkles />} tint="violet" label={r.strategy}>
            {own.solution.profile
              ? interpolate(r.proxy, { profile: profileLabel ?? "", strategy: own.solution.label })
              : own.solution.label}
          </Fact>
          {answers.has && answers.startYear && (
            <Fact icon={<CalendarClock />} tint="teal" label={r.since}>
              {answers.startYear} · {interpolate(r.years, { count: since })}
            </Fact>
          )}
          <Fact icon={<PiggyBank />} tint="orange" label={r.capitalToday}>
            {chf(inputs.initial)} CHF
            <small>
              {inputs.initialDeclared
                ? r.capitalDeclared
                : inputs.reconstructed
                  ? interpolate(r.capitalEstimated, { year: answers.startYear ?? LAST_YEAR })
                  : ""}
            </small>
          </Fact>
          {inputs.reconstructed && (
            <Fact icon={<Coins />} tint="teal" label={r.invested}>
              {chf(inputs.reconstructed.invested)} CHF
            </Fact>
          )}
          <Fact icon={<User />} tint="blue" label={r.age}>
            {interpolate(r.ageLine, { age: inputs.age, left: inputs.yearsToRetirement })}
          </Fact>
        </dl>
      </article>
      <p className="audit-notice">{r.notice}</p>
    </div>
  );
}
