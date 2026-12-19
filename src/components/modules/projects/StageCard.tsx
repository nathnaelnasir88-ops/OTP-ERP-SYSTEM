import React, { useState } from 'react';
import {
  Lock,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RotateCcw
} from 'lucide-react';
import { Employee, UserRole, WorkflowStage } from '../../../types';
import {
  canRoleExecuteStage,
  canRoleViewStageDetails,
  isProductionSupervisor,
  isStageLocked,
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

function defaultPublishTimestamp(): string {
  const now = new Date();
  return `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 5)}`;
}

function getStatusTextClass(status: WorkflowStage['status'], locked: boolean): string {
  if (locked) return 'text-slate-400';
  switch (status) {
    case 'Approved':
    case 'Approved (100% Confirmed)':
    case 'Delivered':
      return 'text-emerald-700';
    case 'Published':
      return 'text-rose-700';
    case 'Confirmed - Pending QC':
      return 'text-amber-700';
    case 'Revision Needed':
      return 'text-rose-600';
    case 'In Progress':
      return 'text-blue-700';
    default:
      return 'text-slate-500';
  }
}

function getStatusLabel(status: WorkflowStage['status'], locked: boolean): string {
  if (locked) return 'Locked';
  if (status === 'Confirmed - Pending QC') return 'Pending Approval';
  return status;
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
  const needsSupervisorQC = supervisor && stage.status === 'Confirmed - Pending QC';

  const isCompletedStatus =
    stage.status === 'Approved' ||
    stage.status === 'Approved (100% Confirmed)' ||
    stage.status === 'Published' ||
    stage.status === 'Delivered';

  const isActionableNow = canExecute || needsSupervisorQC;

  const [completionNote, setCompletionNote] = useState(stage.completionNote || '');
  const [driveRef, setDriveRef] = useState(stage.externalDriveRef || '');
  const [qcNote, setQcNote] = useState('');
  const [confirm100Percent, setConfirm100Percent] = useState(true);

  const [pubPlatform, setPubPlatform] = useState(stage.publishedPlatform || SOCIAL_PLATFORMS[0]);
  const [pubLiveUrl, setPubLiveUrl] = useState(stage.publishedLiveUrl || '');
  const [pubTime, setPubTime] = useState(stage.publishedTime || defaultPublishTimestamp());
  const [pubExtraNote, setPubExtraNote] = useState('');

  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [showAssignEditor, setShowAssignEditor] = useState(false);

  const handleStart = () => {
    setFeedbackError(null);
    const res = onStartStage(stage.id);
    if (!res.ok) {
      setFeedbackError(res.error || 'Unable to start stage.');
    }
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    const res = onConfirmDone(stage.id, completionNote, driveRef);
    if (!res.ok) {
      setFeedbackError(res.error || 'Please enter a completion note.');
    } else {
      setFeedbackSuccess(
        stage.qcGate ? 'Submitted for supervisor approval.' : 'Confirmed. Next stage unlocked.'
      );
      setTimeout(() => setFeedbackSuccess(null), 4000);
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
      setFeedbackError(res.error || 'Platform, live post URL, and publish time are required.');
    } else {
      setFeedbackSuccess('Marked as published. Ready for client delivery.');
      setTimeout(() => setFeedbackSuccess(null), 4000);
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
      setFeedbackError(res.error || 'Please enter an approval note.');
    } else {
      setQcNote('');
      setFeedbackSuccess(
        stage.requires100PercentConfirmationOnQC && confirm100Percent
          ? 'Approved (100% Confirmed). Social Media Manager unlocked.'
          : 'Approved. Next stage unlocked.'
      );
      setTimeout(() => setFeedbackSuccess(null), 4000);
    }
  };

  const handleRevision = () => {
    setFeedbackError(null);
    const res = onRequestRevision(stage.id, qcNote);
    if (!res.ok) {
      setFeedbackError(res.error || 'Please enter a revision note.');
    } else {
      setQcNote('');
      setFeedbackSuccess('Revision requested.');
      setTimeout(() => setFeedbackSuccess(null), 3500);
    }
  };

  const isUrl = (val?: string) => Boolean(val && /^https?:\/\//i.test(val.trim()));
  const statusTextClass = getStatusTextClass(stage.status, locked);
  const statusLabel = getStatusLabel(stage.status, locked);

  // STRICT RBAC: Other specialists only see minimal status row — zero internal notes or actions
  if (!canView) {
    return (
      <div
        className="py-3.5 px-1 flex items-center justify-between gap-3 text-xs text-slate-500"
        aria-label={`Stage ${stage.stageNumber}: ${stage.name} restricted to ${stage.roleTitle}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-6 text-center font-mono text-[11px] text-slate-400 shrink-0">
            {isCompletedStatus ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 inline" />
            ) : locked ? (
              <Lock className="w-3.5 h-3.5 text-slate-300 inline" />
            ) : (
              stage.stageNumber
            )}
          </span>
          <div className="min-w-0">
            <span className="font-medium text-slate-700">{stage.name}</span>
            <span className="text-slate-400"> · {stage.roleTitle}</span>
          </div>
        </div>
        <span className={`font-medium shrink-0 ${statusTextClass}`}>{statusLabel}</span>
      </div>
    );
  }

  const hasSavedNote = Boolean(
    stage.published_url_note || stage.completionNote || stage.qcNote || stage.history.length > 0
  );
  const showDetailsBody = isActionableNow || expanded || stage.status === 'Revision Needed';

  return (
    <div
      data-testid={`stage-row-${stage.workflowCode || stage.stageNumber}`}
      className={`py-4 px-1 transition-colors ${locked ? 'opacity-65' : ''}`}
    >
      {/* Clean Single-Line Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className={`w-6 h-6 mt-0.5 rounded-full flex items-center justify-center text-[11px] font-mono font-semibold shrink-0 ${
              locked
                ? 'bg-slate-100 text-slate-400'
                : isCompletedStatus
                ? 'bg-emerald-50 text-emerald-700'
                : needsSupervisorQC
                ? 'bg-amber-50 text-amber-700'
                : stage.status === 'Revision Needed'
                ? 'bg-rose-50 text-rose-700'
                : 'bg-slate-900 text-white'
            }`}
          >
            {locked ? (
              <Lock className="w-3 h-3" />
            ) : isCompletedStatus ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              stage.stageNumber
            )}
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h4 className="text-sm font-semibold text-slate-900">{stage.name}</h4>
              <span className="text-xs text-slate-500">
                {stage.assigneeName || stage.roleTitle} · {stage.roleTitle}
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                Due {stage.dueDate}
              </span>
            </div>

            {/* Compact 1-line summary when collapsed and already has a note */}
            {!showDetailsBody && (stage.published_url_note || stage.completionNote) && (
              <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                {stage.published_url_note || stage.completionNote}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 pt-0.5">
          <span className={`text-xs font-medium whitespace-nowrap ${statusTextClass}`}>
            {statusLabel}
          </span>

          {supervisor && !locked && stage.status !== 'Delivered' && (
            <button
              type="button"
              onClick={() => {
                setShowAssignEditor(!showAssignEditor);
                if (!expanded && !isActionableNow) setExpanded(true);
              }}
              className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Edit
            </button>
          )}

          {!isActionableNow && !locked && hasSavedNote && (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-0.5 cursor-pointer"
            >
              <span>{expanded ? 'Hide' : 'Details'}</span>
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Inline Body (shown automatically when actionable, or toggled via Details/Edit) */}
      {(showDetailsBody || showAssignEditor) && (
        <div className="pl-9 mt-3 space-y-3 text-xs">
          {/* Supervisor Quick Reassign / Due Date */}
          {supervisor && showAssignEditor && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2 border-y border-slate-100">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Assigned To</label>
                <select
                  value={stage.assigneeName || ''}
                  onChange={(e) => {
                    const emp = employees.find((item) => item.fullName === e.target.value);
                    onUpdateStageMeta(stage.id, {
                      assigneeId: emp?.id,
                      assigneeName: e.target.value
                    });
                  }}
                  className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                >
                  <option value={stage.assigneeName || ''}>
                    {stage.assigneeName || stage.roleTitle}
                  </option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.fullName}>
                      {emp.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Due Date</label>
                <input
                  type="date"
                  value={stage.dueDate}
                  onChange={(e) => onUpdateStageMeta(stage.id, { dueDate: e.target.value })}
                  className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
            </div>
          )}

          {/* Revision Notice */}
          {stage.status === 'Revision Needed' && stage.revisionNote && (
            <div className="border-l-2 border-rose-500 pl-3 py-0.5 text-rose-700">
              <div className="font-semibold">Revision requested</div>
              <p className="text-rose-600 mt-0.5">{stage.revisionNote}</p>
            </div>
          )}

          {/* Saved Published Info (ROL-16) */}
          {stage.isSocialPublishingStage &&
            stage.published_url_note &&
            (stage.status === 'Published' || stage.status === 'Delivered') && (
              <div className="border-l-2 border-rose-500 pl-3 py-0.5 space-y-1">
                <div className="text-slate-800 break-all">{stage.published_url_note}</div>
                {stage.publishedLiveUrl && isUrl(stage.publishedLiveUrl) && (
                  <a
                    href={stage.publishedLiveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-rose-700 hover:underline font-medium"
                  >
                    <span>Open live post</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

          {/* Saved Completion Note & QC Note */}
          {!stage.isSocialPublishingStage &&
            stage.completionNote &&
            (stage.status === 'Confirmed - Pending QC' || isCompletedStatus) && (
              <div className="border-l-2 border-slate-200 pl-3 py-0.5 space-y-1.5">
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {stage.completionNote}
                </p>
                {stage.externalDriveRef && (
                  <div>
                    {isUrl(stage.externalDriveRef) ? (
                      <a
                        href={stage.externalDriveRef}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline break-all"
                      >
                        <span>{stage.externalDriveRef}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="font-mono text-[11px] text-slate-600 break-all">
                        {stage.externalDriveRef}
                      </span>
                    )}
                  </div>
                )}
                {stage.qcNote && isCompletedStatus && (
                  <div className="text-emerald-700 pt-1">
                    <span className="font-medium">
                      Approval note{stage.is_100_percent_confirmed ? ' (100% Confirmed)' : ''}:
                    </span>{' '}
                    {stage.qcNote}
                  </div>
                )}
              </div>
            )}

          {/* Feedback */}
          {feedbackError && (
            <div role="alert" className="text-rose-600 font-medium">
              {feedbackError}
            </div>
          )}
          {feedbackSuccess && (
            <div role="status" className="text-emerald-700 font-medium">
              {feedbackSuccess}
            </div>
          )}

          {/* SPECIALIST ACTION FORM */}
          {canExecute && (
            <>
              {stage.isSocialPublishingStage ? (
                <form onSubmit={handleConfirmPublishedSubmit} className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label
                        htmlFor={`pub-platform-${stage.id}`}
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Platform *
                      </label>
                      <select
                        id={`pub-platform-${stage.id}`}
                        value={pubPlatform}
                        onChange={(e) => setPubPlatform(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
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
                        className="block text-[11px] font-medium text-slate-600 mb-1"
                      >
                        Publish Time *
                      </label>
                      <input
                        id={`pub-time-${stage.id}`}
                        type="text"
                        value={pubTime}
                        onChange={(e) => setPubTime(e.target.value)}
                        placeholder="2025-02-10 18:00"
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`pub-url-${stage.id}`}
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Live Post URL *
                    </label>
                    <input
                      id={`pub-url-${stage.id}`}
                      type="text"
                      value={pubLiveUrl}
                      onChange={(e) => setPubLiveUrl(e.target.value)}
                      placeholder="https://instagram.com/reel/..."
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`pub-extra-${stage.id}`}
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Caption / Hashtag Note (Optional)
                    </label>
                    <input
                      id={`pub-extra-${stage.id}`}
                      type="text"
                      value={pubExtraNote}
                      onChange={(e) => setPubExtraNote(e.target.value)}
                      placeholder="Caption & hashtags verified"
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-400">
                      Link &amp; note only · No file uploads
                    </span>
                    <button
                      type="submit"
                      className="w-full sm:w-auto min-h-[40px] px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs cursor-pointer"
                    >
                      Confirm Published
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleConfirm} className="space-y-2.5 pt-1">
                  <div>
                    <label
                      htmlFor={`note-${stage.id}`}
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      {stage.notePromptLabel} *
                    </label>
                    <textarea
                      id={`note-${stage.id}`}
                      rows={2}
                      value={completionNote}
                      onChange={(e) => setCompletionNote(e.target.value)}
                      placeholder={stage.notePlaceholder}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`drive-${stage.id}`}
                      className="block text-[11px] font-medium text-slate-600 mb-1"
                    >
                      Drive / Folder Link (Optional)
                    </label>
                    <input
                      id={`drive-${stage.id}`}
                      type="text"
                      value={driveRef}
                      onChange={(e) => setDriveRef(e.target.value)}
                      placeholder="https://drive.google.com/drive/folders/..."
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3">
                      {(stage.status === 'Not Started' || stage.status === 'Revision Needed') && (
                        <button
                          type="button"
                          onClick={handleStart}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                        >
                          Mark In Progress
                        </button>
                      )}
                      <span className="text-[11px] text-slate-400">Note only · No uploads</span>
                    </div>
                    <button
                      type="submit"
                      className="w-full sm:w-auto min-h-[40px] px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs cursor-pointer"
                    >
                      Confirm Done
                    </button>
                  </div>
                </form>
              )}
            </>
          )}

          {/* SUPERVISOR QC APPROVAL FORM */}
          {needsSupervisorQC && (
            <div className="pt-2 space-y-2.5 border-t border-slate-100">
              <div>
                <label
                  htmlFor={`qc-${stage.id}`}
                  className="block text-[11px] font-medium text-slate-700 mb-1"
                >
                  Approval or Revision Note *
                </label>
                <textarea
                  id={`qc-${stage.id}`}
                  rows={2}
                  value={qcNote}
                  onChange={(e) => setQcNote(e.target.value)}
                  placeholder="Write your approval note or what needs revision..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                />
              </div>

              {stage.requires100PercentConfirmationOnQC && (
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirm100Percent}
                    onChange={(e) => setConfirm100Percent(e.target.checked)}
                    className="w-4 h-4 rounded accent-emerald-600"
                  />
                  <span>
                    Confirm 100% ready (unlocks Social Media Manager)
                  </span>
                </label>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleRevision}
                  className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Request Revision</span>
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  className="min-h-[40px] px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs cursor-pointer"
                >
                  {stage.requires100PercentConfirmationOnQC && confirm100Percent
                    ? 'Approve (100% Confirmed)'
                    : 'Confirm Approval'}
                </button>
              </div>
            </div>
          )}

          {/* Minimal Waiting Note for Supervisor when specialist is working */}
          {supervisor &&
            !locked &&
            (stage.status === 'Not Started' || stage.status === 'In Progress') && (
              <p className="text-[11px] text-slate-400">
                Waiting for {stage.assigneeName || stage.roleTitle} to{' '}
                {stage.isSocialPublishingStage ? 'confirm published.' : 'confirm done.'}
              </p>
            )}
        </div>
      )}
    </div>
  );
};
