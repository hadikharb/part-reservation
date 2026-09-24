import { z } from "zod";

export const adminSectionSchema = z.enum([
  "users",
  "providers",
  "bookings",
  "categories",
  "reviews",
  "verifications",
  "reports",
  "subscriptions",
]);

export const userRoleSchema = z.object({
  userId: z.string().cuid(),
  role: z.enum(["CUSTOMER", "PROVIDER", "ADMIN"]),
});

export const categoryAdminSchema = z.object({
  id: z.string().cuid().optional(),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(80),
  nameFr: z.string().trim().min(2).max(80),
  nameAr: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().min(1).max(40),
  sortOrder: z.coerce.number().int().min(0).max(999),
  isActive: z.coerce.boolean().default(true),
});

export const verificationActionSchema = z.object({
  requestId: z.string().cuid(),
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export const reportActionSchema = z.object({
  reportId: z.string().cuid(),
  decision: z.enum(["REVIEWING", "RESOLVED", "DISMISSED"]),
  resolution: z.string().trim().max(1000).optional(),
});
