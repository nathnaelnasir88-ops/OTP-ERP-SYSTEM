import React, { useState } from 'react';
import {
  Lock,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Play,
  Send,
  RotateCcw,
  ExternalLink,
  FolderOpen,
  UserCheck,
  Calendar,
  EyeOff,
  History,
  ChevronDown,
  ChevronUp,
  Sparkles,
  FileText,
  Globe,
  Share2,
  Link2
} from 'lucide-react';
import { Employee, UserRole, WorkflowStage } from '../../../types';
import {
  canRoleExecuteStage,
  canRoleViewStageDetails,
  isProductionSupervisor,
  isStageLocked,
  OPERATION_ROLE_DIRECTORY,
  SocialPublishPayload
} from '../../../utils/operationsWorkflow';

interface StageCardProps {
  stage: WorkflowStage;
  stageIndex: number;
  allStages: WorkflowStage[];
  activeRole: UserRole;
  activeEmployeeId?: string;
  employees: Employee[];
  onStartStage: (stageId: string) => { ok: boolean; error?: string };
  onConfirmDone: (
    stageId: string,
    completionNote: string,
    externalDriveRef?: string
  ) => { ok: boolean; error?: string };
  onApproveQC: (
    stageId: string,
    qcNote: string,
    options?: { confirm100Percent?: boolean }
  ) => { ok: boolean; error?: string };
  onRequestRevision: (stageId: string, revisionNote: string) => { ok: boolean; error?: string };
  onConfirmPublished: (
    stageId: string,
    payload: SocialPublishPayload
  ) => { ok: boolean; error?: string };
  onUpdateStageMeta: (
    stageId: string,
    updates: { assigneeId?: string; assigneeName?: string; dueDate?: string }
  ) => void;
}

const SOCIAL_PLATFORMS = [
  'Instagram Reels',
  'Instagram Post / Carousel',
  'TikTok',
  'Facebook',
  'YouTube',
  'LinkedIn'
];

const STATUS_BADGE_MAP: Record<
  WorkflowStage['status'],
  { bg: string; text: string; dot: string; label: string }
> = {
  'Not Started': {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    dot: 'bg-slate-400',
    label: 'Not Started'
  },
  'In Progress': {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    dot: 'bg-[#1d7dfa]',
    label: 'In Progress'
  },
  'Confirmed - Pending QC': {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    label: 'Confirmed - Pending QC'
  },
  'Revision Needed': {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
    label: 'Revision Needed'
  },
  Approved: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-[#1ec94c]',
    label: 'Approved'
  },
  'Approved (100% Confirmed)': {
    bg: 'bg-emerald-100',
    text: 'text-emerald-900',
    dot: 'bg-[#1ec94c]',
    label: 'Approved (100% Confirmed)'
  },
  Published: {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    dot: 'bg-rose-600',
    label: 'Published'
  },
  Delivered: {
    bg: 'bg-[#1d1d1f]',
    text: 'text-white',
    dot: 'bg-[#1ec94c]',
    label: 'Delivered'
  }
};

function defaultPublishTimestamp(): string {
  const now = new Date();
  return `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;
}

export const StageCard: React.FC<StageCardProps> = ({
  stage,
  stageIndex,
  allStages,
  activeRole,
  activeEmployeeId,
  employees,
  onStartStage,
  onConfirmDone,
  onApproveQC,
  onRequestRevision,
  onConfirmPublished,
  onUpdateStageMeta
}) => {
  const locked = isStageLocked(allStages, stageIndex);
  const supervisor = isProductionSupervisor(activeRole);
  const canView = canRoleViewStageDetails(activeRole, stage, activeEmployeeId);
  const canExecute = canRoleExecuteStage(activeRole, stage, stageIndex, allStages, activeEmployeeId);
  const roleDef = OPERATION_ROLE_DIRECTORY[stage.roleCode];
  const badge = STATUS_BADGE_MAP[stage.status];
  const isCompletedStatus =
    stage.status === 'Approved' ||
    stage.status === 'Approved (100% Confirmed)' ||
    stage.status === 'Published' ||
    stage.status === 'Delivered';

  const [completionNote, setCompletionNote] = useState(stage.completionNote || '');
  const [driveRef, setDriveRef] = useState(stage.externalDriveRef || '');
  const [qcNote, setQcNote] = useState('');
  const [confirm100Percent, setConfirm100Percent] = useState(true);

  // ROL-16 Social Media Publishing fields (Note & Confirmation Only — No File Uploads)
  const [pubPlatform, setPubPlatform] = useState(stage.publishedPlatform || SOCIAL_PLATFORMS[0]);
  const [pubLiveUrl, setPubLiveUrl] = useState(stage.publishedLiveUrl || '');
  const [pubTime, setPubTime] = useState(stage.publishedTime || defaultPublishTimestamp());
  const [pubExtraNote, setPubExtraNote] = useState('');

  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showAssignEditor, setShowAssignEditor] = useState(false);

  const handleStart = () => {
    setFeedbackError(null);
    const res = onStartStage(stage.id);
    if (!res.ok) {
      setFeedbackError(res.error || 'Unable to start stage.');
    } else {
      setFeedbackSuccess(`Stage ${stage.stageNumber} marked In Progress.`);
      setTimeout(() => setFeedbackSuccess(null), 3000);
    }
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    const res = onConfirmDone(stage.id, completionNote, driveRef);
    if (!res.ok) {
      setFeedbackError(res.error || 'Please enter a valid Completion Note.');
    } else {
      setFeedbackSuccess(
        stage.qcGate
          ? `Confirmed! Emitted ${stage.eventCode} -> Sent to Production Supervisor QC Gate.`
          : `Confirmed! Emitted ${stage.eventCode} -> Stage ${stage.stageNumber + 1} unlocked immediately.`
      );
      setTimeout(() => setFeedbackSuccess(null), 5000);
    }
  };

  const handleConfirmPublishedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    const res = onConfirmPublished(stage.id, {
      platform: pubPlatform,
      livePostUrl: pubLiveUrl,
      publishTime: pubTime,
      extraNote: pubExtraNote
    });
    if (!res.ok) {
      setFeedbackError(res.error || 'Platform, Live Post URL, and Publish Time are required.');
    } else {
      setFeedbackSuccess(
        `Published! Emitted ${stage.eventCode} -> Ready for Final Client Delivery & Archive.`
      );
      setTimeout(() => setFeedbackSuccess(null), 5000);
    }
  };

  const handleApprove = () => {
    setFeedbackError(null);
    const res = onApproveQC(
      stage.id,
      qcNote,
      stage.requires100PercentConfirmationOnQC ? { confirm100Percent } : undefined
    );
    if (!res.ok) {
      setFeedbackError(res.error || 'QC Approval Note is required.');
    } else {
      setQcNote('');
      setFeedbackSuccess(
        stage.requires100PercentConfirmationOnQC && confirm100Percent
          ? 'Approved (100% Confirmed)! Unlocked ROL-16 Social Media Manager publishing queue.'
          : 'QC Gate Approved! Next stage unlocked.'
      );
      setTimeout(() => setFeedbackSuccess(null), 5000);
    }
  };

  const handleRevision = () => {
    setFeedbackError(null);
    const res = onRequestRevision(stage.id, qcNote);
    if (!res.ok) {
      setFeedbackError(res.error || 'Revision Note is required.');
    } else {
      setQcNote('');
      setFeedbackSuccess('Revision requested. Stage looped back to specialist.');
      setTimeout(() => setFeedbackSuccess(null), 4000);
    }
  };

  const isUrl = (val?: string) => Boolean(val && /^https?:\/\//i.test(val.trim()));

  // STRICT RBAC VIEW: Specialist cannot view details or execute other roles' stages
  if (!canView) {
    return (
      <div
        className="rounded-3xl border border-slate-200/80 bg-[#f8f9fb] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 opacity-85"
        aria-label={`Stage ${stage.stageNumber}: ${stage.name} restricted to ${stage.roleTitle}`}
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0 font-bold text-xs">
            {stage.stageNumber}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {stage.workflowCode && (
                <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 text-[10px] font-mono font-bold">
                  {stage.workflowCode}
                </span>
              )}
              <h4 className="text-sm font-bold text-slate-700 truncate">
                Stage {stage.stageNumber}: {stage.name}
              </h4>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-600 text-[10px] font-mono font-semibold">
                <EyeOff className="w-3 h-3" />
                {stage.roleCode} · {stage.roleTitle}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {stage.is_100_percent_confirmed
                ? '100% Confirmed & QC-Approved by Production Supervisor (ROL-01). Cleared for Social Media Publishing.'
                : isCompletedStatus
                ? 'Upstream phase completed & approved. Handoff ready for downstream stages.'
                : locked
                ? `Sequentially locked until Stage ${stage.stageNumber - 1} is approved.`
                : `Strict RBAC Boundary: Owned exclusively by ${stage.roleTitle} (${stage.roleCode}).`}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0 self-start sm:self-center ${badge.bg} ${badge.text}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
          {badge.label}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl border transition-all p-4 sm:p-6 ${
        locked
          ? 'bg-slate-50/90 border-slate-200/80'
          : stage.status === 'Confirmed - Pending QC'
          ? 'bg-white border-amber-300 shadow-sm ring-1 ring-amber-200/60'
          : stage.status === 'Revision Needed'
          ? 'bg-white border-rose-300 shadow-sm ring-1 ring-rose-200/60'
          : stage.status === 'Published'
          ? 'bg-white border-rose-200 shadow-xs'
          : isCompletedStatus
          ? 'bg-white border-emerald-200/90 shadow-xs'
          : 'bg-white border-slate-200 shadow-xs'
      }`}
    >
      {/* Top Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 font-bold text-sm shadow-xs ${
              locked
                ? 'bg-slate-200 text-slate-500'
                : stage.status === 'Published'
                ? 'bg-rose-600 text-white'
                : isCompletedStatus
                ? 'bg-[#1ec94c] text-white'
                : stage.status === 'Confirmed - Pending QC'
                ? 'bg-amber-500 text-white'
                : stage.status === 'Revision Needed'
                ? 'bg-rose-500 text-white'
                : stage.isSocialPublishingStage
                ? 'bg-rose-600 text-white'
                : 'bg-[#1d1d1f] text-white'
            }`}
          >
            {locked ? (
              <Lock className="w-4 h-4" />
            ) : stage.status === 'Published' ? (
              <Globe className="w-5 h-5" />
            ) : isCompletedStatus ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : stage.isSocialPublishingStage ? (
              <Share2 className="w-4 h-4" />
            ) : (
              stage.stageNumber
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Stage {stage.stageNumber}
              </span>
              {stage.workflowCode && (
                <span className="px-2 py-0.5 rounded-md bg-[#f5f6f8] border border-slate-200 text-[10px] font-mono font-bold text-slate-700">
                  {stage.workflowCode}
                </span>
              )}
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold text-white"
                style={{ backgroundColor: roleDef?.badgeColor || '#1d1d1f' }}
              >
                {stage.roleCode}
              </span>
              <span className="text-xs font-semibold text-slate-700 truncate">
                {stage.roleTitle}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  stage.qcGate
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/70'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                }`}
              >
                <ShieldCheck className="w-3 h-3" />
                {stage.qcGate
                  ? stage.requires100PercentConfirmationOnQC
                    ? 'Supervisor QC Gate: 100% Confirm'
                    : 'Supervisor QC Gate: YES'
                  : stage.isSocialPublishingStage
                  ? 'QC Gate: NO (Direct to Delivery)'
                  : 'QC Gate: NO (Auto-Unlock)'}
              </span>
              {stage.is_100_percent_confirmed && stage.requires100PercentConfirmationOnQC && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3 text-[#1ec94c]" />
                  <span>100% Confirmed Gate Passed</span>
                </span>
              )}
            </div>

            <h4 className="text-base sm:text-lg font-bold text-[#1d1d1f] mt-1 leading-snug">
              {stage.name}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              {stage.routineSummary}
            </p>
          </div>
        </div>

        {/* Status & Meta Right Stack */}
        <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
              locked ? 'bg-slate-200 text-slate-600' : `${badge.bg} ${badge.text}`
            }`}
          >
            {locked ? (
              <>
                <Lock className="w-3 h-3" />
                <span>Locked</span>
              </>
            ) : (
              <>
                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                <span>{badge.label}</span>
              </>
            )}
          </span>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
            <span className="px-2 py-0.5 rounded-lg bg-[#f5f6f8] border border-slate-200/70">
              {stage.eventCode}
            </span>
          </div>
        </div>
      </div>

      {/* Stage Metadata Row: Assignee, Deadline, Supervisor quick edit */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
            <strong className="text-[#1d1d1f]">{stage.assigneeName || stage.roleTitle}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Due {stage.dueDate}</span>
          </span>
          {stage.qc_status && stage.qcGate && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f5f6f8] text-slate-700 text-[10px] font-mono font-semibold">
              qc_status: {stage.qc_status}
            </span>
          )}
          {stage.revisionCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-semibold">
              <RotateCcw className="w-3 h-3" />
              {stage.revisionCount} revision{stage.revisionCount > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {supervisor && stage.status !== 'Delivered' && (
            <button
              type="button"
              onClick={() => setShowAssignEditor(!showAssignEditor)}
              className="px-3 py-1.5 rounded-full bg-[#f5f6f8] hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer"
            >
              {showAssignEditor ? 'Close Schedule Edit' : 'Assign / Deadline'}
            </button>
          )}
          {stage.history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHistory(!showHistory)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#f5f6f8] hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer"
            >
              <History className="w-3 h-3" />
              <span>Log ({stage.history.length})</span>
              {showHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
      </div>

      {/* Supervisor Inline Assignment & Deadline Controls */}
      {supervisor && showAssignEditor && (
        <div className="mt-3 p-3.5 rounded-2xl bg-[#f5f6f8] border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Assigned Specialist ({stage.roleCode})
            </label>
            <select
              value={stage.assigneeName || ''}
              onChange={(e) => {
                const emp = employees.find((item) => item.fullName === e.target.value);
                onUpdateStageMeta(stage.id, {
                  assigneeId: emp?.id,
                  assigneeName: e.target.value
                });
              }}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#1d1d1f]"
            >
              <option value={stage.assigneeName || ''}>{stage.assigneeName || stage.roleTitle}</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.fullName}>
                  {emp.fullName} — {emp.department}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Milestone Deadline
            </label>
            <input
              type="date"
              value={stage.dueDate}
              onChange={(e) => onUpdateStageMeta(stage.id, { dueDate: e.target.value })}
              className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#1d1d1f]"
            />
          </div>
        </div>
      )}

      {/* Sequential Lock Notice */}
      {locked && (
        <div className="mt-4 p-3.5 rounded-2xl bg-slate-100/90 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-800">
              {stage.isSocialPublishingStage
                ? 'Strict 100% Confirmation Gate Locked:'
                : 'Sequential Stage Lock Active:'}
            </span>{' '}
            {stage.isSocialPublishingStage
              ? `${stage.workflowCode || `Stage ${stage.stageNumber}`} (${stage.name}) stays strictly hidden from ROL-16 until ${
                  allStages[stageIndex - 1]?.workflowCode || `Stage ${stage.stageNumber - 1}`
                } has status = "Approved (100% Confirmed)", qc_status = "Approved", and is_100_percent_confirmed = true.`
              : `Stage ${stage.stageNumber} (${stage.name}) stays locked until Stage ${stage.stageNumber - 1} is confirmed${
                  allStages[stageIndex - 1]?.qcGate ? ' and approved by the Production Supervisor (ROL-01).' : '.'
                }`}
          </div>
        </div>
      )}

      {/* Revision Needed Banner */}
      {stage.status === 'Revision Needed' && stage.revisionNote && (
        <div className="mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs">
          <div className="flex items-center gap-2 font-bold text-rose-800 mb-1">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Revision Requested by Production Supervisor (ROL-01)</span>
          </div>
          <p className="text-rose-700 leading-relaxed">{stage.revisionNote}</p>
        </div>
      )}

      {/* Published Live Verification Note (ROL-16 WF-VID-04 / WF-GRX-03) */}
      {stage.isSocialPublishingStage &&
        stage.published_url_note &&
        (stage.status === 'Published' || stage.status === 'Delivered') && (
          <div className="mt-4 p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-rose-950 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-rose-600" />
                <span>Live Published Verification (published_url_note)</span>
              </span>
              {stage.confirmedBy && (
                <span className="text-[11px] text-rose-800">
                  Published by <strong>{stage.confirmedBy}</strong> (ROL-16) · {stage.confirmedAt}
                </span>
              )}
            </div>
            <p className="text-rose-950 font-mono text-[11px] bg-white/80 p-2.5 rounded-xl border border-rose-200/70 break-all">
              {stage.published_url_note}
            </p>
            {stage.publishedLiveUrl && isUrl(stage.publishedLiveUrl) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link2 className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <a
                  href={stage.publishedLiveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-rose-700 hover:underline font-semibold break-all"
                >
                  <span>Verify Live Post on {stage.publishedPlatform || 'Social Platform'}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}
          </div>
        )}

      {/* Submitted Completion Note & External Reference Summary (non-social stages) */}
      {!stage.isSocialPublishingStage &&
        stage.completionNote &&
        (stage.status === 'Confirmed - Pending QC' || isCompletedStatus) && (
          <div className="mt-4 p-4 rounded-2xl bg-[#f5f6f8] border border-slate-200/80 text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#1d1d1f] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#1d7dfa]" />
                {stage.notePromptLabel}
              </span>
              {stage.confirmedBy && (
                <span className="text-[11px] text-slate-500">
                  Confirmed by <strong className="text-slate-700">{stage.confirmedBy}</strong> · {stage.confirmedAt}
                </span>
              )}
            </div>
            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{stage.completionNote}</p>

            {stage.externalDriveRef && (
              <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-2">
                <FolderOpen className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="text-[11px] font-semibold text-slate-600">External Reference:</span>
                {isUrl(stage.externalDriveRef) ? (
                  <a
                    href={stage.externalDriveRef}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#1d7dfa] hover:underline font-medium break-all"
                  >
                    <span>{stage.externalDriveRef}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <code className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono text-slate-800 break-all">
                    {stage.externalDriveRef}
                  </code>
                )}
              </div>
            )}

            {stage.qcNote && isCompletedStatus && (
              <div className="pt-2 border-t border-slate-200/70 flex items-start gap-2 text-emerald-800 bg-emerald-50/70 p-2.5 rounded-xl">
                <ShieldCheck className="w-4 h-4 text-[#1ec94c] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">
                    Supervisor QC Note ({stage.approvedBy})
                    {stage.is_100_percent_confirmed ? ' · 100% Confirmed' : ''}:{' '}
                  </span>
                  <span>{stage.qcNote}</span>
                </div>
              </div>
            )}
          </div>
        )}

      {/* Feedback Banner */}
      {feedbackError && (
        <div
          role="alert"
          className="mt-3 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{feedbackError}</span>
        </div>
      )}
      {feedbackSuccess && (
        <div
          role="status"
          className="mt-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 shrink-0 text-[#1ec94c]" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {/* SPECIALIST EXECUTION AREA (Strict RBAC: Only the stage's assigned specialist when unlocked) */}
      {canExecute && (
        <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
          {/* Interactive Routine Checklist */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              {stage.roleTitle} Work Routine Checklist
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {stage.routineChecklist.map((item, i) => (
                <label
                  key={i}
                  className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-[#f8f9fb] hover:bg-[#eff2f6] border border-slate-200/60 cursor-pointer text-xs text-slate-700 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedItems[i])}
                    onChange={(e) =>
                      setCheckedItems((prev) => ({ ...prev, [i]: e.target.checked }))
                    }
                    className="mt-0.5 w-4 h-4 rounded accent-[#1d1d1f] shrink-0"
                  />
                  <span className={checkedItems[i] ? 'line-through text-slate-400' : ''}>{item}</span>
                </label>
              ))}
            </div>
          </div>

          {/* ROL-16 SOCIAL MEDIA PUBLISHING FORM (WF-VID-04 / WF-GRX-03 — Note & Confirmation Only) */}
          {stage.isSocialPublishingStage ? (
            <form
              onSubmit={handleConfirmPublishedSubmit}
              className="p-4 sm:p-5 rounded-2xl bg-rose-50/50 border border-rose-200 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-rose-600" />
                  <span>Social Media Publishing Confirmation ({stage.workflowCode})</span>
                </div>
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-rose-200 text-rose-700">
                  Note &amp; Confirmation Only · No File Uploads
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`pub-platform-${stage.id}`}
                    className="block text-[11px] font-semibold text-slate-700 mb-1"
                  >
                    Target Platform *
                  </label>
                  <select
                    id={`pub-platform-${stage.id}`}
                    value={pubPlatform}
                    onChange={(e) => setPubPlatform(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  >
                    {SOCIAL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`pub-time-${stage.id}`}
                    className="block text-[11px] font-semibold text-slate-700 mb-1"
                  >
                    Publish Time *
                  </label>
                  <input
                    id={`pub-time-${stage.id}`}
                    type="text"
                    value={pubTime}
                    onChange={(e) => setPubTime(e.target.value)}
                    placeholder="e.g. 2025-02-10 18:00"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={`pub-url-${stage.id}`}
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Live Post URL *
                </label>
                <input
                  id={`pub-url-${stage.id}`}
                  type="text"
                  value={pubLiveUrl}
                  onChange={(e) => setPubLiveUrl(e.target.value)}
                  placeholder="https://instagram.com/reel/... or https://tiktok.com/@brand/video/..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label
                  htmlFor={`pub-extra-${stage.id}`}
                  className="block text-[11px] font-semibold text-slate-700 mb-1"
                >
                  Final Captions / Hashtags Verification Note (Optional)
                </label>
                <input
                  id={`pub-extra-${stage.id}`}
                  type="text"
                  value={pubExtraNote}
                  onChange={(e) => setPubExtraNote(e.target.value)}
                  placeholder="e.g. Amharic + English caption live, #BrandCampaign hashtags verified"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                />
              </div>

              {/* Live preview of stored published_url_note */}
              <div className="p-2.5 rounded-xl bg-white/90 border border-rose-200/70 text-[11px] text-slate-600 font-mono break-all">
                <span className="font-bold text-rose-700">published_url_note: </span>
                Platform: {pubPlatform} | Live Post URL: {pubLiveUrl || '(required)'} | Publish Time:{' '}
                {pubTime || '(required)'}
                {pubExtraNote.trim() ? ` | Notes: ${pubExtraNote.trim()}` : ''}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="text-[11px] text-slate-600">
                  Emits <strong className="font-mono text-rose-700">{stage.eventCode}</strong> · Marks
                  content <strong className="text-[#1d1d1f]">Published</strong> → Unlocks Client Delivery
                </div>
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <Globe className="w-4 h-4" />
                  <span>Confirm Published</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Start Stage CTA if Not Started */}
              {(stage.status === 'Not Started' || stage.status === 'Revision Needed') && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleStart}
                    className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#ebedf0] hover:bg-[#dfe2e7] text-[#1d1d1f] font-semibold text-xs inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {stage.status === 'Revision Needed'
                        ? `Resume Stage ${stage.stageNumber} Revision`
                        : `Start Stage ${stage.stageNumber}: ${stage.name}`}
                    </span>
                  </button>
                  <span className="text-[11px] text-slate-500">
                    Or enter your completion note below to hand off directly.
                  </span>
                </div>
              )}

              {/* Standard Note-Only Handoff Form (NO FILE UPLOADS) */}
              <form
                onSubmit={handleConfirm}
                className="p-4 rounded-2xl bg-[#f5f6f8] border border-slate-200/80 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`note-${stage.id}`}
                    className="text-xs font-bold text-[#1d1d1f] flex items-center gap-1.5"
                  >
                    <span>{stage.notePromptLabel} *</span>
                  </label>
                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                    Note &amp; Confirmation Handoff Only · No File Uploads
                  </span>
                </div>

                <textarea
                  id={`note-${stage.id}`}
                  rows={3}
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  placeholder={stage.notePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs sm:text-sm text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-[#1d7dfa]"
                />

                <div>
                  <label
                    htmlFor={`drive-${stage.id}`}
                    className="block text-[11px] font-semibold text-slate-600 mb-1"
                  >
                    External Drive / NAS Folder Reference (Optional URL or Path)
                  </label>
                  <input
                    id={`drive-${stage.id}`}
                    type="text"
                    value={driveRef}
                    onChange={(e) => setDriveRef(e.target.value)}
                    placeholder="e.g. https://drive.google.com/drive/folders/... or NAS-02/PRJ-24-01"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-[#1d7dfa]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="text-[11px] text-slate-500">
                    Emits <strong className="font-mono text-slate-700">{stage.eventCode}</strong> ·{' '}
                    {stage.qcGate
                      ? 'Routes to Production Supervisor QC Gate'
                      : `Auto-unlocks Stage ${stage.stageNumber + 1} immediately`}
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-full bg-[#1d1d1f] hover:bg-slate-800 text-white font-semibold text-xs inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Confirm Done — Stage {stage.stageNumber}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}

      {/* PRODUCTION SUPERVISOR (ROL-01) QC GATE REVIEW PANEL */}
      {supervisor && stage.status === 'Confirmed - Pending QC' && (
        <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-300/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
              <span className="text-xs font-bold text-amber-950">
                Production Supervisor QC Gate Review (ROL-01)
                {stage.workflowCode ? ` · ${stage.workflowCode}` : ''}
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-200/80 text-amber-900">
              Awaiting Approval or Revision
            </span>
          </div>

          <div>
            <label
              htmlFor={`qc-${stage.id}`}
              className="block text-[11px] font-semibold text-amber-900 mb-1"
            >
              QC Review Note / Revision Feedback *
            </label>
            <textarea
              id={`qc-${stage.id}`}
              rows={2}
              value={qcNote}
              onChange={(e) => setQcNote(e.target.value)}
              placeholder="Enter QC approval notes (to unlock next stage) OR specific revision notes..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-amber-300 bg-white text-xs sm:text-sm text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* 100% Confirmation Gate Toggle on Video WF-VID-03 & Graphics WF-GRX-02 */}
          {stage.requires100PercentConfirmationOnQC && (
            <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-white/90 border border-emerald-300/80 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={confirm100Percent}
                onChange={(e) => setConfirm100Percent(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-[#1ec94c] shrink-0"
              />
              <div>
                <div className="font-bold text-emerald-950">
                  100% Confirmed Content Gate (`is_100_percent_confirmed = true`)
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Sets status to <strong>Approved (100% Confirmed)</strong> and unlocks{' '}
                  <strong>ROL-16 Social Media Manager</strong> publishing queue. Unchecked items remain
                  strictly hidden from Social Media Manager.
                </p>
              </div>
            </label>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleRevision}
              className="min-h-[44px] px-4 py-2.5 rounded-full bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Request Revision — Stage {stage.stageNumber}</span>
            </button>
            <button
              type="button"
              onClick={handleApprove}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#1ec94c] hover:bg-emerald-600 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {stage.requires100PercentConfirmationOnQC && confirm100Percent
                  ? `Confirm Approval (100% Confirmed) — Stage ${stage.stageNumber}`
                  : `Confirm Approval — Stage ${stage.stageNumber}`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Supervisor Notice when Specialist Stage is In Progress / Not Started */}
      {supervisor && !locked && (stage.status === 'Not Started' || stage.status === 'In Progress') && (
        <div className="mt-3 px-3.5 py-2.5 rounded-2xl bg-[#f8f9fb] border border-slate-200/70 text-[11px] text-slate-600 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>
            Strict RBAC: Waiting on{' '}
            <strong className="text-[#1d1d1f]">
              {stage.roleTitle} ({stage.roleCode})
            </strong>{' '}
            {stage.isSocialPublishingStage
              ? 'to enter Platform, Live Post URL & Publish Time and click Confirm Published.'
              : 'to submit their Completion Note & click Confirm Done.'}
          </span>
        </div>
      )}

      {/* Expandable Stage Handoff Audit Trail */}
      {showHistory && stage.history.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Stage Handoff &amp; QC History
          </div>
          {stage.history.map((h) => (
            <div
              key={h.id}
              className="p-3 rounded-2xl bg-[#f8f9fb] border border-slate-200/60 text-xs flex flex-col gap-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#1d1d1f]">
                  {h.actorName}{' '}
                  <span className="font-mono text-[10px] text-slate-500">({h.actorRoleCode})</span>
                </span>
                <div className="flex items-center gap-2">
                  {h.eventCode && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                      {h.eventCode}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400">{h.timestamp}</span>
                </div>
              </div>
              <p className="text-slate-600 leading-relaxed">{h.note}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
