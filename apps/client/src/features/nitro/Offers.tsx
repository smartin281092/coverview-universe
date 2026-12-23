import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { IdentityMe } from "@coverview/api-client";
import { partnerApi } from "../../partner-api";
import { money, Row, I } from "./components";
import { OfferArt } from "./OfferArt";
import { OfferComparison } from "./OfferComparison";

export function Offers({
  id,
  me,
  ask,
  question,
}: {
  id: string;
  me: IdentityMe;
  ask: () => void;
  question?: (message: string) => void;
}) {
  const { t } = useTranslation("offers");
  const navigate = useNavigate();
  const params = new URLSearchParams(useLocation().searchStr);
  const q = useQuery({
    queryKey: ["private", me.user.id, me.session.id, "nitro", id, "offers"],
    gcTime: 0,
    retry: false,
    refetchInterval: 15000,
    queryFn: ({ signal }) => partnerApi.walletOffers({ clientProfileId: id }, signal),
  });
  const back = () => void navigate({ to: "/offers", search: { profile: id } });
  const bar = question && (
    <div className="bar">
      <b>
        <button className="icon" aria-label={t("offerPage.back")} onClick={back}>
          <I n="back" />
        </button>
        {t("nitro.suivi")}
      </b>
    </div>
  );
  if (q.isError)
    return (
      <>
        {bar}
        <button className="outline" onClick={() => void q.refetch()}>
          {t("retry")}
        </button>
      </>
    );
  if (q.isPending)
    return (
      <>
        {bar}
        <p role="status">{t("nitro.loading")}</p>
      </>
    );
  const open = (leadId: string, offerId: string) =>
    void navigate({
      to: "/offers/$leadId/$offerId",
      params: { leadId, offerId },
      search: { profile: id },
    });

  if (question) {
    const request = q.data.items.find((item) =>
      item.offers.some((o) => o.id === params.get("compare") && o.canCompare),
    );
    const options = request?.offers.filter((o) => o.canCompare) ?? [];
    return (
      <>
        {bar}
        {request && options.length >= 2 ? (
          <OfferComparison
            question={question}
            key={request.lead.id}
            identity={me}
            profile={id}
            lead={request.lead}
            options={options}
            first={params.get("compare")}
            second={params.get("against")}
          />
        ) : (
          <>
            <p>{t("nitro.unavailable")}</p>
            <button className="outline" onClick={back}>
              {t("nitro.seeOffers")}
            </button>
          </>
        )}
      </>
    );
  }
  return (
    <>
      {q.data.items.map(({ lead, offers }) => {
        const eligible = offers.filter((o) => o.canCompare);
        return (
          <section key={lead.id}>
            <div className="sub">{lead.title}</div>
            {offers.map((o) => (
              <Row
                key={o.id}
                icon={<OfferArt category={lead.category} />}
                title={o.company + " · " + o.product}
                sub={
                  o.annualPremiumMinor === null
                    ? t("nitro.unpriced")
                    : t("nitro.annual", { amount: money(o.annualPremiumMinor, "CHF") })
                }
                run={() => open(lead.id, o.id)}
              />
            ))}
            {eligible.length > 1 && (
              <button
                className="outline"
                onClick={() =>
                  void navigate({
                    to: "/offers",
                    search: { profile: id, compare: eligible[0]!.id, against: eligible[1]!.id },
                  })
                }
              >
                <I n="compare" />
                {t("nitro.compare")}
              </button>
            )}
          </section>
        );
      })}
      {!q.data.items.length && <p>{t("nitro.none")}</p>}
      <div className="space" />
      <button className="outline" onClick={ask}>
        {t("nitro.request")}
      </button>
    </>
  );
}
