import React, { useMemo, useState } from 'react';
import {
  Plus,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  Calendar,
  Users,
  Activity,
  ListTodo,
  Archive,
  Receipt,
  FolderOpen,
  ExternalLink,
  Sparkles,
  ChevronRight,
  Eye,
  Film,
  Palette,
  Globe,
  Compass,
  Megaphone
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { useAuth } from '../../context/AuthContext';
import {
  OperationRoleCode,
  PriorityLevel,
  Project,
  ServiceLine,
  TaskStatus,
  UserRole
} from '../../types';
import {
  canConfirmClientDelivery,
  ensureProjectWorkflow,
  getOperationRoleForUser,
  isProductionSupervisor,
  isProjectVisibleToSocialMediaManager,
  isSocialMediaManager,
  isStageLocked,
  OPERATION_ROLE_DIRECTORY,
  SERVICE_LINE_DEFINITIONS,
  SERVICE_LINE_LIST
} from '../../utils/operationsWorkflow';
import { StageCard } from './projects/StageCard';
import { NewOperationsProjectModal } from './projects/NewOperationsProjectModal';

const SERVICE_ICONS: Record<ServiceLine, React.ComponentType<{ className?: string }>> = {
  'Video Production': Film,
  Graphics: Palette,
  'Website Development': Globe,
  Branding: Compass,
  'Ads Management': Megaphone
};

const ROLE_PERSPECTIVE_OPTIONS: { code: OperationRoleCode; role: UserRole; label: string }[] = [
  { code: 'ROL-01', role: 'Production Supervisor', label: 'ROL-01 · Production Supervisor' },
  { code: 'ROL-02', role: 'Content Developer (Video)', label: 'ROL-02 · Content Developer (Video)' },
  { code: 'ROL-03', role: 'Cinematographer', label: 'ROL-03 · Cinematographer' },
  { code: 'ROL-04', role: 'Video Editor', label: 'ROL-04 · Video Editor' },
  { code: 'ROL-05', role: 'Graphic Designer', label: 'ROL-05 · Graphic Designer' },
  { code: 'ROL-06', role: 'Web Developer', label: 'ROL-06 · Web Developer' },
  { code: 'ROL-07', role: 'Brand Strategist', label: 'ROL-07 · Brand Strategist' },
  { code: 'ROL-08', role: 'Ads Specialist', label: 'ROL-08 · Ads Specialist' },
  { code: 'ROL-16', role: 'Social Media Manager', label: 'ROL-16 · Social Media Manager (100% Gate)' }
];

export const ProjectsModule: React.FC = () => {
  const {
    currentUser,
    projects,
    createOperationsProject,
    startProjectStage,
    confirmProjectStageDone,
    approveProjectStageQC,
    requestProjectStageRevision,
    confirmProjectStagePublished,
    confirmProjectClientDelivery,
    updateProjectStageMeta,
    tasks,
    addTask,
    updateTask,
    clients,
    employees,
    navigateTo
  } = useERP();
  const { userProfile } = useAuth();

  const realUserRole: UserRole = userProfile?.role || currentUser.role || 'Super Administrator';
  const realUserName: string = userProfile?.fullName || currentUser.fullName || 'Agency Member';
  const isSuperAdmin = realUserRole === 'Super Administrator';

  // Super Admin can preview/operate any ROL-01..ROL-08 perspective without breaking strict RBAC for normal staff
  const [adminRoleLens, setAdminRoleLens] = useState<UserRole | null>(null);
  const effectiveRole: UserRole = isSuperAdmin && adminRoleLens ? adminRoleLens : realUserRole;
  const effectiveOpCode = getOperationRoleForUser(effectiveRole);
  const effectiveRoleDef = effectiveOpCode ? OPERATION_ROLE_DIRECTORY[effectiveOpCode] : null;
  const isSupervisorView = isProductionSupervisor(effectiveRole);
  const isSocialManagerView = isSocialMediaManager(effectiveRole);

  const normalizedProjects = useMemo(
    () => projects.map((p) => ensureProjectWorkflow(p)),
    [projects]
  );

  const [activeTab, setActiveTab] = useState<'pipeline' | 'schedule' | 'tasks'>('pipeline');
  const [serviceFilter, setServiceFilter] = useState<ServiceLine | 'All'>('All');
  const [archiveFilter, setArchiveFilter] = useState<'active' | 'archived' | 'all'>('active');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    normalizedProjects[0]?.id || ''
  );

  // Modals & forms
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [deliveryNote, setDeliveryNote] = useState('');
  const [deliveryDriveRef, setDeliveryDriveRef] = useState('');
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [deliverySuccess, setDeliverySuccess] = useState<string | null>(null);

  const [newTask, setNewTask] = useState({
    taskId: `TSK-${Math.floor(100 + Math.random() * 900)}`,
    projectId: normalizedProjects[0]?.id || '',
    title: '',
    description: '',
    assigneeId: employees[3]?.id || 'emp-4',
    priority: 'Medium' as PriorityLevel,
    status: 'Todo' as TaskStatus,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    estimatedHours: 8,
    actualHours: 0
  });

  // Strict RBAC project visibility:
  // - Supervisors (ROL-01) see all projects across all 5 service lines
  // - Social Media Manager (ROL-16) ONLY sees items whose prior Post-Production stage (WF-VID-03 / WF-GRX-02)
  //   passed the Strict 100% Confirmation Gate (status = "Approved (100% Confirmed)", qc_status = "Approved", is_100_percent_confirmed = true)
  // - Other specialists see projects containing their assigned role stage
  const rbacVisibleProjects = useMemo(() => {
    if (isSupervisorView) return normalizedProjects;
    if (isSocialManagerView) {
      return normalizedProjects.filter((proj) => isProjectVisibleToSocialMediaManager(proj));
    }
    if (!effectiveOpCode) return normalizedProjects;
    return normalizedProjects.filter((proj) =>
      (proj.workflowStages || []).some(
        (stg) => stg.roleCode === effectiveOpCode || stg.assigneeId === userProfile?.id
      )
    );
  }, [normalizedProjects, isSupervisorView, isSocialManagerView, effectiveOpCode, userProfile?.id]);

  // Count of Video Production & Graphics projects strictly hidden from ROL-16 (drafts, in-progress, pending QC, revisions)
  const hiddenFromSocialCount = useMemo(() => {
    return normalizedProjects.filter(
      (p) =>
        !p.isArchived &&
        (p.serviceLine === 'Video Production' || p.serviceLine === 'Graphics') &&
        !isProjectVisibleToSocialMediaManager(p)
    ).length;
  }, [normalizedProjects]);

  const filteredProjects = useMemo(() => {
    return rbacVisibleProjects.filter((proj) => {
      if (serviceFilter !== 'All' && proj.serviceLine !== serviceFilter) return false;
      if (archiveFilter === 'active' && proj.isArchived) return false;
      if (archiveFilter === 'archived' && !proj.isArchived) return false;
      return true;
    });
  }, [rbacVisibleProjects, serviceFilter, archiveFilter]);

  const selectedProject: Project | null = useMemo(() => {
    const found = filteredProjects.find((p) => p.id === selectedProjectId);
    if (found) return found;
    return filteredProjects[0] || rbacVisibleProjects[0] || null;
  }, [filteredProjects, rbacVisibleProjects, selectedProjectId]);

  // Pending Supervisor QC queue across all active projects
  const pendingQCItems = useMemo(() => {
    const items: { project: Project; stageName: string; stageNumber: number; roleCode: string }[] = [];
    for (const proj of normalizedProjects) {
      if (proj.isArchived) continue;
      for (const stg of proj.workflowStages || []) {
        if (stg.status === 'Confirmed - Pending QC') {
          items.push({
            project: proj,
            stageName: stg.name,
            stageNumber: stg.stageNumber,
            roleCode: stg.roleCode
          });
        }
      }
    }
    return items;
  }, [normalizedProjects]);

  const revisionBottlenecks = useMemo(() => {
    const items: { project: Project; stageName: string; roleCode: string; note?: string }[] = [];
    for (const proj of normalizedProjects) {
      if (proj.isArchived) continue;
      for (const stg of proj.workflowStages || []) {
        if (stg.status === 'Revision Needed') {
          items.push({
            project: proj,
            stageName: stg.name,
            roleCode: stg.roleCode,
            note: stg.revisionNote
          });
        }
      }
    }
    return items;
  }, [normalizedProjects]);

  const readyForDeliveryCount = useMemo(
    () => normalizedProjects.filter((p) => canConfirmClientDelivery(p)).length,
    [normalizedProjects]
  );

  const actorOverride = useMemo(
    () => ({
      name: realUserName,
      role: effectiveRole,
      employeeId: userProfile?.id || currentUser.id
    }),
    [realUserName, effectiveRole, userProfile?.id, currentUser.id]
  );

  const handleConfirmClientDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setDeliveryError(null);
    const res = confirmProjectClientDelivery(
      selectedProject.id,
      deliveryNote,
      deliveryDriveRef,
      actorOverride
    );
    if (!res.ok) {
      setDeliveryError(res.error || 'Could not confirm client delivery.');
    } else {
      setDeliveryNote('');
      setDeliveryDriveRef('');
      setDeliverySuccess(
        `Client Delivery Confirmed! Invoice ${res.project?.billingInvoiceId || ''} triggered & project archived.`
      );
      setArchiveFilter('all');
      setTimeout(() => setDeliverySuccess(null), 6000);
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    addTask({
      ...newTask,
      projectId: newTask.projectId || selectedProject?.id || normalizedProjects[0]?.id || ''
    });
    setShowAddTaskModal(false);
    setNewTask({
      taskId: `TSK-${Math.floor(100 + Math.random() * 900)}`,
      projectId: selectedProject?.id || '',
      title: '',
      description: '',
      assigneeId: employees[3]?.id || 'emp-4',
      priority: 'Medium',
      status: 'Todo',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      estimatedHours: 8,
      actualHours: 0
    });
  };

  const selectedStages = selectedProject?.workflowStages || [];
  const selectedClient = clients.find((c) => c.id === selectedProject?.clientId);
  const selectedServiceDef = selectedProject?.serviceLine
    ? SERVICE_LINE_DEFINITIONS[selectedProject.serviceLine]
    : SERVICE_LINE_DEFINITIONS['Video Production'];
  const canDeliverSelected = Boolean(
    selectedProject && isSupervisorView && canConfirmClientDelivery(selectedProject)
  );

  const allEvents = useMemo(() => {
    return normalizedProjects
      .flatMap((p) =>
        (p.operationsEvents || []).map((evt) => ({
          ...evt,
          projectCode: p.projectId,
          projectName: p.name,
          serviceLine: p.serviceLine
        }))
      )
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }, [normalizedProjects]);

  const upcomingMilestones = useMemo(() => {
    return rbacVisibleProjects
      .filter((p) => !p.isArchived)
      .flatMap((p) =>
        (p.workflowStages || [])
          .filter(
            (s) =>
              s.status !== 'Approved' &&
              s.status !== 'Approved (100% Confirmed)' &&
              s.status !== 'Published' &&
              s.status !== 'Delivered'
          )
          .map((s) => ({
            project: p,
            stage: s
          }))
      )
      .sort((a, b) => a.stage.dueDate.localeCompare(b.stage.dueDate));
  }, [rbacVisibleProjects]);

  return (
    <div className="space-y-5 max-w-full overflow-x-clip">
      {/* HERO HEADER: ROLE BOUNDARY CONTEXT + CROSS-PLATFORM NAVIGATION */}
      <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold text-white"
                style={{ backgroundColor: effectiveRoleDef?.badgeColor || '#1d1d1f' }}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{effectiveOpCode || 'STAFF'}</span>
              </span>
              <span className="text-xs font-bold text-[#1d1d1f]">{effectiveRole}</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f5f6f8] border border-slate-200/80 text-[10px] font-semibold text-slate-600">
                <Lock className="w-3 h-3" />
                <span>
                  {isSupervisorView
                    ? 'Overarching Operations Lead · All 5 Service Lines'
                    : isSocialManagerView
                    ? 'Strict 100% Confirmed Content Gate · Video & Graphics Only'
                    : 'Strict RBAC · Stage-Scoped Execution'}
                </span>
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-[#1d1d1f] tracking-tight mt-2">
              Projects &amp; Operations Pipeline
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 max-w-3xl leading-relaxed">
              {effectiveRoleDef?.routine ||
                'Sequential stage-locked agency production with note-only handoffs, Supervisor QC gates, and automated billing delivery.'}
            </p>
          </div>

          {/* Right Controls: Super Admin Role Perspective + New Project CTA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {isSuperAdmin && (
              <div className="flex items-center gap-2 bg-[#f5f6f8] border border-slate-200/80 rounded-full px-3 py-1.5">
                <Eye className="w-3.5 h-3.5 text-[#1d7dfa] shrink-0" />
                <label htmlFor="ops-role-perspective" className="sr-only">
                  Simulate Operational Role View
                </label>
                <select
                  id="ops-role-perspective"
                  value={adminRoleLens || 'Production Supervisor'}
                  onChange={(e) => setAdminRoleLens(e.target.value as UserRole)}
                  className="bg-transparent text-xs font-semibold text-[#1d1d1f] focus:outline-hidden pr-1 cursor-pointer w-full sm:w-auto"
                >
                  {ROLE_PERSPECTIVE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.role}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isSupervisorView && (
              <button
                type="button"
                onClick={() => setShowNewProjectModal(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#1d1d1f] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Production Project</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Bar: Segmented View Switcher & Live Architecture Rules Pills */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            role="tablist"
            aria-label="Projects and Operations views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pipeline'}
              onClick={() => setActiveTab('pipeline')}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'pipeline'
                  ? 'bg-[#1d1d1f] text-white shadow-xs'
                  : 'bg-[#f5f6f8] text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Operations Pipeline ({rbacVisibleProjects.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'schedule'}
              onClick={() => setActiveTab('schedule')}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'schedule'
                  ? 'bg-[#1d1d1f] text-white shadow-xs'
                  : 'bg-[#f5f6f8] text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Schedule &amp; Capacity</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tasks'}
              onClick={() => setActiveTab('tasks')}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'tasks'
                  ? 'bg-[#1d1d1f] text-white shadow-xs'
                  : 'bg-[#f5f6f8] text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              <ListTodo className="w-3.5 h-3.5" />
              <span>Deliverables &amp; Tasks ({tasks.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f5f6f8] font-medium">
              <CheckCircle2 className="w-3 h-3 text-[#1ec94c]" />
              Note-Only Handoffs
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f5f6f8] font-medium">
              <Lock className="w-3 h-3 text-[#1d7dfa]" />
              Sequential Locking
            </span>
          </div>
        </div>
      </div>

      {/* ROL-16 STRICT 100% CONFIRMED CONTENT GATE BANNER */}
      {isSocialManagerView && activeTab === 'pipeline' && (
        <div
          data-testid="rol16-gate-banner"
          className="bg-rose-50/90 border border-rose-200 rounded-[24px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-rose-950">
                ROL-16 Strict 100% Confirmed Content Gate Active ({filteredProjects.length} Ready in Queue)
              </div>
              <p className="text-[11px] text-rose-900 mt-0.5 leading-relaxed">
                Displays ONLY Video Production (<code className="font-mono font-bold">WF-VID-04</code>) &amp;
                Graphics (<code className="font-mono font-bold">WF-GRX-03</code>) items where Post-Production
                has <code className="font-mono font-semibold">status = &quot;Approved (100% Confirmed)&quot;</code>,{' '}
                <code className="font-mono font-semibold">qc_status = &quot;Approved&quot;</code>, and{' '}
                <code className="font-mono font-semibold">is_100_percent_confirmed = true</code>.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-rose-200 text-rose-800 text-[11px] font-bold shrink-0 self-start md:self-center">
            <Lock className="w-3.5 h-3.5 text-rose-600" />
            <span>{hiddenFromSocialCount} Unconfirmed Draft / QC / Revision Hidden</span>
          </span>
        </div>
      )}

      {/* SUPERVISOR PENDING QC QUEUE BANNER (ROL-01 ONLY) */}
      {isSupervisorView && activeTab === 'pipeline' && pendingQCItems.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-[24px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-950">
                Production Supervisor QC Queue ({pendingQCItems.length} Stage
                {pendingQCItems.length > 1 ? 's' : ''} Pending Approval)
              </div>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Downstream stages remain sequentially locked until you Confirm Approval or Request Revision.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {pendingQCItems.map((item) => (
              <button
                key={`${item.project.id}-${item.stageNumber}`}
                type="button"
                onClick={() => {
                  setServiceFilter('All');
                  setArchiveFilter('active');
                  setSelectedProjectId(item.project.id);
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span className="font-mono text-[10px] text-amber-700">{item.project.projectId}</span>
                <span>{item.stageName}</span>
                <ChevronRight className="w-3.5 h-3.5 text-amber-600" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 1: OPERATIONS PIPELINE (5 SERVICE LINES + SEQUENTIAL STAGES)    */}
      {/* =================================================================== */}
      {activeTab === 'pipeline' && (
        <div className="space-y-4">
          {/* Service Line Filter Strip + Active/Archived Filter */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setServiceFilter('All')}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  serviceFilter === 'All'
                    ? 'bg-[#1d1d1f] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isSocialManagerView
                  ? `All 100% Confirmed (${rbacVisibleProjects.length})`
                  : `All 5 Services (${rbacVisibleProjects.length})`}
              </button>
              {(isSocialManagerView
                ? (['Video Production', 'Graphics'] as ServiceLine[])
                : SERVICE_LINE_LIST
              ).map((svc) => {
                const Icon = SERVICE_ICONS[svc];
                const count = rbacVisibleProjects.filter((p) => p.serviceLine === svc).length;
                const active = serviceFilter === svc;
                return (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => setServiceFilter(svc)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1d1d1f] text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{SERVICE_LINE_DEFINITIONS[svc].shortName}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-full self-start md:self-auto shrink-0">
              {(['active', 'archived', 'all'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setArchiveFilter(mode)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                    archiveFilter === mode
                      ? 'bg-[#1d1d1f] text-white'
                      : 'text-slate-600 hover:text-[#1d1d1f]'
                  }`}
                >
                  {mode === 'archived' ? 'Delivered Archive' : mode}
                </button>
              ))}
            </div>
          </div>

          {/* Responsive Master-Detail Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT RAIL: Project Selector Cards (Stacks cleanly on mobile!) */}
            <div className="lg:col-span-4 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Production Projects ({filteredProjects.length})
                </h3>
                {readyForDeliveryCount > 0 && isSupervisorView && (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {readyForDeliveryCount} Ready for Delivery
                  </span>
                )}
              </div>

              {filteredProjects.length === 0 ? (
                <div className="bg-white rounded-[24px] border border-slate-200 p-6 text-center text-xs text-slate-500">
                  No production projects match your current filter or role scope.
                </div>
              ) : (
                <div className="flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-x-visible no-scrollbar snap-x snap-mandatory pb-1 lg:pb-0">
                  {filteredProjects.map((proj) => {
                    const isSelected = selectedProject?.id === proj.id;
                    const client = clients.find((c) => c.id === proj.clientId);
                    const svcDef = proj.serviceLine
                      ? SERVICE_LINE_DEFINITIONS[proj.serviceLine]
                      : SERVICE_LINE_DEFINITIONS['Video Production'];
                    const stages = proj.workflowStages || [];
                    const pendingQC = stages.some((s) => s.status === 'Confirmed - Pending QC');
                    const needsRev = stages.some((s) => s.status === 'Revision Needed');
                    const readyDelivery = canConfirmClientDelivery(proj);
                    const myStage = !isSupervisorView
                      ? stages.find((s) => s.roleCode === effectiveOpCode)
                      : null;

                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => setSelectedProjectId(proj.id)}
                        className={`min-w-[270px] sm:min-w-[290px] lg:min-w-0 w-auto lg:w-full shrink-0 lg:shrink snap-start text-left p-4 rounded-[24px] transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white text-[#1d1d1f] border-2 border-[#1d1d1f] ring-2 ring-[#1d1d1f]/10 shadow-md'
                            : 'bg-white text-[#1d1d1f] border border-slate-200/90 hover:border-slate-300 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-mono font-semibold text-slate-500">{proj.projectId}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold ${
                              isSelected
                                ? 'bg-[#1d1d1f] text-white'
                                : 'bg-[#f5f6f8] text-slate-700'
                            }`}
                          >
                            {svcDef.shortName}
                          </span>
                        </div>

                        <div className="font-bold text-sm mt-1.5 leading-snug line-clamp-2 text-[#1d1d1f]">
                          {proj.name}
                        </div>
                        <div className="text-[11px] mt-0.5 truncate text-slate-500">
                          {client?.companyName || 'Agency Client'} · Due {proj.endDate}
                        </div>

                        {/* Compact multi-segment stage progress bar */}
                        <div className="mt-3 flex items-center gap-1.5">
                          {stages.map((s) => (
                            <div
                              key={s.id}
                              className={`h-1.5 flex-1 rounded-full ${
                                s.status === 'Delivered' ||
                                s.status === 'Approved' ||
                                s.status === 'Approved (100% Confirmed)'
                                  ? 'bg-[#1ec94c]'
                                  : s.status === 'Published'
                                  ? 'bg-rose-500'
                                  : s.status === 'Confirmed - Pending QC'
                                  ? 'bg-amber-400'
                                  : s.status === 'Revision Needed'
                                  ? 'bg-rose-500'
                                  : s.status === 'In Progress'
                                  ? 'bg-[#1d7dfa]'
                                  : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-semibold">
                          {proj.isArchived ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <Archive className="w-3 h-3" /> Delivered &amp; Archived
                            </span>
                          ) : readyDelivery ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <Sparkles className="w-3 h-3" /> Ready for Client Delivery
                            </span>
                          ) : pendingQC ? (
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <ShieldCheck className="w-3 h-3" /> Pending Supervisor QC
                            </span>
                          ) : needsRev ? (
                            <span className="inline-flex items-center gap-1 text-rose-600">
                              <AlertTriangle className="w-3 h-3" /> Revision Needed
                            </span>
                          ) : myStage ? (
                            <span className="text-[#1d7dfa]">
                              Your Stage: {myStage.name} ({myStage.status})
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              {proj.progressPercentage}% complete
                            </span>
                          )}

                          <span className="font-mono text-slate-600">{proj.progressPercentage}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT DETAIL WORKSPACE: Selected Project Sequential Pipeline */}
            <div className="lg:col-span-8 space-y-4 min-w-0">
              {selectedProject ? (
                <>
                  {/* Project Overview & Sequential Stepper Card */}
                  <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-mono font-bold text-slate-400">
                            {selectedProject.projectId}
                          </span>
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: selectedServiceDef.accentColor }}
                          >
                            {selectedServiceDef.code} · {selectedServiceDef.id}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#f5f6f8] text-slate-700 font-semibold text-[10px]">
                            {selectedProject.priority} Priority
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-[#1d1d1f] mt-1.5 leading-snug">
                          {selectedProject.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                          Client:{' '}
                          <strong className="text-[#1d1d1f]">
                            {selectedClient?.companyName || 'Corporate Client'}
                          </strong>{' '}
                          · Window: {selectedProject.startDate} → {selectedProject.endDate}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <div className="text-lg sm:text-xl font-bold text-[#1d1d1f]">
                          {selectedProject.budget.toLocaleString()} ETB
                        </div>
                        <div className="text-[11px] font-semibold text-[#1ec94c]">
                          {selectedProject.progressPercentage}% Pipeline Complete
                        </div>
                      </div>
                    </div>

                    {/* Visual 6-State Sequential Stepper */}
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-[#f5f6f8] border border-slate-200/70">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                        Sequential Stage Lock Flow (Stage N+1 unlocks only after Stage N confirmation &amp; QC Gate)
                      </div>
                      <div
                        className={`grid grid-cols-1 sm:grid-cols-2 ${
                          selectedStages.length >= 4 ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
                        } gap-2.5`}
                      >
                        {selectedStages.map((stg, idx) => {
                          const locked = isStageLocked(selectedStages, idx);
                          const isApprovedOr100 =
                            stg.status === 'Delivered' ||
                            stg.status === 'Approved' ||
                            stg.status === 'Approved (100% Confirmed)';
                          return (
                            <div
                              key={stg.id}
                              className={`p-3 rounded-2xl border text-xs flex flex-col justify-between gap-1.5 ${
                                stg.status === 'Published'
                                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                                  : isApprovedOr100
                                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                                  : stg.status === 'Confirmed - Pending QC'
                                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                                  : stg.status === 'Revision Needed'
                                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                                  : locked
                                  ? 'bg-white/60 border-slate-200/70 text-slate-400'
                                  : 'bg-white border-slate-200 text-[#1d1d1f]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[10px] font-bold">
                                  {stg.workflowCode || `S${stg.stageNumber}`} · {stg.roleCode}
                                </span>
                                {locked ? (
                                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                ) : stg.status === 'Published' ? (
                                  <Globe className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                ) : isApprovedOr100 ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1ec94c] shrink-0" />
                                ) : stg.status === 'Confirmed - Pending QC' ? (
                                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5 text-[#1d7dfa] shrink-0" />
                                )}
                              </div>
                              <div className="font-bold leading-tight">{stg.name}</div>
                              <div className="text-[10px] font-semibold opacity-80">
                                {locked ? 'Locked' : stg.status}
                              </div>
                            </div>
                          );
                        })}

                        {/* Final Client Delivery Node */}
                        <div
                          className={`p-3 rounded-2xl border text-xs flex flex-col justify-between gap-1.5 ${
                            selectedProject.isArchived
                              ? 'bg-[#1d1d1f] border-[#1d1d1f] text-white'
                              : canConfirmClientDelivery(selectedProject)
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                              : 'bg-white/60 border-slate-200/70 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-bold">HANDOVER · ROL-01</span>
                            {selectedProject.isArchived ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1ec94c]" />
                            ) : canConfirmClientDelivery(selectedProject) ? (
                              <Sparkles className="w-3.5 h-3.5 text-[#1ec94c]" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </div>
                          <div className="font-bold leading-tight">Client Delivery &amp; Billing</div>
                          <div className="text-[10px] font-semibold opacity-85">
                            {selectedProject.isArchived
                              ? `Delivered (${selectedProject.billingInvoiceId || 'Billed'})`
                              : canConfirmClientDelivery(selectedProject)
                              ? 'Unlocked for ROL-01'
                              : 'Locked until all QC / Publish pass'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SEQUENTIAL WORKFLOW STAGE CARDS */}
                  <div className="space-y-3.5">
                    {selectedStages.map((stg, idx) => (
                      <StageCard
                        key={stg.id}
                        stage={stg}
                        stageIndex={idx}
                        allStages={selectedStages}
                        activeRole={effectiveRole}
                        activeEmployeeId={userProfile?.id || currentUser.id}
                        employees={employees}
                        onStartStage={(stageId) =>
                          startProjectStage(selectedProject.id, stageId, actorOverride)
                        }
                        onConfirmDone={(stageId, note, drive) =>
                          confirmProjectStageDone(selectedProject.id, stageId, note, drive, actorOverride)
                        }
                        onApproveQC={(stageId, note, options) =>
                          approveProjectStageQC(selectedProject.id, stageId, note, actorOverride, options)
                        }
                        onRequestRevision={(stageId, note) =>
                          requestProjectStageRevision(selectedProject.id, stageId, note, actorOverride)
                        }
                        onConfirmPublished={(stageId, payload) =>
                          confirmProjectStagePublished(selectedProject.id, stageId, payload, actorOverride)
                        }
                        onUpdateStageMeta={(stageId, updates) =>
                          updateProjectStageMeta(selectedProject.id, stageId, updates)
                        }
                      />
                    ))}
                  </div>

                  {/* FINAL CLIENT DELIVERY & BILLING TRIGGER CARD (ROL-01) */}
                  {deliverySuccess && (
                    <div
                      role="status"
                      className="p-4 rounded-3xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-2.5"
                    >
                      <CheckCircle2 className="w-5 h-5 text-[#1ec94c] shrink-0" />
                      <span>{deliverySuccess}</span>
                    </div>
                  )}

                  {canDeliverSelected && (
                    <form
                      onSubmit={handleConfirmClientDelivery}
                      className="bg-[#1d1d1f] text-white rounded-[28px] p-5 sm:p-6 shadow-md space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1ec94c]/20 text-[#1ec94c] text-[10px] font-bold">
                            <Sparkles className="w-3 h-3" />
                            <span>ALL STAGES APPROVED · READY FOR HANDOVER</span>
                          </div>
                          <h4 className="text-base sm:text-lg font-bold mt-1.5">
                            Final Client Delivery, Billing Trigger &amp; Archive (ROL-01)
                          </h4>
                          <p className="text-xs text-slate-300 mt-0.5">
                            Confirming delivery will emit <code className="font-mono text-white">EVT_CLIENT_DELIVERY_CONFIRMED</code>, generate a billing invoice in Finance ({selectedProject.budget.toLocaleString()} ETB + 15% VAT), and archive this project.
                          </p>
                        </div>
                      </div>

                      {deliveryError && (
                        <div className="p-3 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-xs text-rose-200">
                          {deliveryError}
                        </div>
                      )}

                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor="client-delivery-note"
                            className="block text-[11px] font-semibold text-slate-200 mb-1"
                          >
                            Final Client Handover Note *
                          </label>
                          <textarea
                            id="client-delivery-note"
                            rows={2}
                            value={deliveryNote}
                            onChange={(e) => setDeliveryNote(e.target.value)}
                            placeholder="Summarize final deliverables handed over to client contact and client sign-off..."
                            className="w-full px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#1ec94c]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="client-delivery-drive"
                            className="block text-[11px] font-semibold text-slate-200 mb-1"
                          >
                            Final Client Delivery Folder Link (Optional)
                          </label>
                          <input
                            id="client-delivery-drive"
                            type="text"
                            value={deliveryDriveRef}
                            onChange={(e) => setDeliveryDriveRef(e.target.value)}
                            placeholder="https://drive.google.com/drive/folders/client-final-handover"
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-2xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 text-xs focus:outline-hidden focus:ring-2 focus:ring-[#1ec94c]"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-full bg-[#1ec94c] hover:bg-emerald-500 text-[#1d1d1f] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <Receipt className="w-4 h-4" />
                          <span>Confirm Client Delivery &amp; Trigger Billing</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* DELIVERED ARCHIVE CERTIFICATE */}
                  {selectedProject.isArchived && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-[28px] p-5 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold text-emerald-950 text-sm">
                          <CheckCircle2 className="w-5 h-5 text-[#1ec94c]" />
                          <span>Delivered, Billed &amp; Archived</span>
                        </div>
                        {selectedProject.billingInvoiceId && (
                          <button
                            type="button"
                            onClick={() => navigateTo('finance')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-emerald-300 text-emerald-800 font-bold text-[11px] hover:bg-emerald-100 cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Billing Invoice: {selectedProject.billingInvoiceId}</span>
                          </button>
                        )}
                      </div>
                      {selectedProject.deliveryNote && (
                        <p className="text-emerald-900 leading-relaxed">
                          {selectedProject.deliveryNote}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-emerald-800">
                        <span>Delivered by <strong>{selectedProject.deliveredBy || 'Production Supervisor'}</strong></span>
                        <span>·</span>
                        <span>{selectedProject.deliveredAt || selectedProject.endDate}</span>
                        {selectedProject.deliveryDriveRef && (
                          <a
                            href={selectedProject.deliveryDriveRef}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold underline"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Client Handover Folder</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* LIVE ERP OPERATIONS EVENT STREAM FOR SELECTED PROJECT */}
                  <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#1d7dfa]" />
                        <span>ERP Workflow Event Log ({(selectedProject.operationsEvents || []).length})</span>
                      </h4>
                      <span className="text-[10px] font-mono text-slate-400">Immutable Handoffs</span>
                    </div>

                    {(selectedProject.operationsEvents || []).length === 0 ? (
                      <p className="text-xs text-slate-400 py-2">
                        No ERP workflow events recorded yet for this project.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {(selectedProject.operationsEvents || []).map((evt) => (
                          <div
                            key={evt.id}
                            className="p-3 rounded-2xl bg-[#f8f9fb] border border-slate-200/60 text-xs space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-lg bg-[#1d1d1f] text-white">
                                {evt.eventCode}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {evt.actorName} ({evt.actorRoleCode}) · {evt.timestamp}
                              </span>
                            </div>
                            <div className="font-semibold text-[#1d1d1f]">{evt.summary}</div>
                            {evt.note && (
                              <div className="text-[11px] text-slate-600 line-clamp-2">{evt.note}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-[28px] border border-slate-200 p-10 text-center text-sm text-slate-500">
                  Select a production project to view its sequential workflow stages.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: MASTER SCHEDULE, TEAM CAPACITY & BOTTLENECKS                 */}
      {/* =================================================================== */}
      {activeTab === 'schedule' && (
        <div className="space-y-5">
          {/* Top KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-[24px] border border-slate-200/80 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-slate-500">Active Pipelines</div>
              <div className="text-2xl font-bold text-[#1d1d1f] mt-1">
                {normalizedProjects.filter((p) => !p.isArchived).length}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Across 5 service lines</div>
            </div>
            <div className="bg-white rounded-[24px] border border-amber-200 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-amber-700">Pending QC Gates</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{pendingQCItems.length}</div>
              <div className="text-[11px] text-amber-700/70 mt-0.5">Awaiting ROL-01 sign-off</div>
            </div>
            <div className="bg-white rounded-[24px] border border-rose-200 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-rose-700">Revision Bottlenecks</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{revisionBottlenecks.length}</div>
              <div className="text-[11px] text-rose-700/70 mt-0.5">Stages looped back</div>
            </div>
            <div className="bg-white rounded-[24px] border border-emerald-200 p-4 shadow-xs">
              <div className="text-[11px] font-semibold text-emerald-700">Delivered &amp; Billed</div>
              <div className="text-2xl font-bold text-[#1ec94c] mt-1">
                {normalizedProjects.filter((p) => p.isArchived).length}
              </div>
              <div className="text-[11px] text-emerald-700/70 mt-0.5">
                {readyForDeliveryCount} ready for handover
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Master Milestone Schedule */}
            <div className="lg:col-span-7 bg-white rounded-[28px] border border-slate-200/80 p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#1d1d1f]">
                    Master Production Schedule &amp; Milestones
                  </h3>
                  <p className="text-xs text-slate-500">
                    Upcoming stage deadlines ordered chronologically across all service lines
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {upcomingMilestones.slice(0, 10).map(({ project, stage }) => (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(project.id);
                      setActiveTab('pipeline');
                    }}
                    className="w-full text-left p-3.5 rounded-2xl bg-[#f8f9fb] hover:bg-[#eff2f6] border border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="font-mono font-bold text-slate-500">{project.projectId}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-semibold text-slate-700">
                          {project.serviceLine}
                        </span>
                        <span className="font-mono font-bold text-[#1d7dfa]">{stage.roleCode}</span>
                      </div>
                      <div className="text-xs font-bold text-[#1d1d1f] mt-1 truncate">
                        Stage {stage.stageNumber}: {stage.name} — {project.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Owner: {stage.assigneeName || stage.roleTitle}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono font-bold text-[#1d1d1f] bg-white px-2.5 py-1 rounded-xl border border-slate-200">
                        {stage.dueDate}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          stage.status === 'Confirmed - Pending QC'
                            ? 'bg-amber-100 text-amber-800'
                            : stage.status === 'Revision Needed'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {stage.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Col: Team Capacity & Global ERP Event Stream */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-[28px] border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#1d1d1f] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#1d7dfa]" />
                    <span>Team Capacity &amp; Bottleneck Monitor</span>
                  </h3>
                  <span className="text-[10px] font-semibold text-slate-400">Live Load</span>
                </div>
                <div className="space-y-3">
                  {employees.map((emp) => {
                    const overloaded = emp.workloadCapacity >= 90;
                    return (
                      <div key={emp.id} className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="min-w-0">
                            <span className="font-bold text-[#1d1d1f]">{emp.fullName}</span>
                            <span className="text-[10px] text-slate-400 ml-1.5">{emp.department}</span>
                          </div>
                          <span
                            className={`font-mono font-bold text-[11px] ${
                              overloaded ? 'text-rose-600' : 'text-slate-700'
                            }`}
                          >
                            {emp.workloadCapacity}%{overloaded ? ' · High' : ''}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              overloaded
                                ? 'bg-rose-500'
                                : emp.workloadCapacity >= 75
                                ? 'bg-[#1d7dfa]'
                                : 'bg-[#1ec94c]'
                            }`}
                            style={{ width: `${Math.min(100, emp.workloadCapacity)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-[28px] border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-[#1d1d1f] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#1ec94c]" />
                  <span>Agency-Wide ERP Event Feed</span>
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {allEvents.slice(0, 8).map((evt) => (
                    <div
                      key={evt.id}
                      className="p-2.5 rounded-2xl bg-[#f8f9fb] border border-slate-200/60 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[10px] text-[#1d7dfa]">
                          {evt.eventCode}
                        </span>
                        <span className="text-[10px] text-slate-400">{evt.timestamp}</span>
                      </div>
                      <div className="font-semibold text-[#1d1d1f] leading-snug">{evt.summary}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: DELIVERABLES & TASKS (CROSS-PLATFORM RESPONSIVE)             */}
      {/* =================================================================== */}
      {activeTab === 'tasks' && (
        <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-xs p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1d1d1f]">
                Project Deliverable Tasks ({tasks.length})
              </h3>
              <p className="text-xs text-slate-500">
                Granular operational tasks linked to your agency production projects
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddTaskModal(true)}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#1d1d1f] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {tasks.map((t) => {
              const proj = normalizedProjects.find((p) => p.id === t.projectId);
              const assignee = employees.find((e) => e.id === t.assigneeId);
              return (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-[#f8f9fb] hover:bg-white transition-all flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      aria-label={`Mark "${t.title}" as done`}
                      checked={t.status === 'Done'}
                      onChange={(e) =>
                        updateTask(t.id, { status: e.target.checked ? 'Done' : 'In Progress' })
                      }
                      className="mt-0.5 w-4 h-4 rounded accent-[#1d1d1f] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-mono text-slate-400">
                        {t.taskId} · {proj?.projectId || 'AGENCY'}
                      </div>
                      <h4
                        className={`font-bold text-sm mt-0.5 ${
                          t.status === 'Done' ? 'line-through text-slate-400' : 'text-[#1d1d1f]'
                        }`}
                      >
                        {t.title}
                      </h4>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {assignee?.fullName || 'Creative Team'} · Due {t.dueDate}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                    <span className="text-[11px] font-mono text-slate-500">
                      {t.actualHours}/{t.estimatedHours} hrs
                    </span>
                    <select
                      aria-label={`Status for ${t.title}`}
                      value={t.status}
                      onChange={(e) =>
                        updateTask(t.id, { status: e.target.value as TaskStatus })
                      }
                      className="min-h-[36px] text-xs bg-white border border-slate-200 rounded-xl px-2.5 py-1 font-semibold text-[#1d1d1f]"
                    >
                      <option value="Todo">Todo</option>
                      <option value="In Progress">In Progress</option>
                      <option value="In Review">In Review</option>
                      <option value="Done">Done</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: NEW OPERATIONS PROJECT (5 SERVICE LINES) */}
      <NewOperationsProjectModal
        isOpen={showNewProjectModal}
        onClose={() => setShowNewProjectModal(false)}
        clients={clients}
        employees={employees}
        onCreate={(params) => {
          const created = createOperationsProject(params);
          setServiceFilter('All');
          setArchiveFilter('active');
          setSelectedProjectId(created.id);
          setActiveTab('pipeline');
        }}
      />

      {/* MODAL: ADD DELIVERABLE TASK */}
      {showAddTaskModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Project Task"
        >
          <div className="bg-white rounded-t-[28px] sm:rounded-[28px] max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#1d1d1f]">Add Project Task</h3>
              <button
                type="button"
                onClick={() => setShowAddTaskModal(false)}
                aria-label="Close add task modal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Project *</label>
                <select
                  value={newTask.projectId}
                  onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-2xl bg-white"
                >
                  {normalizedProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.projectId} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="e.g. Confirm studio lighting call sheet"
                  className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-2xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Assignee</label>
                  <select
                    value={newTask.assigneeId}
                    onChange={(e) => setNewTask({ ...newTask, assigneeId: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-2xl bg-white"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Due Date</label>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2 border border-slate-200 rounded-2xl"
                  />
                </div>
              </div>

              <div className="pt-3 flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 border border-slate-200 rounded-full text-slate-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 bg-[#1d1d1f] hover:bg-slate-800 text-white rounded-full font-semibold cursor-pointer"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
