import { AppModule, UserTimeRewardRecord } from '../types';

export const DEFAULT_DAILY_GOAL_MINUTES = 480; // 8 hours
export const DEFAULT_IDLE_TIMEOUT_MINUTES = 5;

export const MODULE_DISPLAY_LABELS: Record<AppModule, string> = {
  dashboard: 'Executive Dashboard',
  messages: 'Team Chat',
  crm: 'CRM & Clients',
  projects: 'Projects & Operations',
  smm: 'Social Media Hub',
  advertising: 'Advertising',
  finance: 'Finance & Ledger',
  hr: 'HR & Team',
  procurement: 'Procurement',
  reports: 'Reports & Analytics',
  settings: 'Settings & Admin'
};

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes || 0));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
}

export function calculateFocusRate(activeMinutes: number, pauseMinutes: number): number {
  const active = Math.max(0, activeMinutes || 0);
  const pause = Math.max(0, pauseMinutes || 0);
  const total = active + pause;
  if (total === 0) return 100;
  return Math.round((active / total) * 100);
}

export function calculateDailyGoalProgress(
  todayActiveMinutes: number,
  dailyGoalMinutes: number = DEFAULT_DAILY_GOAL_MINUTES
): {
  percent: number;
  remainingMinutes: number;
  reachedGoal: boolean;
} {
  const goal = Math.max(30, dailyGoalMinutes || DEFAULT_DAILY_GOAL_MINUTES);
  const active = Math.max(0, todayActiveMinutes || 0);
  const percent = Math.min(100, Math.round((active / goal) * 100));
  const remainingMinutes = Math.max(0, goal - active);
  return {
    percent,
    remainingMinutes,
    reachedGoal: active >= goal
  };
}

export interface ModuleTimeBreakdownItem {
  module: AppModule;
  label: string;
  minutes: number;
  percent: number;
}

export function getModuleTimeBreakdown(
  moduleMinutes: Partial<Record<AppModule, number>> | undefined,
  fallbackTotalMinutes: number = 0
): ModuleTimeBreakdownItem[] {
  const entries = Object.entries(moduleMinutes || {}).filter(
    ([, mins]) => typeof mins === 'number' && mins > 0
  ) as Array<[AppModule, number]>;

  if (entries.length === 0 && fallbackTotalMinutes > 0) {
    // Provide clean proportional default breakdown when a legacy session record has no per-module map yet
    const base = Math.max(1, fallbackTotalMinutes);
    const synthetic: Array<[AppModule, number]> = [
      ['projects', Math.round(base * 0.42)],
      ['crm', Math.round(base * 0.25)],
      ['smm', Math.round(base * 0.2)],
      ['messages', Math.max(1, base - Math.round(base * 0.42) - Math.round(base * 0.25) - Math.round(base * 0.2))]
    ];
    return synthetic.map(([mod, mins]) => ({
      module: mod,
      label: MODULE_DISPLAY_LABELS[mod] || mod,
      minutes: mins,
      percent: Math.round((mins / base) * 100)
    }));
  }

  const total = entries.reduce((sum, [, mins]) => sum + mins, 0);
  if (total <= 0) return [];

  return entries
    .sort((a, b) => b[1] - a[1])
    .map(([mod, mins]) => ({
      module: mod,
      label: MODULE_DISPLAY_LABELS[mod] || mod,
      minutes: mins,
      percent: Math.round((mins / total) * 100)
    }));
}

export function recordScreenTimeTick(
  record: UserTimeRewardRecord,
  options: {
    isIdle: boolean;
    activeModule: AppModule;
    minutesDelta?: number;
    timestampISO?: string;
  }
): UserTimeRewardRecord {
  const delta = Math.max(1, Math.round(options.minutesDelta ?? 1));
  if (options.isIdle) {
    return {
      ...record,
      todayPauseMinutes: record.todayPauseMinutes + delta,
      totalPauseMinutes: record.totalPauseMinutes + delta
    };
  }

  const prevModMap = record.moduleMinutes || {};
  const nextModMinutes = (prevModMap[options.activeModule] || 0) + delta;

  return {
    ...record,
    todayActiveMinutes: record.todayActiveMinutes + delta,
    weeklyActiveMinutes: record.weeklyActiveMinutes + delta,
    totalActiveMinutes: record.totalActiveMinutes + delta,
    lastActiveTimestamp: options.timestampISO || new Date().toISOString(),
    moduleMinutes: {
      ...prevModMap,
      [options.activeModule]: nextModMinutes
    }
  };
}

export interface TeamScreenTimeSummary {
  totalActiveTodayMinutes: number;
  totalWeeklyMinutes: number;
  averageFocusRate: number;
  members: Array<{
    userId: string;
    fullName: string;
    role: UserTimeRewardRecord['role'];
    department: UserTimeRewardRecord['department'];
    todayActiveMinutes: number;
    todayPauseMinutes: number;
    weeklyActiveMinutes: number;
    focusRate: number;
    goalPercent: number;
  }>;
}

export function summarizeTeamScreenTime(
  records: UserTimeRewardRecord[],
  dailyGoalMinutes: number = DEFAULT_DAILY_GOAL_MINUTES
): TeamScreenTimeSummary {
  if (records.length === 0) {
    return {
      totalActiveTodayMinutes: 0,
      totalWeeklyMinutes: 0,
      averageFocusRate: 100,
      members: []
    };
  }

  const members = records
    .map((r) => {
      const focusRate = calculateFocusRate(r.todayActiveMinutes, r.todayPauseMinutes);
      const goal = calculateDailyGoalProgress(r.todayActiveMinutes, dailyGoalMinutes);
      return {
        userId: r.userId,
        fullName: r.fullName,
        role: r.role,
        department: r.department,
        todayActiveMinutes: r.todayActiveMinutes,
        todayPauseMinutes: r.todayPauseMinutes,
        weeklyActiveMinutes: r.weeklyActiveMinutes,
        focusRate,
        goalPercent: goal.percent
      };
    })
    .sort((a, b) => b.todayActiveMinutes - a.todayActiveMinutes);

  const totalActiveTodayMinutes = members.reduce((sum, m) => sum + m.todayActiveMinutes, 0);
  const totalWeeklyMinutes = members.reduce((sum, m) => sum + m.weeklyActiveMinutes, 0);
  const averageFocusRate = Math.round(
    members.reduce((sum, m) => sum + m.focusRate, 0) / members.length
  );

  return {
    totalActiveTodayMinutes,
    totalWeeklyMinutes,
    averageFocusRate,
    members
  };
}
