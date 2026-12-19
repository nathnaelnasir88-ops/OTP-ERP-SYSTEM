import React from 'react';
import { Film, Image as ImageIcon, Layers, CheckCircle2 } from 'lucide-react';
import { ClientMonthKPIs } from '../../../utils/socialMediaHub';

interface ClientQuotaHeaderProps {
  kpis: ClientMonthKPIs;
  monthLabel: string;
}

export const ClientQuotaHeader: React.FC<ClientQuotaHeaderProps> = ({ kpis, monthLabel }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
      {/* 1. Videos Quota */}
      <div
        data-testid="smh-kpi-videos"
        className="bg-white rounded-2xl border border-[#545454]/20 p-4 flex flex-col justify-between gap-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
              Videos Quota · {monthLabel}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-xl font-bold text-[#1d1d1f]">{kpis.videos.remaining}</span>
              <span className="text-xs font-medium text-[#545454]">Left</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-[#545454] flex items-center justify-center shrink-0">
            <Film className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs text-[#545454] font-mono tabular-nums flex items-center justify-between">
            <span>
              <strong className="text-[#1d1d1f]">{kpis.videos.total}</strong> Total |{' '}
              <strong className="text-emerald-700">{kpis.videos.posted}</strong> Posted |{' '}
              <strong className="text-[#1d1d1f]">{kpis.videos.remaining}</strong> Left
            </span>
            <span className="font-semibold text-[#545454]">{kpis.videos.percent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#FCB713] transition-all duration-300"
              style={{ width: `${kpis.videos.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Graphics Quota */}
      <div
        data-testid="smh-kpi-graphics"
        className="bg-white rounded-2xl border border-[#545454]/20 p-4 flex flex-col justify-between gap-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
              Graphics Quota · {monthLabel}
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-xl font-bold text-[#1d1d1f]">{kpis.graphics.remaining}</span>
              <span className="text-xs font-medium text-[#545454]">Left</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-[#545454] flex items-center justify-center shrink-0">
            <ImageIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs text-[#545454] font-mono tabular-nums flex items-center justify-between">
            <span>
              <strong className="text-[#1d1d1f]">{kpis.graphics.total}</strong> Total |{' '}
              <strong className="text-emerald-700">{kpis.graphics.posted}</strong> Posted |{' '}
              <strong className="text-[#1d1d1f]">{kpis.graphics.remaining}</strong> Left
            </span>
            <span className="font-semibold text-[#545454]">{kpis.graphics.percent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#545454] transition-all duration-300"
              style={{ width: `${kpis.graphics.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. In Production Pipeline */}
      <div
        data-testid="smh-kpi-pipeline"
        className="bg-white rounded-2xl border border-[#545454]/20 p-4 flex flex-col justify-between gap-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
              In Production Pipeline
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-xl font-bold text-[#1d1d1f]">{kpis.inProduction}</span>
              <span className="text-xs font-medium text-[#545454]">Active items</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </div>
        </div>

        <div className="text-[11px] text-[#545454] font-mono tabular-nums flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 border-t border-slate-100">
          <span>Pre: {kpis.inProductionBreakdown.preProduction}</span>
          <span className="text-blue-700">Prod: {kpis.inProductionBreakdown.production}</span>
          <span className="text-purple-700">Post: {kpis.inProductionBreakdown.postProduction}</span>
        </div>
      </div>

      {/* 4. Ready to Post (100% Confirmed) */}
      <div
        data-testid="smh-kpi-ready"
        className="bg-white rounded-2xl border-2 border-[#FCB713] p-4 flex flex-col justify-between gap-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
              Ready to Post (100% Confirmed)
            </div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono tabular-nums">
              <span className="text-xl font-bold text-[#1d1d1f]">{kpis.readyToPost}</span>
              <span className="text-xs font-medium text-[#545454]">QC Approved</span>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#FCB713] text-[#1d1d1f] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="text-[11px] text-[#545454] pt-1 border-t border-slate-100">
          Supervisor QC passed · Ready for Social Media Manager publish
        </div>
      </div>
    </div>
  );
};
