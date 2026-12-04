import { useEffect, useState } from 'react';
import { EgyptCatalogDrug, FdaMonographInfo } from './types';

interface EgyptSearchState {
  results: EgyptCatalogDrug[];
  totalMatches: number;
  totalCatalogSize: number;
  loading: boolean;
  error: string | null;
}

export function useEgyptDrugSearch(query: string, enabled: boolean): EgyptSearchState {
  const [state, setState] = useState<EgyptSearchState>({
    results: [],
    totalMatches: 0,
    totalCatalogSize: 27617,
    loading: false,
    error: null,
  });

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();
    const trimmed = query.trim();
    const delayMs = trimmed.length >= 2 ? 180 : 0;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    const timer = window.setTimeout(async () => {
      try {
        const limit = trimmed.length >= 2 ? 30 : 20;
        const res = await fetch(
          `/api/drugs/search?q=${encodeURIComponent(trimmed)}&limit=${limit}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          throw new Error('Unable to reach Egyptian drug registry.');
        }
        const data = (await res.json()) as {
          total: number;
          totalCatalogSize: number;
          items: EgyptCatalogDrug[];
        };
        setState({
          results: Array.isArray(data.items) ? data.items : [],
          totalMatches: Number(data.total || 0),
          totalCatalogSize: Number(data.totalCatalogSize || 27617),
          loading: false,
          error: null,
        });
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error: err instanceof Error ? err.message : 'Registry search unavailable.',
        }));
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled]);

  return state;
}

export async function fetchFdaClinicalInfo(ingredient: string): Promise<FdaMonographInfo | null> {
  const trimmed = ingredient.trim();
  if (!trimmed) return null;
  try {
    const res = await fetch(
      `/api/drugs/fda-info?ingredient=${encodeURIComponent(trimmed)}`
    );
    if (!res.ok) return null;
    return (await res.json()) as FdaMonographInfo;
  } catch {
    return null;
  }
}
