import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import type { IdentityMe } from "@coverview/api-client";
import type { OfferGroupItem } from "../offers/offer-groups";
import { partnerApi } from "../../partner-api";
import { benefitAmount } from "../offers/OfferMatrix";
import { amountsInText } from "@coverview/ui/number-format";
import { OfferArt } from "./OfferArt";
import { money, Row } from "./components";
import { WalletSelect } from "./WalletSelect";

type Props = {
  identity: IdentityMe;
  question: (message: string) => void;
  profile: string;
  lead: OfferGroupItem["lead"];
  options: OfferGroupItem["offers"];
  first: string | null;
  second: string | null;
};
const number = (minor: number | null) =>
  minor === null ? "—" : money(minor, "CHF").replace(/\s*CHF$/, "");

export function OfferComparison({
  identity,
  profile,
  lead,
  options,
  first,
  second,
  question,
}: Props) {
  const { t, i18n } = useTranslation("offers");
  const navigate = useNavigate();
  const [all, expand] = useState(false);
  const detail = useQuery({
    queryKey: [
      "private",
      identity.user.id,
      identity.session.id,
      "nitro",
      profile,
      "comparison",
      lead.id,
    ],
    queryFn: ({ signal }) => partnerApi.lead(lead.id, signal, true),
    gcTime: 0,
    retry: false,
    refetchInterval: 15000,
  });
  const a = options.find((o) => o.id === first),
    b = options.find((o) => o.id === second);
  if (!a || !b || a.id === b.id) return <p>{t("nitro.unavailable")}</p>;
  const pair = [a, b];
  const sameExpiry = a.validUntil && a.validUntil === b.validUntil ? a.validUntil : null;
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString("fr-CH", { timeZone: "Europe/Zurich" });
  const search = { profile, compare: a.id, against: b.id };
  const show = (offerId: string) =>
    void navigate({ to: "/offers/$leadId/$offerId", params: { leadId: lead.id, offerId }, search });
  const set = (i: number, value: string) =>
    void navigate({
      to: "/offers",
      replace: true,
      search: { ...search, [i === 0 ? "compare" : "against"]: value },
    });
  const names = ["A", "B"];
  const matrix = detail.isError ? null : detail.data?.offerComparison;
  const positions = pair.map(
    (o) =>
      matrix?.columns.findIndex((col) => col.offerId === o.id && col.offerVersion === o.version) ??
      -1,
  );
  const aligned = positions.every((i) => i >= 0);
  const ref = aligned ? (matrix?.columns.findIndex((col) => col.kind === "current") ?? -1) : -1;
  if (ref >= 0) positions.unshift(ref);
  const columns = positions.map((i) => matrix?.columns[i]);
  const rows = aligned
    ? (matrix?.rows.filter((row) => positions.some((i) => row.cells[i])) ?? [])
    : [];
  const changed = rows.filter((row) => row.primary);
  const visible = all ? rows : (changed.length ? changed : rows).slice(0, 5);
  const hasDetail =
    rows.length > visible.length ||
    rows.some((row) =>
      positions.some((i) => {
        const cell = row.cells[i];
        return cell?.conditions || cell?.exclusions || cell?.source;
      }),
    );
  const summary =
    aligned && columns.some((c) => c?.summary?.losses || c?.summary?.exclusionsChanged);
  return (
    <section className="cv-compare">
      <h2>{lead.object || lead.title}</h2>
      <p>
        {sameExpiry && t("nitro.expireTogether", { date: date(sameExpiry) })}{" "}
        {t("nitro.compareNote")} {ref < 0 && aligned && t("nitro.withoutReference")}
      </p>
      {options.length > 2 && (
        <div className="cv-pair">
          {pair.map((o, i) => (
            <WalletSelect
              key={i}
              label={t("nitro.offer", { name: names[i] })}
              value={o.id}
              onValueChange={(value) => set(i, value)}
              icon={<OfferArt category={lead.category} />}
              options={options.map((option) => ({
                value: option.id,
                label: option.company,
                description: option.product,
                disabled: option.id === pair[1 - i]?.id,
              }))}
            />
          ))}
        </div>
      )}
      <table aria-label={t("comparison.title")}>
        <thead>
          <tr>
            <th scope="col">{t("comparison.criterion")}</th>
            {ref >= 0 && (
              <th scope="col">
                {t("nitro.current")}
                <small>{columns[0]?.company}</small>
              </th>
            )}
            {pair.map((o, i) => (
              <th key={o.id} scope="col">
                {t("nitro.offer", { name: names[i] })}
                <small>
                  {options.length > 2 || a.company === b.company ? o.product : o.company}
                </small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{t("nitro.price")}</th>
            {ref >= 0 && (
              <td>
                {number(columns[0]?.annualPremiumMinor ?? null)}
                {columns[0]?.premiumStatus === "to_verify" && (
                  <small>{t("comparison.uncertain")}</small>
                )}
              </td>
            )}
            {pair.map((o, idx) => (
              <td key={o.id}>
                {number(o.annualPremiumMinor)}
                {aligned && columns[idx + (ref >= 0 ? 1 : 0)]?.premiumStatus === "to_verify" && (
                  <small>{t("comparison.uncertain")}</small>
                )}
              </td>
            ))}
          </tr>
          {visible.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.label ?? t(`comparison.benefit.${row.category}`)}</th>
              {positions.map((i) => {
                const cell = row.cells[i];
                return (
                  <td key={i}>
                    {!cell || cell.verification === "missing"
                      ? "—"
                      : cell.limit
                        ? benefitAmount(cell.limit, t)
                        : cell.value
                          ? amountsInText(cell.value, i18n.language)
                          : t(`comparison.coverage.${cell.coverage}`)}
                    {cell?.verification === "to_verify" && (
                      <small>{t("comparison.uncertain")}</small>
                    )}
                    {cell?.change &&
                      !["identical", "missing", "to_verify"].includes(cell.change) && (
                        <small>{t(`comparison.change.${cell.change}`)}</small>
                      )}
                    {all && cell?.conditions && (
                      <small>{amountsInText(cell.conditions, i18n.language)}</small>
                    )}
                    {all && cell?.exclusions && (
                      <small>
                        {t("comparison.exclusions", {
                          value: amountsInText(cell.exclusions, i18n.language),
                        })}
                      </small>
                    )}
                    {all && cell?.source && (
                      <small>
                        {cell.page == null
                          ? t("comparison.sourceQuote", { quote: cell.source })
                          : t("comparison.sourcePage", { page: cell.page, quote: cell.source })}
                      </small>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          {ref >= 0 && (
            <tr>
              <th scope="row">{t("nitro.difference")}</th>
              {columns.map((col, i) => (
                <td key={i}>
                  {(col?.annualDifferenceMinor ?? 0) > 0 ? "+" : ""}
                  {number(col?.annualDifferenceMinor ?? null)}
                </td>
              ))}
            </tr>
          )}
          {!sameExpiry && pair.some((o) => o.validUntil) && (
            <tr>
              <th scope="row">{t("nitro.validity")}</th>
              {ref >= 0 && <td>{number(null)}</td>}
              {pair.map((o) => (
                <td key={o.id}>{o.validUntil ? date(o.validUntil) : "—"}</td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      {hasDetail || all ? (
        <button className="link" aria-expanded={all} onClick={() => expand(!all)}>
          {t(all ? "nitro.less" : "nitro.more")}
        </button>
      ) : null}
      {detail.isPending ? (
        <p role="status">{t("nitro.loading")}</p>
      ) : (
        !aligned && <p>{t("nitro.unavailableMatrix")}</p>
      )}
      {detail.isError && (
        <button className="link" onClick={() => void detail.refetch()}>
          {t("retry")}
        </button>
      )}
      <div className={"box" + (summary ? " warm" : "")}>
        <h4>{t(summary ? "nitro.different" : "nitro.before")}</h4>
        {ref >= 0 &&
          columns.slice(1).map(
            (col, i) =>
              col?.summary && (
                <p key={col.offerId}>
                  {t("nitro.offer", { name: names[i] })}
                  {" · "}
                  {t("comparison.gains", { count: col.summary.gains })}
                  {" · "}
                  {t("comparison.losses", { count: col.summary.losses })}
                  {!!col.summary.exclusionsChanged &&
                    " · " +
                      t("comparison.exclusionsChanged", { count: col.summary.exclusionsChanged })}
                  {!!col.summary.toVerify &&
                    " · " + t("comparison.toVerify", { count: col.summary.toVerify })}
                  {!!col.summary.missing &&
                    " · " + t("comparison.missing", { count: col.summary.missing })}
                </p>
              ),
          )}
        <p>{t("nitro.verify")}</p>
      </div>
      <div className="cv-pair">
        {pair.map((o, i) => (
          <button className="outline" key={o.id} onClick={() => show(o.id)}>
            {t("nitro.see", { name: names[i] })}
          </button>
        ))}
      </div>
      <Row
        icon="chat"
        title={t("nitro.ask")}
        run={() =>
          question(
            t("nitro.advice", {
              title: lead.title,
              a: a.company + " · " + a.product,
              b: b.company + " · " + b.product,
            }),
          )
        }
      />
    </section>
  );
}
