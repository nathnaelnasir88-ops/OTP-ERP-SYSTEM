import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ExternalLink,
  X,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  FileText
} from 'lucide-react';
import { useERP } from '../../../context/ERPContext';
import { useAuth } from '../../../context/AuthContext';
import {
  SMMPlatform,
  SocialHubContentType,
  SocialHubItem,
  SocialHubStageStatus
} from '../../../types';
import {
  calculateClientMonthKPIs,
  calculateTwelveMonthSummaries,
  matchesYearMonth,
  MONTH_SHORT_LABELS,
  SOCIAL_HUB_PLATFORMS
} from '../../../utils/socialMediaHub';
import { TwelveMonthBar } from './TwelveMonthBar';
import { ClientQuotaHeader } from './ClientQuotaHeader';
import {
  MonthlyScheduleGrid,
  ScheduleStatusFilter,
  ScheduleViewMode
} from './MonthlyScheduleGrid';
import { PostDetailDrawer } from './PostDetailDrawer';
import { ClientDeliverableReportModal } from '../crm/ClientDeliverableReportModal';

export const SocialMediaHub: React.FC = () => {
  const {
    clients,
    projects,
    adCampaigns,
    invoices,
    transactions,
    currentUser,
    activeSubSection,
    socialHubItems,
    clientMonthlyQuotas,
    socialOperationsFeed,
    scheduleSocialHubItem,
    advanceSocialHubItemStage,
    publishSocialHubItem,
    navigateTo
  } = useERP();
  const { userProfile } = useAuth();

  const now = new Date();
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || 'cli-1');

  useEffect(() => {
    if (activeSubSection && clients.some((c) => c.id === activeSubSection)) {
      setSelectedClientId(activeSubSection);
    }
  }, [activeSubSection, clients]);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(now.getMonth());
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('calendar');
  const [statusFilter, setStatusFilter] = useState<ScheduleStatusFilter>('all');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [showOpsFeed, setShowOpsFeed] = useState<boolean>(true);
  const [showMonthlyReport, setShowMonthlyReport] = useState<boolean>(false);

  // Quick "+ Schedule Post" Modal State
  const [scheduleModalDate, setScheduleModalDate] = useState<string | null>(null);
  const [scheduleMode, setScheduleMode] = useState<'new' | 'link'>('new');
  const [newTitle, setNewTitle] = useState('');
  const [newContentType, setNewContentType] = useState<SocialHubContentType>('Video');
  const [newPlatform, setNewPlatform] = useState<SMMPlatform>('Instagram');
  const [newTime, setNewTime] = useState('10:00 AM');
  const [newStage, setNewStage] = useState<SocialHubStageStatus>('Pre-Production');
  const [selectedLinkProjectId, setSelectedLinkProjectId] = useState<string>('');

  const activeClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId]
  );

  const effectiveClientId = activeClient?.id || 'cli-1';

  const activeQuota = useMemo(
    () => clientMonthlyQuotas.find((q) => q.clientId === effectiveClientId),
    [clientMonthlyQuotas, effectiveClientId]
  );

  const monthSummaries = useMemo(
    () => calculateTwelveMonthSummaries(socialHubItems, activeQuota, effectiveClientId, selectedYear),
    [socialHubItems, activeQuota, effectiveClientId, selectedYear]
  );

  const monthKPIs = useMemo(
    () =>
      calculateClientMonthKPIs(
        socialHubItems,
        activeQuota,
        effectiveClientId,
        selectedYear,
        selectedMonthIndex
      ),
    [socialHubItems, activeQuota, effectiveClientId, selectedYear, selectedMonthIndex]
  );

  const currentMonthItems = useMemo(
    () =>
      socialHubItems.filter(
        (item) =>
          item.clientId === effectiveClientId &&
          matchesYearMonth(item.scheduledDate, selectedYear, selectedMonthIndex)
      ),
    [socialHubItems, effectiveClientId, selectedYear, selectedMonthIndex]
  );

  const selectedItem: SocialHubItem | null = useMemo(
    () => (selectedItemId ? socialHubItems.find((i) => i.id === selectedItemId) || null : null),
    [socialHubItems, selectedItemId]
  );

  const linkedProjectForDrawer = useMemo(
    () =>
      selectedItem?.linkedProjectId
        ? projects.find((p) => p.id === selectedItem.linkedProjectId) || null
        : null,
    [projects, selectedItem]
  );

  const linkableClientOpsProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.clientId === effectiveClientId &&
          !p.isArchived &&
          (p.serviceLine === 'Video Production' || p.serviceLine === 'Graphics')
      ),
    [projects, effectiveClientId]
  );

  const clientFeedEntries = useMemo(
    () => socialOperationsFeed.filter((e) => e.clientId === effectiveClientId).slice(0, 8),
    [socialOperationsFeed, effectiveClientId]
  );

  const activeActorName = userProfile?.fullName || currentUser.fullName || 'Liya Mekonnen';

  const handleOpenScheduleModal = (dateStr: string) => {
    setScheduleModalDate(dateStr);
    setScheduleMode('new');
    setNewTitle('');
    setNewContentType('Video');
    setNewPlatform('Instagram');
    setNewTime('10:00 AM');
    setNewStage('Pre-Production');
    setSelectedLinkProjectId(linkableClientOpsProjects[0]?.id || '');
  };

  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleModalDate) return;

    if (scheduleMode === 'link' && selectedLinkProjectId) {
      const proj = linkableClientOpsProjects.find((p) => p.id === selectedLinkProjectId);
      if (!proj) return;
      const created = scheduleSocialHubItem({
        clientId: effectiveClientId,
        linkedProjectId: proj.id,
        title: newTitle.trim() || proj.name,
        contentType: proj.serviceLine === 'Graphics' ? 'Graphic' : 'Video',
        platform: newPlatform,
        scheduledDate: scheduleModalDate,
        scheduledTime: newTime,
        status: 'Pre-Production'
      });
      setScheduleModalDate(null);
      setSelectedItemId(created.id);
      return;
    }

    if (!newTitle.trim()) return;
    const safeStage: SocialHubStageStatus =
      newContentType === 'Graphic' && newStage === 'Production' ? 'Post-Production' : newStage;

    const created = scheduleSocialHubItem({
      clientId: effectiveClientId,
      title: newTitle.trim(),
      contentType: newContentType,
      platform: newPlatform,
      scheduledDate: scheduleModalDate,
      scheduledTime: newTime,
      status: safeStage
    });
    setScheduleModalDate(null);
    setSelectedItemId(created.id);
  };

  return (
    <div className="space-y-4 max-w-full overflow-x-clip">
      {/* A. Client Selector & 12-Month Navigation Strip */}
      <TwelveMonthBar
        clients={clients}
        selectedClientId={effectiveClientId}
        onSelectClient={(cid) => {
          setSelectedClientId(cid);
          setSelectedItemId(null);
        }}
        selectedYear={selectedYear}
        onSelectYear={setSelectedYear}
        selectedMonthIndex={selectedMonthIndex}
        onSelectMonth={setSelectedMonthIndex}
        monthSummaries={monthSummaries}
      />

      {/* B. Monthly Deliverables & Remaining Quota KPI Bar + Monthly PDF Export */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="text-xs font-semibold text-[#545454]">
          {activeClient?.companyName || 'Agency Client'} · {MONTH_SHORT_LABELS[selectedMonthIndex]}{' '}
          {selectedYear} Deliverables
        </div>
        {activeClient && (
          <button
            type="button"
            data-testid="smh-monthly-report-btn"
            onClick={() => setShowMonthlyReport(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-[#1d1d1f] shadow-2xs cursor-pointer transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#FCB713]" />
            <span>Monthly PDF Report</span>
          </button>
        )}
      </div>
      <ClientQuotaHeader kpis={monthKPIs} monthLabel={MONTH_SHORT_LABELS[selectedMonthIndex]} />

      {/* C. Current Month Posting Schedule (Days 1-31 Calendar Grid & List View) */}
      <MonthlyScheduleGrid
        year={selectedYear}
        monthIndex={selectedMonthIndex}
        items={currentMonthItems}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        statusFilter={statusFilter}
        onChangeStatusFilter={setStatusFilter}
        onSelectItem={(item) => setSelectedItemId(item.id)}
        onOpenScheduleModal={handleOpenScheduleModal}
      />

      {/* D. Live Client Operations Event Feed (Auto-synced on Advance & Publish) */}
      <div
        data-testid="smh-operations-feed"
        className="bg-white rounded-2xl border border-[#545454]/20 overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setShowOpsFeed(!showOpsFeed)}
          className="w-full px-5 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#FCB713]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#545454]">
              Client Operations Feed ({clientFeedEntries.length})
            </span>
          </div>
          {showOpsFeed ? (
            <ChevronUp className="w-4 h-4 text-[#545454]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#545454]" />
          )}
        </button>

        {showOpsFeed && (
          <div className="border-t border-slate-100 divide-y divide-slate-100">
            {clientFeedEntries.length === 0 ? (
              <div className="px-5 py-6 text-xs text-slate-400 text-center">
                Operations events and publish confirmations for {activeClient?.companyName} will
                appear here in real time.
              </div>
            ) : (
              clientFeedEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-[#545454]">
                        {entry.eventCode}
                      </span>
                      <span className="font-semibold text-[#1d1d1f]">{entry.itemTitle}</span>
                      <span className="text-slate-400">· {entry.actorName}</span>
                    </div>
                    <p className="text-[#545454]">{entry.summary}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-[11px] text-slate-400">
                    {entry.livePostUrl && (
                      <a
                        href={entry.livePostUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-sans text-emerald-700 font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <span>Live Link</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <span>{entry.timestamp}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Slide-Over Post Detail & Publishing Gate Drawer */}
      <PostDetailDrawer
        item={selectedItem}
        clientName={activeClient?.companyName || 'Agency Client'}
        linkedProject={linkedProjectForDrawer}
        onClose={() => setSelectedItemId(null)}
        onSimulateAdvance={(id) => advanceSocialHubItemStage(id)}
        onMarkPosted={(id, payload) =>
          publishSocialHubItem(id, { ...payload, actorName: activeActorName })
        }
        onOpenOperationsProject={(clientId) => {
          setSelectedItemId(null);
          navigateTo('projects', clientId);
        }}
      />

      {/* Quick "+ Schedule Post" Modal */}
      {scheduleModalDate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Schedule Post"
        >
          <div className="bg-white rounded-t-2xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-[#545454]/20 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FCB713] text-[#1d1d1f] flex items-center justify-center">
                  <CalendarPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1d1d1f]">Schedule Post</h3>
                  <p className="text-[11px] text-[#545454] font-mono tabular-nums">
                    {activeClient?.companyName} · {scheduleModalDate}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalDate(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-[#545454] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="space-y-3.5 pt-4">
              {/* Toggle: Create New Slot vs Link Existing Operations Project */}
              {linkableClientOpsProjects.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl font-semibold">
                  <button
                    type="button"
                    onClick={() => setScheduleMode('new')}
                    className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                      scheduleMode === 'new'
                        ? 'bg-[#FCB713] text-[#1d1d1f]'
                        : 'text-[#545454] hover:text-[#1d1d1f]'
                    }`}
                  >
                    New Content Slot
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleMode('link')}
                    className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                      scheduleMode === 'link'
                        ? 'bg-[#FCB713] text-[#1d1d1f]'
                        : 'text-[#545454] hover:text-[#1d1d1f]'
                    }`}
                  >
                    Link Operations Item
                  </button>
                </div>
              )}

              {scheduleMode === 'link' ? (
                <div>
                  <label
                    htmlFor="smh-link-proj"
                    className="block text-[11px] font-semibold text-[#545454] mb-1"
                  >
                    Existing Project &amp; Operations Item *
                  </label>
                  <select
                    id="smh-link-proj"
                    value={selectedLinkProjectId}
                    onChange={(e) => setSelectedLinkProjectId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#1d1d1f]"
                  >
                    {linkableClientOpsProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectId} · {p.name} ({p.serviceLine})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="smh-new-title"
                      className="block text-[11px] font-semibold text-[#545454] mb-1"
                    >
                      Post Title *
                    </label>
                    <input
                      id="smh-new-title"
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. Weekend Cashback 30s Reel"
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-xs text-[#1d1d1f] focus:outline-hidden focus:ring-2 focus:ring-[#FCB713]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#545454] mb-1">
                        Content Type
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(['Video', 'Graphic'] as SocialHubContentType[]).map((ct) => (
                          <button
                            key={ct}
                            type="button"
                            onClick={() => setNewContentType(ct)}
                            className={`py-2 rounded-xl border font-semibold cursor-pointer ${
                              newContentType === ct
                                ? 'bg-[#545454] text-white border-[#545454]'
                                : 'bg-white text-[#545454] border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {ct}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="smh-new-stage"
                        className="block text-[11px] font-semibold text-[#545454] mb-1"
                      >
                        Starting Stage
                      </label>
                      <select
                        id="smh-new-stage"
                        value={newStage}
                        onChange={(e) => setNewStage(e.target.value as SocialHubStageStatus)}
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-[#1d1d1f]"
                      >
                        <option value="Pre-Production">Pre-Production</option>
                        {newContentType === 'Video' && (
                          <option value="Production">Production</option>
                        )}
                        <option value="Post-Production">Post-Production</option>
                        <option value="Ready to Post (QC Confirmed)">
                          Ready to Post (QC Confirmed)
                        </option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="smh-new-platform"
                    className="block text-[11px] font-semibold text-[#545454] mb-1"
                  >
                    Platform
                  </label>
                  <select
                    id="smh-new-platform"
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value as SMMPlatform)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#1d1d1f]"
                  >
                    {SOCIAL_HUB_PLATFORMS.map((pl) => (
                      <option key={pl} value={pl}>
                        {pl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="smh-new-time"
                    className="block text-[11px] font-semibold text-[#545454] mb-1"
                  >
                    Scheduled Time
                  </label>
                  <input
                    id="smh-new-time"
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="10:00 AM"
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-[#1d1d1f]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setScheduleModalDate(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-[#545454] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] font-bold cursor-pointer"
                >
                  Add to Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showMonthlyReport && activeClient && (
        <ClientDeliverableReportModal
          client={activeClient}
          initialYear={selectedYear}
          initialMonthIndex={selectedMonthIndex}
          socialHubItems={socialHubItems}
          clientMonthlyQuotas={clientMonthlyQuotas}
          projects={projects}
          adCampaigns={adCampaigns}
          invoices={invoices}
          transactions={transactions}
          onClose={() => setShowMonthlyReport(false)}
        />
      )}
    </div>
  );
};
