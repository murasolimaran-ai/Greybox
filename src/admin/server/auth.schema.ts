import { z } from "zod";

export const userIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{4,30}$/, "User ID: 4 to 30 letters, numbers, dot, dash or underscore");

export const passwordSchema = z
  .string()
  .min(8, "Password: at least 8 characters")
  .max(72, "Password: at most 72 characters");

export const mobileSchema = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, "Enter a valid mobile number"));

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(80),
    userId: userIdSchema,
    mobile: mobileSchema,
    password: passwordSchema,
    confirm: z.string(),
    setupCode: z.string().trim().min(1, "Enter the setup code").max(200),
  })
  .refine((v) => v.password === v.confirm, {
    message: "The passwords do not match",
    path: ["confirm"],
  });
