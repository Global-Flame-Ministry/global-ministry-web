import { z } from 'zod';

/** Event registration form (EventDetails). Phone is optional. */
export const registrationSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  email: z.string().trim().min(1, 'Enter your email address').email('Enter a full email address, like name@example.com'),
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\+?[\d\s()-]{7,20}$/.test(v), 'Enter a phone number, or leave it blank'),
});
export type RegistrationForm = z.infer<typeof registrationSchema>;
