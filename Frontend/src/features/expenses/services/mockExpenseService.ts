import { MOCK_FALLBACK_CATEGORY_ID, mockCategoryStore, type CategoryRef } from '@/features/categories';
import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { matchesConditions } from '../conditions/conditions';
import type { Expense, ExpenseInput } from '../types/expense.types';
import type { ExpenseService } from './expenseService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Expenses are kept in
 * localStorage per signed-in mock user. Development/demo only.
 *
 * Stored items keep only `categoryId`; the category is looked up on read, like the API's join,
 * so renaming or deleting a category shows up everywhere.
 */
const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

type StoredExpense = Omit<Expense, 'category' | 'account'> & {
  categoryId?: string;
  category?: string | CategoryRef;
  accountId?: string | null;
};

function storageKey(): string {
  const token = tokenStorage.get();
  if (!token) throw new HttpError(401, 'Authentication required');
  return `ea.mock.expenses.${token}`;
}

const read = (): StoredExpense[] => JSON.parse(localStorage.getItem(storageKey()) ?? '[]') as StoredExpense[];
const write = (items: StoredExpense[]) => localStorage.setItem(storageKey(), JSON.stringify(items));

// Older mock data stored the category name key (e.g. 'food') under `category`.
const categoryIdOf = (e: StoredExpense) =>
  e.categoryId ?? (typeof e.category === 'string' ? e.category : e.category?.id) ?? MOCK_FALLBACK_CATEGORY_ID;

function toExpense(stored: StoredExpense, all: CategoryRef[]): Expense {
  const id = categoryIdOf(stored);
  const category = all.find((c) => c.id === id) ?? all.find((c) => c.id === MOCK_FALLBACK_CATEGORY_ID)!;
  const { title, amount, date, note, createdAt } = stored;
  // The mock doesn't know accounts' names: keep the id, name it generically.
  const account = stored.accountId ? { id: stored.accountId, name: 'Account', type: 'bank' } : null;
  return { id: stored.id, title, amount, category, date, note, account, createdAt };
}

function checkCategory(id: string) {
  if (!mockCategoryStore.find(id)) {
    throw new HttpError(422, 'Validation failed', { details: { categoryId: ['Pick a category'] } });
  }
}

// Same order as the API: newest date first, then newest created.
const byNewest = (a: StoredExpense, b: StoredExpense) =>
  b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);

const toStored = (input: ExpenseInput) => ({
  title: input.title,
  amount: input.amount,
  categoryId: input.categoryId,
  date: input.date,
  note: input.note || null,
  accountId: input.accountId ?? null,
});

export const mockExpenseService: ExpenseService = {
  async list({ page, pageSize, categoryId, from, to, conditions }) {
    await delay();
    const categories = mockCategoryStore.all();
    const all = read()
      .filter((e) => !categoryId || categoryIdOf(e) === categoryId)
      .filter((e) => (!from || e.date >= from) && (!to || e.date <= to))
      .sort(byNewest)
      .map((e) => toExpense(e, categories))
      .filter((e) => !conditions || matchesConditions(e, conditions));
    return {
      items: all.slice((page - 1) * pageSize, page * pageSize),
      total: all.length,
      page,
      pageSize,
    };
  },

  async create(input) {
    await delay();
    checkCategory(input.categoryId);
    const stored: StoredExpense = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...toStored(input) };
    write([...read(), stored]);
    return toExpense(stored, mockCategoryStore.all());
  },

  async update(id, input) {
    await delay();
    checkCategory(input.categoryId);
    const all = read();
    const existing = all.find((e) => e.id === id);
    if (!existing) throw new HttpError(404, 'Expense not found');
    const updated: StoredExpense = { id, createdAt: existing.createdAt, ...toStored(input) };
    write(all.map((e) => (e.id === id ? updated : e)));
    return toExpense(updated, mockCategoryStore.all());
  },

  async remove(id) {
    await delay();
    const all = read();
    if (!all.some((e) => e.id === id)) throw new HttpError(404, 'Expense not found');
    write(all.filter((e) => e.id !== id));
  },
};
