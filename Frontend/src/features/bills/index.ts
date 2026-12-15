/**
 * Public API of the bills feature.
 * Code outside this folder must import from '@/features/bills' only,
 * never from its internal files.
 */
export { BillsView } from "./components/BillsView";
export { useBillPayments } from "./hooks/useBillPayments";
export { useBills } from "./hooks/useBills";
export type { Bill, BillStatus } from "./types/bill.types";
