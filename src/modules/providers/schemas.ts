import { z } from "zod";

const optionalNumber = (min: number, max: number) => z.preprocess((value) => value === "" ? undefined : value, z.coerce.number().min(min).max(max).optional());
const checkbox = z.preprocess((value) => value === "true" || value === "on", z.boolean()).default(false);

export const updateProviderProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(100),
  description: z.string().trim().min(40).max(2000),
  profession: z.string().trim().min(2).max(100),
  yearsExperience: z.coerce.number().int().min(0).max(80),
  serviceArea: z.string().trim().min(2).max(300),
  latitude: optionalNumber(-90, 90),
  longitude: optionalNumber(-180, 180),
  isAvailable: checkbox,
});

export const serviceSchema = z.object({
  name: z.string().trim().min(3).max(100),
  description: z.string().trim().min(20).max(2000),
  categoryId: z.string().cuid(),
  priceFrom: z.coerce.number().positive().max(100000),
  durationMinutes: z.coerce.number().int().min(15).max(1440),
  active: checkbox,
});

export const availabilitySchema = z
  .object({
    dayOfWeek: z.enum([
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ]),
    startMinute: z.coerce.number().int().min(0).max(1439),
    endMinute: z.coerce.number().int().min(1).max(1440),
    isActive: z.coerce.boolean().default(true),
  })
  .refine((value) => value.endMinute > value.startMinute, {
    message: "End time must be after start time",
    path: ["endMinute"],
  });

export const verificationRequestSchema = z.object({
  documentType: z.enum(["IDENTITY", "BUSINESS_REGISTRATION", "TAX_CARD"]),
  documentUrl: z.string().startsWith("/api/files/verifications/").max(500),
  notes: z.string().trim().max(500).optional(),
});
