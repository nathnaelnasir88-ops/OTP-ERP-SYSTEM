import React, { useEffect, useState } from 'react';
import {
  X,
  Film,
  Image as ImageIcon,
  Check,
  Lock,
  ExternalLink,
  FastForward,
  Send,
  Calendar,
  Clock,
  Link2
} from 'lucide-react';
import { Project, SocialHubItem } from '../../../types';
import {
  canPublishSocialHubItem,
  getNextPipelineStep,
  getPipelineSteps,
  getStageIndex
} from '../../../utils/socialMediaHub';
import { getStatusBadgeStyle } from './MonthlyScheduleGrid';

interface PostDetailDrawerProps {
  item: SocialHubItem | null;
  clientName: string;
  linkedProject?: Project | null;
  onClose: () => void;
  onSimulateAdvance: (itemId: string) => { ok: boolean; error?: string };
  onMarkPosted: (
    itemId: string,
    payload: { livePostUrl: string; confirmationNote: string }
  ) => { ok: boolean; error?: string };
  onOpenOperationsProject?: (clientId: string) => void;
}

export const PostDetailDrawer: React.FC<PostDetailDrawerProps> = ({
  item,
  clientName,
  linkedProject,
  onClose,
  onSimulateAdvance,
  onMarkPosted,
  onOpenOperationsProject
}) => {
  const [livePostUrl, setLivePostUrl] = useState('');
  const [confirmationNote, setConfirmationNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setLivePostUrl(item.livePostUrl || '');
      setConfirmationNote(item.publishConfirmationNote || '');
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [item?.id, item?.status]);

  if (!item) return null;

  const steps = getPipelineSteps(item.contentType);
  const currentStepIdx = getStageIndex(item.contentType, item.status);
  const nextStep = getNextPipelineStep(item.contentType, item.status);
  const publishUnlocked = canPublishSocialHubItem(item);
  const isPosted = item.status === 'Posted Successfully';
  const badge = getStatusBadgeStyle(item.status);

  const handleSimulate = () => {
    setErrorMsg(null);
    const res = onSimulateAdvance(item.id);
    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to advance stage.');
    } else if (nextStep) {
      setSuccessMsg(`Advanced to ${nextStep.status}`);
      setTimeout(() => setSuccessMsg(null), 3500);
    }
  };

  const handlePublishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = onMarkPosted(item.id, { livePostUrl, confirmationNote });
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not mark item as posted.');
    } else {
      setSuccessMsg('Marked as Posted Successfully! Quotas and dashboard updated.');
      setTimeout(() => setSuccessMsg(null), 4500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Post detail: ${item.title}`}
      onClick={onClose}
    >
      <div
        data-testid="smh-post-drawer"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-[#545454]/20 flex flex-col overflow-hidden"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50/70">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#545454] text-white font-semibold text-[10px]">
                {item.contentType === 'Video' ? (
                  <Film className="w-3 h-3" />
                ) : (
                  <ImageIcon className="w-3 h-3" />
                )}
                {item.contentType}
              </span>
              <span className="text-[11px] font-semibold text-[#545454]">{item.platform}</span>
              <span
                data-testid="smh-drawer-status"
                className={`px-2 py-0.5 rounded-md border text-[10px] ${badge.classes}`}
              >
                {item.status}
              </span>
            </div>

            <h3 className="text-base font-bold text-[#1d1d1f] leading-snug">{item.title}</h3>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#545454] font-mono tabular-nums">
              <span className="font-sans font-medium text-[#1d1d1f]">{clientName}</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {item.scheduledDate}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {item.scheduledTime}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-8 h-8 rounded-lg hover:bg-slate-200/80 flex items-center justify-center text-[#545454] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Linked Project & Operations Reference */}
          {linkedProject && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#545454]">
                  Synced with Project &amp; Operations
                </div>
                <div className="font-semibold text-[#1d1d1f] truncate mt-0.5">
                  {linkedProject.projectId} · {linkedProject.name}
                </div>
              </div>
              {onOpenOperationsProject && (
                <button
                  type="button"
                  onClick={() => onOpenOperationsProject(item.clientId)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-[#1d1d1f] shrink-0 cursor-pointer"
                >
                  Open Ops
                </button>
              )}
            </div>
          )}

          {/* Feedback messages */}
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
            >
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div
              role="status"
              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800"
            >
              {successMsg}
            </div>
          )}

          {/* 1. VISUAL PIPELINE STEPPER + SIMULATE OPERATIONS ADVANCE */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#545454]">
                  Operations Pipeline ({item.contentType})
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Note &amp; confirmation handoffs · No file uploads
                </p>
              </div>

              {nextStep && (
                <button
                  type="button"
                  data-testid="smh-simulate-advance-btn"
                  onClick={handleSimulate}
                  className="px-3 py-1.5 rounded-xl bg-[#545454] hover:bg-[#3d3d3d] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5 text-[#FCB713]" />
                  <span>Simulate Operations Advance</span>
                </button>
              )}
            </div>

            {/* Stepper Progress List */}
            <div className="space-y-2">
              {steps.map((step, idx) => {
                const isDone = idx < currentStepIdx || isPosted;
                const isCurrent = idx === currentStepIdx && !isPosted;
                const stageNotes = item.handoffNotes.filter((n) => n.stage === step.status);

                return (
                  <div
                    key={step.status}
                    className={`p-3 rounded-xl border transition-colors ${
                      isCurrent && step.status === 'Ready to Post (QC Confirmed)'
                        ? 'bg-[#FCB713]/15 border-[#FCB713]'
                        : isCurrent
                        ? 'bg-slate-50 border-[#545454]/40'
                        : isDone
                        ? 'bg-white border-emerald-200/80'
                        : 'bg-slate-50/40 border-slate-200/70 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                            isDone
                              ? 'bg-emerald-600 text-white'
                              : isCurrent && step.status === 'Ready to Post (QC Confirmed)'
                              ? 'bg-[#FCB713] text-[#1d1d1f]'
                              : isCurrent
                              ? 'bg-[#545454] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1d1d1f] truncate">
                            {step.status}
                          </div>
                          <div className="text-[11px] text-[#545454]">{step.roleLabel}</div>
                        </div>
                      </div>

                      <span className="text-[10px] font-semibold shrink-0 text-slate-500">
                        {isDone ? 'Completed' : isCurrent ? 'Current' : 'Locked'}
                      </span>
                    </div>

                    {stageNotes.length > 0 && (
                      <div className="mt-2 pl-8 space-y-1.5">
                        {stageNotes.map((note) => (
                          <div
                            key={note.id}
                            className="text-[11px] text-slate-700 bg-white/90 border border-slate-200/70 rounded-lg px-2.5 py-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mb-0.5">
                              <span className="font-semibold text-[#1d1d1f]">{note.actorName}</span>
                              <span className="font-mono tabular-nums">{note.timestamp}</span>
                            </div>
                            <p className="leading-relaxed break-words">{note.note}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. STRICT PUBLISHING GATE & LIVE SYNC PANEL */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#545454]">
                Social Media Manager Publishing Gate
              </h4>
              {!publishUnlocked && !isPosted && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#545454]">
                  <Lock className="w-3 h-3" />
                  <span>QC Lock Active</span>
                </span>
              )}
            </div>

            {isPosted ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-emerald-800">Posted Successfully</span>
                  {item.postedAt && (
                    <span className="font-mono tabular-nums text-[11px] text-emerald-700">
                      {item.postedAt}
                    </span>
                  )}
                </div>
                {item.publishConfirmationNote && (
                  <p className="text-emerald-900 leading-relaxed">{item.publishConfirmationNote}</p>
                )}
                {item.livePostUrl && (
                  <a
                    href={item.livePostUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold hover:underline break-all pt-1"
                  >
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.livePostUrl}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
              </div>
            ) : (
              <form onSubmit={handlePublishSubmit} className="space-y-3">
                {!publishUnlocked && (
                  <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-[#545454] flex items-start gap-2">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#545454]" />
                    <span>
                      Publishing is strictly locked until Production Supervisor marks this item{' '}
                      <strong className="text-[#1d1d1f]">Ready to Post (QC Confirmed)</strong>. Use{' '}
                      <strong className="text-[#1d1d1f]">Simulate Operations Advance</strong> above
                      to test advancing through the pipeline.
                    </span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="smh-live-url"
                    className="block text-[11px] font-semibold text-[#545454] mb-1"
                  >
                    Live Post URL *
                  </label>
                  <input
                    id="smh-live-url"
                    data-testid="smh-live-url-input"
                    type="text"
                    disabled={!publishUnlocked}
                    value={livePostUrl}
                    onChange={(e) => setLivePostUrl(e.target.value)}
                    placeholder={`https://${item.platform.toLowerCase()}.com/...`}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-xs text-[#1d1d1f] disabled:bg-slate-100 disabled:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#FCB713] focus:border-[#FCB713]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="smh-pub-note"
                    className="block text-[11px] font-semibold text-[#545454] mb-1"
                  >
                    Confirmation Note (Caption / Hashtags / Platform Proof) *
                  </label>
                  <textarea
                    id="smh-pub-note"
                    data-testid="smh-pub-note-input"
                    rows={2}
                    disabled={!publishUnlocked}
                    value={confirmationNote}
                    onChange={(e) => setConfirmationNote(e.target.value)}
                    placeholder="e.g. Published live on schedule with approved bilingual caption and hashtags."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-[#1d1d1f] disabled:bg-slate-100 disabled:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#FCB713] focus:border-[#FCB713]"
                  />
                </div>

                <button
                  type="submit"
                  data-testid="smh-mark-posted-btn"
                  disabled={!publishUnlocked}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all ${
                    publishUnlocked
                      ? 'bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] shadow-xs cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {publishUnlocked ? (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Mark as Posted Successfully</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Mark as Posted Successfully (Locked until QC Confirmed)</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
