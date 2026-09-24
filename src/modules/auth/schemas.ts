import { z } from "zod";

const email = z.string().trim().toLowerCase().email().max(254);
const password = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128)
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[0-9]/, "Password must include a number");

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
  callbackUrl: z.string().optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s()-]{8,20}$/)
    .optional()
    .or(z.literal("")),
  password,
  role: z.enum(["CUSTOMER", "PROVIDER"]),
  city: z.string().trim().max(80).optional().or(z.literal("")),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20).max(200),
    password,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
