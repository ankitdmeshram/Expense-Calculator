import { z } from 'zod';

// Same rules as the frontend (Frontend/src/features/auth/schemas/auth.schemas.ts).
// `.meta()` only feeds the Swagger docs; it doesn't change validation.
const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email').max(255))
  .meta({ example: 'jane@example.com' });

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name is too long')
      .meta({ example: 'Jane Doe' }),
    email,
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password is too long') // bcrypt only uses the first 72 bytes
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/\d/, 'Password must contain a number')
      .meta({ description: '8–72 characters, at least one letter and one number', example: 'secret123' }),
  })
  .meta({ id: 'RegisterRequest' });

export const loginSchema = z
  .object({
    email,
    password: z.string().min(1, 'Password is required').max(72).meta({ example: 'secret123' }),
  })
  .meta({ id: 'LoginRequest' });

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
