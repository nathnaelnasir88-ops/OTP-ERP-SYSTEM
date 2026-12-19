import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Scissors,
  Palette,
  Share2,
  ShieldCheck,
  Wallet,
  Megaphone,
  Globe,
  Compass,
  Users,
  CheckSquare,
  FileText
} from 'lucide-react';
import { useERP } from '../../../context/ERPContext';
import { useAuth } from '../../../context/AuthContext';
import { UserRole } from '../../../types';
import {
  buildRoleDashboardData,
  DashboardPersonaId,
  RoleDashboardKPI,
  RoleDashboardRow,
  RoleDashboardSideItem
} from '../../../utils/roleDashboards';
import { MONTH_SHORT_LABELS } from '../../../utils/socialMediaHub';
import {
  calculateUserRewardBreakdown,
  formatMinutesToHoursMins
} from '../../../utils/timeRewards';

interface RoleWorkspaceDashboardProps {
  activeRole: UserRole;
  isSuperAdminPreview?: boolean;
  onChangePreviewRole?: (role: UserRole | null) => void;
  previewRoleOptions?: UserRole[];
}

const PERSONA_ICONS: Record<DashboardPersonaId, React.ComponentType<{ className?: string }>> = {
  executive: ShieldCheck,
  cinematographer: Film,
  'video-editor': Scissors,
  'content-developer': FileText,
  'graphic-designer': Palette,
  'social-media-manager': Share2,
  'production-supervisor': ShieldCheck,
  'finance-manager': Wallet,
  'marketing-ads': Megaphone,
  'web-developer': Globe,
  'brand-strategist': Compass,
  'hr-manager': Users,
  employee: CheckSquare
};

function getRowStatusBadgeClass(tone: RoleDashboardRow['statusTone']): string {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'accent':
      return 'bg-[#FCB713] text-[#1d1d1f] border-[#e09f05] font-semibold';
    case 'blue':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'purple':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'amber':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'rose':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-[#545454] border-slate-200';
  }
}

function getSideBadgeClass(tone?: RoleDashboardSideItem['tone']): string {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-50 text-emerald-700';
    case 'accent':
      return 'bg-[#FCB713]/25 text-[#1d1d1f] font-semibold';
    case 'amber':
      return 'bg-amber-50 text-amber-800';
    case 'rose':
      return 'bg-rose-50 text-rose-700';
    default:
      return 'bg-slate-100 text-[#545454]';
  }
}

function getKpiAccentClass(tone?: RoleDashboardKPI['tone']): string {
  switch (tone) {
    case 'accent':
      return 'border-2 border-[#FCB713]';
    case 'emerald':
      return 'border border-emerald-200';
    case 'rose':
      return 'border border-rose-200';
    case 'amber':
      return 'border border-amber-200';
    default:
      return 'border border-[#545454]/20';
  }
}

export const RoleWorkspaceDashboard: React.FC<RoleWorkspaceDashboardProps> = ({
  activeRole,
  isSuperAdminPreview = false,
  onChangePreviewRole,
  previewRoleOptions = []
}) => {
  const {
    clients,
    projects,
    tasks,
    socialHubItems,
    clientMonthlyQuotas,
    transactions,
    invoices,
    adCampaigns,
    leads,
    employees,
    assets,
    leaveRequests,
    purchaseOrders,
    settings,
    currentUser,
    rewardConfig,
    userTimeRewards,
    setIsTimeRewardsModalOpen,
    navigateTo
  } = useERP();
  const { userProfile } = useAuth();

  const now = new Date();
  const [selectedYear] = useState<number>(now.getFullYear());
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(now.getMonth());

  const dashboardData = useMemo(
    () =>
      buildRoleDashboardData({
        role: activeRole,
        userId: userProfile?.id || currentUser.id,
        userName: userProfile?.fullName || currentUser.fullName,
        year: selectedYear,
        monthIndex: selectedMonthIndex,
        clients,
        projects,
        tasks,
        socialHubItems,
        clientMonthlyQuotas,
        transactions,
        invoices,
        adCampaigns,
        leads,
        employees,
        assets,
        leaveRequests,
        purchaseOrders,
        whiteBankInitialBalance: settings.whiteBankInitialBalance,
        blackCashInitialBalance: settings.blackCashInitialBalance
      }),
    [
      activeRole,
      userProfile?.id,
      userProfile?.fullName,
      currentUser.id,
      currentUser.fullName,
      selectedYear,
      selectedMonthIndex,
      clients,
      projects,
      tasks,
      socialHubItems,
      clientMonthlyQuotas,
      transactions,
      invoices,
      adCampaigns,
      leads,
      employees,
      assets,
      leaveRequests,
      purchaseOrders,
      settings.whiteBankInitialBalance,
      settings.blackCashInitialBalance
    ]
  );

  const activeUserId = userProfile?.id || currentUser.id || 'usr-1';
  const myTimeRecord =
    userTimeRewards.find((r) => r.userId === activeUserId) ||
    userTimeRewards.find(
      (r) =>
        r.fullName.toLowerCase() === (userProfile?.fullName || currentUser.fullName).toLowerCase()
    ) ||
    userTimeRewards[0];
  const myRewardBreakdown = calculateUserRewardBreakdown(myTimeRecord, rewardConfig);

  const PersonaIcon = PERSONA_ICONS[dashboardData.personaId] || ShieldCheck;

  return (
    <div data-testid={`role-dashboard-${dashboardData.personaId}`} className="space-y-5 pb-4">
      {/* TOP HEADER */}
      <div className="bg-white rounded-2xl border border-[#545454]/20 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#FCB713] text-[#1d1d1f] flex items-center justify-center shrink-0">
            <PersonaIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
                {activeRole}
              </span>
              {isSuperAdminPreview && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#545454] text-[10px] font-semibold">
                  Admin Preview Mode
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1d1d1f] tracking-tight mt-0.5">
              {dashboardData.title}
            </h1>
            <p className="text-xs text-[#545454] mt-0.5">{dashboardData.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isSuperAdminPreview && onChangePreviewRole && (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Eye className="w-3.5 h-3.5 text-[#545454] shrink-0" />
              <label htmlFor="dash-role-preview-inner" className="sr-only">
                Preview Role Dashboard
              </label>
              <select
                id="dash-role-preview-inner"
                data-testid="dashboard-role-preview-select"
                value={activeRole}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangePreviewRole(val === '__executive__' ? null : (val as UserRole));
                }}
                className="bg-transparent text-xs font-semibold text-[#1d1d1f] focus:outline-hidden cursor-pointer"
              >
                <option value="__executive__">Executive Overview (All Agency)</option>
                {previewRoleOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          )}

          {dashboardData.secondaryCta && (
            <button
              type="button"
              onClick={() => navigateTo(dashboardData.secondaryCta!.module)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#1d1d1f] cursor-pointer transition-colors"
            >
              {dashboardData.secondaryCta.label}
            </button>
          )}

          <button
            type="button"
            onClick={() => navigateTo(dashboardData.primaryCta.module)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>{dashboardData.primaryCta.label}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* OPTIONAL 12-MONTH BAR FOR PRODUCTION / CREATIVE / SMM ROLES */}
      {dashboardData.supportsMonthFilter && (
        <div
          role="tablist"
          aria-label="Filter role metrics by month"
          className="bg-white rounded-2xl border border-[#545454]/20 p-2 grid grid-cols-6 sm:grid-cols-12 gap-1"
        >
          {MONTH_SHORT_LABELS.map((label, idx) => {
            const isSelected = idx === selectedMonthIndex;
            return (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={isSelected}
                data-testid={`role-dash-month-${label.toLowerCase()}`}
                onClick={() => setSelectedMonthIndex(idx)}
                className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FCB713] text-[#1d1d1f] font-bold'
                    : 'text-[#545454] hover:bg-slate-100 hover:text-[#1d1d1f]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* 4 TAILORED ROLE KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {dashboardData.kpis.map((kpi) => (
          <div
            key={kpi.id}
            data-testid={`role-kpi-${kpi.id}`}
            className={`bg-white rounded-2xl p-4 flex flex-col justify-between gap-2 ${getKpiAccentClass(
              kpi.tone
            )}`}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#545454]">
              {kpi.label}
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#1d1d1f]">
              {kpi.value}
            </div>
            <div className="text-xs text-[#545454]">{kpi.sublabel}</div>
          </div>
        ))}
      </div>

      {/* MAIN TWO-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* PRIMARY WORKLIST TABLE */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#545454]/20 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm sm:text-base font-bold text-[#1d1d1f]">
              {dashboardData.tableTitle}
            </h2>
            <p className="text-xs text-[#545454] mt-0.5">{dashboardData.tableSubtitle}</p>
          </div>

          {dashboardData.rows.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              {dashboardData.emptyTableMessage}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dashboardData.rows.map((row) => (
                <div
                  key={row.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold text-[#1d1d1f] truncate">{row.title}</div>
                    <div className="text-xs text-[#545454] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{row.subtitle}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono tabular-nums text-[11px]">{row.meta}</span>
                    </div>
                    {row.note && (
                      <p className="text-xs text-slate-500 line-clamp-1 pt-0.5">{row.note}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap ${getRowStatusBadgeClass(
                        row.statusTone
                      )}`}
                    >
                      {row.status}
                    </span>

                    {row.linkUrl ? (
                      <a
                        href={row.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>Live</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : row.targetModule ? (
                      <button
                        type="button"
                        onClick={() => navigateTo(row.targetModule!, row.targetSubSection)}
                        className="text-xs font-semibold text-[#545454] hover:text-[#1d1d1f] whitespace-nowrap cursor-pointer"
                      >
                        Open →
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: ROLE-SPECIFIC SIDE PANEL + PERSONAL TIME & REWARDS */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-[#545454]/20 overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-[#1d1d1f]">{dashboardData.sidePanelTitle}</h3>
              <p className="text-[11px] text-[#545454] mt-0.5">{dashboardData.sidePanelSubtitle}</p>
            </div>
            <div className="divide-y divide-slate-100">
              {dashboardData.sideItems.map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1d1d1f] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#545454] truncate mt-0.5">{item.detail}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono tabular-nums whitespace-nowrap shrink-0 ${getSideBadgeClass(
                      item.tone
                    )}`}
                  >
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Personal Work Time & Logical Reward Points */}
          <div className="bg-white rounded-2xl border border-[#545454]/20 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#1d1d1f] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#FCB713]" />
                <span>My Time &amp; Reward Points</span>
              </div>
              <button
                type="button"
                onClick={() => setIsTimeRewardsModalOpen(true)}
                className="text-[11px] font-semibold text-[#545454] hover:text-[#1d1d1f] underline underline-offset-2 cursor-pointer"
              >
                Rewards Store
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[10px] text-[#545454] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Active Time</span>
                </div>
                <div className="text-base font-bold font-mono tabular-nums text-[#1d1d1f] mt-0.5">
                  {formatMinutesToHoursMins(myTimeRecord?.totalActiveMinutes || 0)}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FCB713]/15 border border-[#FCB713]/40">
                <div className="text-[10px] text-[#545454]">Available Points</div>
                <div className="text-base font-bold font-mono tabular-nums text-[#1d1d1f] mt-0.5">
                  {myRewardBreakdown.availablePoints.toLocaleString()} pts
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
