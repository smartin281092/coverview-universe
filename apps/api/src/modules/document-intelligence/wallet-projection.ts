import type {
  WalletPillar,
  WalletPreferences,
  WalletForecast,
  WalletTermRow,
  WalletPolicy,
} from "@coverview/contracts";
const cap = Number.MAX_SAFE_INTEGER;
const minor = (v: number) => Math.min(cap, Math.max(0, Math.round(v)));
function rate(s: WalletPillar, year: number) {
  return s.series.find((r) => r.year === year)?.returnBps;
}
function growth(p: WalletPillar, bps: number) {
  return Math.max(0, 1 + (bps - p.annualFeeBps) / 10000);
}
function cagr(p: WalletPillar, y: number) {
  const series = Array.from({ length: 10 }, (_, i) => rate(p, y - 10 + i));
  if (!series.every((x) => x != null)) return null;
  return Math.round(
    10000 *
      (Math.pow(
        series.reduce<number>((n, v) => n * growth(p, v!), 1),
        0.1,
      ) -
        1),
  );
}
function investable(p: WalletPillar) {
  return Math.max(
    0,
    p.monthlyMinor - (p.waiverMinor ?? 0) - (p.disabilityMinor ?? 0) - (p.deathMinor ?? 0),
  );
}
// Re-sample complete calendar years jointly for all products. Amounts in centimes.
export function project(
  policies: WalletPolicy[],
  terms: WalletTermRow[],
  pref: WalletPreferences,
  today: string,
): WalletForecast {
  const y = Number(today.slice(0, 4));
  const contracts = policies.filter(
    (c) => c.theme === "prevoyance" && c.state !== "expired" && c.state !== "upcoming",
  );
  const targetYear = pref.values.goalYear;
  const year = targetYear && targetYear >= y && targetYear <= y + 80 ? targetYear : y;
  const steps = year - y;
  const targetMinor =
    pref.values.goalMinor && targetYear === year
      ? minor(pref.values.goalMinor * (pref.values.inflation ? 1.04 ** steps : 1))
      : null;
  const empty: WalletForecast = {
    year,
    targetMinor,
    asOfYear: y,
    probability: null,
    solutions: [],
    medianMinor: 0,
    missing: [],
    samples: 0,
    extraMinor: null,
  };
  const found = contracts.flatMap((c) => {
    const p = terms.find((t) => t.policyId === c.id)?.terms.pillar;
    if (
      !p ||
      !c.startsOn ||
      c.startsOn > today ||
      p.asOf > today ||
      Number(p.asOf.slice(0, 4)) !== y ||
      (c.premium && c.premium.currency !== "CHF") ||
      (p.maturityYear !== null && p.maturityYear < y)
    ) {
      empty.missing.push(c.id);
      return [];
    }
    return [{ id: c.id, p }];
  });
  if (!found.length || found.length > 32 || !targetYear || targetYear !== year)
    return { ...empty, missing: contracts.map((c) => c.id) };
  const years = found[0]!.p.series
    .filter((r) => r.year < y && found.every((f) => rate(f.p, r.year) != null))
    .map((r) => r.year);
  if (years.length < 3) return { ...empty, missing: contracts.map((c) => c.id) };
  // Synchronous sampling across contracts preserves cross-product dependence.
  const sims = 1000;
  const draw = Array.from({ length: steps }, (_, step) =>
    Array.from({ length: sims }, (_, i) => {
      const n = Math.sin((i + 1) * 12.9898 + (step + 1) * 78.233) * 43758.5453;
      return Math.floor((n - Math.floor(n)) * years.length);
    }),
  );
  const final = Array<number>(sims).fill(0),
    unit = Array<number>(sims).fill(0);
  const vectors: number[][] = [];
  const solutions: WalletForecast["solutions"] = found.map(({ id, p }) => {
    let history = p.capitalMinor,
      paid = p.totalPaidMinor;
    const rates = years.map((k) => growth(p, rate(p, k)!));
    const values = Array<number>(sims).fill(p.capitalMinor);
    const response = Array<number>(sims).fill(0);
    const first = { year: y, valueMinor: p.capitalMinor, paidMinor: paid };
    const projected = {
      low: [first],
      median: [first],
      high: [first],
      historical: [first],
    };
    const historical = Math.pow(
      rates.reduce((v, r) => v * r, 1),
      1 / rates.length,
    );
    for (let j = 0; j < steps; j++) {
      const active = p.maturityYear == null || y + j < p.maturityYear;
      if (active) {
        paid += p.monthlyMinor * 12;
        // Year-end contributions. No growth or additional payments after maturity.
        history = history * historical + investable(p) * 12;
        for (let i = 0; i < sims; i++) {
          const g = rates[draw[j]![i]!]!;
          values[i] = values[i]! * g + investable(p) * 12;
          response[i] = response[i]! * g + 12 / found.length;
        }
      }
      const sorted = values.slice().sort((a, b) => a - b);
      const point = (v: number) => ({
        year: y + j + 1,
        valueMinor: minor(v),
        paidMinor: minor(paid),
      });
      projected.low.push(point(sorted[99]!));
      projected.median.push(point(sorted[499]!));
      projected.high.push(point(sorted[899]!));
      projected.historical.push(point(history));
    }
    for (let i = 0; i < sims; i++) {
      final[i] = final[i]! + minor(values[i]!);
      unit[i] = unit[i]! + response[i]!;
    }
    vectors.push(values);
    return {
      policyId: id,
      projected,
      annualBps: cagr(p, y),
      contributionMinor: 0,
    };
  });
  const sorted = final.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const mid = sorted[499]!;
  if (sorted.at(-1)!.v > cap) return { ...empty, missing: contracts.map((c) => c.id) };
  solutions.forEach((s, i) => {
    s.contributionMinor = minor(vectors[i]![mid.i]!);
  });
  const ratio =
    targetMinor !== null && !empty.missing.length
      ? final.filter((v) => v >= targetMinor).length / sims
      : null;
  // Reprice only the selected solution, keeping the same market years,
  // maturity, gross budget and all other contracts on every trajectory.
  if (ratio != null && ratio < 0.5 && targetMinor != null && steps > 0) {
    found.forEach(({ p }, j) => {
      const alternatives = (p.alternatives ?? []).flatMap((product) => {
        if (product.monthlyNetMinor > p.monthlyMinor || product.startingMinor > p.capitalMinor)
          return [];
        const rates = years.map((y) => product.annual.find((r) => r.year === y)?.bps);
        if (rates.some((n) => n == null)) return [];
        const totals = final
          .map((total, i) => {
            let balance = product.startingMinor;
            for (let step = 0; step < steps; step++) {
              if (p.maturityYear !== null && y + step >= p.maturityYear) break;
              const bps = rates[draw[step]![i]!]!;
              balance =
                balance * Math.max(0, 1 + (bps - product.feeBps) / 10000) +
                product.monthlyNetMinor * 12;
            }
            return total - minor(vectors[j]![i]!) + minor(balance);
          })
          .sort((a, b) => a - b);
        const probability = totals.filter((t) => t >= targetMinor).length / sims;
        if (probability < 0.5 || totals.at(-1)! > cap) return [];
        return [
          { name: product.name, source: product.source, probability, medianMinor: totals[499]! },
        ];
      });
      solutions[j]!.alternatives = alternatives.sort((a, b) => b.probability - a.probability);
    });
  }
  const needed =
    targetMinor != null && ratio != null && ratio < 0.5
      ? final
          .map((value, i) =>
            value >= targetMinor
              ? 0
              : unit[i]! > 0
                ? Math.ceil((targetMinor - value) / unit[i]!)
                : Infinity,
          )
          .sort((a, b) => a - b)[499]!
      : Infinity;
  return {
    ...empty,
    solutions,
    samples: sims,
    medianMinor: mid.v,
    probability: ratio,
    extraMinor: needed < cap ? needed : null,
  };
}
