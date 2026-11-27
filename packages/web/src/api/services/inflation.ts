import { fallbackInflation, parseInflation, type Inflation } from "../../web/lib/finance/inflation";
let cache: { value: Inflation; expires: number } | undefined;
let pending: Promise<Inflation> | undefined;
export async function fetchInflation(fetcher: typeof fetch = fetch): Promise<Inflation> {
  try {
    const response = await fetcher(
      "https://www.bankofcanada.ca/valet/observations/V41690973/json?recent=13",
      { signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error("CPI fetch failed");
    return parseInflation(await response.json());
  } catch {
    return fallbackInflation();
  }
}
export function cachedInflation(): Promise<Inflation> {
  if (cache && cache.expires > Date.now()) return Promise.resolve(cache.value);
  if (pending) return pending;
  pending = fetchInflation()
    .then((value) => {
      cache = { value, expires: Date.now() + 24 * 60 * 60 * 1000 };
      return value;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}
