import { lazy, Suspense, useState } from "react";
import type { SelectFieldOption } from "@coverview/ui";

const EnhancedSelect = lazy(() => import("./ScSelectField"));

// Keep the native closed control until activation, then open Wallet's exact field. Its popup
// code is loaded only on demand. Dialogs host their popups outside the scrolling fields;
// page popups use the body so the comparator's isolated layer cannot hide them under the header.
export function ScSelect({
  id,
  label,
  value,
  onChange,
  options,
  className = "",
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectFieldOption[];
  className?: string;
}) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const [enhanced, setEnhanced] = useState(false);
  const native = (
    <select
      id={id}
      aria-label={label}
      aria-busy={enhanced}
      className={`sc-select-trigger sc-native-select ${className}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onClick={(event) => {
        event.preventDefault();
        setEnhanced(true);
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        setEnhanced(true);
      }}
      onKeyDown={(event) => {
        if (!["ArrowDown", "ArrowUp", "Enter", " ", "F4"].includes(event.key)) return;
        event.preventDefault();
        setEnhanced(true);
      }}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
  return (
    <div ref={setHost} className="sc-select-host">
      <Suspense fallback={native}>
        {enhanced && host ? (
          <EnhancedSelect
            id={id}
            aria-label={label}
            value={value}
            onValueChange={onChange}
            options={options}
            portalContainer={host.closest("dialog") ?? undefined}
            className={`sc-select-trigger ${className}`}
          />
        ) : (
          native
        )}
      </Suspense>
    </div>
  );
}
