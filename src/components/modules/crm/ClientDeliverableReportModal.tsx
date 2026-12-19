import React, { useMemo, useState } from 'react';
import {
  X,
  Printer,
  EyeOff,
  Eye,
  ExternalLink,
  CheckCircle2,
  Video,
  Image as ImageIcon,
  TrendingUp,
  Wallet
} from 'lucide-react';
import {
  AdCampaign,
  Client,
  ClientMonthlyQuota,
  Invoice,
  Project,
  SocialHubItem,
  Transaction
} from '../../../types';
import { buildClientMonthlyReportData } from '../../../utils/agencyAutomations';
import { MONTH_FULL_LABELS } from '../../../utils/socialMediaHub';
import { ClientLogoBadge } from '../../common/ClientLogoBadge';

interface ClientDeliverableReportModalProps {
  client: Client;
  initialYear?: number;
  initialMonthIndex?: number;
  socialHubItems: SocialHubItem[];
  clientMonthlyQuotas: ClientMonthlyQuota[];
  projects: Project[];
  adCampaigns: AdCampaign[];
  invoices: Invoice[];
  transactions: Transaction[];
  onClose: () => void;
}

export const ClientDeliverableReportModal: React.FC<ClientDeliverableReportModalProps> = ({
  client,
  initialYear,
  initialMonthIndex,
  socialHubItems,
  clientMonthlyQuotas,
  projects,
  adCampaigns,
  invoices,
  transactions,
  onClose
}) => {
  const now = new Date();
  const [year, setYear] = useState<number>(initialYear ?? now.getFullYear());
  const [monthIndex, setMonthIndex] = useState<number>(initialMonthIndex ?? now.getMonth());
  const [clientSafeMode, setClientSafeMode] = useState<boolean>(true);

  const report = useMemo(
    () =>
      buildClientMonthlyReportData({
        client,
        year,
        monthIndex,
        socialHubItems,
        clientMonthlyQuotas,
        projects,
        adCampaigns,
        invoices,
        transactions
      }),
    [client, year, monthIndex, socialHubItems, clientMonthlyQuotas, projects, adCampaigns, invoices, transactions]
  );

  const healthColor =
    report.profitability.health === 'Healthy'
      ? 'bg-emerald-100 text-emerald-800'
      : report.profitability.health === 'Watch'
      ? 'bg-amber-100 text-amber-800'
      : 'bg-rose-100 text-rose-800';

  return (
    <div
      data-testid="client-report-modal"
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block"
    >
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden print:max-h-none print:max-w-none print:shadow-none print:border-0 print:rounded-none">
        {/* Interactive Top Toolbar (Hidden when printing PDF) */}
        <div className="px-5 py-3.5 bg-[#fafafa] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Report month"
              value={monthIndex}
              onChange={(e) => setMonthIndex(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#1d1d1f]"
            >
              {MONTH_FULL_LABELS.map((label, idx) => (
                <option key={label} value={idx}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Report year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#1d1d1f]"
            >
              {[now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <button
              type="button"
              data-testid="report-client-safe-toggle"
              onClick={() => setClientSafeMode((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                clientSafeMode
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {clientSafeMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>
                {clientSafeMode ? 'Client-Safe View (Margin Hidden)' : 'Internal View (Margin Visible)'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="report-print-btn"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] text-xs font-bold cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report"
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div className="erp-printable-report flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 bg-white text-[#1d1d1f] print:overflow-visible print:p-6">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#1d1d1f]">
            <div className="flex items-start gap-3">
              <ClientLogoBadge
                name={client.companyName}
                logoUrl={client.logoUrl}
                size="lg"
              />
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#545454]">
                  Open Technology PLC · Monthly Proof-of-Work Report
                </div>
                <h2 className="text-2xl font-bold text-[#1d1d1f] mt-1">{client.companyName}</h2>
                <div className="text-xs text-[#545454] mt-1">
                  {client.industry} · Account Contact: {client.contactPerson} ({client.email})
                </div>
              </div>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCB713] text-[#1d1d1f] text-xs font-bold">
                {report.monthLabel}
              </div>
              <div className="text-xs text-[#545454] mt-1.5">
                Deliverable Fulfillment:{' '}
                <span className="font-bold text-[#1d1d1f]">{report.overallCompletionPct}%</span>
              </div>
            </div>
          </div>

          {/* 4 Executive Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#545454]">
                <Video className="w-3.5 h-3.5 text-[#FCB713]" />
                <span>Videos Delivered</span>
              </div>
              <div className="text-xl font-bold mt-1">
                {report.videosPosted} / {report.videosQuota}
              </div>
              <div className="text-[11px] text-[#545454] mt-0.5">
                {Math.max(0, report.videosQuota - report.videosPosted)} remaining this cycle
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#545454]">
                <ImageIcon className="w-3.5 h-3.5 text-[#FCB713]" />
                <span>Graphics Delivered</span>
              </div>
              <div className="text-xl font-bold mt-1">
                {report.graphicsPosted} / {report.graphicsQuota}
              </div>
              <div className="text-[11px] text-[#545454] mt-0.5">
                {report.readyToPostCount} confirmed &amp; ready to publish
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#545454]">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Paid Media Performance</span>
              </div>
              <div className="text-xl font-bold mt-1">{report.blendedRoas}x ROAS</div>
              <div className="text-[11px] text-[#545454] mt-0.5">
                {report.totalAdLeads.toLocaleString()} leads · {report.totalAdSpend.toLocaleString()} ETB spend
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#545454]">
                <Wallet className="w-3.5 h-3.5 text-blue-600" />
                <span>Account Billing</span>
              </div>
              <div className="text-xl font-bold mt-1">
                {report.totalPaid.toLocaleString()} <span className="text-xs font-normal">ETB</span>
              </div>
              <div className="text-[11px] text-[#545454] mt-0.5">
                Balance due: {report.remainingBalance.toLocaleString()} ETB
              </div>
            </div>
          </div>

          {/* Internal Agency Profitability Panel (Strictly hidden in Client-Safe Mode) */}
          {!clientSafeMode && (
            <div
              data-testid="report-internal-profitability"
              className="p-4 rounded-xl border border-amber-300 bg-amber-50/60 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  Internal Agency Profitability (Do Not Share with Client)
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${healthColor}`}>
                  {report.profitability.health} ({report.profitability.marginPercent}% margin)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-slate-500 text-[10px]">Contract Value</div>
                  <div className="font-bold">{report.profitability.contractValue.toLocaleString()} ETB</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">Project + Ad Costs</div>
                  <div className="font-bold">{report.profitability.totalCosts.toLocaleString()} ETB</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">Net Account Profit</div>
                  <div className="font-bold text-emerald-700">
                    {report.profitability.netProfit.toLocaleString()} ETB
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">Outstanding AR</div>
                  <div className="font-bold">{report.profitability.outstandingReceivables.toLocaleString()} ETB</div>
                </div>
              </div>
            </div>
          )}

          {/* Published Social Content & Verified Live Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#545454] mb-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Published Deliverables ({report.publishedItems.length})</span>
            </h3>
            {report.publishedItems.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                No published social posts recorded for {report.monthLabel} yet ({report.inProgressItems.length} in pipeline).
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-[#545454]">
                    <tr>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Deliverable Title</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Platform</th>
                      <th className="py-2.5 px-3">Live Verification Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.publishedItems.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                          {item.scheduledDate}
                        </td>
                        <td className="py-2.5 px-3 font-semibold">{item.title}</td>
                        <td className="py-2.5 px-3">{item.contentType}</td>
                        <td className="py-2.5 px-3">{item.platform}</td>
                        <td className="py-2.5 px-3">
                          {item.livePostUrl ? (
                            <a
                              href={item.livePostUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-mono text-[11px] break-all"
                            >
                              <span>{item.livePostUrl}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            <span className="text-slate-400">Confirmed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Active Production Projects & Milestones */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#545454] mb-2.5">
              Production &amp; Operations Milestones ({report.projects.length})
            </h3>
            {report.projects.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                No active operations projects assigned to this client.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-[#545454]">
                    <tr>
                      <th className="py-2.5 px-3">Project</th>
                      <th className="py-2.5 px-3">Service Line</th>
                      <th className="py-2.5 px-3">Timeline</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.projects.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-3 font-semibold">{p.name}</td>
                        <td className="py-2.5 px-3">{p.serviceLine || 'Agency Production'}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">
                          {p.startDate} → {p.endDate}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-semibold">
                            {p.isArchived ? 'Delivered' : p.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">
                          {p.progressPercentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Footer Sign-Off */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-[#545454]">
            <span>Generated by Open Technology PLC ERP</span>
            <span>Report Period: {report.monthLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
