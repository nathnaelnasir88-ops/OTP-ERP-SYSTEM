import React, { useMemo, useState } from 'react';
import {
  Clock,
  Pause,
  Play,
  Plus,
  Users,
  X,
  CheckCircle2,
  Activity
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_DAILY_GOAL_MINUTES,
  calculateDailyGoalProgress,
  calculateFocusRate,
  formatDuration,
  getModuleTimeBreakdown,
  summarizeTeamScreenTime
} from '../../utils/screenTime';

export const ScreenTimeModal: React.FC = () => {
  const {
    currentUser,
    userTimeRewards,
    isTimeRewardsModalOpen,
    setIsTimeRewardsModalOpen,
    isSessionActive,
    toggleSessionPause,
    logWorkSession
  } = useERP();
  const { userProfile } = useAuth();

  const [activeTab, setActiveTab] = useState<'my-time' | 'team'>('my-time');
  const [customMinutes, setCustomMinutes] = useState<string>('30');
  const [sessionNote, setSessionNote] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const activeUserId = userProfile?.id || currentUser.id || 'usr-1';
  const activeRole = userProfile?.role || currentUser.role || 'Super Administrator';
  const canViewTeam =
    activeRole === 'Super Administrator' ||
    activeRole === 'Managing Director' ||
    activeRole === 'HR Manager';

  const myRecord = useMemo(() => {
    return (
      userTimeRewards.find((r) => r.userId === activeUserId) ||
      userTimeRewards.find(
        (r) =>
          r.fullName.toLowerCase() ===
          (userProfile?.fullName || currentUser.fullName).toLowerCase()
      ) ||
      userTimeRewards[0]
    );
  }, [userTimeRewards, activeUserId, userProfile?.fullName, currentUser.fullName]);

  const focusRate = useMemo(
    () =>
      calculateFocusRate(
        myRecord?.todayActiveMinutes || 0,
        myRecord?.todayPauseMinutes || 0
      ),
    [myRecord?.todayActiveMinutes, myRecord?.todayPauseMinutes]
  );

  const dailyGoal = useMemo(
    () =>
      calculateDailyGoalProgress(
        myRecord?.todayActiveMinutes || 0,
        DEFAULT_DAILY_GOAL_MINUTES
      ),
    [myRecord?.todayActiveMinutes]
  );

  const moduleBreakdown = useMemo(
    () =>
      getModuleTimeBreakdown(
        myRecord?.moduleMinutes,
        myRecord?.todayActiveMinutes || 0
      ),
    [myRecord?.moduleMinutes, myRecord?.todayActiveMinutes]
  );

  const teamSummary = useMemo(
    () => summarizeTeamScreenTime(userTimeRewards, DEFAULT_DAILY_GOAL_MINUTES),
    [userTimeRewards]
  );

  if (!isTimeRewardsModalOpen || !myRecord) return null;

  const handleQuickLog = (mins: number, label?: string) => {
    const valid = Math.max(1, Math.min(480, Math.round(mins)));
    if (!Number.isFinite(valid) || valid <= 0) return;
    logWorkSession(myRecord.userId, valid, label || sessionNote.trim() || 'Logged ERP session time');
    setSessionNote('');
    setFeedback(`Added ${formatDuration(valid)} to your ERP screen time.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={() => setIsTimeRewardsModalOpen(false)}
    >
      <div
        data-testid="screen-time-modal"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#fafafa]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FCB713] text-[#1d1d1f] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#1d1d1f] leading-tight">
                ERP Screen Time
              </h2>
              <p className="text-xs text-[#545454] truncate">
                {myRecord.fullName} · {isSessionActive ? 'Tracking active' : 'Tracking paused'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="screen-time-pause-btn"
              onClick={toggleSessionPause}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isSessionActive
                  ? 'bg-slate-100 hover:bg-slate-200 text-[#1d1d1f] border border-slate-200'
                  : 'bg-[#FCB713] hover:bg-[#e5a510] text-[#1d1d1f]'
              }`}
            >
              {isSessionActive ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsTimeRewardsModalOpen(false)}
              className="p-1.5 rounded-lg text-[#545454] hover:text-[#1d1d1f] hover:bg-slate-200/70 transition-colors cursor-pointer"
              aria-label="Close ERP Screen Time"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Simple Tab Bar (only shown if user can view team screen time) */}
        {canViewTeam && (
          <div className="px-6 pt-3 pb-0 border-b border-slate-200 flex items-center gap-4 bg-white">
            <button
              type="button"
              onClick={() => setActiveTab('my-time')}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'my-time'
                  ? 'border-[#FCB713] text-[#1d1d1f]'
                  : 'border-transparent text-[#545454] hover:text-[#1d1d1f]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>My Screen Time</span>
            </button>
            <button
              type="button"
              data-testid="screen-time-team-tab"
              onClick={() => setActiveTab('team')}
              className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'team'
                  ? 'border-[#FCB713] text-[#1d1d1f]'
                  : 'border-transparent text-[#545454] hover:text-[#1d1d1f]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Team Screen Time ({teamSummary.members.length})</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {feedback && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {activeTab === 'my-time' || !canViewTeam ? (
            <>
              {/* 4 Clean KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-medium text-[#545454]">Active Today</div>
                  <div
                    data-testid="screen-time-active-today"
                    className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1"
                  >
                    {formatDuration(myRecord.todayActiveMinutes)}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-medium text-[#545454]">Idle / Paused</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                    {formatDuration(myRecord.todayPauseMinutes)}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-medium text-[#545454]">Focus Rate</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                    {focusRate}%
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] font-medium text-[#545454]">This Week</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
                    {formatDuration(myRecord.weeklyActiveMinutes)}
                  </div>
                </div>
              </div>

              {/* Daily 8h Goal Bar */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1d1d1f]">
                    Daily Target ({formatDuration(DEFAULT_DAILY_GOAL_MINUTES)})
                  </span>
                  <span className="font-mono tabular-nums text-[#545454]">
                    {dailyGoal.reachedGoal
                      ? '100% · Target reached'
                      : `${dailyGoal.percent}% · ${formatDuration(dailyGoal.remainingMinutes)} left`}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FCB713] transition-all duration-300"
                    style={{ width: `${Math.max(4, dailyGoal.percent)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#545454]">
                  Automatically tracks active time while you work in the ERP and pauses when idle or away from the tab.
                </p>
              </div>

              {/* Time Spent by ERP Module */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#545454]">
                    Time by ERP Module
                  </h3>
                  <span className="text-[11px] text-[#545454] font-mono tabular-nums">
                    Total All-Time: {formatDuration(myRecord.totalActiveMinutes)}
                  </span>
                </div>

                {moduleBreakdown.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#545454] text-center">
                    Start working in any ERP module to see your time breakdown.
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                    {moduleBreakdown.slice(0, 6).map((item) => (
                      <div key={item.module} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#1d1d1f]">{item.label}</span>
                          <span className="font-mono tabular-nums text-[#545454]">
                            {formatDuration(item.minutes)} ({item.percent}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#545454]"
                            style={{ width: `${Math.max(5, item.percent)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Simple Manual Session Time Log */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-[#1d1d1f]">
                      Log Offline / Shoot Time
                    </h3>
                    <p className="text-[11px] text-[#545454]">
                      Add time spent on client shoots, meetings, or offline edits.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[15, 30, 60].map((m) => (
                      <button
                        key={m}
                        type="button"
                        data-testid={`quick-log-${m}m`}
                        onClick={() => handleQuickLog(m, `Quick log +${m}m`)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#FCB713] text-[#1d1d1f] text-xs font-semibold font-mono transition-colors cursor-pointer"
                      >
                        +{m}m
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleQuickLog(Number(customMinutes));
                  }}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                >
                  <input
                    type="number"
                    min={1}
                    max={480}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    placeholder="Minutes"
                    className="w-full sm:w-24 px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FCB713]"
                  />
                  <input
                    type="text"
                    value={sessionNote}
                    onChange={(e) => setSessionNote(e.target.value)}
                    placeholder="Optional note (e.g. On-site client video shoot)"
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FCB713]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#FCB713] hover:bg-[#e5a510] text-[#1d1d1f] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Time</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            /* Team Screen Time Overview (Admin / MD / HR only) */
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-[#545454]">Team Active Today</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#1d1d1f] mt-0.5">
                    {formatDuration(teamSummary.totalActiveTodayMinutes)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-[#545454]">Team Weekly Total</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#1d1d1f] mt-0.5">
                    {formatDuration(teamSummary.totalWeeklyMinutes)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[11px] text-[#545454]">Avg Focus Rate</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#1d1d1f] mt-0.5">
                    {teamSummary.averageFocusRate}%
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[#545454]">
                      <th className="py-2.5 px-3 font-semibold">Team Member</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Today</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Idle</th>
                      <th className="py-2.5 px-3 font-semibold text-right">This Week</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Focus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teamSummary.members.map((m) => (
                      <tr key={m.userId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-[#1d1d1f]">{m.fullName}</div>
                          <div className="text-[11px] text-[#545454]">{m.role}</div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#1d1d1f]">
                          {formatDuration(m.todayActiveMinutes)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#545454]">
                          {formatDuration(m.todayPauseMinutes)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1d1d1f]">
                          {formatDuration(m.weeklyActiveMinutes)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {m.focusRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
