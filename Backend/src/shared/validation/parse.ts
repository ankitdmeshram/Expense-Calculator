import { z } from 'zod';
import { AppError } from '../errors/AppError.js';

/**
 * Parses input with a zod schema, or throws a 422 with field errors.
 * Use in controllers for req.query / req.params (Express 5 doesn't allow replacing req.query).
 */
export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw AppError.validation(z.flattenError(result.error).fieldErrors);
  return result.data;
}
