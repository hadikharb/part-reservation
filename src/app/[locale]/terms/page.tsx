import type { Locale } from "@/config/i18n";
import { InfoPage } from "@/components/layout/InfoPage";

export default async function TermsPage({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <InfoPage locale={locale} title="Terms of use"><p>By using Taski, you agree to provide accurate information, communicate respectfully, and use the marketplace only for lawful services.</p><p>Bookings are agreements between the customer and provider. Taski provides discovery, communication, and workflow tools and does not replace applicable local consumer-protection rules.</p><p>Prices shown before confirmation are estimates until Taski calculates the final server-authoritative total.</p></InfoPage>; }
