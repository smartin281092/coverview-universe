import { useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Check, Folder, MessageCircle } from "lucide-react";
import type { IdentityMe } from "@coverview/api-client";
import type { OfferGroupItem } from "../offers/offer-groups";
import { amountsInText } from "@coverview/ui/number-format";
import { OfferSourcePreview } from "../offers/OfferSourcePreview";
import { ModelFacts } from "../offers/OfferDetails";
import { benefitAmount } from "../offers/OfferMatrix";
import { OfferArt } from "./OfferArt";
import { RecordRow } from "./RecordRow";
import { useWalletProfileScope } from "../profile/use-wallet-profile-scope";
import { WalletSelect } from "./WalletSelect";
import { money } from "./components";

type Item = { lead: OfferGroupItem["lead"]; offer: OfferGroupItem["offers"][number] };

export function OfferRecord({
  identity,
  current,
  siblings,
  move,
  choose,
  disabled,
  section,
}: {
  identity: IdentityMe;
  current: Item;
  siblings: Item[];
  move: (position: number) => void;
  choose: () => void;
  disabled: boolean;
  section: (tab: "documents" | "comments") => void;
}) {
  const { t, i18n } = useTranslation("offers");
  const navigate = useNavigate();
  const { profileId } = useWalletProfileScope();
  const params = new URLSearchParams(useLocation().searchStr);
  const [preview, setPreview] = useState(false);
  const { lead, offer } = current;
  const request = siblings.filter((item) => item.lead.id === lead.id);
  const eligible = request.filter((item) => item.offer.canCompare);
  const prior = eligible.find((item) => item.offer.id === params.get("compare"));
  const other = eligible.find((item) => item.offer.id === params.get("against"));
  const inPair = prior && other && prior !== other && (current === prior || current === other);
  const against = eligible.find((item) => item !== current);
  const compare = () =>
    against &&
    void navigate({
      to: "/offers",
      search: {
        profile: profileId ?? lead.clientProfileId ?? "self",
        compare: inPair ? prior.offer.id : offer.id,
        against: inPair ? other.offer.id : against.offer.id,
      },
    });
  const name = inPair ? (current === prior ? "A" : "B") : request.indexOf(current) + 1;
  const caption = request.length === 1 ? t("offerPage.details.offer") : t("nitro.offer", { name });
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-CH", { timeZone: "Europe/Zurich" });
  const selected = offer.state === "selected";
  return (
    <>
      <div className="record-bar">
        <button type="button" onClick={inPair ? compare : () => void navigate({ to: "/offers" })}>
          <ArrowLeft aria-hidden="true" size={20} />
          {caption}
        </button>
        {siblings.length > 1 && (
          <WalletSelect
            pill
            label={t("offerPage.dots")}
            value={offer.id}
            onValueChange={(id) => move(siblings.findIndex((item) => item.offer.id === id))}
            displayValue={String(siblings.indexOf(current) + 1) + " / " + siblings.length}
            icon={<OfferArt category={lead.category} />}
            options={siblings.map(({ offer: o }) => ({
              value: o.id,
              label: o.company,
              description: o.product,
            }))}
          />
        )}
      </div>
      <header className="record-title record-offer-title">
        <OfferArt category={lead.category} />
        <div>
          <h1>{offer.company}</h1>
          <p>
            {[offer.product, lead.object || lead.title]
              .filter((v, i, all) => all.indexOf(v) === i)
              .join(" · ")}
          </p>
        </div>
      </header>
      <dl className="record-facts">
        <div>
          <dt>{t("offerPage.details.premium")}</dt>
          <dd>
            {offer.annualPremiumMinor === null
              ? t("missing")
              : money(offer.annualPremiumMinor, offer.currency)}
          </dd>
        </div>
        {offer.features.map((feature, i) => (
          <div key={i}>
            <dt>{feature.label}</dt>
            <dd>
              {feature.limit
                ? benefitAmount(feature.limit, t)
                : feature.value
                  ? amountsInText(feature.value, i18n.language)
                  : !feature.coverage || feature.coverage === "unknown"
                    ? t("missing")
                    : null}
              {feature.coverage && feature.coverage !== "unknown" && (
                <small>{t(`offerPage.details.${feature.coverage}`)}</small>
              )}
              {feature.verification === "to_verify" && <small>{t("comparison.uncertain")}</small>}
              {feature.conditions && <small>{feature.conditions}</small>}
              {feature.exclusions && (
                <small>{t("comparison.exclusions", { value: feature.exclusions })}</small>
              )}
            </dd>
          </div>
        ))}
        {offer.validUntil && (
          <div>
            <dt>{t("offerPage.details.validUntil")}</dt>
            <dd>{date(offer.validUntil)}</dd>
          </div>
        )}
        {offer.effectiveDate && (
          <div>
            <dt>{t("offerPage.details.effectiveDate")}</dt>
            <dd>{date(offer.effectiveDate)}</dd>
          </div>
        )}
        {offer.reference && (
          <div>
            <dt>{t("offerPage.details.reference")}</dt>
            <dd>{offer.reference}</dd>
          </div>
        )}
        <div>
          <dt>{t("offerPage.details.status")}</dt>
          <dd>
            {["published", "viewed"].includes(offer.state)
              ? t("offerPage.details.available")
              : t(`state.${offer.state}`)}
          </dd>
        </div>
      </dl>
      {offer.summary && <p className="record-note">{offer.summary}</p>}
      {offer.limitations && (
        <div className="record-box">
          <h2>{t("offerPage.details.limitations")}</h2>
          <p>{offer.limitations}</p>
        </div>
      )}
      {offer.healthModelId && <ModelFacts modelId={offer.healthModelId} />}
      <RecordRow
        icon={<OfferArt category={lead.category} />}
        title={t("nitro.source")}
        sub={offer.canDownload ? offer.product : t("offerPage.documents.empty")}
        disabled={!offer.canDownload}
        onClick={() => setPreview(true)}
      />
      {preview && offer.canDownload && (
        <OfferSourcePreview
          identity={identity}
          offer={offer}
          leadId={lead.id}
          onClose={() => setPreview(false)}
        />
      )}
      {!disabled && !selected && (
        <div className="record-box">
          <h2>{t("nitro.before")}</h2>
          <p>{t("nitro.notice")}</p>
        </div>
      )}
      <button type="button" className="record-primary" disabled={disabled} onClick={choose}>
        {selected && <Check size={17} aria-hidden="true" />}
        {t(selected ? "selected" : "choose")}
      </button>
      {offer.canCompare && against && (
        <button type="button" className="record-link" onClick={compare}>
          {t(inPair ? "nitro.back" : "nitro.compare")}
        </button>
      )}
      <RecordRow
        icon={<MessageCircle />}
        title={t("offerPage.tabs.comments")}
        onClick={() => section("comments")}
      />
      <RecordRow
        icon={<Folder />}
        title={t("offerPage.tabs.documents")}
        onClick={() => section("documents")}
      />
    </>
  );
}
