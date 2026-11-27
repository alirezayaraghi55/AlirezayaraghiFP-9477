import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";
export const useInflationQuery = () =>
  useQuery(
    orpc.inflation.get.queryOptions({
      staleTime: 24 * 60 * 60 * 1000,
      refetchInterval: 24 * 60 * 60 * 1000,
      retry: 1,
    }),
  );
