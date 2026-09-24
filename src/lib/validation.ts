import { z } from "zod";

export const idSchema = z.string().cuid();
export const optionalIdSchema = z.string().cuid().optional();
export const localeSchema = z.enum(["en", "fr", "ar"]);
export const latitudeSchema = z.coerce.number().min(-90).max(90).nullable().optional();
export const longitudeSchema = z.coerce.number().min(-180).max(180).nullable().optional();

export function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function formBoolean(formData: FormData, key: string) {
  return formData.get(key) === "true" || formData.get(key) === "on";
}

export function parseForm<T extends z.ZodTypeAny>(schema: T, formData: FormData) {
  const values = Object.fromEntries(formData.entries());
  return schema.parse(values);
}
