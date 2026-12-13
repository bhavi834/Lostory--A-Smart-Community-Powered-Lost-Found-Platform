import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address').max(254));

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
    email,
    // bcrypt ignores everything after 72 *bytes*, and accented letters or emoji take 2-4 bytes
    // each in UTF-8, so the limit is checked in bytes rather than characters.
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .refine(
        (value) => Buffer.byteLength(value, 'utf8') <= 72,
        'Password must be at most 72 bytes (fewer if it uses accents or emoji)',
      )
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/\d/, 'Password must contain a number'),
  }),
};

export const loginSchema = {
  body: z.object({
    email,
    password: z.string().min(1, 'Password is required').max(72),
  }),
};
