import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import type { Expense } from '../types/expense.types';
import type { ExpenseService } from './expenseService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Expenses are kept in
 * localStorage per signed-in mock user. Development/demo only.
 */
const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

function storageKey(): string {
  const token = tokenStorage.get();
  if (!token) throw new HttpError(401, 'Authentication required');
  return `ea.mock.expenses.${token}`;
}

const read = (): Expense[] => JSON.parse(localStorage.getItem(storageKey()) ?? '[]') as Expense[];
const write = (items: Expense[]) => localStorage.setItem(storageKey(), JSON.stringify(items));

// Same order as the API: newest date first, then newest created.
const byNewest = (a: Expense, b: Expense) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

export const mockExpenseService: ExpenseService = {
  async list({ page, pageSize, category }) {
    await delay();
    const all = read()
      .filter((e) => !category || e.category === category)
      .sort(byNewest);
    return { items: all.slice((page - 1) * pageSize, page * pageSize), total: all.length, page, pageSize };
  },

  async create(input) {
    await delay();
    const expense: Expense = {
      id: crypto.randomUUID(),
      title: input.title,
      amount: input.amount,
      category: input.category,
      date: input.date,
      note: input.note || null,
      createdAt: new Date().toISOString(),
    };
    write([...read(), expense]);
    return expense;
  },
};
