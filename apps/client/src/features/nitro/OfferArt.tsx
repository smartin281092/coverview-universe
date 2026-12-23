import type { WalletPolicy } from "@coverview/contracts";
import type { OfferGroupItem } from "../offers/offer-groups";
import { Art } from "./components";

type Category = OfferGroupItem["lead"]["category"];

const themes = {
  vehicle: "auto",
  health: "sante",
  household: "menage",
  pension: "prevoyance",
  legal: "juridique",
  business: "entreprise",
  other: "autre",
} satisfies Record<Category, WalletPolicy["theme"]>;

export function OfferArt({ category }: { category: Category }) {
  return <Art theme={themes[category]} />;
}
