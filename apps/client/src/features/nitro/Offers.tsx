import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { IdentityMe } from "@coverview/api-client";
import { partnerApi } from "../../partner-api";
import { money, Row, I } from "./components";
export function Offers({ id, me, ask }: { id: string; me: IdentityMe; ask: () => void }) {
  const q = useQuery({
    queryKey: ["private", me.user.id, me.session.id, "nitro", id, "offers"],
    gcTime: 0,
    retry: false,
    refetchInterval: 15000,
    queryFn: ({ signal }) => partnerApi.walletOffers({ clientProfileId: id }, signal),
  });
  const [pair, choose] = useState<string[]>([]);
  const [group, select] = useState("");
  if (q.isError)
    return (
      <button className="outline" onClick={() => void q.refetch()}>
        Recharger mes offres
      </button>
    );
  if (q.isPending) return <p>Chargement…</p>;
  const open = (lead: string, offer: string) =>
    location.assign(
      "/offers/" +
        encodeURIComponent(lead) +
        "/" +
        encodeURIComponent(offer) +
        "?profile=" +
        encodeURIComponent(id),
    );
  return (
    <>
      {q.data.items.map(({ lead, offers }) => {
        const selected = offers.filter((o) => pair.includes(o.id));
        return (
          <section key={lead.id}>
            <div className="sub">{lead.title}</div>
            {group === lead.id ? (
              <>
                <div className="cv-pair">
                  {selected.map((o) => (
                    <div className="box" key={o.id}>
                      <h4>{o.company}</h4>
                      <p>{o.product}</p>
                      <strong>
                        {o.annualPremiumMinor == null
                          ? "À préciser"
                          : money(o.annualPremiumMinor, "CHF") + " / an"}
                      </strong>
                      <p>{o.summary}</p>
                      <small>{o.limitations}</small>
                      {o.validUntil && (
                        <p>Valable au {new Date(o.validUntil).toLocaleDateString("fr-CH")}</p>
                      )}
                      <button className="link" onClick={() => open(lead.id, o.id)}>
                        Voir l’offre
                      </button>
                    </div>
                  ))}
                </div>
                {offers.length > 2 && (
                  <div className="cv-fields">
                    {pair.map((v, i) => (
                      <select
                        key={i}
                        aria-label={"Offre " + (i + 1)}
                        value={v}
                        onChange={(e) => choose(pair.map((k, j) => (i === j ? e.target.value : k)))}
                      >
                        {offers.map((o) => (
                          <option key={o.id} disabled={pair[1 - i] === o.id} value={o.id}>
                            {o.company} · {o.product}
                          </option>
                        ))}
                      </select>
                    ))}
                  </div>
                )}
                <button className="link" onClick={() => select("")}>
                  Fermer
                </button>
              </>
            ) : (
              <>
                {offers.map((o) => (
                  <Row
                    key={o.id}
                    icon="file"
                    title={o.company + " · " + o.product}
                    sub={
                      o.annualPremiumMinor === null
                        ? "Prime à préciser"
                        : money(o.annualPremiumMinor, "CHF") + " / an"
                    }
                    run={() => open(lead.id, o.id)}
                  />
                ))}
                {offers.length > 1 && (
                  <button
                    className="outline"
                    onClick={() => {
                      select(lead.id);
                      choose(offers.slice(0, 2).map((o) => o.id));
                    }}
                  >
                    <I n="compare" />
                    Comparer
                  </button>
                )}
              </>
            )}
          </section>
        );
      })}
      {!q.data.items.length && <p>Aucune offre pour le moment.</p>}
      <div className="space" />
      <button className="outline" onClick={ask}>
        Demander une offre
      </button>
    </>
  );
}
