import type { Locale } from "@/config/i18n";
import { InfoPage } from "@/components/layout/InfoPage";

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) { const { locale } = await params; return <InfoPage locale={locale} title="About Taski"><p>Taski connects people who need a trusted local professional with providers who want to grow their business.</p><p>Our marketplace is designed around clear profiles, transparent prices, secure conversations, and reliable booking records.</p><p>We start in Tunisia and build every module with portability, localization, and responsible data use in mind.</p></InfoPage>; }
