import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import type { Income, IncomeFilters, IncomeInput, IncomeSource } from '../types/income.types';
import type { IncomeService } from './incomeService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Development/demo only. Income is kept in
 * localStorage per signed-in mock user; it doesn't move the mock accounts' balances.
 */
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

type Stored = Omit<Income, 'account'> & { accountId: string | null };

function key(): string {
  const token = tokenStorage.get();
  if (!token) throw new HttpError(401, 'Authentication required');
  return `ea.mock.incomes.${token}`;
}
const read = (): Stored[] => JSON.parse(localStorage.getItem(key()) ?? '[]') as Stored[];
const write = (items: Stored[]) => localStorage.setItem(key(), JSON.stringify(items));

// The mock doesn't know accounts' names: keep the id, name it generically.
const toIncome = ({ accountId, ...s }: Stored): Income => ({
  ...s,
  account: accountId ? { id: accountId, name: 'Account', type: 'bank' } : null,
});

const toStored = (input: IncomeInput) => ({ ...input, note: input.note || null });

const matches = (s: Stored, { source, accountId, from, to }: IncomeFilters) =>
  (!source || s.source === source) &&
  (!accountId || s.accountId === accountId) &&
  (!from || s.date >= from) &&
  (!to || s.date <= to);

const DAY = 86_400_000;
const shift = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

function find(id: string): Stored {
  const s = read().find((x) => x.id === id);
  if (!s) throw new HttpError(404, 'Income not found');
  return s;
}

export const mockIncomeService: IncomeService = {
  async list({ page, pageSize, ...filters }) {
    await delay();
    const all = read()
      .filter((s) => matches(s, filters))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    return {
      items: all.slice((page - 1) * pageSize, page * pageSize).map(toIncome),
      total: all.length,
      page,
      pageSize,
    };
  },

  async summary({ from, to, ...filters }) {
    await delay();
    const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
    const previous = { from: shift(from, -days), to: shift(from, -1) };
    const totals = (range: { from: string; to: string }) => {
      const bySource = new Map<IncomeSource, { amount: number; count: number }>();
      for (const s of read().filter((x) => matches(x, { ...filters, ...range }))) {
        const t = bySource.get(s.source) ?? { amount: 0, count: 0 };
        bySource.set(s.source, { amount: t.amount + s.amount, count: t.count + 1 });
      }
      return [...bySource].map(([source, t]) => ({ source, ...t })).sort((a, b) => b.amount - a.amount);
    };
    const sum = (rows: { amount: number; count: number }[]) => ({
      amount: Math.round(rows.reduce((s, r) => s + r.amount, 0) * 100) / 100,
      count: rows.reduce((s, r) => s + r.count, 0),
    });
    const current = totals({ from, to });
    const total = sum(current);
    return {
      from,
      to,
      total,
      previous: { ...previous, ...sum(totals(previous)) },
      bySource: current.map((s) => ({ ...s, share: total.amount > 0 ? s.amount / total.amount : 0 })),
    };
  },

  async create(input) {
    await delay();
    const s: Stored = { ...toStored(input), id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    write([...read(), s]);
    return toIncome(s);
  },

  async update(id, input) {
    await delay();
    const s = { ...find(id), ...toStored(input) };
    write(read().map((x) => (x.id === id ? s : x)));
    return toIncome(s);
  },

  async remove(id) {
    await delay();
    find(id);
    write(read().filter((x) => x.id !== id));
  },
};
