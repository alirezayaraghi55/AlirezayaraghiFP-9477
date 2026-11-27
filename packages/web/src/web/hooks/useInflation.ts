import { useInflationQuery } from "../queries/inflation";
import { fallbackInflation } from "../lib/finance/inflation";
export function useInflation() {
  const query = useInflationQuery();
  return { ...(query.data ?? fallbackInflation()), isLoading: query.isLoading };
}
