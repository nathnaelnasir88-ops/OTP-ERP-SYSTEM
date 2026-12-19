import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Send, ShieldAlert, MessageSquare } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { scanOperationsBottlenecks } from '../../utils/agencyAutomations';

interface OperationsBottleneckRadarProps {
  compact?: boolean;
}

export const OperationsBottleneckRadar: React.FC<OperationsBottleneckRadarProps> = ({
  compact = false
}) => {
  const { projects, clients, postBottleneckAlertsToChat, navigateTo } = useERP();
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);

  const alerts = useMemo(
    () => scanOperationsBottlenecks({ projects, clients }),
    [projects, clients]
  );

  const qcCount = alerts.filter((a) => a.kind === 'QC_GATE_BOTTLENECK').length;
  const overdueCount = alerts.filter((a) => a.kind === 'OVERDUE_STAGE').length;
  const revisionCount = alerts.filter((a) => a.kind === 'REVISION_LOOP').length;

  const handleSendToChat = () => {
    const res = postBottleneckAlertsToChat('ch-general');
    setAlertFeedback(
      res.postedCount > 0
        ? `Posted ${res.postedCount} alert${res.postedCount === 1 ? '' : 's'} to #general team chat.`
        : 'Posted all-clear status to #general team chat.'
    );
    setTimeout(() => setAlertFeedback(null), 6000);
  };

  return (
    <div
      data-testid="ops-bottleneck-radar"
      className={`bg-white rounded-2xl border border-slate-200 shadow-xs ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              alerts.length > 0
                ? 'bg-amber-100 text-amber-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {alerts.length > 0 ? (
              <ShieldAlert className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#1d1d1f]">
                Operations Bottleneck &amp; QC Radar
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  alerts.length > 0
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {alerts.length} Active Alert{alerts.length === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-[11px] text-[#545454] mt-0.5">
              {qcCount} Pending QC · {overdueCount} Overdue Stage{overdueCount === 1 ? '' : 's'} ·{' '}
              {revisionCount} Revision Loop{revisionCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="post-bottleneck-chat-btn"
            onClick={handleSendToChat}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] text-xs font-bold transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Post Alert to Team Chat</span>
          </button>

          {alertFeedback && (
            <button
              type="button"
              onClick={() => navigateTo('messages')}
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#FCB713]" />
              <span>Open Chat</span>
            </button>
          )}
        </div>
      </div>

      {alertFeedback && (
        <div
          data-testid="bottleneck-chat-feedback"
          className="mt-3 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{alertFeedback}</span>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {alerts.slice(0, compact ? 2 : 4).map((alert) => (
            <button
              key={alert.id}
              type="button"
              onClick={() => navigateTo('projects', alert.clientId)}
              className="text-left p-3 rounded-xl border border-slate-200/90 hover:border-[#FCB713] bg-slate-50/60 hover:bg-amber-50/30 transition-all flex items-start gap-2.5 cursor-pointer"
            >
              <AlertTriangle
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  alert.severity === 'High' ? 'text-rose-600' : 'text-amber-600'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#1d1d1f] truncate">
                    {alert.clientName} · {alert.stageName}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                      alert.kind === 'QC_GATE_BOTTLENECK'
                        ? 'bg-amber-100 text-amber-900'
                        : alert.kind === 'REVISION_LOOP'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    {alert.kind === 'QC_GATE_BOTTLENECK'
                      ? 'QC Gate'
                      : alert.kind === 'REVISION_LOOP'
                      ? 'Revision'
                      : `${alert.daysOverdue}d Late`}
                  </span>
                </div>
                <p className="text-[11px] text-[#545454] truncate mt-0.5">
                  {alert.projectName} · Owner: {alert.assigneeName}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
