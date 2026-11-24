import { Button } from "./Button";
export function Lsa45Receipts({
  items,
  labels,
  locale,
  pdfUrl,
  next,
  onNext,
  onLatest,
}: {
  items: {
    id: string;
    fullName?: string | undefined;
    firstName: string;
    lastName: string;
    email: string;
    signedAt: string;
    state: "received" | "completed" | "failed";
    emailState: "pending" | "sent" | "failed";
  }[];
  labels: {
    title: string;
    empty: string;
    download: string;
    latest: string;
    older: string;
    declared: string;
    received: string;
    completed: string;
    failed: string;
    mailPending: string;
    mailSent: string;
    mailFailed: string;
  };
  locale: string;
  pdfUrl: (id: string) => string;
  next: boolean;
  onNext: () => void;
  onLatest?: () => void;
}) {
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Zurich",
  });
  const mailLabels = {
    pending: labels.mailPending,
    sent: labels.mailSent,
    failed: labels.mailFailed,
  };
  return (
    <section className="space-y-4" aria-label={labels.title}>
      <h2 className="text-xl font-medium">{labels.title}</h2>
      {!items.length ? (
        <p className="text-sm text-muted-foreground">{labels.empty}</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {items.map((item) => (
            <li className="flex flex-wrap items-center justify-between gap-4 p-5" key={item.id}>
              <div className="min-w-0 space-y-1">
                <p className="font-medium">
                  {item.fullName ?? `${item.firstName} ${item.lastName}`}
                </p>
                <a
                  className="block break-all text-sm underline underline-offset-4"
                  href={`mailto:${item.email}`}
                >
                  {item.email}
                </a>
                <p className="text-xs text-muted-foreground">{labels.declared}</p>
                <time className="block text-sm" dateTime={item.signedAt}>
                  {date.format(new Date(item.signedAt))}
                </time>
                <p className="text-sm">
                  {`${labels[item.state]} · ${mailLabels[item.emailState]}`}
                </p>
              </div>
              {item.state === "completed" && (
                <Button variant="outline" asChild>
                  <a href={pdfUrl(item.id)} target="_blank" rel="noreferrer">
                    {labels.download}
                  </a>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {(next || onLatest) && (
        <div className="flex gap-3">
          {onLatest && (
            <Button variant="outline" onClick={onLatest}>
              {labels.latest}
            </Button>
          )}
          {next && (
            <Button variant="outline" onClick={onNext}>
              {labels.older}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
