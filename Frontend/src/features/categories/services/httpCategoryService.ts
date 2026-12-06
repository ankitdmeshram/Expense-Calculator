import { httpClient } from '@/services/http/httpClient';
import type { Category } from '../types/category.types';
import type { CategoryService } from './categoryService.types';

const url = (id: string) => `/categories/${encodeURIComponent(id)}`;

export const httpCategoryService: CategoryService = {
  list: (signal) => httpClient.get<Category[]>('/categories', { signal }),
  create: (input) => httpClient.post<Category>('/categories', input),
  update: (id, input) => httpClient.put<Category>(url(id), input),
  remove: (id) => httpClient.delete<void>(url(id)),
};
