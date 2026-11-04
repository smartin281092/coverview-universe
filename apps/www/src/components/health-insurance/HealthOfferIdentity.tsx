import type { HealthOffer } from "@coverview/api-client/health-insurance";
import { healthCopy as copy } from "../../content/fr/health-insurance";
import { HealthIcon } from "./HealthIcon";
import { LaurelIcon } from "./LaurelIcon";

const assets = import.meta.glob<string>("../../assets/health-insurers/*.{svg,png}", {
  eager: true,
  query: "?url",
  import: "default",
});
const logos = new Map(
  Object.entries(assets).map(([path, url]) => [Number(path.match(/\/(\d+)\./)?.[1]), url]),
);
export function HealthInsurerLogo({
  offer,
  labelled = false,
}: {
  offer: Pick<HealthOffer, "insurerId" | "insurerName" | "insurerBrand">;
  labelled?: boolean;
}) {
  const logo = logos.get(offer.insurerId);
  return (
    <span
      className={`hi-insurer-logo${offer.insurerId === 1386 ? " is-reversed" : ""}`}
      aria-hidden={!labelled}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? (offer.insurerBrand ?? offer.insurerName) : undefined}
    >
      {logo ? (
        <img src={logo} alt="" width="84" height="40" />
      ) : (
        <span>{(offer.insurerBrand ?? offer.insurerName).slice(0, 2)}</span>
      )}
    </span>
  );
}
const icons = {
  free: "shield",
  gp: "doctor",
  network: "network",
  phone: "phone",
  video: "video",
  pharmacy: "pharmacy",
} as const;
const categoryIcons = {
  BASE: "shield",
  PRAXIS: "doctor",
  TEL_DIG: "phone",
  FLEX: "network",
  PHARM: "pharmacy",
} as const;
export function HealthContactTags({ offer }: { offer: HealthOffer }) {
  return (
    <span className="hi-contact-tags">
      {offer.firstContacts?.length ? (
        offer.firstContacts.map((contact) => (
          <span className="hi-contact-tag" key={contact}>
            <HealthIcon name={icons[contact]} size={14} />
            {copy.contactLabels[contact]}
          </span>
        ))
      ) : (
        <span className="hi-contact-tag">
          <HealthIcon name={categoryIcons[offer.category]} size={14} />
          {offer.residenceCountry ? copy.foreignModelType : copy.typeLabels[offer.category]}
        </span>
      )}
    </span>
  );
}
// The model page's first contacts (23 October 2026): each way in the insurer documents, with a
// plain sentence (24 October 2026: « exactement à quoi ça correspond », no pending check
// shown); without a documented list, the model type.
export function HealthFirstContacts({ offer }: { offer: HealthOffer }) {
  const contacts = offer.firstContacts ?? [];
  return (
    <section className="hi-first-contacts" aria-labelledby="hi-first-contacts-title">
      <h4 id="hi-first-contacts-title">{copy.firstContactTitle}</h4>
      {contacts.length ? (
        <ul>
          {contacts.map((contact) => (
            <li key={contact}>
              <span className="hi-first-contact-icon">
                <HealthIcon name={icons[contact]} size={18} />
              </span>
              <span>
                <strong>{copy.contactLabels[contact]}</strong>
                <small>{copy.contactDetails[contact]}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <ul>
          <li>
            <span className="hi-first-contact-icon">
              <HealthIcon name={categoryIcons[offer.category]} size={18} />
            </span>
            <span>
              <strong>
                {offer.residenceCountry ? copy.foreignModelType : copy.typeLabels[offer.category]}
              </strong>
            </span>
          </li>
        </ul>
      )}
    </section>
  );
}
export function HealthOfferBadges({
  cheapest = false,
  preferred = false,
  provisional = false,
}: {
  cheapest?: boolean;
  preferred?: boolean;
  provisional?: boolean;
}) {
  if (!cheapest && !preferred) return null;
  return (
    <span className="hi-offer-badges">
      {cheapest && (
        <span className="hi-offer-badge is-cheapest" title={copy.lowestPriceHint}>
          <HealthIcon name="discount" size={14} />
          {copy.lowestPrice}
        </span>
      )}
      {preferred && (
        <span
          className="hi-offer-badge is-preferred"
          title={provisional ? copy.provisionalBadge : undefined}
        >
          <HealthIcon name="verified" size={14} />
          {copy.mostSuitable}
          {provisional && <span aria-label={copy.provisionalBadge}>*</span>}
        </span>
      )}
    </span>
  );
}
// The first model of a partner insurer in its list (23 October 2026): a pink laurel wreath, as a tag
// in the list and as a mark in the map's region card.
export function HealthRecommendedTag() {
  return (
    <span className="hi-recommended-tag" title={copy.recommendedHint}>
      <LaurelIcon />
      {copy.recommended}
    </span>
  );
}
export function HealthRecommendedMark() {
  return (
    <span
      className="hi-recommended-mark"
      role="img"
      aria-label={copy.recommended}
      title={copy.recommendedHint}
    >
      <LaurelIcon />
    </span>
  );
}
