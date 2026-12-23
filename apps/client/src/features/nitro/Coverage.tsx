import {
  walletCoverageChecklist,
  type WalletPolicy,
  type WalletTermRow,
  type WalletTerms,
} from "@coverview/contracts";
import { useTranslation } from "react-i18next";
import { Ban, CircleMinus } from "lucide-react";
import { I, Sheet } from "./components";

type Clause = WalletTerms["clauses"][number];
export type CoverageDetail = { row: WalletTermRow; clause: Clause };
type Props = {
  theme: WalletPolicy["theme"];
  row: WalletTermRow | undefined;
  overview: boolean;
  showAll: () => void;
  describe: (item: CoverageDetail) => void;
  request: (text: string, title?: string) => void;
};

const sections = ["included", "missing", "excluded"] as const;

function CoverageValues({ values }: Pick<Clause, "values">) {
  if (!values?.length) return null;
  return (
    <dl className="guarantee-values">
      {values.map(({ label, value }, index) => (
        <div key={index}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Coverage({ theme, row, overview, showAll, describe, request }: Props) {
  const { t } = useTranslation();
  const clauses = row?.terms.clauses ?? [];
  const groups = {
    included: clauses.filter((c) => c.kind === "included" || c.kind === "conditional"),
    missing: clauses.filter((c) => c.kind === "missing"),
    excluded: clauses.filter((c) => c.kind === "excluded"),
  };
  const graph = !overview && sections.filter((key) => groups[key].length).length > 1;
  if (overview && !groups.included.length) return null;
  return (
    <div className="guarantees">
      {graph && (
        <div
          className="guarantee-chart"
          role="img"
          aria-label={t("coverage.graph", {
            included: groups.included.length,
            missing: groups.missing.length,
            excluded: groups.excluded.length,
          })}
        >
          {sections.map(
            (key) =>
              groups[key].length > 0 && (
                <span key={key} data-status={key} style={{ flexGrow: groups[key].length }} />
              ),
          )}
        </div>
      )}
      {!overview && !clauses.length && (
        <details className="guarantee-checklist">
          <summary>{t("coverage.checklist")}</summary>
          <p>{t("coverage.unknown")}</p>
          <ul>
            {walletCoverageChecklist[theme].map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <button className="outline" onClick={() => request(t("coverage.verifyMessage"))}>
            {t("coverage.verify")}
          </button>
        </details>
      )}
      {sections.map((key) => {
        if (overview && key !== "included") return null;
        const entries = groups[key];
        const StatusIcon = key === "missing" ? CircleMinus : Ban;
        return (
          <section key={key} data-status={key}>
            <h4 className="guarantee-heading">
              {t("coverage." + key)}
              {!overview && entries.length > 0 && <span aria-hidden="true">{entries.length}</span>}
            </h4>
            {!entries.length && <p className="guarantee-empty">{t("coverage.empty." + key)}</p>}
            {row && entries.length > 0 && (
              <ul>
                {(overview ? entries.slice(0, 3) : entries).map((clause, i) => {
                  const { risk } = clause;
                  return (
                    <li className="kv guarantee" key={i}>
                      {key === "included" ? (
                        <span className="guarantee-ok">
                          <I n="check" s={15} />
                        </span>
                      ) : (
                        <StatusIcon
                          aria-hidden="true"
                          className="guarantee-symbol"
                          size={14}
                          strokeWidth={1.7}
                        />
                      )}
                      <div className="guarantee-text">
                        {key === "missing" ? (
                          <span>{risk}</span>
                        ) : (
                          <button
                            type="button"
                            className="guarantee-info"
                            aria-haspopup="dialog"
                            aria-label={t(
                              key === "excluded" ? "coverage.exclusionInfo" : "coverage.info",
                              { risk },
                            )}
                            onClick={() => describe({ row, clause })}
                          >
                            <span>{risk}</span>
                            <I n="info" s={17} />
                          </button>
                        )}
                      </div>
                      {key === "included" && (
                        <button
                          type="button"
                          className="guarantee-edit"
                          aria-label={t("coverage.editLabel", { risk })}
                          onClick={() =>
                            request(t("coverage.editMessage", { risk }), t("coverage.editTitle"))
                          }
                        >
                          <I n="edit" s={14} />
                        </button>
                      )}
                      {key === "missing" && (
                        <button
                          type="button"
                          className="p3-ghost"
                          aria-label={t("coverage.addLabel", { risk })}
                          onClick={() =>
                            request(t("coverage.addMessage", { risk }), t("coverage.addTitle"))
                          }
                        >
                          <I n="plus" s={12} />
                          {t("coverage.add")}
                        </button>
                      )}
                      {key !== "excluded" && <CoverageValues values={clause.values} />}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      {overview && clauses.length > Math.min(3, groups.included.length) && (
        <button type="button" className="link" onClick={showAll}>
          {t("coverage.seeAll")}
        </button>
      )}
      {row && clauses.length > 0 && !overview && row.revision > 0 && (
        <small className="guarantee-source">{row.terms.source}</small>
      )}
    </div>
  );
}

export function CoverageSheet({
  item,
  close,
  openFile,
}: {
  item: CoverageDetail;
  close: () => void;
  openFile: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { row, clause } = item;
  const { source, documentId } = row.terms;
  const excluded = clause.kind === "excluded";
  return (
    <Sheet title={clause.risk} close={close}>
      <div className="guarantee-detail">
        <span className={excluded ? "tag" : "tag ok"}>
          {excluded ? (
            <Ban aria-hidden="true" size={14} strokeWidth={1.7} />
          ) : (
            <I n="check" s={14} />
          )}
          {t("coverage.status." + clause.kind)}
        </span>
        <p>{clause.detail}</p>
        <CoverageValues values={clause.values} />
        <small>
          {[source, clause.page && t("coverage.page", { number: clause.page })]
            .filter(Boolean)
            .join(" · ")}
        </small>
        {documentId && (
          <button className="outline" onClick={() => openFile(documentId)}>
            <I n="file" s={16} />
            {t("coverage.document")}
          </button>
        )}
      </div>
    </Sheet>
  );
}
