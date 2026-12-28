import type { Paper } from "./Signature";
import { parseWalletProfileScope } from "../profile/wallet-profile-scope";

// Older bookmarks used an aggregate scope. The contracts screen needs a single profile.
export function contractsSearch(profile?: unknown, authError?: unknown) {
  const scope = parseWalletProfileScope(profile);
  return {
    profile: !scope || scope === "all" ? "self" : scope,
    ...(authError === "callback" ? { authError: "callback" as const } : {}),
  };
}

export type WalletEntry =
  | "document"
  | "proposal"
  | "compare"
  | "home"
  | "person"
  | "docs"
  | "offers"
  | "track"
  | "alerts"
  | Paper;
const papers: Record<string, Paper> = {
  "/authorizations/lsa45": "information",
  "/authorizations/information": "information",
  "/authorizations/mandate": "mandate",
  "/authorizations/procuration": "procuration",
};
export function walletEntry(path: string, query: string): WalletEntry | null {
  const p = new URLSearchParams(query);
  if (path === "/") return "home";
  if (/^\/documents\/[^/]+\/?$/.test(path)) return "document";
  if (/^\/offers\/[^/]+\/[^/]+\/?$/.test(path)) return "proposal";
  if (path === "/offers" && p.has("compare") && !p.has("lead")) return "compare";
  if (Object.hasOwn(papers, path)) return papers[path]!;
  if (
    path === "/profile" &&
    !["step", "tab", "continue", "view", "authError"].some((k) => p.has(k))
  )
    return "person";
  if (path === "/documents" && [...p.keys()].every((k) => k === "profile" || k === "person"))
    return "docs";
  if (path === "/offers" && !p.has("lead") && !p.has("section")) return "offers";
  return null;
}
export function returnAction(query: string) {
  const id = new URLSearchParams(query).get("returnAction");
  return id && /^act_[0-9a-f]{32}$/.test(id) ? id : null;
}
