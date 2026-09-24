import { hash } from "bcryptjs";
import {
  BookingStatus,
  ConversationStatus,
  DayOfWeek,
  MessageKind,
  PrismaClient,
  Prisma,
  type Booking,
  type ProviderProfile,
  type Service,
  type User,
  ReportReason,
  ReportStatus,
  SubscriptionPlan,
  SubscriptionStatus,
  VerificationStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

const cities = [
  { name: "Tunis", lat: 36.8065, lng: 10.1815 },
  { name: "Sfax", lat: 34.7406, lng: 10.7603 },
  { name: "Sousse", lat: 35.8256, lng: 10.636 },
  { name: "Nabeul", lat: 36.4561, lng: 10.7376 },
  { name: "Bizerte", lat: 37.2744, lng: 9.8739 },
  { name: "Kairouan", lat: 35.6781, lng: 10.0963 },
  { name: "Hammamet", lat: 36.4, lng: 10.6333 },
  { name: "Mahdia", lat: 34.0628, lng: 10.75 },
  { name: "Gabes", lat: 33.8815, lng: 10.0982 },
  { name: "Gafsa", lat: 34.425, lng: 8.7842 },
];

const categoryData = [
  ["home-cleaning", "Home cleaning", "Nettoyage maison", "تنظيف المنزل", "🧹", "Reliable help for a cleaner home."],
  ["plumbing", "Plumbing", "Plomberie", "السباكة", "🔧", "Leaks, installations, and urgent repairs."],
  ["electrician", "Electrician", "Électricité", "الكهرباء", "💡", "Safe, certified electrical work."],
  ["carpentry", "Carpentry", "Menuiserie", "النجارة", "🪵", "Custom woodwork and repairs."],
  ["beauty", "Beauty & wellness", "Beauté et bien-être", "الجمال والعناية", "✨", "Beauty and wellness professionals."],
  ["tutoring", "Tutoring", "Cours particuliers", "الدروس الخصوصية", "📚", "Support for learners of every age."],
  ["moving", "Moving & logistics", "Déménagement et logistique", "النقل والشحن", "🚚", "Make moving day less stressful."],
  ["repairs", "Appliance repair", "Réparation d’électroménager", "إصلاح الأجهزة", "🛠️", "Fast repair for home appliances."],
  ["gardening", "Gardening", "Jardinage", "البستنة", "🌿", "Gardens, terraces, and green spaces."],
  ["emergency-services", "Emergency services", "Services d’urgence", "خدمات الطوارئ", "🚨", "Urgent help when you need it most."],
] as const;

const providerNames = [
  ["Ahmed Ben Ali", "Plomberie Ahmed", "Plumber"],
  ["Sarra Bouazizi", "Maison Sourire", "Home cleaner"],
  ["Yassine Haddad", "Électricité Yassine", "Electrician"],
  ["Nour Ben Youssef", "Studio Beauty Nour", "Beauty specialist"],
  ["Karim Trabelsi", "Atelier Karim", "Carpenter"],
  ["Ines Meddeb", "Academic Ines", "Tutor"],
  ["Riadh Mansouri", "Move Tunisia", "Mover"],
  ["Amira Jouini", "Green Touch", "Gardener"],
  ["Mohamed Amri", "Quick Fix", "Appliance technician"],
  ["Rania Belhaj", "Pure Home", "Home cleaner"],
  ["Sofiene Gharbi", "Sofi Tech", "Electrician"],
  ["Meryem Khelifi", "Meryem Makeup", "Beauty specialist"],
  ["Hatem Sassi", "Wood & Co", "Carpenter"],
  ["Sonia Chaabane", "Learn with Sonia", "Tutor"],
  ["Bilel Ben Amor", "Move Easy", "Mover"],
  ["Nawres Zouari", "Garden Life", "Gardener"],
  ["Firas Limai", "Tech Repair", "Appliance technician"],
  ["Aya Baccouche", "Clean Home Aya", "Home cleaner"],
  ["Oussama Nasri", "Emergency Oussama", "Emergency technician"],
  ["Lina Dabbagh", "Lina Home", "Handyman"],
] as const;

const serviceNames = [
  ["Deep home cleaning", "Complete cleaning for kitchens, bathrooms, bedrooms, and living areas."],
  ["Kitchen and bathroom refresh", "A careful clean with supplies and a final quality check."],
  ["Leak diagnosis and repair", "Diagnosis and repair of household leaks and pipe connections."],
  ["Fixture installation", "Installation of taps, sinks, shower hardware, and related fixtures."],
  ["Home electrical inspection", "A practical safety inspection for your home or rental."],
  ["Lighting and socket installation", "Safe installation of indoor and outdoor lighting and sockets."],
  ["Custom furniture repair", "Repair and refinishing for doors, cabinets, and furniture."],
  ["Furniture assembly", "Careful assembly and anchoring of your furniture at home."],
  ["Classic makeup session", "A polished makeup session for your next occasion."],
  ["Home beauty ritual", "A relaxing at-home beauty and wellness service."],
  ["Primary tutoring", "Patient, structured support in core subjects."],
  ["Exam preparation", "Focused preparation with a personalized study plan."],
  ["Local move service", "Packing, transport, and setup for a local move."],
  ["Furniture moving", "Careful transport and placement of your furniture."],
  ["Garden maintenance", "Pruning, watering, and seasonal garden maintenance."],
  ["Balcony planting", "Planting and care for balconies and small terraces."],
  ["Washer repair", "Diagnostics and repair for common washing machines."],
  ["Fridge and oven repair", "Safe repair service for kitchen appliances."],
] as const;

const customerNames = [
  "Amira Trabelsi", "Ahmed Sassi", "Ines Hamdi", "Youssef Mejri", "Sonia Ben Ali", "Meriem Ferchichi", "Hichem Rouissi", "Rim Louati", "Sami Karray", "Aya Nejjar", "Wafa Chtioui", "Mehdi Bouzid", "Nour Ben Amor", "Hiba Srar", "Zeynel Din", "Rania Laabidi", "Sami Bouhlel", "Nesrine Dridi", "Firas Jlassi", "Mariem Ayari", "Oussama Dahmani", "Sonia Mbarek", "Ahmed Zribi", "Rim Tounsi", "Yassine Kefi", "Dorra Askri", "Malek Cherif", "Aymen Rezgui", "Rim Gharbi", "Sami Bouzid", "Ines Bouzid", "Ahmed Ksouri", "Meriem Amri", "Nour Ghozzi", "Rania Ben Youssef", "Sofiene Attia", "Hiba Mansouri", "Yassine Jarray", "Amel Jouini", "Omar Sghaier", "Rim Ben Salah", "Sami Dridi", "Nour Khelifi", "Aya Ben Ali", "Mehdi Gharbi", "Rania Sassi", "Houssem Chtioui", "Ines Jarray",
];

function imageFor(seed: number) {
  return `https://images.unsplash.com/photo-${["1581578731548-c64695cc6952", "1527515637462-cff94eecc1ac", "1504148455328-c376907d081c", "1558618666-fcd25c85cd64", "1544161515-4ab6ce6db874", "1556911220-bff31c812dba", "1586023492125-27b2c045efd7", "1600566753086-00f18fb6b3ea", "1497366754035-76a3e7e6a0a8", "1600607687920-4e2a09cf159d"][seed % 10]}?auto=format&fit=crop&w=900&q=80`;
}

function minutesForHour(hour: number) { return hour * 60; }

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("The Taski seed is disabled in production");
  console.log("Seeding Taski development data…");
  await prisma.$transaction([
    prisma.message.deleteMany(), prisma.conversation.deleteMany(), prisma.review.deleteMany(), prisma.booking.deleteMany(),
    prisma.serviceImage.deleteMany(), prisma.service.deleteMany(), prisma.availability.deleteMany(), prisma.favorite.deleteMany(),
    prisma.notification.deleteMany(), prisma.subscription.deleteMany(), prisma.payment.deleteMany(), prisma.verificationRequest.deleteMany(),
    prisma.report.deleteMany(), prisma.adminAction.deleteMany(), prisma.paymentWebhookEvent.deleteMany(), prisma.pushSubscription.deleteMany(), prisma.rateLimitBucket.deleteMany(),
    prisma.analyticsEvent.deleteMany(), prisma.passwordResetToken.deleteMany(), prisma.session.deleteMany(), prisma.category.deleteMany(),
    prisma.providerProfile.deleteMany(), prisma.user.deleteMany(),
  ]);

  const passwordHash = await hash("TaskiDemo123!", 10);
  const categories = [];
  for (const [index, item] of categoryData.entries()) {
    categories.push(await prisma.category.create({ data: { slug: item[0], name: item[1], nameFr: item[2], nameAr: item[3], icon: item[4], description: item[5], sortOrder: index } }));
  }

  const admin = await prisma.user.create({ data: { email: "admin@taski.test", name: "Taski Administrator", passwordHash, role: "ADMIN", city: "Tunis" } });
  const customers = [];
  for (let index = 0; index < customerNames.length; index += 1) {
    const city = cities[index % cities.length];
    customers.push(await prisma.user.create({ data: { email: `customer${index + 1}@taski.test`, name: customerNames[index], phone: `+216${String(70000000 + index).slice(-8)}`, passwordHash, role: "CUSTOMER", city: city.name, latitude: city.lat + (index % 4) * 0.002, longitude: city.lng + (index % 3) * 0.002 } }));
  }

  const providers: Array<{ provider: ProviderProfile; user: User; city: (typeof cities)[number] }> = [];
  for (let index = 0; index < providerNames.length; index += 1) {
    const [name, businessName, profession] = providerNames[index];
    const city = cities[index % cities.length];
    const user = await prisma.user.create({ data: { email: `provider${index + 1}@taski.test`, name, phone: `+216${String(80000000 + index).slice(-8)}`, passwordHash, role: "PROVIDER", city: city.name, latitude: city.lat, longitude: city.lng } });
    const provider = await prisma.providerProfile.create({ data: { userId: user.id, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${index + 1}`, businessName, description: `${name} is a trusted ${profession.toLowerCase()} serving customers across ${city.name}. The team focuses on clear communication, respectful service, and reliable results.`, profession, yearsExperience: 3 + (index % 13), verified: index < 16, rating: new Prisma.Decimal(4.1 + (index % 9) / 10), reviewCount: 5, completedJobs: 22 + index * 3, serviceArea: [city.name, cities[(index + 1) % cities.length].name], latitude: city.lat, longitude: city.lng, isAvailable: index !== 18, searchPriority: index < 5 ? 20 : 0, responseRate: 92 + (index % 8), portfolio: [imageFor(index), imageFor(index + 1)] } });
    for (const day of Object.values(DayOfWeek)) {
      await prisma.availability.create({ data: { providerId: provider.id, dayOfWeek: day, startMinute: minutesForHour(8), endMinute: minutesForHour(18), timezone: "Africa/Tunis" } });
    }
    providers.push({ provider, user, city });
  }

  const services: Array<{ service: Service; provider: (typeof providers)[number] }> = [];
  for (let index = 0; index < providers.length; index += 1) {
    for (let serviceIndex = 0; serviceIndex < 2; serviceIndex += 1) {
      const serviceNumber = (index * 2 + serviceIndex) % serviceNames.length;
      const category = categories[(index + serviceIndex) % categories.length];
      const service = await prisma.service.create({ data: { providerId: providers[index].provider.id, categoryId: category.id, name: serviceNames[serviceNumber][0], description: serviceNames[serviceNumber][1], priceFrom: new Prisma.Decimal(25 + ((index * 17 + serviceIndex * 23) % 180)), durationMinutes: 45 + ((index + serviceIndex) % 4) * 30, active: index !== 18 || serviceIndex === 0, images: { create: [{ url: imageFor(index + serviceIndex), alt: serviceNames[serviceNumber][0], sortOrder: 0 }] } } });
      services.push({ service, provider: providers[index] });
    }
  }

  const bookings: Array<{ booking: Booking; item: (typeof services)[number]; customer: User; isCompleted: boolean }> = [];
  for (let index = 0; index < 120; index += 1) {
    const item = services[index % services.length];
    const customer = customers[index % customers.length];
    const isCompleted = index < 100;
    const status: BookingStatus = isCompleted ? "COMPLETED" : index % 2 ? "CONFIRMED" : "PENDING";
    const scheduledAt = isCompleted ? new Date(Date.now() - (index + 2) * 86400000) : new Date(Date.now() + (index - 95) * 86400000 + 3600000);
    const endsAt = new Date(scheduledAt.getTime() + item.service.durationMinutes * 60000);
    const price = new Prisma.Decimal(item.service.priceFrom);
    const fee = price.mul(8).div(100);
    const booking = await prisma.booking.create({ data: { customerId: customer.id, providerId: item.provider.provider.id, serviceId: item.service.id, scheduledAt, endsAt, address: `${index + 1} Avenue de la Liberté, ${item.provider.city.name}`, latitude: item.provider.city.lat, longitude: item.provider.city.lng, customerNote: index % 3 ? "Please call when you arrive." : "The service is for a small apartment.", attachmentUrls: [], price, platformFee: fee, total: price.add(fee), status } });
    bookings.push({ booking, item, customer, isCompleted });
    if (index < 100) {
      const rating = 3 + (index % 3);
      await prisma.review.create({ data: { bookingId: booking.id, customerId: customer.id, providerId: item.provider.provider.id, serviceId: item.service.id, rating, text: ["Professional, punctual, and careful with every detail.", "A very good experience from start to finish.", "Friendly service and clear communication. I would recommend them.", "Reliable and transparent from the first message."][index % 4], images: [], status: "PUBLISHED", publishedAt: new Date(scheduledAt.getTime() + 2 * 86400000) } });
    }
  }

  for (const item of providers) {
    const aggregate = await prisma.review.aggregate({ where: { providerId: item.provider.id, status: "PUBLISHED" }, _avg: { rating: true }, _count: true });
    await prisma.providerProfile.update({ where: { id: item.provider.id }, data: { rating: new Prisma.Decimal(aggregate._avg.rating ?? 0).toDecimalPlaces(2), reviewCount: aggregate._count, completedJobs: bookings.filter((booking) => booking.item.provider.provider.id === item.provider.id && booking.isCompleted).length } });
  }

  for (let index = 0; index < 24; index += 1) {
    const item = bookings[index];
    const conversation = await prisma.conversation.create({ data: { key: `booking:${item.booking.id}`, customerId: item.customer.id, providerId: item.item.provider.provider.id, bookingId: item.booking.id, status: ConversationStatus.ACTIVE, lastMessageAt: new Date() } });
    await prisma.message.create({ data: { conversationId: conversation.id, senderId: item.customer.id, kind: MessageKind.TEXT, text: "Hello, I would like to confirm the appointment.", readAt: new Date() } });
    if (index % 2 === 0) await prisma.message.create({ data: { conversationId: conversation.id, senderId: item.item.provider.user.id, kind: MessageKind.TEXT, text: "Hello! Yes, see you at the scheduled time.", readAt: null } });
  }

  for (let index = 0; index < 8; index += 1) {
    const item = providers[index];
    const subscription = await prisma.subscription.create({ data: { userId: item.user.id, providerId: item.provider.id, plan: index % 2 ? SubscriptionPlan.PRO_YEARLY : SubscriptionPlan.PRO_MONTHLY, status: SubscriptionStatus.ACTIVE, currentPeriodStart: new Date(), currentPeriodEnd: new Date(Date.now() + (index % 2 ? 365 : 30) * 86400000) } });
    await prisma.payment.create({ data: { userId: item.user.id, subscriptionId: subscription.id, provider: "mock", providerPaymentId: `seed_payment_${index}`, idempotencyKey: `seed-key-${index}`, kind: "SUBSCRIPTION", status: "SUCCEEDED", amount: index % 2 ? 190 : 19, currency: "TND" } });
  }

  for (let index = 0; index < 20; index += 1) {
    const item = providers[index];
    await prisma.favorite.create({ data: { userId: customers[index].id, providerId: item.provider.id } });
    await prisma.notification.create({ data: { userId: item.user.id, type: "BOOKING", title: "Booking activity", body: "Your Taski marketplace is ready to grow.", data: { url: "/provider" } } });
  }
  await prisma.verificationRequest.create({ data: { providerId: providers[18].provider.id, userId: providers[18].user.id, documentType: "IDENTITY", documentUrl: "/api/files/verifications/seed-document.jpg", status: VerificationStatus.PENDING } });
  await prisma.verificationRequest.create({ data: { providerId: providers[19].provider.id, userId: providers[19].user.id, documentType: "BUSINESS_REGISTRATION", documentUrl: "/api/files/verifications/seed-business.pdf", status: VerificationStatus.APPROVED, reviewedById: admin.id, reviewedAt: new Date() } });
  await prisma.report.create({ data: { reporterId: customers[0].id, providerId: providers[3].provider.id, reason: ReportReason.SPAM, details: "Please review this provider profile.", status: ReportStatus.OPEN } });
  await prisma.adminAction.create({ data: { adminId: admin.id, action: "SEED_COMPLETED", entityType: "System", entityId: "seed" } });
  await prisma.analyticsEvent.createMany({ data: Array.from({ length: 60 }, (_, index) => ({ name: index % 3 === 0 ? "search_performed" : index % 3 === 1 ? "provider_profile_viewed" : "booking_requested", properties: { seed: true }, providerId: providers[index % providers.length].provider.id })) });

  console.log(`Seeded ${providers.length} providers, ${customers.length} customers, ${services.length} services, ${bookings.length} bookings, and 100 reviews.`);
  console.log("Demo password for all seeded accounts: TaskiDemo123!");
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await prisma.$disconnect(); });
