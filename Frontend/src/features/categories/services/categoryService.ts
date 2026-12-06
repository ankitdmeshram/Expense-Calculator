import { env } from '@/config/env';
import type { CategoryService } from './categoryService.types';
import { httpCategoryService } from './httpCategoryService';
import { mockCategoryService } from './mockCategoryService';

export const categoryService: CategoryService = env.useMockApi ? mockCategoryService : httpCategoryService;
