import React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Client } from '../../../types';
import { MonthSummaryMetric } from '../../../utils/socialMediaHub';
import { ClientLogoBadge } from '../../common/ClientLogoBadge';

interface TwelveMonthBarProps {
  clients: Client[];
  selectedClientId: string;
  onSelectClient: (clientId: string) => void;
  selectedYear: number;
  onSelectYear: (year: number) => void;
  selectedMonthIndex: number; // 0..11
  onSelectMonth: (monthIndex: number) => void;
  monthSummaries: MonthSummaryMetric[];
}

export const TwelveMonthBar: React.FC<TwelveMonthBarProps> = ({
  clients,
  selectedClientId,
  onSelectClient,
  selectedYear,
  onSelectYear,
  selectedMonthIndex,
  onSelectMonth,
  monthSummaries
}) => {
  const activeClient = clients.find((c) => c.id === selectedClientId);
  const currentMonthNow = new Date().getMonth();
  const currentYearNow = new Date().getFullYear();

  return (
    <div className="bg-white rounded-2xl border border-[#545454]/20 shadow-xs overflow-hidden">
      {/* Top Bar: Client Switcher + Year Selector */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#FCB713] text-[#1d1d1f] flex items-center justify-center shadow-xs">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#1d1d1f] leading-tight tracking-tight">
                Social Media Hub
              </h2>
              <p className="text-[11px] text-[#545454]">
                Client publishing schedule synced live with Project &amp; Operations
              </p>
            </div>
          </div>

          <div className="hidden sm:block h-8 w-px bg-slate-200 mx-1" />

          {/* Client Switcher */}
          <div className="flex items-center gap-2.5 min-w-0">
            <ClientLogoBadge
              name={activeClient?.companyName || 'Client'}
              logoUrl={activeClient?.logoUrl}
              size="sm"
            />
            <label htmlFor="smh-client-switcher" className="sr-only">
              Select Client
            </label>
            <select
              id="smh-client-switcher"
              data-testid="smh-client-switcher"
              value={selectedClientId}
              onChange={(e) => onSelectClient(e.target.value)}
              className="min-h-[40px] w-full sm:w-64 px-3 py-1.5 rounded-xl border border-[#545454]/30 bg-slate-50/70 hover:bg-white text-xs sm:text-sm font-semibold text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-[#FCB713] focus:border-[#FCB713] cursor-pointer"
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.companyName}
                </option>
              ))}
            </select>
            {activeClient && (
              <span className="hidden xl:inline-block text-xs text-[#545454] truncate max-w-[200px]">
                {activeClient.contactPerson}
              </span>
            )}
          </div>
        </div>

        {/* Year Navigation */}
        <div className="flex items-center gap-1.5 self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => onSelectYear(selectedYear - 1)}
            aria-label="Previous year"
            className="w-9 h-9 rounded-xl border border-slate-200 hover:border-[#545454]/40 hover:bg-slate-50 flex items-center justify-center text-[#545454] cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span
            data-testid="smh-selected-year"
            className="px-3.5 py-2 rounded-xl bg-[#545454] text-white text-xs font-mono font-bold tabular-nums"
          >
            {selectedYear}
          </span>
          <button
            type="button"
            onClick={() => onSelectYear(selectedYear + 1)}
            aria-label="Next year"
            className="w-9 h-9 rounded-xl border border-slate-200 hover:border-[#545454]/40 hover:bg-slate-50 flex items-center justify-center text-[#545454] cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal 12-Month Navigation Strip (Jan -> Dec) */}
      <div
        role="tablist"
        aria-label="12-month schedule navigation"
        className="px-3 sm:px-4 py-2.5 bg-slate-50/70 grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5"
      >
        {monthSummaries.map((m) => {
          const isActive = m.monthIndex === selectedMonthIndex;
          const isCurrentCalendarMonth =
            m.monthIndex === currentMonthNow && selectedYear === currentYearNow;
          const pct =
            m.totalTarget > 0 ? Math.min(100, Math.round((m.completedCount / m.totalTarget) * 100)) : 0;

          return (
            <button
              key={m.shortLabel}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`smh-month-${m.shortLabel.toLowerCase()}`}
              onClick={() => onSelectMonth(m.monthIndex)}
              className={`relative px-2 py-2 rounded-xl text-left transition-all cursor-pointer border ${
                isActive
                  ? 'bg-[#FCB713] border-[#e09f05] text-[#1d1d1f] shadow-xs'
                  : 'bg-white border-slate-200/80 text-[#545454] hover:border-[#545454]/40 hover:text-[#1d1d1f]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold">{m.shortLabel}</span>
                {isCurrentCalendarMonth && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-[#1d1d1f]' : 'bg-[#FCB713]'
                    }`}
                    title="Current month"
                  />
                )}
              </div>

              <div
                className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                  isActive ? 'text-[#1d1d1f]/85 font-semibold' : 'text-slate-500'
                }`}
              >
                {m.completedCount}/{m.totalTarget}
              </div>

              {/* Subtle bottom completion progress line */}
              <div
                className={`mt-1.5 h-1 w-full rounded-full overflow-hidden ${
                  isActive ? 'bg-[#1d1d1f]/15' : 'bg-slate-100'
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isActive ? 'bg-[#1d1d1f]' : m.completedCount > 0 ? 'bg-emerald-500' : 'bg-transparent'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
