import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCanGoBack, useNavigate, useParams, useRouter } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Check, FileText, Info, MessageSquare } from "lucide-react";
import type { IdentityMe } from "@coverview/api-client";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  NotFoundState,
  Tabs,
  TabsContent,
} from "@coverview/ui";
import { partnerApi } from "../partner-api";
import { IdentityBoundary } from "../features/identity/IdentityBoundary";
import { useWalletProfileScope } from "../features/profile/use-wallet-profile-scope";
import { LeadWorkspace, walletLeadsKey } from "../features/offers/LeadWorkspace";
import type { OfferAction } from "../features/offers/OfferCard";
import { OfferRecord } from "../features/nitro/OfferRecord";
import { OfferDetails } from "../features/offers/OfferDetails";
import { OfferDocuments } from "../features/offers/OfferDocuments";
import { OfferHero } from "../features/offers/OfferHero";
import { offerGroups } from "../features/offers/offer-groups";
import { useWalletLiveUpdates } from "../features/offers/use-live-updates";
import { LineTabsList } from "../features/offers/LineTabsList";

// Each tab's icon colour; the moving underline takes the colour of the open tab.
const tabs = [
  { id: "details", icon: Info, tone: "text-blue-600", color: "#2563eb" },
  { id: "comments", icon: MessageSquare, tone: "text-orange-400", color: "#fb923c" },
  { id: "documents", icon: FileText, tone: "text-teal-500", color: "#14b8a6" },
] as const;
type Tab = (typeof tabs)[number]["id"];
// The client's own messages about an offer, shown as its comments.
const commentKinds = [
  "client.question",
  "client.modification",
  "client.refuse",
  "client.select",
  "client.keep_current",
];

// One offer (8 October 2026): its figures over the company's gradient, then its details, the
// client's messages and its documents.
function OfferView({ identity }: { identity: IdentityMe }) {
  const { t, i18n } = useTranslation("offers");
  const { leadId, offerId } = useParams({ from: "/offers/$leadId/$offerId" });
  const { scope } = useWalletProfileScope();
  const navigate = useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const [tab, setTab] = useState<Tab>("details");
  const [intent, setIntent] = useState<{ offerId: string; type: OfferAction } | null>(null);
  const [workspace, setWorkspace] = useState(false);
  useWalletLiveUpdates(identity);
  const root = walletLeadsKey(identity, scope);
  const list = useQuery({
    queryKey: [...root, "offers"],
    queryFn: ({ signal }) =>
      partnerApi.walletOffers(scope === "all" ? {} : { clientProfileId: scope }, signal),
    gcTime: 0,
    staleTime: 0,
    refetchInterval: 15000,
    retry: false,
  });
  const detail = useQuery({
    queryKey: [...root, "lead", leadId],
    queryFn: ({ signal }) => partnerApi.lead(leadId, signal, true),
    enabled: tab === "comments",
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });
  const day = (value: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      dateStyle: "medium",
      timeZone: "Europe/Zurich",
    }).format(new Date(value));
  const goBack = () => {
    if (canGoBack) router.history.back();
    else void navigate({ to: "/offers" });
  };
  const back = (
    <button
      type="button"
      className="wallet-back-link inline-flex min-h-11 items-center gap-2 text-sm font-medium"
      onClick={goBack}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {t("offerPage.back")}
    </button>
  );
  if (list.isPending)
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {back}
        <LoadingState label={t("offerPage.loading")} />
      </div>
    );
  const data = list.data;
  if (!data)
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {back}
        <ErrorState
          title={t("offerPage.error")}
          description=""
          retryLabel={t("retry")}
          pendingLabel={t("offerPage.loading")}
          onRetry={() => void list.refetch()}
        />
      </div>
    );
  const group = offerGroups(data.items).find((items) =>
    items.some((item) => item.offers.some((offer) => offer.id === offerId)),
  );
  // The offers of the same request block, in the order of the offers page.
  const siblings = (group ?? []).flatMap((item) =>
    item.offers.map((offer) => ({ lead: item.lead, offer })),
  );
  const index = siblings.findIndex((item) => item.offer.id === offerId);
  const current = siblings[index];
  if (!current || current.lead.id !== leadId)
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {back}
        <NotFoundState
          title={t("offerPage.notFound")}
          description={t("offerPage.notFoundDescription")}
        />
      </div>
    );
  const { offer, lead } = current;
  const nitro = import.meta.env.VITE_WALLET_NITRO !== "false";
  const disabled =
    !offer.canChoose ||
    !["published", "viewed", "selected"].includes(offer.state) ||
    (!!offer.validUntil && new Date(offer.validUntil).getTime() < Date.now());
  const selected = offer.state === "selected";
  const move = (position: number) => {
    const next = siblings[position];
    if (next)
      void navigate({
        to: "/offers/$leadId/$offerId",
        params: { leadId: next.lead.id, offerId: next.offer.id },
        replace: true,
      });
  };
  // Choosing or asking goes through the request window, as from the offers list.
  const act = (type: OfferAction) => {
    setIntent({ offerId: offer.id, type });
    setWorkspace(true);
  };
  const comments =
    detail.data?.events.filter(
      (event) => event.offer?.id === offer.id && commentKinds.includes(event.kind),
    ) ?? [];
  return (
    <div className={nitro ? "record-offer" : "mx-auto max-w-3xl space-y-6"}>
      {nitro && tab === "details" ? (
        <OfferRecord
          key={offer.id}
          current={current}
          siblings={siblings}
          identity={identity}
          move={move}
          choose={() => act("select")}
          disabled={disabled}
          section={setTab}
        />
      ) : (
        <>
          {nitro ? (
            <div className="record-bar">
              <button type="button" onClick={() => setTab("details")}>
                <ArrowLeft size={20} aria-hidden="true" />
                {offer.company}
              </button>
            </div>
          ) : (
            <OfferHero
              offer={offer}
              category={lead.category}
              siblings={siblings.map((item) => item.offer)}
              index={index}
              onMove={move}
              onBack={goBack}
            />
          )}
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as Tab)}
            className={nitro ? "gap-3" : "-mt-3 gap-6"}
          >
            {nitro ? (
              <h1 className="record-subtitle">{t(`offerPage.tabs.${tab}`)}</h1>
            ) : (
              <LineTabsList
                tabs={tabs.map((item) => ({ ...item, label: t(`offerPage.tabs.${item.id}`) }))}
                value={tab}
                label={t("offerPage.tabsLabel")}
              />
            )}
            <TabsContent value="details" className="space-y-6 text-sm">
              <OfferDetails offer={offer} />
              <Button disabled={disabled} onClick={() => act("select")}>
                {selected && <Check className="size-4" aria-hidden="true" />}
                {t(selected ? "selected" : "choose")}
              </Button>
            </TabsContent>
            <TabsContent value="comments" className="space-y-5 text-sm">
              {detail.isPending ? (
                <LoadingState label={t("offerPage.loading")} />
              ) : detail.isError ? (
                <ErrorState
                  title={t("offerPage.error")}
                  description=""
                  retryLabel={t("retry")}
                  pendingLabel={t("offerPage.loading")}
                  onRetry={() => void detail.refetch()}
                />
              ) : comments.length ? (
                <ul className="space-y-3">
                  {comments.map((event) => (
                    <li key={event.id} className="space-y-1 rounded-xl border border-border p-4">
                      <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {`${t("offerPage.comments.you")} · ${t(
                            `offerPage.comments.kinds.${event.kind.replace("client.", "")}`,
                          )}`}
                        </span>
                        <time dateTime={event.createdAt}>{day(event.createdAt)}</time>
                      </p>
                      {event.text && <p className="whitespace-pre-wrap">{event.text}</p>}
                      {event.responsePending && (
                        <p className="text-xs text-muted-foreground">
                          {t("offerPage.comments.pending")}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={t("offerPage.comments.emptyTitle")}
                  description={t("offerPage.comments.emptyDescription")}
                />
              )}
              <Button variant="outline" disabled={!offer.canChoose} onClick={() => act("question")}>
                <MessageSquare className="size-4" aria-hidden="true" />
                {t("offerPage.comments.ask")}
              </Button>
            </TabsContent>
            <TabsContent value="documents" className="text-sm">
              <OfferDocuments
                key={`${identity.session.id}:${offer.id}:${offer.version}`}
                identity={identity}
                leadId={lead.id}
                offer={offer}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
      <LeadWorkspace
        identity={identity}
        leadId={workspace ? lead.id : null}
        intent={intent}
        onIntentDone={() => setIntent(null)}
        onClose={() => {
          setWorkspace(false);
          setIntent(null);
        }}
        onSectionDone={() => undefined}
      />
    </div>
  );
}
export function OfferPage() {
  return <IdentityBoundary>{(identity) => <OfferView identity={identity} />}</IdentityBoundary>;
}
