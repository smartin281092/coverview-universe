import {
  walletCoverageFor,
  type WalletPolicy,
  type WalletTermRow,
  type WalletTerms,
} from "@coverview/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Ban, CircleHelp, CircleMinus, Search } from "lucide-react";
import { I, Sheet } from "./components";

type Clause = WalletTerms["clauses"][number];
export type CoverageDetail =
  | { suggestion: true; risk: string; description: string; add: () => void }
  | {
      suggestion: false;
      row: WalletTermRow;
      clause: Clause;
      description: string | undefined;
      add: (() => void) | undefined;
    };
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

function InfoButton({
  risk,
  excluded,
  open,
}: {
  risk: string;
  excluded?: boolean;
  open: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="guarantee-text">
      <button
        type="button"
        className="guarantee-info"
        aria-haspopup="dialog"
        aria-label={t(excluded ? "coverage.exclusionInfo" : "coverage.info", { risk })}
        onClick={open}
      >
        <span>{risk}</span>
        <I n="info" s={17} />
      </button>
    </div>
  );
}

function AddButton({ risk, add }: { risk: string; add: () => void }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="p3-ghost"
      aria-label={t("coverage.addLabel", { risk })}
      onClick={add}
    >
      <I n="plus" s={12} />
      {t("coverage.add")}
    </button>
  );
}

function searchable(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[’']/gu, " ");
}

function Suggestions({
  suggestions,
  describe,
  request,
}: Pick<Props, "describe" | "request"> & {
  suggestions: ReturnType<typeof walletCoverageFor>["suggestions"];
}) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState("");
  const query = searchable(filter.trim());
  const options =
    !query || suggestions.length <= 8
      ? suggestions
      : suggestions.filter(({ risk, aliases, description }) =>
          [risk, ...aliases, description].some((name) => searchable(name).includes(query)),
        );
  return (
    <div className="guarantee-options">
      <h5>{t("coverage.checklist")}</h5>
      <p>{t("coverage.unknown")}</p>
      {suggestions.length > 8 && (
        <label className="guarantee-search">
          <Search aria-hidden="true" size={15} />
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={t("coverage.search")}
            aria-label={t("coverage.search")}
          />
        </label>
      )}
      {options.length === 0 && <p role="status">{t("coverage.noMatch")}</p>}
      <ul>
        {options.map(({ risk, description }) => {
          const add = () => request(t("coverage.checkMessage", { risk }), t("coverage.addTitle"));
          return (
            <li className="kv guarantee" key={risk}>
              <CircleHelp
                aria-hidden="true"
                className="guarantee-symbol"
                size={14}
                strokeWidth={1.7}
              />
              <InfoButton
                risk={risk}
                open={() => describe({ suggestion: true, risk, description, add })}
              />
              <AddButton risk={risk} add={add} />
            </li>
          );
        })}
      </ul>
    </div>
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
  const { suggestions, descriptions } = walletCoverageFor(theme, clauses);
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
      {sections.map((key) => {
        if (overview && key !== "included") return null;
        const entries = groups[key];
        const StatusIcon = key === "missing" ? CircleMinus : Ban;
        const offerOptions = key === "missing" && suggestions.length > 0;
        return (
          <section key={key} data-status={key}>
            <h4 className="guarantee-heading">
              {t("coverage." + key)}
              {!overview && entries.length > 0 && <span aria-hidden="true">{entries.length}</span>}
            </h4>
            {!entries.length && !offerOptions && (
              <p className="guarantee-empty">{t("coverage.empty." + key)}</p>
            )}
            {row && entries.length > 0 && (
              <ul>
                {(overview ? entries.slice(0, 3) : entries).map((clause, i) => {
                  const { risk } = clause;
                  const add =
                    key === "missing"
                      ? () => request(t("coverage.addMessage", { risk }), t("coverage.addTitle"))
                      : undefined;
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
                      <InfoButton
                        risk={risk}
                        excluded={key === "excluded"}
                        open={() =>
                          describe({
                            suggestion: false,
                            row,
                            clause,
                            description: key === "excluded" ? undefined : descriptions.get(risk),
                            add,
                          })
                        }
                      />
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
                      {add && <AddButton risk={risk} add={add} />}
                      {key !== "excluded" && <CoverageValues values={clause.values} />}
                    </li>
                  );
                })}
              </ul>
            )}
            {offerOptions && (
              <Suggestions suggestions={suggestions} describe={describe} request={request} />
            )}
          </section>
        );
      })}
      {overview &&
        (suggestions.length > 0 || clauses.length > Math.min(3, groups.included.length)) && (
          <button type="button" className="link" onClick={showAll}>
            {t("coverage.seeAll")}
          </button>
        )}
      {!overview && !clauses.length && (
        <button
          type="button"
          className="outline"
          onClick={() => request(t("coverage.verifyMessage"))}
        >
          {t("coverage.verify")}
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
  const risk = item.suggestion ? item.risk : item.clause.risk;
  const status = item.suggestion ? "unconfirmed" : item.clause.kind;
  const covered = status === "included" || status === "conditional";
  const Icon = status === "excluded" ? Ban : status === "missing" ? CircleMinus : CircleHelp;
  const documentId = !item.suggestion && item.row.terms.documentId;
  return (
    <Sheet title={risk} close={close}>
      <div className="guarantee-detail">
        <span className={covered ? "tag ok" : "tag"}>
          {covered ? (
            <I n="check" s={14} />
          ) : (
            <Icon aria-hidden="true" size={14} strokeWidth={1.7} />
          )}
          {t("coverage.status." + status)}
        </span>
        {!item.suggestion && (
          <>
            <p>{item.clause.detail}</p>
            <CoverageValues values={item.clause.values} />
            <small>
              {[
                item.row.terms.source,
                item.clause.page && t("coverage.page", { number: item.clause.page }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </>
        )}
        {item.description && (
          <div className="guarantee-explanation">
            {!item.suggestion && <small>{t("coverage.explanation")}</small>}
            <p>{item.description}</p>
            {item.suggestion && <small>{t("coverage.unconfirmed")}</small>}
          </div>
        )}
        {documentId && (
          <button type="button" className="outline" onClick={() => openFile(documentId)}>
            <I n="file" s={16} />
            {t("coverage.document")}
          </button>
        )}
        {item.add && (
          <button type="button" className="primary" onClick={item.add}>
            {t("coverage.addTitle")}
          </button>
        )}
      </div>
    </Sheet>
  );
}
