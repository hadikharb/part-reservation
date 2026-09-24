import { NextResponse } from "next/server";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/modules/auth/session";
import { storage } from "@/modules/storage";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  try {
    const { key: segments } = await params;
    const key = segments.map((segment) => decodeURIComponent(segment)).join("/");
    if (!key || key.includes("..") || key.startsWith("/")) return new NextResponse("Not found", { status: 404 });
    const [scope, resourceId] = key.split("/");
    if (!resourceId) return new NextResponse("Not found", { status: 404 });
    const user = await getCurrentUser();
    let allowed = false;
    let publicFile = false;

    if (scope === "providers") {
      const provider = await db.providerProfile.findUnique({ where: { id: resourceId }, select: { portfolio: true, user: { select: { avatar: true } } } });
      allowed = Boolean(provider && (provider.portfolio.includes(`/api/files/${key}`) || provider.user.avatar === `/api/files/${key}`));
      publicFile = true;
    } else if (scope === "services") {
      const service = await db.service.findUnique({ where: { id: resourceId }, include: { images: true } });
      allowed = Boolean(service?.images.some((image) => image.url === `/api/files/${key}`));
      publicFile = true;
    } else if (scope === "reviews") {
      const review = await db.review.findFirst({ where: { bookingId: resourceId, status: "PUBLISHED" } });
      allowed = Boolean(review?.images.includes(`/api/files/${key}`));
      publicFile = true;
    } else if (scope === "categories") {
      const category = await db.category.findUnique({ where: { id: resourceId } });
      allowed = Boolean(category);
      publicFile = true;
    } else if (scope === "bookings") {
      const booking = await db.booking.findFirst({ where: { customerId: resourceId, attachmentUrls: { has: `/api/files/${key}` } }, include: { provider: { select: { userId: true } } } });
      allowed = Boolean(booking && (booking.customerId === user?.id || booking.provider.userId === user?.id || user?.role === "ADMIN"));
    } else if (scope === "messages") {
      const conversation = await db.conversation.findUnique({ where: { id: resourceId }, select: { customerId: true, provider: { select: { userId: true } } } });
      allowed = Boolean(conversation && user && (conversation.customerId === user.id || conversation.provider.userId === user.id || user.role === "ADMIN"));
    } else if (scope === "avatars") {
      const owner = await db.user.findUnique({ where: { id: resourceId }, select: { avatar: true } });
      allowed = owner?.avatar === `/api/files/${key}`;
      publicFile = true;
    } else if (scope === "verifications") {
      allowed = Boolean(user && (user.id === resourceId || user.role === "ADMIN"));
    }
    if (!allowed || (!publicFile && !user)) return new NextResponse("Not found", { status: 404 });
    const object = await storage().get(key);
    if (!object) return new NextResponse("Not found", { status: 404 });
    return new NextResponse(object.bytes as BodyInit, { headers: { "Content-Type": object.contentType, "Cache-Control": publicFile ? "public, max-age=31536000, immutable" : "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
