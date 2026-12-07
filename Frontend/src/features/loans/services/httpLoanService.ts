import { httpClient } from '@/services/http/httpClient';
import type { EmiPaymentResult, EmiUndoResult, Loan } from '../types/loan.types';
import type { LoanService } from './loanService.types';

const one = (id: string) => `/loans/${encodeURIComponent(id)}`;

export const httpLoanService: LoanService = {
  list: (signal) => httpClient.get<Loan[]>('/loans', { signal }),
  create: (input) => httpClient.post<Loan>('/loans', input),
  update: (id, input) => httpClient.put<Loan>(one(id), input),
  remove: (id) => httpClient.delete<void>(one(id)),
  pay: (id, input) => httpClient.post<EmiPaymentResult>(`${one(id)}/pay`, input),
  undo: (id) => httpClient.post<EmiUndoResult>(`${one(id)}/undo`),
};
