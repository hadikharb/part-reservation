import { z } from "zod";

export const updateUserProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^\+?[0-9\s()-]{8,20}$/).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
});
