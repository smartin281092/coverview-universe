import type { ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AccessDeniedState, Button, LoadingState, SessionExpiredState } from "@coverview/ui";
import type { IdentityMe } from "@coverview/api-client";
import { api } from "../../api";
import { identityOptions } from "./session-state";
import { WalletSignIn } from "../nitro/WalletSignIn";
import { IdentityFailure } from "./IdentityFailure";

// A continuation brings the person back to a precise journey after login (activation).
export function IdentityBoundary({
  children,
  continuation,
  signedOut,
}: {
  children: (identity: IdentityMe) => ReactNode;
  continuation?: "activation";
  signedOut?: { title: string; description: string };
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const config = useQuery({
    queryKey: ["identity", "config"],
    queryFn: ({ signal }) => api.identityConfig({ signal }),
    staleTime: 0,
    retry: false,
  });
  const identity = useQuery({ ...identityOptions(client), enabled: config.data?.enabled === true });
  const validating = config.isFetching || identity.isFetching;
  if (
    config.isPending ||
    (config.data?.enabled && !identity.data && (identity.isPending || validating))
  ) {
    return <LoadingState label={t("identity.loading")} />;
  }
  if (config.isError || identity.isError) {
    return (
      <IdentityFailure
        error={config.error ?? identity.error}
        onRetry={() => {
          void config.refetch();
          if (config.data?.enabled) void identity.refetch();
        }}
      />
    );
  }
  if (!config.data?.enabled) {
    const websiteUrl =
      import.meta.env.VITE_WEBSITE_URL ??
      (import.meta.env.DEV ? "http://127.0.0.1:4103" : "https://coverview.ch");
    return (
      <AccessDeniedState
        title={t("identity.unavailableTitle")}
        description={t("identity.unavailableDescription")}
        action={
          <Button asChild variant="outline">
            <a href={websiteUrl}>{t("accountIntro.discover")}</a>
          </Button>
        }
      />
    );
  }
  if (!identity.data) {
    const href = api.loginUrl("wallet", continuation ? { continuation } : {});
    if (import.meta.env.VITE_WALLET_NITRO !== "false")
      return <WalletSignIn signedOut={signedOut} href={href} />;
    return (
      <SessionExpiredState
        title={signedOut?.title ?? t("identity.signedOutTitle")}
        description={signedOut?.description ?? t("identity.signedOutDescription")}
        action={
          <Button asChild>
            <a href={href}>{t("identity.login")}</a>
          </Button>
        }
      />
    );
  }
  return (
    <>
      {validating && <LoadingState label={t("identity.loading")} />}
      <div
        key={`${identity.data.user.id}:${identity.data.session.id}`}
        hidden={validating}
        inert={validating}
        className="space-y-6"
      >
        {children(identity.data)}
      </div>
    </>
  );
}
