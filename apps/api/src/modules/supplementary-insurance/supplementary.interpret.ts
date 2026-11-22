import type {
  SupplementaryCanton,
  SupplementaryCatalog,
  SupplementarySex,
  SupplementaryAssistantNeed,
} from "@coverview/contracts/supplementary-insurance";
import {
  cantonWords,
  childWords,
  femaleWords,
  insurerWords,
  maleWords,
  supplementarySynonyms,
} from "./supplementary.synonyms.fr.js";

// What the assistant understood of a message, whatever the engine (OpenAI or rules).
export type Interpretation = {
  needs?: SupplementaryAssistantNeed[];
  tags: string[];
  categories: string[];
  insurers: string[];
  maxMonthlyMinor: number | null;
  birthYear: number | null;
  sex: SupplementarySex | null;
  canton: SupplementaryCanton | null;
  // The person to insure is a child (son, daughter, baby…).
  child: boolean;
};
export const quoteYear = 2027;

const singular = (word: string) =>
  word.length > 4 && word.endsWith("aux")
    ? `${word.slice(0, -3)}al`
    : word.length > 3 && (word.endsWith("s") || word.endsWith("x"))
      ? word.slice(0, -1)
      : word;
export const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .toLowerCase();
const words = (value: string) =>
  fold(value)
    .split(/[^a-z0-9]+/u)
    .filter(Boolean)
    .map(singular);

type Entry = { words: string[]; tags: string[]; fallback: boolean };
const entries: Entry[] = supplementarySynonyms
  .flatMap((synonym) =>
    synonym.phrases.map((phrase) => ({
      words: words(phrase),
      tags: synonym.tags,
      fallback: synonym.fallback === true,
    })),
  )
  .sort((a, b) => b.words.length - a.words.length);
const byFirstWord = new Map<string, Entry[]>();
for (const entry of entries) {
  const first = entry.words[0]!;
  byFirstWord.set(first, [...(byFirstWord.get(first) ?? []), entry]);
}
const phraseSet = (list: string[]) => list.map(words);
const childPhrases = phraseSet(childWords);
const femalePhrases = phraseSet(femaleWords);
const malePhrases = phraseSet(maleWords);
function contains(tokens: string[], phrases: string[][]) {
  return phrases.some((phrase) =>
    tokens.some((_, start) => phrase.every((word, offset) => tokens[start + offset] === word)),
  );
}

const amount = String.raw`(\d{1,5}(?:[.,]\d{1,2})?)`;
const currency = String.raw`(?:chf|francs?|frs?\b|\.-|balles)`;
function budget(text: string): number | null {
  const patterns = [
    new RegExp(String.raw`budget\D{0,25}?${amount}(?!\s*ans?\b)(?!\d)`, "u"),
    new RegExp(
      String.raw`(?:max(?:imum)?|au plus|pas plus de|moins de|jusqu'?\s?a)\s*(?:de\s*)?${amount}\s*${currency}`,
      "u",
    ),
    new RegExp(String.raw`${amount}\s*${currency}`, "u"),
    new RegExp(String.raw`chf\s*${amount}`, "u"),
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (!match?.[1]) continue;
    const [francs = "0", centimes = ""] = match[1].replace(",", ".").split(".");
    let minor = Number(francs) * 100 + Number(centimes.padEnd(2, "0"));
    const after = text.slice(match.index + match[0].length, match.index + match[0].length + 20);
    if (/(par an\b|\/\s?an\b|annuel|par annee)/u.test(after)) minor = Math.round(minor / 12);
    if (minor > 0 && minor <= 100_000_000) return minor;
  }
  return null;
}
function birthYear(text: string): number | null {
  const born = /\bnee?s?\s+(?:en|le\s+\d{1,2}[./]\d{1,2}[./])\s*(19\d\d|20[0-2]\d)\b/u.exec(text);
  if (born) return Number(born[1]);
  const year = /\b(?:naissance|annee)\D{0,12}(19\d\d|20[0-2]\d)\b/u.exec(text);
  if (year) return Number(year[1]);
  const age = /\b(\d{1,3})\s*ans?\b/u.exec(text);
  if (age && Number(age[1]) <= 110) return quoteYear - Math.max(1, Number(age[1]));
  return null;
}

// Rules engine: a hand-written French dictionary, accents, case and plural ignored.
function detect(message: string) {
  const tokens = words(message);
  const used = new Array<boolean>(tokens.length).fill(false);
  const found: Array<{ entry: Entry; start: number; end: number }> = [];
  for (let i = 0; i < tokens.length;) {
    const match = (byFirstWord.get(tokens[i]!) ?? []).find((entry) =>
      entry.words.every((word, offset) => tokens[i + offset] === word && !used[i + offset]),
    );
    if (!match) {
      i += 1;
      continue;
    }
    for (let offset = 0; offset < match.words.length; offset += 1) used[i + offset] = true;
    found.push({ entry: match, start: i, end: i + match.words.length });
    i += match.words.length;
  }
  return { tokens, found };
}

const optional =
  /\b(pourquoi pas|eventuellement|facultatif|optionnel|secondaire|pas indispensable|si (?:le )?budget (?:le )?permet)\b/u;
const deprioritized = /\b(?:pas (?:une? |la |ma )?priorit(?:e|aire)|non priorit(?:aire|e))\b/u;

export function interpretWithRules(message: string, catalog: SupplementaryCatalog): Interpretation {
  const tokens = words(message);
  const known = new Set(catalog.tags.map((tag) => tag.key));
  const family = new Map(catalog.tags.map((tag) => [tag.key, tag.family]));
  const mentions: Array<SupplementaryAssistantNeed & { fallback: boolean }> = [];
  let previous: typeof mentions = [];
  for (const clause of message.split(/[\n;.!?]+|\bmais\b/iu)) {
    const scan = detect(clause);
    const current: typeof mentions = [];
    if (!scan.found.length) {
      // "Les lunettes… mais pourquoi pas" refers back to the preceding need.
      const value = fold(clause).trim();
      const priority = deprioritized.test(value)
        ? "ignored"
        : optional.test(value)
          ? "optional"
          : null;
      if (priority)
        previous.forEach((need) => {
          need.priority = priority;
        });
      continue;
    }
    for (const [position, mention] of scan.found.entries()) {
      const before = scan.tokens.slice(Math.max(0, mention.start - 6), mention.start).join(" ");
      const after = scan.tokens.slice(mention.end, scan.found[position + 1]?.start).join(" ");
      const negated = /\b(?:pas(?: besoin)?(?: de| d)?|sans|aucun(?:e)?)$/u.test(before);
      const priority =
        negated || deprioritized.test(after)
          ? "ignored"
          : optional.test(`${before} ${after}`)
            ? "optional"
            : "required";
      for (const tag of mention.entry.tags)
        if (known.has(tag)) current.push({ tag, priority, fallback: mention.entry.fallback });
    }
    mentions.push(...current);
    previous = current;
  }
  const families = new Set(
    mentions
      .filter((need) => !need.fallback && need.priority !== "ignored")
      .map((need) => family.get(need.tag)),
  );
  const resolved = new Map<string, SupplementaryAssistantNeed>();
  for (const need of mentions)
    if (!need.fallback || !families.has(family.get(need.tag)))
      resolved.set(need.tag, { tag: need.tag, priority: need.priority });
  const needs = [...resolved.values()].slice(0, 30);
  const tags = needs.filter((need) => need.priority !== "ignored").map((need) => need.tag);

  const child = contains(tokens, childPhrases);
  const female = contains(tokens, femalePhrases),
    male = contains(tokens, malePhrases);
  // "Mon fils" names the person to insure, even if the writer says she is a woman.
  const childSex = contains(tokens, phraseSet(["fils", "garcon", "petit fils"]))
    ? "male"
    : contains(tokens, phraseSet(["fille", "petite fille"]))
      ? "female"
      : null;
  const sex = childSex ?? (female === male ? null : female ? "female" : "male");
  const folded = fold(message);
  const cantons = (Object.keys(cantonWords) as SupplementaryCanton[]).filter(
    (code) =>
      contains(tokens, phraseSet(cantonWords[code]!)) ||
      new RegExp(String.raw`(?:^|[^A-Za-z])${code}(?:$|[^A-Za-z])`, "u").test(message),
  );
  const insurerKeys = new Set(catalog.insurers.map((insurer) => insurer.key));
  const insurers = Object.entries(insurerWords)
    .filter(([key, list]) => insurerKeys.has(key) && contains(tokens, phraseSet(list)))
    .map(([key]) => key);
  return {
    needs,
    tags,
    categories: [],
    insurers,
    maxMonthlyMinor: budget(folded),
    birthYear: birthYear(folded),
    sex,
    canton: cantons.length === 1 ? cantons[0]! : null,
    child,
  };
}
