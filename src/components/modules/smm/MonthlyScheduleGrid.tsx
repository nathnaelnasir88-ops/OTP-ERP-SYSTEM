import React from 'react';
import {
  Plus,
  Calendar,
  List,
  Film,
  Image as ImageIcon,
  ExternalLink,
  Clock
} from 'lucide-react';
import { SocialHubItem, SocialHubStageStatus } from '../../../types';
import { buildMonthDays, MONTH_FULL_LABELS } from '../../../utils/socialMediaHub';

export type ScheduleViewMode = 'calendar' | 'list';
export type ScheduleStatusFilter = 'all' | 'pipeline' | 'ready' | 'posted';

interface MonthlyScheduleGridProps {
  year: number;
  monthIndex: number;
  items: SocialHubItem[];
  viewMode: ScheduleViewMode;
  onChangeViewMode: (mode: ScheduleViewMode) => void;
  statusFilter: ScheduleStatusFilter;
  onChangeStatusFilter: (filter: ScheduleStatusFilter) => void;
  onSelectItem: (item: SocialHubItem) => void;
  onOpenScheduleModal: (dateStr: string) => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getStatusBadgeStyle(status: SocialHubStageStatus): {
  classes: string;
  shortLabel: string;
} {
  switch (status) {
    case 'Pre-Production':
      return {
        classes: 'bg-slate-100 text-[#545454] border-slate-200',
        shortLabel: 'Pre-Production'
      };
    case 'Production':
      return {
        classes: 'bg-blue-50 text-blue-700 border-blue-200',
        shortLabel: 'Production'
      };
    case 'Post-Production':
      return {
        classes: 'bg-purple-50 text-purple-700 border-purple-200',
        shortLabel: 'Post-Production'
      };
    case 'Ready to Post (QC Confirmed)':
      return {
        classes: 'bg-[#FCB713] text-[#1d1d1f] border-[#e09f05] font-bold',
        shortLabel: 'Ready to Post'
      };
    case 'Posted Successfully':
      return {
        classes: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold',
        shortLabel: 'Posted'
      };
  }
}

export const MonthlyScheduleGrid: React.FC<MonthlyScheduleGridProps> = ({
  year,
  monthIndex,
  items,
  viewMode,
  onChangeViewMode,
  statusFilter,
  onChangeStatusFilter,
  onSelectItem,
  onOpenScheduleModal
}) => {
  const { leadingEmptyCells, days } = buildMonthDays(year, monthIndex);
  const monthName = MONTH_FULL_LABELS[monthIndex];

  const todayIso = new Date().toISOString().split('T')[0];

  const filteredItems = items.filter((item) => {
    if (statusFilter === 'pipeline') {
      return (
        item.status === 'Pre-Production' ||
        item.status === 'Production' ||
        item.status === 'Post-Production'
      );
    }
    if (statusFilter === 'ready') return item.status === 'Ready to Post (QC Confirmed)';
    if (statusFilter === 'posted') return item.status === 'Posted Successfully';
    return true;
  });

  const itemsByDate = filteredItems.reduce<Record<string, SocialHubItem[]>>((acc, item) => {
    if (!acc[item.scheduledDate]) acc[item.scheduledDate] = [];
    acc[item.scheduledDate].push(item);
    return acc;
  }, {});

  const sortedListItems = [...filteredItems].sort((a, b) =>
    `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(`${b.scheduledDate} ${b.scheduledTime}`)
  );

  return (
    <div className="bg-white rounded-2xl border border-[#545454]/20 overflow-hidden">
      {/* Toolbar: Month Heading + Filter + Calendar/List Toggle */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#1d1d1f]">
            {monthName} {year} Posting Schedule
          </h3>
          <p className="text-[11px] text-[#545454] font-mono tabular-nums">
            {days.length} days · {filteredItems.length} scheduled slot
            {filteredItems.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-[11px] font-semibold">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pipeline', label: 'In Pipeline' },
                { id: 'ready', label: 'Ready' },
                { id: 'posted', label: 'Posted' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeStatusFilter(opt.id)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-white text-[#1d1d1f] shadow-2xs'
                    : 'text-[#545454] hover:text-[#1d1d1f]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Calendar Grid vs List View Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              data-testid="smh-view-calendar"
              onClick={() => onChangeViewMode('calendar')}
              className={`px-3 py-1 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-[#FCB713] text-[#1d1d1f] shadow-2xs'
                  : 'text-[#545454] hover:text-[#1d1d1f]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              data-testid="smh-view-list"
              onClick={() => onChangeViewMode('list')}
              className={`px-3 py-1 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#FCB713] text-[#1d1d1f] shadow-2xs'
                  : 'text-[#545454] hover:text-[#1d1d1f]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: 1-31 CALENDAR GRID */}
      {viewMode === 'calendar' ? (
        <div className="overflow-x-auto">
          <div className="min-w-[820px]">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200/80">
              {WEEKDAY_HEADERS.map((day) => (
                <div
                  key={day}
                  className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#545454] border-r last:border-r-0 border-slate-200/70"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day Cells (Leading blanks + Days 1..28/29/30/31) */}
            <div className="grid grid-cols-7">
              {Array.from({ length: leadingEmptyCells }).map((_, idx) => (
                <div
                  key={`blank-${idx}`}
                  className="min-h-[126px] bg-slate-50/40 border-r border-b border-slate-200/70"
                />
              ))}

              {days.map((dayCell) => {
                const dayItems = itemsByDate[dayCell.dateStr] || [];
                const isToday = dayCell.dateStr === todayIso;

                return (
                  <div
                    key={dayCell.dateStr}
                    data-testid={`smh-day-cell-${dayCell.dayNumber}`}
                    className={`min-h-[126px] p-2 border-r border-b border-slate-200/70 flex flex-col gap-1.5 group transition-colors ${
                      isToday ? 'bg-[#FCB713]/6' : 'bg-white hover:bg-slate-50/40'
                    }`}
                  >
                    {/* Day Number + Quick "+ Schedule Post" */}
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-mono tabular-nums font-bold px-1.5 py-0.5 rounded-md ${
                          isToday
                            ? 'bg-[#FCB713] text-[#1d1d1f]'
                            : 'text-[#545454]'
                        }`}
                      >
                        {dayCell.dayNumber}
                      </span>

                      <button
                        type="button"
                        data-testid={`smh-schedule-day-${dayCell.dayNumber}`}
                        onClick={() => onOpenScheduleModal(dayCell.dateStr)}
                        title={`Schedule post on ${dayCell.dateStr}`}
                        className="opacity-70 group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-[#545454] hover:bg-[#FCB713] hover:text-[#1d1d1f] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span className="hidden xl:inline">Schedule Post</span>
                      </button>
                    </div>

                    {/* Scheduled Content Cards */}
                    <div className="space-y-1.5 flex-1">
                      {dayItems.map((item) => {
                        const badge = getStatusBadgeStyle(item.status);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`smh-post-card-${item.id}`}
                            onClick={() => onSelectItem(item)}
                            className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer hover:shadow-xs ${
                              item.status === 'Ready to Post (QC Confirmed)'
                                ? 'bg-[#FCB713]/12 border-[#FCB713] hover:bg-[#FCB713]/20'
                                : item.status === 'Posted Successfully'
                                ? 'bg-emerald-50/50 border-emerald-200 hover:border-emerald-300'
                                : 'bg-white border-slate-200 hover:border-[#545454]/50'
                            }`}
                          >
                            {/* Top Row: Content Type + Platform */}
                            <div className="flex items-center justify-between gap-1 text-[10px]">
                              <span className="inline-flex items-center gap-1 font-bold text-[#1d1d1f]">
                                {item.contentType === 'Video' ? (
                                  <Film className="w-3 h-3 text-[#545454]" />
                                ) : (
                                  <ImageIcon className="w-3 h-3 text-[#545454]" />
                                )}
                                <span>{item.contentType}</span>
                              </span>
                              <span className="text-[#545454] font-medium truncate">
                                {item.platform}
                              </span>
                            </div>

                            {/* Title */}
                            <div className="text-[11px] font-semibold text-[#1d1d1f] leading-snug line-clamp-2 mt-1">
                              {item.title}
                            </div>

                            {/* Scheduled Time + Status Badge */}
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1">
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-mono tabular-nums text-slate-500">
                                <Clock className="w-2.5 h-2.5" />
                                {item.scheduledTime}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9px] leading-none ${badge.classes}`}
                              >
                                {badge.shortLabel}
                                {item.status === 'Posted Successfully' && item.livePostUrl && (
                                  <ExternalLink className="w-2.5 h-2.5" />
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* VIEW 2: HIGH-DENSITY LIST VIEW */
        <div className="overflow-x-auto">
          {sortedListItems.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-[#545454]">
                No posts scheduled for {monthName} {year} under this filter.
              </p>
              <button
                type="button"
                onClick={() => onOpenScheduleModal(days[0]?.dateStr || todayIso)}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-[#FCB713] hover:bg-[#eab00f] text-[#1d1d1f] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule Post</span>
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-[#545454]">
                  <th className="py-2.5 px-4 font-semibold">Date &amp; Time</th>
                  <th className="py-2.5 px-4 font-semibold">Type</th>
                  <th className="py-2.5 px-4 font-semibold">Content Title</th>
                  <th className="py-2.5 px-4 font-semibold">Platform</th>
                  <th className="py-2.5 px-4 font-semibold">Live Operations Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedListItems.map((item) => {
                  const badge = getStatusBadgeStyle(item.status);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => onSelectItem(item)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-[#545454] whitespace-nowrap">
                        <span className="font-semibold text-[#1d1d1f]">{item.scheduledDate}</span>{' '}
                        <span className="text-slate-400">· {item.scheduledTime}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1d1d1f]">
                          {item.contentType === 'Video' ? (
                            <Film className="w-3.5 h-3.5 text-[#545454]" />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5 text-[#545454]" />
                          )}
                          {item.contentType}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1d1d1f] max-w-[260px] truncate">
                        {item.title}
                      </td>
                      <td className="py-3 px-4 text-[#545454] whitespace-nowrap">
                        {item.platform}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] ${badge.classes}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {item.status === 'Posted Successfully' && item.livePostUrl ? (
                          <a
                            href={item.livePostUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                          >
                            <span>Live Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[#545454] font-semibold hover:text-[#1d1d1f]">
                            Inspect →
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};
