import { useMutation } from "@tanstack/react-query";
import { orpc } from "../lib/api";

/** Saves a PDF request. No retries, so one click never creates duplicate leads. */
export const useCreateEducationLead = () =>
  useMutation(orpc.educationLeads.create.mutationOptions({ retry: 0 }));
