import { useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { Check, ChevronDown, ChevronRight, Circle, Coins, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import "./font.css";
import "./wallet-select.css";

export function useCurrencyChoices() {
  const { t } = useTranslation();
  return (["CHF", "EUR", "USD"] as const).map((value) => ({
    value,
    label: value,
    description: t("picker." + value),
    icon: <Coins />,
  }));
}

type Choice = {
  value: string;
  label: string;
  disabled?: boolean | undefined;
  description?: string | undefined;
  icon?: ReactNode;
};
type Props = {
  id?: string | undefined;
  ref?: Ref<HTMLButtonElement>;
  label?: string;
  showLabel?: boolean;
  name?: string;
  value?: string | undefined;
  displayValue?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: (value: string) => void;
  options: (Choice | { label: string; options: Choice[] })[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  className?: string;
  pill?: boolean;
  icon?: ReactNode;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

export function WalletSelect({
  ref,
  id,
  label,
  showLabel,
  name,
  value,
  displayValue,
  defaultValue,
  onValueChange,
  options,
  placeholder,
  disabled,
  required,
  autoFocus,
  className,
  pill,
  icon,
  "aria-label": ariaLabel,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: Props) {
  const { t } = useTranslation();
  const uid = useId();
  const triggerId = id ?? uid + "-trigger";
  const dialog = useRef<HTMLDialogElement>(null);
  const [heading, open] = useState("");
  const [own, setOwn] = useState(defaultValue ?? "");
  const choices = options.flatMap((item) => ("options" in item ? item.options : [item]));
  const current = choices.find((option) => option.value === (value ?? own));
  const title = label ?? ariaLabel;
  const show = (button: HTMLButtonElement) => {
    open(title || button.labels?.[0]?.textContent?.trim() || placeholder || t("picker.title"));
  };

  // The top layer escapes the Wallet scroller and keeps the picker inside its parent form/dialog.
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!heading || !el) return;
    el.showModal();
    const active =
      el.querySelector<HTMLButtonElement>("[aria-pressed=true]:enabled") ??
      el.querySelector<HTMLButtonElement>("[aria-pressed]:enabled");
    active?.focus({ preventScroll: true });
    if (active) active.scrollIntoView({ block: "nearest" });
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // A nested picker must leave the underlying edit sheet open.
        event.stopPropagation();
        event.preventDefault();
        el.close();
      }
    };
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      el.close();
    };
  }, [heading]);

  const renderChoice = (option: Choice) => {
    const selected = current?.value === option.value;
    return (
      <button
        key={option.value}
        type="button"
        className="wp-option"
        aria-pressed={selected}
        disabled={option.disabled}
        onClick={() => {
          dialog.current?.close();
          if (value === undefined) setOwn(option.value);
          if (!selected) onValueChange?.(option.value);
        }}
      >
        <span className="wp-icon" aria-hidden="true">
          {option.icon ?? icon ?? <Circle size={14} />}
        </span>
        <span className="wp-copy">
          {option.label}
          {option.description && <small>{option.description}</small>}
        </span>
        {selected ? (
          <Check aria-hidden="true" size={18} />
        ) : (
          <ChevronRight aria-hidden="true" size={16} />
        )}
      </button>
    );
  };

  const trigger = (
    <button
      type="button"
      ref={ref}
      id={triggerId}
      autoFocus={autoFocus}
      className={["wp-trigger", pill ? "wp-pill" : "", className].join(" ")}
      disabled={disabled || !choices.length}
      role="combobox"
      aria-haspopup="dialog"
      aria-expanded={!!heading}
      aria-controls={uid}
      aria-required={required}
      aria-label={title}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      onClick={(e) => show(e.currentTarget)}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          show(e.currentTarget);
        }
      }}
    >
      {pill && current?.icon}
      <span className="wp-value">
        {displayValue ?? current?.label ?? placeholder ?? t("picker.title")}
      </span>
      <ChevronDown aria-hidden="true" size={pill ? 15 : 18} />
    </button>
  );
  return (
    <>
      {showLabel ? (
        <div className="wp-field">
          <label htmlFor={triggerId}>{label}</label>
          {trigger}
        </div>
      ) : (
        trigger
      )}
      {name && <input type="hidden" name={name} value={current?.value ?? ""} disabled={disabled} />}
      <dialog
        id={uid}
        className="wp-panel"
        ref={dialog}
        aria-labelledby={uid + "-title"}
        onClose={(e) => {
          if (!e.currentTarget.open) open("");
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        onKeyDown={(e) => {
          if (!["Home", "End", "ArrowDown", "ArrowUp"].includes(e.key)) return;
          const rows = Array.from(
            e.currentTarget.querySelectorAll<HTMLButtonElement>("[aria-pressed]:enabled"),
          );
          const i = rows.indexOf(e.target as HTMLButtonElement);
          e.preventDefault();
          const next =
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? rows.length - 1
                : e.key === "ArrowDown"
                  ? i + 1
                  : i < 0
                    ? rows.length - 1
                    : i - 1;
          rows[(next + rows.length) % rows.length]?.focus();
        }}
      >
        {heading && (
          <div className="wp-surface">
            <div className="wp-heading">
              <h2 id={uid + "-title"}>{heading}</h2>
              <button
                type="button"
                aria-label={t("picker.close")}
                onClick={() => dialog.current?.close()}
              >
                <X size={19} />
              </button>
            </div>
            <div className="wp-list">
              {options.map((group) =>
                "options" in group ? (
                  <div key={group.label} role="group" aria-label={group.label}>
                    <div className="wp-group">{group.label}</div>
                    {group.options.map(renderChoice)}
                  </div>
                ) : (
                  renderChoice(group)
                ),
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
