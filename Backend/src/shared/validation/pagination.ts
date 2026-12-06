import { z } from 'zod';

/** `?page=&pageSize=` for list endpoints. Extend it with filters per endpoint. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1).meta({ description: 'Page number, starting at 1' }),
  pageSize: z.coerce.number().int().min(1).max(100).default(20).meta({ description: 'Items per page (max 100)' }),
});

/** Response schema for a page of `item`, for the API docs. */
export const paginatedSchema = <T extends z.ZodType>(item: T, id: string) =>
  z
    .object({
      items: z.array(item),
      total: z.number().int().meta({ example: 42 }),
      page: z.number().int().meta({ example: 1 }),
      pageSize: z.number().int().meta({ example: 20 }),
    })
    .meta({ id });
