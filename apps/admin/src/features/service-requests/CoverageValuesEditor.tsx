import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { walletValueLimit, type WalletTerms } from "@coverview/contracts";

type Values = WalletTerms["clauses"][number]["values"];

export function CoverageValuesEditor({
  values,
  onChange,
}: {
  values: Values;
  onChange: (next: Values) => void;
}) {
  const { t } = useTranslation("serviceRequests", { keyPrefix: "walletCoverage" });
  const rows = values ?? [];
  const input = "min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm";
  return (
    <fieldset className="ml-3 space-y-2 border-l pl-3">
      <legend className="text-xs text-muted-foreground">{t("values")}</legend>
      {rows.map(({ label, value }, index) => (
        <div
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2"
          key={index}
        >
          <input
            required
            maxLength={80}
            className={input}
            value={label}
            placeholder={t("name")}
            aria-label={t("nameAt", { n: index + 1 })}
            onChange={(e) =>
              onChange(
                rows.map((row, i) => (i === index ? { ...row, label: e.target.value } : row)),
              )
            }
          />
          <input
            required
            maxLength={240}
            className={input}
            value={value}
            placeholder={t("value")}
            aria-label={t("valueAt", { n: index + 1 })}
            onChange={(e) =>
              onChange(
                rows.map((row, i) => (i === index ? { ...row, value: e.target.value } : row)),
              )
            }
          />
          <button
            className="rounded-full p-2 hover:bg-muted"
            type="button"
            aria-label={t("dropValue", { n: index + 1 })}
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ))}
      {rows.length < walletValueLimit && (
        <div className="flex flex-wrap gap-2">
          {(["deductible", "sum", "other"] as const).map((key) => {
            const label = key === "other" ? "" : t(key);
            if (label && rows.some((row) => row.label === label)) return null;
            return (
              <button
                className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs"
                type="button"
                key={key}
                onClick={() => onChange([...rows, { label, value: "" }])}
              >
                <Plus size={12} aria-hidden="true" />
                {t(key)}
              </button>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
