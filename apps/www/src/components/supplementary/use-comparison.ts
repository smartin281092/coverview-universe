import { useEffect, useMemo, useState } from "react";
import type {
  SupplementaryComparison,
  SupplementaryComparisonInput,
} from "@coverview/api-client/supplementary-insurance";
import type { SupplementaryApi } from "./use-supplementary";

export function useComparison(
  api: SupplementaryApi,
  catalogId: string,
  products: Array<{ key: string }>,
  variants: Record<string, string>,
) {
  const signature = JSON.stringify({
    products: products.map((product) => ({
      key: product.key,
      variant: variants[product.key] || null,
    })),
  });
  const key = `${catalogId}:${signature}`;
  const enabled = products.length >= 2;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    key: string;
    result: SupplementaryComparison | null;
    failed: boolean;
  } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const abort = new AbortController();
    setState({ key, result: null, failed: false });
    const timer = setTimeout(() => {
      api
        .comparison(JSON.parse(signature) as SupplementaryComparisonInput, abort.signal)
        .then((result) => {
          if (result.catalogId !== catalogId) throw new Error("SUPPLEMENTARY_CATALOG_CHANGED");
          if (!abort.signal.aborted) setState({ key, result, failed: false });
        })
        .catch(() => {
          if (!abort.signal.aborted) setState({ key, result: null, failed: true });
        });
    }, 120);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [api, catalogId, signature, key, enabled, attempt]);
  const current = state?.key === key ? state : null;
  const result = enabled ? current?.result : null;
  const rows = useMemo(() => new Map(result?.rows.map((row) => [row.tag, row])), [result]);
  return {
    rows,
    enabled,
    busy: enabled && !current?.result && !current?.failed,
    failed: enabled && Boolean(current?.failed),
    retry: () => setAttempt((value) => value + 1),
  };
}
