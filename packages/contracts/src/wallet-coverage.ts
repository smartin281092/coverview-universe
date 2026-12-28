import {
  walletCoverageCatalogue,
  type WalletCoverageBenefit,
} from "./wallet-coverage-catalogue.js";
import { walletThemes, type WalletPolicy } from "./wallet-nitro.js";

type Theme = WalletPolicy["theme"];

// Keep the original list of labels for consumers that do not need the explanations.
export const walletCoverageChecklist: Record<Theme, readonly string[]> = Object.fromEntries(
  walletThemes.map((theme) => [theme, walletCoverageCatalogue[theme].map(({ risk }) => risk)]),
) as Record<Theme, string[]>;

function normalize(label: string) {
  return label
    .normalize("NFD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/œ/g, "oe")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/^(?:assurance|option|garantie|couverture) /u, "")
    .replace(/\b(?:a|au|aux|de|des|du|d|l|la|le|les|pour|en cas de)\b/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

const fullCasco = new Set([
  "casco complete",
  "casco totale",
  "casco integrale",
  "vollkasko",
  "casco partielle et collision",
]);
const splitRisks = /[+/,;&]|\b(?:et|y compris)\b/iu;

// Match whole names within the actual policy family. A shared word such as
// « décès » must not turn an accident rider into a life insurance benefit.
function match(theme: Theme, byName: Map<string, WalletCoverageBenefit>, label: string) {
  const key = normalize(label.trim());
  const exact = byName.get(key);
  if (exact) return [exact];
  if (theme === "auto" || theme === "moto" || theme === "scooter") {
    if (fullCasco.has(key)) {
      return [byName.get("casco partielle"), byName.get("casco collision")];
    }
  }
  return [];
}

// This is a read-only view, never a source of clauses for the policy, OCR or analysis.
// All statuses reserve their name, including exclusions and confirmed absences.
export function walletCoverageFor(theme: Theme, clauses: readonly { risk: string }[]) {
  const catalogue = walletCoverageCatalogue[theme];
  const byName = new Map<string, WalletCoverageBenefit>();
  for (const item of catalogue) {
    for (const name of [item.risk, ...item.aliases]) byName.set(normalize(name), item);
  }
  const recorded = new Set<string>();
  const descriptions = new Map<string, string>();
  for (const { risk } of clauses) {
    const whole = match(theme, byName, risk);
    const parts = whole.length
      ? whole
      : risk.split(splitRisks).flatMap((part) => match(theme, byName, part));
    const matches = new Set(parts.filter((item) => item !== undefined));
    for (const item of matches) recorded.add(item.risk);
    if (matches.size)
      descriptions.set(risk, [...matches].map((item) => item.description).join("\n\n"));
  }
  return {
    suggestions: catalogue.filter((item) => !recorded.has(item.risk)),
    descriptions,
    recorded,
  };
}
