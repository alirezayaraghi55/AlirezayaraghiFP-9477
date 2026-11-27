import { useMutation } from "@tanstack/react-query";
import { orpc } from "../lib/api";

/** Saves a mortgage PDF request. No retries, so one click never creates duplicate leads. */
export const useCreateMortgageLead = () =>
  useMutation(orpc.mortgageLeads.create.mutationOptions({ retry: 0 }));
