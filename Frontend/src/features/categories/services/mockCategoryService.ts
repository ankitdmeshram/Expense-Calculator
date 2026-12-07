import { HttpError } from '@/services/http/httpClient';
import { tokenStorage } from '@/services/storage/tokenStorage';
import type { Category, CategoryRef } from '../types/category.types';
import type { CategoryService } from './categoryService.types';

/**
 * In-browser stand-in for the backend (VITE_USE_MOCK_API=true). Development/demo only.
 * Built-ins are constant; your own categories are kept in localStorage per signed-in mock user.
 */
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export const MOCK_FALLBACK_CATEGORY_ID = 'other';

// Same as the backend's built-in rows (Backend/src/db/migrations/20261208000000_create_categories.ts).
const DEFAULTS: CategoryRef[] = [
  { id: 'food', name: 'Food', icon: 'restaurant', color: '#ef6c00' },
  { id: 'transport', name: 'Transport', icon: 'car', color: '#1e88e5' },
  { id: 'housing', name: 'Housing', icon: 'home', color: '#6d4c41' },
  { id: 'utilities', name: 'Utilities', icon: 'bolt', color: '#f9a825' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping_bag', color: '#d81b60' },
  { id: 'health', name: 'Health', icon: 'hospital', color: '#e53935' },
  { id: 'entertainment', name: 'Entertainment', icon: 'movie', color: '#8e24aa' },
  // Backend/src/db/migrations/20261209000000_create_subscriptions.ts
  { id: 'subscriptions', name: 'Subscriptions', icon: 'subscription', color: '#00897b' },
  // Backend/src/db/migrations/20261210000000_create_loans.ts
  { id: 'loan-emi', name: 'Loan EMI', icon: 'loan', color: '#3949ab' },
  { id: MOCK_FALLBACK_CATEGORY_ID, name: 'Other', icon: 'category', color: '#757575' },
];

function token(): string {
  const value = tokenStorage.get();
  if (!value) throw new HttpError(401, 'Authentication required');
  return value;
}

const ownKey = () => `ea.mock.categories.${token()}`;
// The mock expense store (features/expenses/services/mockExpenseService.ts) keeps
// `categoryId` on each item under this key; read here only to count and reassign.
const expensesKey = () => `ea.mock.expenses.${token()}`;

type StoredExpense = { categoryId?: string; category?: string | CategoryRef };
const expenseCategoryId = (e: StoredExpense) =>
  e.categoryId ?? (typeof e.category === 'string' ? e.category : e.category?.id) ?? MOCK_FALLBACK_CATEGORY_ID;

const readOwn = (): CategoryRef[] => JSON.parse(localStorage.getItem(ownKey()) ?? '[]') as CategoryRef[];
const writeOwn = (items: CategoryRef[]) => localStorage.setItem(ownKey(), JSON.stringify(items));
const readExpenses = (): StoredExpense[] => JSON.parse(localStorage.getItem(expensesKey()) ?? '[]') as StoredExpense[];

/** Every category the mock user can see, without counts. Used by the mock expense service too. */
export const mockCategoryStore = {
  all: (): CategoryRef[] => [...DEFAULTS, ...readOwn().sort((a, b) => a.name.localeCompare(b.name))],
  find: (id: string): CategoryRef | undefined => mockCategoryStore.all().find((c) => c.id === id),
};

function withCount(category: CategoryRef): Category {
  const expenseCount = readExpenses().filter((e) => expenseCategoryId(e) === category.id).length;
  return { ...category, isDefault: DEFAULTS.some((d) => d.id === category.id), expenseCount };
}

function ensureNameFree(name: string, exceptId?: string) {
  const clash = mockCategoryStore.all().find((c) => c.name.toLowerCase() === name.toLowerCase() && c.id !== exceptId);
  if (clash) throw new HttpError(409, `You already have a category called “${clash.name}”`);
}

function findOwn(id: string): CategoryRef {
  if (DEFAULTS.some((d) => d.id === id)) throw new HttpError(403, "Default categories can't be changed or deleted");
  const own = readOwn().find((c) => c.id === id);
  if (!own) throw new HttpError(404, 'Category not found');
  return own;
}

export const mockCategoryService: CategoryService = {
  async list() {
    await delay();
    return mockCategoryStore.all().map(withCount);
  },

  async create({ name, icon, color }) {
    await delay();
    ensureNameFree(name.trim());
    const category: CategoryRef = { id: crypto.randomUUID(), name: name.trim(), icon, color: color.toLowerCase() };
    writeOwn([...readOwn(), category]);
    return withCount(category);
  },

  async update(id, { name, icon, color }) {
    await delay();
    findOwn(id);
    ensureNameFree(name.trim(), id);
    const updated: CategoryRef = { id, name: name.trim(), icon, color: color.toLowerCase() };
    writeOwn(readOwn().map((c) => (c.id === id ? updated : c)));
    return withCount(updated);
  },

  async remove(id) {
    await delay();
    findOwn(id);
    const moved = readExpenses().map((e) =>
      expenseCategoryId(e) === id ? { ...e, categoryId: MOCK_FALLBACK_CATEGORY_ID } : e,
    );
    localStorage.setItem(expensesKey(), JSON.stringify(moved));
    writeOwn(readOwn().filter((c) => c.id !== id));
  },
};
