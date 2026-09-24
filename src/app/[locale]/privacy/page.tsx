import type { Locale } from "@/config/i18n";
import { InfoPage } from "@/components/layout/InfoPage";

export default async function PrivacyPage({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <InfoPage locale={locale} title="Privacy"><p>Taski uses account, profile, booking, message, and aggregate analytics data to operate the marketplace and improve discovery.</p><p>Private booking, message, and verification files are access-controlled. Payment card details are handled by the configured payment provider and are not stored by Taski.</p><p>Contact the deployment operator for access, correction, or deletion requests. Production operators should replace this starter text with counsel-approved terms.</p></InfoPage>; }
