import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { contractsSearch } from "../nitro/routes";
import { useWalletProfileScope } from "../profile/use-wallet-profile-scope";
import { usePassiveIdentity } from "./session-state";
import "../nitro/font.css";
import "../nitro/settings.css";

export function AccountLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const { scope } = useWalletProfileScope();
  const identity = usePassiveIdentity();
  if (!identity.data) return <>{children}</>;
  return (
    <div className="nitro-settings">
      <Link to="/" search={contractsSearch(scope)}>
        <ArrowLeft size={20} strokeWidth={1.5} aria-hidden="true" />
        {t("accountTabs.contracts")}
      </Link>
      <h1>{t("accountTabs.title")}</h1>
      {children}
    </div>
  );
}
