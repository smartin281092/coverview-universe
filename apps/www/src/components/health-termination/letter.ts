import type { HealthTerminationDetails } from "@coverview/api-client/health-termination";
import { healthTermination as copy } from "../../content/fr/health-termination";

export function swissToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Zurich",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)!.value)
    .join("-");
}
function formatDate(iso: string) {
  return new Intl.DateTimeFormat("fr-CH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
}
export function letterContent(value: HealthTerminationDetails, issuedOn: string) {
  return {
    sender: [
      value.fullName,
      value.street,
      `${value.postalCode} ${value.city}`,
      ...(value.email ? [value.email] : []),
    ],
    recipient: [
      value.insurer,
      value.insurerStreet,
      `${value.insurerPostalCode} ${value.insurerCity}`,
    ],
    date: copy.document.placeDate
      .replace("{place}", value.place)
      .replace("{date}", formatDate(issuedOn)),
    subject: copy.document.subject,
    reference: copy.document.reference.replace("{number}", value.policyNumber),
    paragraphs: [
      copy.document.salutation,
      copy.document.termination.replace("{date}", formatDate(value.terminationDate)),
      copy.document.supplements,
      copy.document.confirmation,
      copy.document.closing,
    ],
    name: value.fullName,
  };
}
