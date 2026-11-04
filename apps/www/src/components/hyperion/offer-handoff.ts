// "Demander une offre Hyperion" from the 3rd pillar audit (4 November 2026): the audit leaves the
// person's monthly contribution, birth year and current capital in this tab's sessionStorage, never
// in the URL, and opens the Hyperion page at #offre; the buy box reads them once, opens the order
// dialog with them and forgets them. Without them, #offre still opens the dialog.
const KEY = "coverview:hyperion-offer";
export const OFFER_HASH = "#offre";
export const OFFER_URL = `/hyperion-3e-pilier${OFFER_HASH}`;

type OfferHandoff = { investment: number; birthYear: number; initialCapital: number };

export function leaveOffer(offer: OfferHandoff) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(offer));
  } catch {
    // Storage refused (private mode, quota): the dialog opens with the page's defaults.
  }
}

const finite = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export function takeOffer(): OfferHandoff | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const offer = parsed as Record<string, unknown>;
    const investment = finite(offer.investment);
    const birthYear = finite(offer.birthYear);
    const initialCapital = finite(offer.initialCapital);
    if (investment === null || birthYear === null || initialCapital === null) return null;
    return { investment, birthYear, initialCapital };
  } catch {
    return null;
  }
}
