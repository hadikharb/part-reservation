"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";
import { rateLimit, rateLimits } from "@/lib/rate-limit";
import { assertSameOrigin } from "@/lib/security";
import { idSchema } from "@/lib/validation";
import { requireProvider, requireUser } from "@/modules/auth/session";
import { safeNotify } from "@/modules/notifications/service";
import {
  availabilitySchema,
  serviceSchema,
  updateProviderProfileSchema,
  verificationRequestSchema,
} from "./schemas";

export async function updateProviderProfileAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/profile");
  await rateLimit("provider.profile", rateLimits.mutation, user.id);
  const values = updateProviderProfileSchema.parse(Object.fromEntries(formData));
  await db.providerProfile.update({
    where: { id: user.provider.id },
    data: {
      businessName: values.businessName,
      description: values.description,
      profession: values.profession,
      yearsExperience: values.yearsExperience,
      serviceArea: values.serviceArea.split(",").map((item) => item.trim()).filter(Boolean),
      latitude: values.latitude,
      longitude: values.longitude,
      isAvailable: values.isAvailable,
    },
  });
  revalidatePath("/provider/profile");
  revalidatePath(`/providers/${user.provider.slug}`);
  redirect("/provider/profile?saved=true");
}

export async function createServiceAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/services");
  await rateLimit("provider.service.create", rateLimits.mutation, user.id);
  const values = serviceSchema.parse(Object.fromEntries(formData));
  const category = await db.category.findUnique({ where: { id: values.categoryId } });
  if (!category) throw new Error("Invalid category");
  const service = await db.service.create({
    data: { ...values, priceFrom: new Prisma.Decimal(values.priceFrom), providerId: user.provider.id },
  });
  revalidatePath("/provider/services");
  revalidatePath(`/providers/${user.provider.slug}`);
  redirect(`/provider/services?created=${service.id}`);
}

export async function updateServiceAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/services");
  const serviceId = idSchema.parse(formData.get("id"));
  const values = serviceSchema.parse(Object.fromEntries(formData));
  const result = await db.service.updateMany({
    where: { id: serviceId, providerId: user.provider.id },
    data: { ...values, priceFrom: new Prisma.Decimal(values.priceFrom) },
  });
  if (!result.count) throw new Error("Service not found");
  revalidatePath("/provider/services");
}

export async function toggleServiceAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/services");
  const serviceId = idSchema.parse(formData.get("id"));
  const service = await db.service.findFirst({ where: { id: serviceId, providerId: user.provider.id } });
  if (!service) throw new Error("Service not found");
  await db.service.update({ where: { id: service.id }, data: { active: !service.active } });
  revalidatePath("/provider/services");
}

export async function deleteServiceAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/services");
  const serviceId = idSchema.parse(formData.get("id"));
  const bookings = await db.booking.count({ where: { serviceId } });
  if (bookings > 0) {
    await db.service.updateMany({ where: { id: serviceId, providerId: user.provider.id }, data: { active: false } });
  } else {
    await db.service.deleteMany({ where: { id: serviceId, providerId: user.provider.id } });
  }
  revalidatePath("/provider/services");
}

export async function addAvailabilityAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/availability");
  await rateLimit("provider.availability", rateLimits.mutation, user.id);
  const values = availabilitySchema.parse(Object.fromEntries(formData));
  await db.availability.upsert({
    where: {
      providerId_dayOfWeek_startMinute_endMinute: {
        providerId: user.provider.id,
        dayOfWeek: values.dayOfWeek,
        startMinute: values.startMinute,
        endMinute: values.endMinute,
      },
    },
    create: { ...values, providerId: user.provider.id, timezone: "Africa/Tunis" },
    update: { isActive: values.isActive },
  });
  revalidatePath("/provider/availability");
}

export async function deleteAvailabilityAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/availability");
  const id = idSchema.parse(formData.get("id"));
  await db.availability.deleteMany({ where: { id, providerId: user.provider.id } });
  revalidatePath("/provider/availability");
}

export async function updatePortfolioAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/profile");
  await rateLimit("provider.portfolio", rateLimits.mutation, user.id);
  const urls = formData.getAll("portfolioUrls").filter((value): value is string => typeof value === "string");
  if (urls.length > 8 || urls.some((url) => !url.startsWith(`/api/files/providers/${user.provider.id}/`))) throw new Error("Invalid portfolio image");
  await db.providerProfile.update({ where: { id: user.provider.id }, data: { portfolio: urls } });
  revalidatePath("/provider/profile");
  revalidatePath(`/providers/${user.provider.slug}`);
}

export async function submitVerificationAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireProvider("/provider/profile");
  const values = verificationRequestSchema.parse(Object.fromEntries(formData));
  const pending = await db.verificationRequest.findFirst({
    where: { providerId: user.provider.id, status: "PENDING" },
  });
  if (pending) redirect("/provider/profile?verification=pending");
  const request = await db.verificationRequest.create({
    data: { providerId: user.provider.id, userId: user.id, ...values },
  });
  const admins = await db.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  await Promise.all(
    admins.map((admin) =>
      safeNotify({
        userId: admin.id,
        type: "VERIFICATION",
        title: "New provider verification",
        body: `${user.provider.businessName} submitted verification documents.`,
        data: { requestId: request.id, url: "/admin/verifications" },
      }),
    ),
  );
  redirect("/provider/profile?verification=pending");
}

export async function toggleFavoriteAction(formData: FormData) {
  await assertSameOrigin();
  const user = await requireUser();
  const providerId = idSchema.parse(formData.get("providerId"));
  await rateLimit("favorite.toggle", rateLimits.mutation, user.id);
  const existing = await db.favorite.findUnique({
    where: { userId_providerId: { userId: user.id, providerId } },
  });
  if (existing) {
    await db.favorite.delete({ where: { id: existing.id } });
  } else {
    await db.favorite.create({ data: { userId: user.id, providerId } });
  }
}
