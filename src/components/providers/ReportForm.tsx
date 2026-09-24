import { Flag } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createReportAction } from "@/modules/reports/actions";

export function ReportForm({ providerId }: { providerId: string }) {
  return <details className="mt-8"><summary className="inline-flex cursor-pointer list-none items-center gap-2 text-xs font-bold text-muted hover:text-[var(--danger)]"><Flag size={14} />Report this provider</summary><form action={createReportAction} className="mt-4 max-w-lg rounded-2xl border border-[var(--line)] bg-white p-4"><input type="hidden" name="providerId" value={providerId} /><label className="label" htmlFor="report-reason">Reason</label><select id="report-reason" name="reason" className="input"><option value="SPAM">Spam</option><option value="FRAUD">Fraud</option><option value="INAPPROPRIATE">Inappropriate content</option><option value="SAFETY">Safety concern</option><option value="OTHER">Other</option></select><label className="label mt-3" htmlFor="report-details">Details</label><textarea id="report-details" name="details" className="input min-h-24" required minLength={10} maxLength={2000} /><Button type="submit" variant="danger" size="sm" className="mt-3">Send report</Button></form></details>;
}
