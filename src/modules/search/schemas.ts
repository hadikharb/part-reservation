import { z } from "zod";

export const providerSearchSchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxPrice: z.coerce.number().positive().max(100000).optional(),
  minPrice: z.coerce.number().min(0).max(100000).optional(),
  verified: z.enum(["true", "false"]).optional(),
  available: z.enum(["true", "false"]).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  distance: z.coerce.number().min(1).max(200).optional(),
  sort: z.enum(["recommended", "rating", "price", "distance"]).default("recommended"),
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type ProviderSearchInput = z.infer<typeof providerSearchSchema>;
