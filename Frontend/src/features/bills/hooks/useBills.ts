import { useQuery } from "@/shared/hooks/useQuery";
import { billService } from "../services/billService";

/** All the signed-in user's bills; reloads on `refetch()`. */
export function useBills() {
  return useQuery("bills", (signal) => billService.list(signal));
}
