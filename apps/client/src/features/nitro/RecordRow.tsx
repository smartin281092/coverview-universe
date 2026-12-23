import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export function RecordRow({
  icon,
  title,
  sub,
  disabled,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  sub?: string | undefined;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button className="record-row" type="button" onClick={onClick} disabled={disabled}>
      <span className="record-icon" aria-hidden="true">
        {icon}
      </span>
      <span>
        {title}
        {sub && <small>{sub}</small>}
      </span>
      <ChevronRight size={17} aria-hidden="true" />
    </button>
  );
}
