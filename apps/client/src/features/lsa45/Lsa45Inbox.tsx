import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { IdentityMe } from "@coverview/api-client";
import { createLsa45Client } from "@coverview/api-client/public-lsa45";
import { Lsa45Receipts } from "@coverview/ui/lsa45-receipts";
import { Button, LoadingState } from "@coverview/ui";
const client = createLsa45Client(
  import.meta.env.VITE_API_URL ??
    (import.meta.env.DEV ? "http://127.0.0.1:4100" : window.location.origin),
);
export function Lsa45Inbox({ identity }: { identity: IdentityMe }) {
  const { t, i18n } = useTranslation("lsa45");
  const [cursor, setCursor] = useState<string>();
  const query = useQuery({
    queryKey: ["private", identity.user.id, identity.session.id, "lsa45-receptions", cursor],
    queryFn: ({ signal }) => client.list("wallet", cursor, signal),
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchInterval: (current) => (current.state.error ? false : 15000),
  });
  if (query.isError)
    return (
      <div role="alert">
        <p>{t("error")}</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  if (!query.data) return <LoadingState label={t("loading")} />;
  if (!query.data.canManage) return null;
  return (
    <Lsa45Receipts
      items={query.data.items}
      labels={{
        title: t("title"),
        empty: t("empty"),
        download: t("download"),
        latest: t("latest"),
        older: t("older"),
        declared: t("declared"),
        received: t("received"),
        completed: t("completed"),
        failed: t("failed"),
        mailPending: t("mailPending"),
        mailSent: t("mailSent"),
        mailFailed: t("mailFailed"),
      }}
      locale={i18n.language}
      pdfUrl={(id) => client.pdfUrl("wallet", id)}
      next={!!query.data.nextCursor}
      onNext={() => setCursor(query.data?.nextCursor ?? undefined)}
      {...(cursor ? { onLatest: () => setCursor(undefined) } : {})}
    />
  );
}
