import { env } from '@/config/env';
import { HttpError, httpClient } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import type { ID } from '@/shared/types/common';
import type { Transfer, TransferInput } from '../types/account.types';

/** Money moved between the user's own accounts. */
export interface TransferService {
  create(input: TransferInput): Promise<Transfer>;
  update(id: ID, input: TransferInput): Promise<Transfer>;
  remove(id: ID): Promise<void>;
  find(id: ID): Promise<Transfer>;
}

const one = (id: string) => `/transfers/${encodeURIComponent(id)}`;

const httpTransferService: TransferService = {
  create: (input) => httpClient.post<Transfer>('/transfers', input),
  update: (id, input) => httpClient.put<Transfer>(one(id), input),
  remove: (id) => httpClient.delete<void>(one(id)),
  find: (id) => httpClient.get<Transfer>(one(id)),
};

/** In-browser stand-in (VITE_USE_MOCK_API=true): stored, but not applied to balances. Development/demo only. */
const key = () => `ea.mock.transfers.${tokenStorage.get() ?? ''}`;
const read = (): Transfer[] => JSON.parse(localStorage.getItem(key()) ?? '[]') as Transfer[];
const write = (items: Transfer[]) => localStorage.setItem(key(), JSON.stringify(items));
const ref = (id: string) => ({ id, name: 'Account', type: 'bank' as const });
const mockTransferService: TransferService = {
  async create(input) {
    const t: Transfer = {
      id: crypto.randomUUID(),
      from: ref(input.fromAccountId),
      to: ref(input.toAccountId),
      amount: input.amount,
      date: input.date,
      note: input.note,
      createdAt: new Date().toISOString(),
    };
    write([...read(), t]);
    return t;
  },
  async update(id, input) {
    const t = {
      ...(await this.find(id)),
      from: ref(input.fromAccountId),
      to: ref(input.toAccountId),
      amount: input.amount,
      date: input.date,
      note: input.note,
    };
    write(read().map((x) => (x.id === id ? t : x)));
    return t;
  },
  async remove(id) {
    write(read().filter((x) => x.id !== id));
  },
  async find(id) {
    const t = read().find((x) => x.id === id);
    if (!t) throw new HttpError(404, 'Transfer not found');
    return t;
  },
};

export const transferService: TransferService = env.useMockApi ? mockTransferService : httpTransferService;
