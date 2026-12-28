import { ArrowRight, LockKeyhole } from "lucide-react";
import { useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import "./font.css";
import "./sign-in.css";

export function WalletSignIn({
  href,
  signedOut,
}: {
  href: string;
  signedOut?: { title: string; description: string } | undefined;
}) {
  const { t } = useTranslation();
  const callbackError = useLocation({
    select: (location) =>
      location.pathname === "/" &&
      new URLSearchParams(location.searchStr).get("authError") === "callback",
  });
  return (
    <section className="nitro-login" aria-labelledby="wallet-sign-in">
      <div className="login-stack" aria-hidden="true">
        {(
          [
            ["voyages", 4],
            ["auto", 0],
            ["menage", 1],
          ] as const
        ).map(([object, tone]) => (
          <div className="login-policy" key={object}>
            <img className="login-disc" src={"/nitro/fond-" + tone + ".webp"} alt="" />
            <img className="login-object" src={"/nitro/" + object + ".webp"} alt="" />
          </div>
        ))}
        <span className="login-seal">
          <LockKeyhole size={18} strokeWidth={1.7} />
        </span>
      </div>
      <h1 id="wallet-sign-in">
        {signedOut?.title ?? (
          <>
            {t("intro.before")} <span>{t("intro.after")}</span>
          </>
        )}
      </h1>
      <p>{signedOut?.description ?? t("intro.body")}</p>
      {callbackError && <p role="alert">{t("identity.callbackError")}</p>}
      <a href={href} className="login-cta">
        {t("identity.login")} <ArrowRight size={17} strokeWidth={1.7} aria-hidden="true" />
      </a>
    </section>
  );
}
