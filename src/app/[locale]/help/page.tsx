import type { Locale } from "@/config/i18n";
import { InfoPage } from "@/components/layout/InfoPage";

export default async function HelpPage({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <InfoPage locale={locale} title="Help center"><p>Search for a service, compare providers, and open a profile to see services, reviews, availability, and prices.</p><p>When you are ready, select a service, choose an available time, and send the provider a booking request. You can manage the request from Bookings.</p><p>Use Messages to share details and images with a provider. Completed customers can leave one review per booking.</p><p>If something is unclear, contact support through the channel configured for your Taski deployment.</p></InfoPage>; }
