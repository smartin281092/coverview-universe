import type {
  DocumentAnalysis,
  WalletPolicy,
  WalletTermRow,
  WalletTerms,
} from "@coverview/contracts";
import {
  walletClauseLimit,
  walletCoverageFor,
  walletCoverageValue,
  walletTermRow,
  walletValueLimit,
} from "@coverview/contracts";
import { normalizeDocumentSearch } from "./document.search.js";

type Clause = WalletTerms["clauses"][number];
type Kind = Clause["kind"];
type Pages = Pick<DocumentAnalysis["pages"][number], "page" | "text">[];

// Only explicit statuses on the same line, or bullet points under an explicit heading.
// No relationship between a missing OCR result and the contractual status "missing".
const labels: Record<Kind, RegExp> = {
  conditional:
    /^(?:(?:(?:inclus|couvert|assure)e?s? )?sous conditions?|conditional(?:ly covered)?|bedingt versichert|con riserva)\b/u,
  missing:
    /^(?:non (?:inclus|compris|couvert|assure|souscrit|retenu|selectionne)e?s?|pas (?:inclus|couvert|assure)e?s?|nicht (?:versichert|eingeschlossen)|non (?:inclus[oaie]|assicurato)|not (?:included|covered|insured))\b/u,
  excluded:
    /^(?:exclue?s?|ausgeschlossen|ausschluss|ausschlusse|esclus[oaie]|esclusion[ei]|excluded|exclusions?)\b/u,
  included:
    /^(?:(?:inclus|compris|couvert|assure|souscrit|retenu)e?s?|versichert|eingeschlossen|inclus[oaie]|assicurato|covered|included)\b/u,
};
function status(text: string): Kind | undefined {
  const normalized = normalizeDocumentSearch(text).trim();
  for (const [kind, pattern] of Object.entries(labels)) {
    const matched = normalized.match(pattern)?.[0];
    if (!matched) continue;
    const rest = normalized.slice(matched.length);
    if (
      /\b(?:sauf|si|hors|uniquement|sous conditions?|a condition|sous reserve|seulement)\b/u.test(
        rest,
      ) &&
      kind === "included"
    )
      return "conditional";
    if (rest && !/^\s*(?:[,|;:(.–—-]|chf\b|\d)/u.test(rest)) continue;
    return kind as Kind;
  }
  return undefined;
}

const heading =
  /^(?:(?:vos |les )?(?:couvertures?|garanties?|prestations?|risques?|options?)\s+)/iu;
const bullet = /^(?:[•·*–—-]|\d+[.)])\s+/u;
const delimiter = /[:|;]|\s[–—-]\s|\t+/u;
const valueName =
  /(?:franchise(?: annuelle)?|somme assurée|montant(?: assuré)?|capital(?: assuré)?|plafond(?: annuel)?|limite(?: annuelle)?|quote[- ]part|délai d[’']attente|délai de carence|durée(?: maximale)?|indemnité(?: journalière)?|taux de remboursement|participation|valeur assurée|remboursement|jusqu[’']à)/iu;
const valueStart = /(?:\d|CHF\b|EUR\b|USD\b|aucun[e]?\b|illimité[e]?(?!\p{L})|néant\b)/iu;
const valueSeparator = /(?:(?:[:=]|de\s+|à\s+|fixée? à\s+)\s*)?/iu;
// A name like "Capital de vieillesse" can be a separate benefit. Require an actual value.
const limits = new RegExp(
  "^(?:conditions?\\s*:|" +
    valueName.source +
    "\\s*" +
    valueSeparator.source +
    valueStart.source +
    ")",
  "iu",
);
const amount = new RegExp("^" + valueSeparator.source + "(" + valueStart.source + ".*)$", "iu");

function groupStatus(value: string) {
  // "Assuré : ..." identifies a person, even when the next field looks like a label.
  if (/^(?:assur[ée]e?s?|preneur|bénéficiaire)$/iu.test(value)) return undefined;
  return status(value.replace(heading, ""));
}

function cells(line: string) {
  return line
    .replace(/^\||\|$/gu, "")
    .split(/\||\t| {2,}/u)
    .map((cell) => cell.trim());
}

function tableHeader(columns: string[]) {
  const normalized = columns.map(normalizeDocumentSearch);
  const name = normalized.findIndex((cell) =>
    /^(?:prestations?|garanties?|couvertures?|risques?|benefits?|leistungen?)$/u.test(cell),
  );
  const state = normalized.findIndex((cell) =>
    /^(?:incluse?s?|couverte?s?|souscrite?s?|assuree?s?|included|covered|versichert)\s*\??$/u.test(
      cell,
    ),
  );
  return name >= 0 && state >= 0 ? { name, state, width: columns.length } : undefined;
}

// Preserve units, punctuation and reference periods. Keep the complete wording in detail.
function valueLines({ risk, detail }: Clause) {
  const values: NonNullable<Clause["values"]> = [];
  function add(label: string, value: string) {
    const pair = walletCoverageValue.safeParse({ label, value });
    if (!pair.success || values.length >= walletValueLimit || /^[-–—]$/u.test(pair.data.value))
      return;
    if (!values.some((v) => v.label === pair.data.label && v.value === pair.data.value))
      values.push(pair.data);
  }
  const lines = detail.split(/\r?\n/u);
  const headings = cells(lines[0] ?? "");
  const table = tableHeader(headings);
  if (table && lines[1]) {
    const entries = cells(lines[1]);
    if (entries.length === table.width && entries[table.name] === risk) {
      headings.forEach((heading, index) => {
        if (index !== table.name && index !== table.state && valueName.test(heading))
          add(heading, entries[index]!);
      });
      lines.splice(0, 2);
    }
  }
  for (const line of lines) {
    const body = line.startsWith(risk) ? line.slice(risk.length).replace(/^[\s:|–—-]+/u, "") : line;
    for (const part of body.split(/[|;\t]|\.\s+|,\s+(?!\d)|\s+[·–—]\s+/u)) {
      const text = part.trim().replace(/\.$/u, "");
      const match = text.match(valueName);
      if (!match) {
        if (/^(?:CHF|EUR|USD)\s*\d|^\d[\d’' .,\u00a0]*\s*(?:CHF|EUR|USD)\b/iu.test(text))
          add("Montant", text);
        continue;
      }
      const value = text
        .slice((match.index ?? 0) + match[0].length)
        .trim()
        .match(amount)?.[1];
      if (!value) continue;
      const label = /^jusqu/iu.test(match[0])
        ? "Plafond"
        : match[0][0]!.toUpperCase() + match[0].slice(1);
      add(label, value);
    }
  }
  return values;
}

export function withCoverageValues(row: WalletTermRow): WalletTermRow {
  const clauses = row.terms.clauses.map((clause) => {
    if (clause.values !== undefined) return clause;
    const values = valueLines(clause);
    return values.length ? { ...clause, values } : clause;
  });
  return { ...row, terms: { ...row.terms, clauses } };
}

function tableEntry(columns: string[], header: NonNullable<ReturnType<typeof tableHeader>>) {
  const risk = columns[header.name];
  const cell = columns[header.state]?.toLowerCase();
  if (!risk || !cell || columns.length !== header.width) return undefined;
  let kind = status(cell);
  if (/^(?:oui|yes|ja)$/u.test(cell)) kind = "included";
  if (/^(?:non|no|nein)$/u.test(cell)) kind = "missing";
  return kind && { kind, risk };
}

function parseLine(line: string, group: Kind | undefined) {
  const item = line
    .replace(bullet, "")
    .replace(/^\||\|$/gu, "")
    .trim();
  const [name = "", value] = item.split(delimiter, 2);
  if (value) {
    const kind = status(item.slice(name.length).replace(delimiter, ""));
    if (kind) return { kind, risk: name.trim() };
    const prefix = groupStatus(name.trim());
    if (prefix) return { kind: prefix, risk: value.trim() };
  }
  // "Somme assurée" and "Personne assurée" are common field names, not benefits.
  const suffix =
    /^(.{2,200}?)\s+((?:(?:non |pas |nicht |not )?(?:incluse?s?|couverte?s?|exclue?s?|comprise?s?|versichert|covered|included|excluded|sous conditions?)|(?:non|pas) assuré[es]*|not insured)\.?)$/iu.exec(
      item,
    );
  if (suffix) {
    const kind = status(suffix[2]!);
    if (kind && !/(?:\b(?:non|pas|ni|not|nicht|jamais|si)|n’est|n'est)$/iu.test(suffix[1]!))
      return { kind, risk: suffix[1]!.replace(/\s+(?:est|sont)$/iu, "").trim() };
  }
  if (
    group &&
    bullet.test(line) &&
    !/\b(?:a (?:verifier|confirmer|definir|preciser)|en option|facultati(?:f|ve)|inconnu|indetermine)\b/u.test(
      normalizeDocumentSearch(item),
    )
  )
    return { kind: group, risk: name.trim() };
  return undefined;
}

export function readPolicyClauses(pages: Pages): Clause[] {
  const clauses: Clause[] = [];
  const statuses = new Map<string, Kind | null>();
  for (const { page, text } of pages) {
    let group: Kind | undefined;
    let table: (NonNullable<ReturnType<typeof tableHeader>> & { heading: string }) | undefined;
    let previous: Clause | undefined;
    for (const raw of text.split(/\r?\n/u)) {
      const line = raw.trim();
      if (previous && limits.test(line) && previous.detail.length + line.length < 1500) {
        previous.detail += "\n" + line;
        continue;
      }
      previous = undefined;
      if (!line || line.length > 1500 || /^\s*(?:exemple|simulation|variante)\b/iu.test(line)) {
        group = undefined;
        table = undefined;
        continue;
      }
      const columns = cells(line);
      if (columns.length < 2) table = undefined;
      else {
        const header = tableHeader(columns);
        if (header) {
          table = { ...header, heading: line };
          group = undefined;
          continue;
        }
      }
      const section = line.replace(/:$/u, "").trim();
      if (section && !delimiter.test(section) && !bullet.test(line)) {
        const kind = groupStatus(section);
        if (kind) {
          group = kind;
          continue;
        }
      }
      const parsed = table ? tableEntry(columns, table) : parseLine(line, group);
      if (!bullet.test(line)) group = undefined;
      if (
        !parsed ||
        parsed.risk.length < 2 ||
        parsed.risk.length > 200 ||
        !/\p{L}/u.test(parsed.risk)
      )
        continue;
      const key = normalizeDocumentSearch(parsed.risk);
      if (
        /^(?:non|pas|jamais|ni|not|nicht|somme|objet|personne|vehicule|montant|prime|franchise|numero|exemple)$/u.test(
          key,
        )
      )
        continue;
      if (statuses.has(key) && statuses.get(key) !== parsed.kind) statuses.set(key, null);
      else statuses.set(key, parsed.kind);
      const detail =
        table && table.heading.length + line.length < 1500
          ? table.heading + "\n" + line
          : line.replace(bullet, "");
      previous = { ...parsed, detail, page };
      clauses.push(previous);
    }
  }
  const seen = new Set<string>();
  return clauses.filter(({ risk, detail }) => {
    if (!statuses.get(normalizeDocumentSearch(risk)) || seen.has(detail)) return false;
    seen.add(detail);
    return true;
  });
}

export function policyReading(policy: WalletPolicy, pages: Pages | undefined) {
  if (policy.source !== "document" || !pages || !policy.documentIds.includes(policy.id))
    return null;
  const clauses = readPolicyClauses(pages);
  if (!clauses.length) return null;
  // Revision zero is a read-only projection until the first explicit Admin save.
  const result = walletTermRow.safeParse({
    policyId: policy.id,
    revision: 0,
    terms: { source: policy.title, documentId: policy.id, clauses, assistance: null, pillar: null },
  });
  return result.success ? result.data : null;
}

// The 3rd-pillar overview already shows these monthly amounts from the reviewed statement.
// Keep them in sync without persisting a second copy or assuming anything from a blank amount.
export function withPillarBenefits(row: WalletTermRow): WalletTermRow {
  const { pillar, clauses } = row.terms;
  if (!pillar) return row;
  const merged = [...clauses];
  const { recorded, descriptions } = walletCoverageFor("prevoyance", clauses);
  for (const [risk, amount, matches] of [
    ["Libération des primes", pillar.waiverMinor, /liberation.*primes?/u],
    ["Rente d’invalidité", pillar.disabilityMinor, /invalidite|incapacite de gain/u],
    ["Capital décès", pillar.deathMinor, /deces/u],
  ] as const) {
    if (
      !amount ||
      merged.length >= walletClauseLimit ||
      recorded.has(risk) ||
      // Preserve the conservative check for free-form clauses without a catalogue match.
      clauses.some(
        (clause) =>
          !descriptions.has(clause.risk) && matches.test(normalizeDocumentSearch(clause.risk)),
      )
    )
      continue;
    const monthly = (amount / 100).toLocaleString("fr-CH", { maximumFractionDigits: 2 });
    const detail = monthly + " CHF / mois";
    merged.push({
      kind: "included",
      risk,
      detail,
      page: null,
      values: [{ label: "Montant", value: detail }],
    });
  }
  return { ...row, terms: { ...row.terms, clauses: merged } };
}
