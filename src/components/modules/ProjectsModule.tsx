import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { useAuth } from '../../context/AuthContext';
import { Client, OperationRoleCode, Project, UserRole } from '../../types';
import {
  canConfirmClientDelivery,
  ensureProjectWorkflow,
  getOperationRoleForUser,
  isProductionSupervisor,
  isProjectVisibleToSocialMediaManager,
  isSocialMediaManager,
  SERVICE_LINE_DEFINITIONS
} from '../../utils/operationsWorkflow';
import { StageCard } from './projects/StageCard';
import { NewOperationsProjectModal } from './projects/NewOperationsProjectModal';

const ROLE_PERSPECTIVE_OPTIONS: { code: OperationRoleCode; role: UserRole; label: string }[] = [
  { code: 'ROL-01', role: 'Production Supervisor', label: 'Production Supervisor (ROL-01)' },
  { code: 'ROL-02', role: 'Content Developer (Video)', label: 'Content Developer (ROL-02)' },
  { code: 'ROL-03', role: 'Cinematographer', label: 'Cinematographer (ROL-03)' },
  { code: 'ROL-04', role: 'Video Editor', label: 'Video Editor (ROL-04)' },
  { code: 'ROL-05', role: 'Graphic Designer', label: 'Graphic Designer (ROL-05)' },
  { code: 'ROL-06', role: 'Web Developer', label: 'Web Developer (ROL-06)' },
  { code: 'ROL-07', role: 'Brand Strategist', label: 'Brand Strategist (ROL-07)' },
  { code: 'ROL-08', role: 'Ads Specialist', label: 'Ads Specialist (ROL-08)' },
  { code: 'ROL-16', role: 'Social Media Manager', label: 'Social Media Manager (ROL-16)' }
];

export const ProjectsModule: React.FC = () => {
  const {
    currentUser,
    activeSubSection,
    projects,
    createOperationsProject,
    startProjectStage,
    confirmProjectStageDone,
    approveProjectStageQC,
    requestProjectStageRevision,
    confirmProjectStagePublished,
    confirmProjectClientDelivery,
    updateProjectStageMeta,
    clients,
    addClient,
    employees,
    navigateTo
  } = useERP();
  const { userProfile } = useAuth();

  const realUserRole: UserRole = userProfile?.role || currentUser.role || 'Super Administrator';
  const realUserName: string = userProfile?.fullName || currentUser.fullName || 'Agency Member';
  const isSuperAdmin = realUserRole === 'Super Administrator';

  const [adminRoleLens, setAdminRoleLens] = useState<UserRole | null>(null);
  const effectiveRole: UserRole = isSuperAdmin && adminRoleLens ? adminRoleLens : realUserRole;
  const effectiveOpCode = getOperationRoleForUser(effectiveRole);
  const isSupervisorView = isProductionSupervisor(effectiveRole);
  const isSocialManagerView = isSocialMediaManager(effectiveRole);

  const normalizedProjects = useMemo(
    () => projects.map((p) => ensureProjectWorkflow(p)),
    [projects]
  );

  // Strict RBAC project visibility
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

  // Count of Video/Graphics items hidden from ROL-16 by the 100% Confirmation Gate
  const hiddenFromSocialCount = useMemo(() => {
    return normalizedProjects.filter(
      (p) =>
        !p.isArchived &&
        (p.serviceLine === 'Video Production' || p.serviceLine === 'Graphics') &&
        !isProjectVisibleToSocialMediaManager(p)
    ).length;
  }, [normalizedProjects]);

  const [clientSearch, setClientSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showDelivered, setShowDelivered] = useState(false);

  // New project modal + quick add client inline
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [showAddClient, setShowAddClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientContact, setNewClientContact] = useState('');

  // Client delivery state
  const [deliveryNote, setDeliveryNote] = useState('');
  const [deliveryDriveRef, setDeliveryDriveRef] = useState('');
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [deliverySuccess, setDeliverySuccess] = useState<string | null>(null);

  // Auto-select client when navigated from CRM Client Directory (navigateTo('projects', client.id))
  useEffect(() => {
    if (activeSubSection && clients.some((c) => c.id === activeSubSection)) {
      setSelectedClientId(activeSubSection);
    }
  }, [activeSubSection, clients]);

  // Clients visible to the active role
  const visibleClients = useMemo(() => {
    const baseClients: Client[] = isSupervisorView
      ? clients
      : clients.filter((c) => rbacVisibleProjects.some((p) => p.clientId === c.id));

    const q = clientSearch.trim().toLowerCase();
    if (!q) return baseClients;
    return baseClients.filter(
      (c) =>
        c.companyName.toLowerCase().includes(q) ||
        c.contactPerson.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q)
    );
  }, [clients, rbacVisibleProjects, isSupervisorView, clientSearch]);

  const selectedClient: Client | null = useMemo(() => {
    const found = visibleClients.find((c) => c.id === selectedClientId);
    if (found) return found;
    return visibleClients[0] || null;
  }, [visibleClients, selectedClientId]);

  const clientAllProjects = useMemo(() => {
    if (!selectedClient) return [];
    return rbacVisibleProjects.filter((p) => p.clientId === selectedClient.id);
  }, [rbacVisibleProjects, selectedClient]);

  const archivedCountForClient = useMemo(
    () => clientAllProjects.filter((p) => p.isArchived).length,
    [clientAllProjects]
  );

  const clientProjects = useMemo(() => {
    return clientAllProjects.filter((p) => (showDelivered ? p.isArchived : !p.isArchived));
  }, [clientAllProjects, showDelivered]);

  const selectedProject: Project | null = useMemo(() => {
    const found = clientProjects.find((p) => p.id === selectedProjectId);
    if (found) return found;
    return clientProjects[0] || null;
  }, [clientProjects, selectedProjectId]);

  const actorOverride = useMemo(
    () => ({
      name: realUserName,
      role: effectiveRole,
      employeeId: userProfile?.id || currentUser.id
    }),
    [realUserName, effectiveRole, userProfile?.id, currentUser.id]
  );

  const handleQuickAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) return;
    addClient({
      clientId: `CLI-${Math.floor(1000 + Math.random() * 9000)}`,
      companyName: newClientName.trim(),
      contactPerson: newClientContact.trim() || 'Primary Contact',
      phone: '',
      email: '',
      industry: 'General',
      address: 'Addis Ababa',
      assignedAccountManagerId: employees[0]?.id || 'emp-1',
      contractValue: 0,
      serviceType: 'Agency Retainer',
      status: 'Active',
      notes: ''
    });
    setNewClientName('');
    setNewClientContact('');
    setShowAddClient(false);
  };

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
        `Delivered. Invoice ${res.project?.billingInvoiceId || ''} created and project archived.`
      );
      setShowDelivered(true);
      setTimeout(() => setDeliverySuccess(null), 5000);
    }
  };

  const getClientSummary = (clientId: string) => {
    const list = rbacVisibleProjects.filter((p) => p.clientId === clientId && !p.isArchived);
    const pendingQC = list.reduce(
      (sum, p) =>
        sum + (p.workflowStages || []).filter((s) => s.status === 'Confirmed - Pending QC').length,
      0
    );
    const readyDelivery = list.filter((p) => canConfirmClientDelivery(p)).length;
    return { activeCount: list.length, pendingQC, readyDelivery };
  };

  const getProjectShortStatus = (proj: Project) => {
    if (proj.isArchived) return { label: 'Delivered', cls: 'text-emerald-700' };
    if (canConfirmClientDelivery(proj)) return { label: 'Ready to deliver', cls: 'text-emerald-700' };
    const stages = proj.workflowStages || [];
    if (stages.some((s) => s.status === 'Revision Needed')) {
      return { label: 'Revision needed', cls: 'text-rose-600' };
    }
    if (stages.some((s) => s.status === 'Confirmed - Pending QC')) {
      return { label: 'Pending approval', cls: 'text-amber-700' };
    }
    if (stages.some((s) => s.status === 'Published')) {
      return { label: 'Published', cls: 'text-rose-700' };
    }
    return { label: `${proj.progressPercentage}%`, cls: 'text-slate-500' };
  };

  const selectedStages = selectedProject?.workflowStages || [];
  const canDeliverSelected = Boolean(
    selectedProject && isSupervisorView && canConfirmClientDelivery(selectedProject)
  );

  return (
    <div className="space-y-4 max-w-full overflow-x-clip">
      {/* Minimal Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
            Clients &amp; Operations
          </h2>
          <p
            data-testid={isSocialManagerView ? 'rol16-gate-banner' : undefined}
            className="text-xs text-slate-500 mt-0.5"
          >
            {isSocialManagerView
              ? `Social Media Manager · Only 100% confirmed items shown (${hiddenFromSocialCount} unconfirmed hidden)`
              : `${effectiveRole} · Select a client to start or update projects`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSuperAdmin && (
            <select
              id="ops-role-perspective"
              aria-label="Role view"
              value={adminRoleLens || 'Production Supervisor'}
              onChange={(e) => {
                setAdminRoleLens(e.target.value as UserRole);
                setShowDelivered(false);
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-hidden focus:border-slate-900 cursor-pointer"
            >
              {ROLE_PERSPECTIVE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.role}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Single-Elevation Two-Pane Workspace */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-[290px_1fr] min-h-[540px]">
        {/* LEFT PANE: CLIENT LIST */}
        <aside className="border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
          <div className="p-3.5 border-b border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                Clients ({visibleClients.length})
              </span>
              {isSupervisorView && (
                <button
                  type="button"
                  onClick={() => setShowAddClient(!showAddClient)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {showAddClient ? 'Cancel' : '+ Add Client'}
                </button>
              )}
            </div>

            {showAddClient && isSupervisorView && (
              <form
                onSubmit={handleQuickAddClient}
                className="space-y-2 pt-1 pb-2 border-b border-slate-100"
              >
                <input
                  type="text"
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Client company name *"
                  className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newClientContact}
                    onChange={(e) => setNewClientContact(e.target.value)}
                    placeholder="Contact person"
                    className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer shrink-0"
                  >
                    Add
                  </button>
                </div>
              </form>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Search clients..."
                aria-label="Search clients"
                className="w-full min-h-[36px] pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-slate-900"
              />
            </div>
          </div>

          <div
            className="divide-y divide-slate-100 max-h-56 lg:max-h-none overflow-y-auto flex-1"
            role="listbox"
            aria-label="Client list"
          >
            {visibleClients.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                {isSocialManagerView
                  ? 'No 100% confirmed client content ready to publish yet.'
                  : 'No clients found.'}
              </div>
            ) : (
              visibleClients.map((client) => {
                const isSelected = selectedClient?.id === client.id;
                const summary = getClientSummary(client.id);
                return (
                  <button
                    key={client.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setShowDelivered(false);
                      setSelectedProjectId('');
                    }}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer border-l-2 ${
                      isSelected
                        ? 'border-l-slate-900 bg-slate-50'
                        : 'border-l-transparent hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          isSelected ? 'font-semibold text-slate-900' : 'font-medium text-slate-800'
                        }`}
                      >
                        {client.companyName}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                        {summary.activeCount}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {summary.pendingQC > 0 ? (
                        <span className="text-amber-700">
                          {summary.pendingQC} pending approval
                        </span>
                      ) : summary.readyDelivery > 0 ? (
                        <span className="text-emerald-700">Ready to deliver</span>
                      ) : summary.activeCount > 0 ? (
                        <span>{client.contactPerson}</span>
                      ) : (
                        <span className="text-slate-400">No active projects</span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: SELECTED CLIENT'S PROJECTS & OPERATIONS */}
        <section className="flex flex-col min-w-0">
          {selectedClient ? (
            <>
              {/* Client Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 truncate">
                    {selectedClient.companyName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {selectedClient.contactPerson}
                    {selectedClient.industry ? ` · ${selectedClient.industry}` : ''}
                    {selectedClient.phone ? ` · ${selectedClient.phone}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {archivedCountForClient > 0 && (
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setShowDelivered(false)}
                        className={`cursor-pointer ${
                          !showDelivered
                            ? 'font-semibold text-slate-900'
                            : 'text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        Active ({clientAllProjects.length - archivedCountForClient})
                      </button>
                      <span className="text-slate-300">/</span>
                      <button
                        type="button"
                        onClick={() => setShowDelivered(true)}
                        className={`cursor-pointer ${
                          showDelivered
                            ? 'font-semibold text-slate-900'
                            : 'text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        Delivered ({archivedCountForClient})
                      </button>
                    </div>
                  )}

                  {isSupervisorView && (
                    <button
                      type="button"
                      onClick={() => setShowNewProjectModal(true)}
                      className="min-h-[38px] px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Project</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Client's Projects Strip */}
              {clientProjects.length > 0 && (
                <div className="px-5 border-b border-slate-100 flex items-center gap-5 overflow-x-auto no-scrollbar">
                  {clientProjects.map((proj) => {
                    const isSelected = selectedProject?.id === proj.id;
                    const svcShort = proj.serviceLine
                      ? SERVICE_LINE_DEFINITIONS[proj.serviceLine].shortName
                      : 'Project';
                    const statusInfo = getProjectShortStatus(proj);
                    return (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => setSelectedProjectId(proj.id)}
                        className={`py-3 text-left border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'border-slate-900 text-slate-900'
                            : 'border-transparent text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <div className="text-xs font-semibold">{proj.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                          <span>{svcShort}</span>
                          <span>·</span>
                          <span className={statusInfo.cls}>{statusInfo.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Selected Project Workflow Area */}
              <div className="p-5 flex-1">
                {deliverySuccess && (
                  <div
                    role="status"
                    className="mb-4 pb-3 border-b border-emerald-200 text-xs font-medium text-emerald-700"
                  >
                    {deliverySuccess}
                  </div>
                )}

                {selectedProject ? (
                  <div className="space-y-5">
                    {/* Simple Project Summary + Thin Progress Line */}
                    <div className="space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                        <div>
                          <h4 className="text-base font-semibold text-slate-900">
                            {selectedProject.name}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {selectedProject.serviceLine || 'Production'} · Due{' '}
                            <span className="font-mono tabular-nums">
                              {selectedProject.endDate}
                            </span>{' '}
                            ·{' '}
                            <span className="font-mono tabular-nums">
                              {selectedProject.budget.toLocaleString()} ETB
                            </span>
                          </p>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {selectedProject.progressPercentage}% complete
                        </span>
                      </div>

                      <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-900 transition-all duration-300"
                          style={{ width: `${selectedProject.progressPercentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Flat Hairline-Divided Stages List */}
                    <div className="divide-y divide-slate-100 border-t border-slate-100">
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
                            confirmProjectStageDone(
                              selectedProject.id,
                              stageId,
                              note,
                              drive,
                              actorOverride
                            )
                          }
                          onApproveQC={(stageId, note, options) =>
                            approveProjectStageQC(
                              selectedProject.id,
                              stageId,
                              note,
                              actorOverride,
                              options
                            )
                          }
                          onRequestRevision={(stageId, note) =>
                            requestProjectStageRevision(
                              selectedProject.id,
                              stageId,
                              note,
                              actorOverride
                            )
                          }
                          onConfirmPublished={(stageId, payload) =>
                            confirmProjectStagePublished(
                              selectedProject.id,
                              stageId,
                              payload,
                              actorOverride
                            )
                          }
                          onUpdateStageMeta={(stageId, updates) =>
                            updateProjectStageMeta(selectedProject.id, stageId, updates)
                          }
                        />
                      ))}
                    </div>

                    {/* Final Client Delivery Form (ROL-01 only, when all stages pass) */}
                    {canDeliverSelected && (
                      <form
                        onSubmit={handleConfirmClientDelivery}
                        className="pt-4 border-t border-slate-200 space-y-3"
                      >
                        <div>
                          <h5 className="text-sm font-semibold text-slate-900">
                            Client Delivery &amp; Billing
                          </h5>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Confirm handover to generate invoice (
                            {selectedProject.budget.toLocaleString()} ETB + VAT) and archive.
                          </p>
                        </div>

                        {deliveryError && (
                          <div className="text-xs text-rose-600 font-medium">{deliveryError}</div>
                        )}

                        <div className="space-y-2.5">
                          <div>
                            <label
                              htmlFor="client-delivery-note"
                              className="block text-[11px] font-medium text-slate-600 mb-1"
                            >
                              Handover Note *
                            </label>
                            <textarea
                              id="client-delivery-note"
                              rows={2}
                              value={deliveryNote}
                              onChange={(e) => setDeliveryNote(e.target.value)}
                              placeholder="Client handover summary and sign-off..."
                              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="client-delivery-drive"
                              className="block text-[11px] font-medium text-slate-600 mb-1"
                            >
                              Final Folder Link (Optional)
                            </label>
                            <input
                              id="client-delivery-drive"
                              type="text"
                              value={deliveryDriveRef}
                              onChange={(e) => setDeliveryDriveRef(e.target.value)}
                              placeholder="https://drive.google.com/drive/folders/..."
                              className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-hidden focus:border-slate-900"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="w-full sm:w-auto min-h-[40px] px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                          >
                            Confirm Delivery &amp; Create Invoice
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Delivered / Archived Footer */}
                    {selectedProject.isArchived && (
                      <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div className="text-slate-600">
                          <span className="font-semibold text-emerald-700">Delivered</span>
                          {selectedProject.billingInvoiceId && (
                            <span> · Invoice {selectedProject.billingInvoiceId}</span>
                          )}
                          {selectedProject.deliveryNote && (
                            <span> · {selectedProject.deliveryNote}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateTo('finance')}
                          className="text-slate-900 font-medium underline underline-offset-2 self-start sm:self-auto cursor-pointer"
                        >
                          Open Finance
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-12 text-center space-y-3">
                    <p className="text-sm text-slate-500">
                      {showDelivered
                        ? `No delivered projects for ${selectedClient.companyName}.`
                        : `No active projects for ${selectedClient.companyName} yet.`}
                    </p>
                    {isSupervisorView && !showDelivered && (
                      <button
                        type="button"
                        onClick={() => setShowNewProjectModal(true)}
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Start First Project</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-sm text-slate-400">
              {isSocialManagerView
                ? 'No 100% confirmed items ready for publishing.'
                : 'Select a client from the list to begin.'}
            </div>
          )}
        </section>
      </div>

      {/* Simplified New Project Modal (Pre-selected to current client) */}
      <NewOperationsProjectModal
        isOpen={showNewProjectModal}
        onClose={() => setShowNewProjectModal(false)}
        clients={clients}
        employees={employees}
        defaultClientId={selectedClient?.id}
        onCreate={(params) => {
          const created = createOperationsProject(params);
          setSelectedClientId(created.clientId);
          setSelectedProjectId(created.id);
          setShowDelivered(false);
        }}
      />
    </div>
  );
};
