import React, { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Building2,
  FolderPlus,
  Calendar,
  CheckCircle2,
  Lock,
  FileText,
  RefreshCw,
  Pencil,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { useAuth } from '../../context/AuthContext';
import { LeadStage, Client, Lead, UserRole } from '../../types';
import { canCreateClient } from '../../utils/rbac';
import { calculateClientProfitability } from '../../utils/agencyAutomations';
import { formatPostingScheduleSummary } from '../../utils/clientDistribution';
import { MONTH_FULL_LABELS, MONTH_SHORT_LABELS } from '../../utils/socialMediaHub';
import { ClientOnboardingModal } from './crm/ClientOnboardingModal';
import { ClientDeliverableReportModal } from './crm/ClientDeliverableReportModal';
import { ClientLogoBadge } from '../common/ClientLogoBadge';

export const CRMSalesModule: React.FC = () => {
  const {
    currentUser,
    clients,
    leads,
    projects,
    invoices,
    adCampaigns,
    transactions,
    socialHubItems,
    clientMonthlyQuotas,
    createClientWithDistribution,
    updateClientWithDistribution,
    rolloverClientMonthlyCycle,
    addLead,
    updateLead,
    convertLeadToProject,
    employees,
    navigateTo
  } = useERP();
  const { userProfile } = useAuth();

  const activeRole: UserRole = userProfile?.role || currentUser.role || 'Employee';
  const activeActorName: string = userProfile?.fullName || currentUser.fullName || 'Super Administrator';
  const isAdminCanCreateClient = canCreateClient(activeRole);

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(now.getMonth());
  const [showAllMonthsLeads, setShowAllMonthsLeads] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<'clients' | 'pipeline' | 'proposals'>('clients');
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [showClientModal, setShowClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [showConvertModal, setShowConvertModal] = useState<Lead | null>(null);
  const [selectedClientDetail, setSelectedClientDetail] = useState<Client | null>(null);
  const [reportModalClient, setReportModalClient] = useState<Client | null>(null);
  const [rolloverBanner, setRolloverBanner] = useState<string | null>(null);

  const activeMonthKey = `${selectedYear}-${String(selectedMonthIndex + 1).padStart(2, '0')}`;
  const activeMonthLabel = `${MONTH_FULL_LABELS[selectedMonthIndex]} ${selectedYear}`;
  const defaultModalStartDate =
    selectedYear === now.getFullYear() && selectedMonthIndex === now.getMonth()
      ? now.toISOString().split('T')[0]
      : `${activeMonthKey}-01`;

  // Next month after selected CRM month for rollover convenience
  const nextMonthIndex = (selectedMonthIndex + 1) % 12;
  const nextMonthYear = selectedMonthIndex === 11 ? selectedYear + 1 : selectedYear;
  const nextMonthShortLabel = `${MONTH_SHORT_LABELS[nextMonthIndex]} ${nextMonthYear}`;

  const openCreateClientModal = () => {
    setEditingClient(null);
    setShowClientModal(true);
  };

  const openEditClientModal = (client: Client) => {
    setEditingClient(client);
    setShowClientModal(true);
  };

  const handleProvisionMonth = (client: Client, year: number, monthIdx: number) => {
    const label = `${MONTH_FULL_LABELS[monthIdx]} ${year}`;
    const res = rolloverClientMonthlyCycle({
      clientId: client.id,
      targetYear: year,
      targetMonthIndex: monthIdx,
      includeInvoice: true,
      actorRoleOverride: activeRole,
      actorNameOverride: activeActorName
    });
    if (res.ok) {
      setRolloverBanner(
        `Provisioned ${client.companyName} for ${label}: ${res.plan.projects.length} projects, ${res.plan.socialHubItems.length} posting slots${
          res.plan.invoice ? ', and 1 monthly retainer invoice' : ''
        }.`
      );
      setTimeout(() => setRolloverBanner(null), 7000);
    } else {
      setRolloverBanner(res.error);
      setTimeout(() => setRolloverBanner(null), 5000);
    }
  };

  // Monthly activity counts for each of the 12 months in selectedYear
  const monthlySlotCounts = useMemo(() => {
    return MONTH_SHORT_LABELS.map((_, idx) => {
      const key = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
      const slots = socialHubItems.filter((i) => i.scheduledDate.startsWith(key));
      const published = slots.filter((i) => i.status === 'Posted Successfully').length;
      const monthInvoices = invoices.filter((inv) => inv.issueDate.startsWith(key)).length;
      return { totalSlots: slots.length, published, monthInvoices };
    });
  }, [socialHubItems, invoices, selectedYear]);

  // Filtered monthly CRM metrics
  const activeClients = useMemo(
    () => clients.filter((c) => c.status === 'Active'),
    [clients]
  );

  const monthlyAgreedRevenue = useMemo(
    () => activeClients.reduce((sum, c) => sum + (c.contractValue || 0), 0),
    [activeClients]
  );

  const monthSocialItems = useMemo(
    () => socialHubItems.filter((i) => i.scheduledDate.startsWith(activeMonthKey)),
    [socialHubItems, activeMonthKey]
  );

  const monthPublishedCount = useMemo(
    () => monthSocialItems.filter((i) => i.status === 'Posted Successfully').length,
    [monthSocialItems]
  );

  const monthInvoices = useMemo(
    () => invoices.filter((inv) => inv.issueDate.startsWith(activeMonthKey)),
    [invoices, activeMonthKey]
  );

  const monthInvoicedTotal = useMemo(
    () => monthInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0),
    [monthInvoices]
  );

  const visibleLeads = useMemo(() => {
    if (showAllMonthsLeads) return leads;
    return leads.filter((l) => (l.createdAt || '').startsWith(activeMonthKey));
  }, [leads, showAllMonthsLeads, activeMonthKey]);

  const totalPipelineValue = useMemo(
    () =>
      visibleLeads
        .filter((l) => l.stage !== 'Lost')
        .reduce((acc, l) => acc + (l.estimatedValue || 0), 0),
    [visibleLeads]
  );

  const wonLeadsCount = useMemo(
    () => visibleLeads.filter((l) => l.stage === 'Won').length,
    [visibleLeads]
  );

  // New Lead Form State
  const [newLeadData, setNewLeadData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    source: 'Referral',
    stage: 'New Lead' as LeadStage,
    estimatedValue: 250000,
    assignedTo: 'emp-3',
    notes: ''
  });

  // Convert to Project form
  const [projectNameInput, setProjectNameInput] = useState('');
  const [projectBudgetInput, setProjectBudgetInput] = useState(0);

  const pipelineStages: LeadStage[] = [
    'New Lead',
    'Contacted',
    'Meeting',
    'Proposal',
    'Negotiation',
    'Won',
    'Lost'
  ];

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadData.companyName.trim()) return;

    addLead({
      leadId: `LD-${Date.now().toString().slice(-4)}`,
      ...newLeadData
    });
    setShowAddLeadModal(false);
    setNewLeadData({
      companyName: '',
      contactPerson: '',
      email: '',
      phone: '',
      source: 'Referral',
      stage: 'New Lead',
      estimatedValue: 250000,
      assignedTo: 'emp-3',
      notes: ''
    });
  };

  const handleConfirmConvert = () => {
    if (!showConvertModal) return;
    convertLeadToProject(
      showConvertModal.id,
      projectNameInput || `${showConvertModal.companyName} Campaign`,
      projectBudgetInput || showConvertModal.estimatedValue
    );
    setShowConvertModal(null);
  };

  return (
    <div className="space-y-5">
      {/* MONTHLY CRM NAVIGATION BAR */}
      <div
        data-testid="crm-monthly-bar"
        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FCB713] text-[#1d1d1f] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#1d1d1f] leading-tight">
                Monthly CRM &amp; Client Retainers — {activeMonthLabel}
              </div>
              <div className="text-[11px] text-[#545454]">
                Manage monthly client agreements, general accepted pricing, posting schedules &amp; rollovers
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Year switcher */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                aria-label="Previous year"
                onClick={() => setSelectedYear((y) => y - 1)}
                className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-[#545454] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span
                data-testid="crm-selected-year"
                className="px-2.5 text-xs font-bold font-mono text-[#1d1d1f]"
              >
                {selectedYear}
              </span>
              <button
                type="button"
                aria-label="Next year"
                onClick={() => setSelectedYear((y) => y + 1)}
                className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-[#545454] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAddLeadModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Lead</span>
            </button>

            {isAdminCanCreateClient ? (
              <button
                type="button"
                data-testid="crm-new-client-btn"
                onClick={openCreateClientModal}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Add Client &amp; Distribute</span>
              </button>
            ) : (
              <span
                data-testid="crm-admin-only-client-badge"
                title="Only Super Administrator can onboard or edit clients"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-[#545454] text-xs font-semibold"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Admin-Only Client Setup</span>
              </span>
            )}
          </div>
        </div>

        {/* 12-MONTH STRIP */}
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
          {MONTH_SHORT_LABELS.map((shortLabel, idx) => {
            const isSelected = idx === selectedMonthIndex;
            const stats = monthlySlotCounts[idx];
            return (
              <button
                key={shortLabel}
                type="button"
                data-testid={`crm-month-btn-${idx}`}
                onClick={() => setSelectedMonthIndex(idx)}
                className={`px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FCB713] border-[#e09f05] text-[#1d1d1f] shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 text-[#545454] hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-bold leading-tight">{shortLabel}</div>
                <div
                  className={`text-[10px] font-mono mt-0.5 ${
                    isSelected ? 'text-[#1d1d1f]/80 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {stats.totalSlots > 0 ? `${stats.published}/${stats.totalSlots}` : '—'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MONTHLY CRM KPI STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="text-[11px] text-[#545454] font-semibold">
            Agreed Monthly Retainers
          </div>
          <div
            data-testid="crm-kpi-monthly-retainers"
            className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1"
          >
            {monthlyAgreedRevenue.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="text-[11px] text-[#545454] mt-0.5">
            {activeClients.length} active monthly account{activeClients.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="text-[11px] text-[#545454] font-semibold">
            {MONTH_SHORT_LABELS[selectedMonthIndex]} Posting Schedule
          </div>
          <div
            data-testid="crm-kpi-monthly-slots"
            className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1"
          >
            {monthSocialItems.length}{' '}
            <span className="text-xs font-normal text-[#545454]">Slots</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            {monthPublishedCount} published in {MONTH_SHORT_LABELS[selectedMonthIndex]}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="text-[11px] text-[#545454] font-semibold">
            {MONTH_SHORT_LABELS[selectedMonthIndex]} Billed Invoices
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
            {monthInvoicedTotal.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="text-[11px] text-[#545454] mt-0.5">
            {monthInvoices.length} invoice{monthInvoices.length === 1 ? '' : 's'} issued
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <div className="text-[11px] text-[#545454] font-semibold">
            Sales Pipeline ({showAllMonthsLeads ? 'All' : MONTH_SHORT_LABELS[selectedMonthIndex]})
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#1d1d1f] mt-1">
            {totalPipelineValue.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            {wonLeadsCount} won · {visibleLeads.length} total leads
          </div>
        </div>
      </div>

      {/* SECTION TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            data-testid="crm-tab-clients"
            onClick={() => setActiveTab('clients')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'clients'
                ? 'bg-white text-[#1d1d1f] shadow-xs'
                : 'text-[#545454] hover:text-[#1d1d1f]'
            }`}
          >
            Monthly Clients ({clients.length})
          </button>
          <button
            type="button"
            data-testid="crm-tab-pipeline"
            onClick={() => setActiveTab('pipeline')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'pipeline'
                ? 'bg-white text-[#1d1d1f] shadow-xs'
                : 'text-[#545454] hover:text-[#1d1d1f]'
            }`}
          >
            Sales Pipeline ({visibleLeads.length})
          </button>
          <button
            type="button"
            data-testid="crm-tab-proposals"
            onClick={() => setActiveTab('proposals')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'proposals'
                ? 'bg-white text-[#1d1d1f] shadow-xs'
                : 'text-[#545454] hover:text-[#1d1d1f]'
            }`}
          >
            Proposals &amp; Contracts
          </button>
        </div>

        {activeTab === 'pipeline' && (
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px]">
            <button
              type="button"
              onClick={() => setShowAllMonthsLeads(false)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                !showAllMonthsLeads ? 'bg-white text-[#1d1d1f] shadow-xs' : 'text-[#545454]'
              }`}
            >
              {MONTH_SHORT_LABELS[selectedMonthIndex]} Only
            </button>
            <button
              type="button"
              onClick={() => setShowAllMonthsLeads(true)}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                showAllMonthsLeads ? 'bg-white text-[#1d1d1f] shadow-xs' : 'text-[#545454]'
              }`}
            >
              All Months
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: MONTHLY CLIENTS DIRECTORY */}
      {activeTab === 'clients' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {rolloverBanner && (
            <div
              data-testid="crm-rollover-banner"
              className="px-4 py-3 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{rolloverBanner}</span>
              </span>
              <button
                type="button"
                onClick={() => setRolloverBanner(null)}
                className="text-emerald-700 hover:underline text-[11px] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#1d1d1f]">
                Client Portfolio — {activeMonthLabel}
              </h3>
              <p className="text-xs text-[#545454]">
                General accepted monthly pricing, posting schedules, profitability &amp; monthly provisioning
              </p>
            </div>
            <div className="text-xs font-semibold text-[#545454]">
              Active Monthly Total:{' '}
              <span className="font-mono font-bold text-[#1d1d1f]">
                {monthlyAgreedRevenue.toLocaleString()} ETB/mo
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[#545454] font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Accepted Monthly Price</th>
                  <th className="py-3 px-4">Posting Schedule &amp; {MONTH_SHORT_LABELS[selectedMonthIndex]} Slots</th>
                  <th className="py-3 px-4">Profitability</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((client) => {
                  const prof = calculateClientProfitability({
                    client,
                    projects,
                    invoices,
                    adCampaigns,
                    transactions
                  });
                  const profBadgeCls =
                    prof.health === 'Healthy'
                      ? 'bg-emerald-100 text-emerald-800'
                      : prof.health === 'Watch'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800';

                  const clientMonthSlots = monthSocialItems.filter((i) => i.clientId === client.id);
                  const clientMonthPublished = clientMonthSlots.filter(
                    (i) => i.status === 'Posted Successfully'
                  ).length;
                  const hasMonthProvisioned = clientMonthSlots.length > 0;
                  const scheduleLabel = client.servicePackage
                    ? formatPostingScheduleSummary(client.servicePackage)
                    : hasMonthProvisioned
                    ? 'Standard Monthly Schedule'
                    : 'Not scheduled yet';

                  return (
                    <tr
                      key={client.id}
                      data-testid={`crm-client-row-${client.id}`}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ClientLogoBadge
                            name={client.companyName}
                            logoUrl={client.logoUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[#1d1d1f] truncate">{client.companyName}</div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {client.clientId} · {client.contactPerson}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div
                          data-testid={`crm-client-price-${client.id}`}
                          className="font-bold font-mono text-[#1d1d1f]"
                        >
                          {client.contractValue.toLocaleString()} ETB
                        </div>
                        <div className="text-[10px] text-[#545454]">per month (agreed)</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1d1d1f] text-[11px]">{scheduleLabel}</div>
                        <div className="text-[10px] text-[#545454] mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span>{client.serviceType}</span>
                          {hasMonthProvisioned ? (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                              {clientMonthPublished}/{clientMonthSlots.length} posted in{' '}
                              {MONTH_SHORT_LABELS[selectedMonthIndex]}
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-medium">
                              No slots in {MONTH_SHORT_LABELS[selectedMonthIndex]}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          data-testid={`client-profit-badge-${client.id}`}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${profBadgeCls}`}
                          title={`Net Profit: ${prof.netProfit.toLocaleString()} ETB | Costs: ${prof.totalCosts.toLocaleString()} ETB`}
                        >
                          {prof.marginPercent}% · {prof.health}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                          Net {prof.netProfit.toLocaleString()} ETB
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            client.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {client.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {isAdminCanCreateClient && (
                            <button
                              type="button"
                              data-testid={`crm-edit-client-btn-${client.id}`}
                              onClick={() => openEditClientModal(client)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[#1d1d1f] text-[11px] font-bold cursor-pointer"
                              title="Edit client price, posting schedule & ERP distribution"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          )}

                          <button
                            type="button"
                            data-testid={`crm-client-report-btn-${client.id}`}
                            onClick={() => setReportModalClient(client)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold cursor-pointer"
                            title={`Generate ${activeMonthLabel} PDF Report`}
                          >
                            <FileText className="w-3 h-3" />
                            <span>PDF</span>
                          </button>

                          {isAdminCanCreateClient && (
                            <button
                              type="button"
                              data-testid={`crm-client-rollover-btn-${client.id}`}
                              onClick={() =>
                                hasMonthProvisioned
                                  ? handleProvisionMonth(client, nextMonthYear, nextMonthIndex)
                                  : handleProvisionMonth(client, selectedYear, selectedMonthIndex)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FCB713]/25 hover:bg-[#FCB713]/45 text-[#1d1d1f] text-[11px] font-bold cursor-pointer"
                              title={
                                hasMonthProvisioned
                                  ? `Roll over retainer into ${nextMonthShortLabel}`
                                  : `Provision retainer deliverables for ${activeMonthLabel}`
                              }
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>
                                {hasMonthProvisioned
                                  ? `Rollover ${MONTH_SHORT_LABELS[nextMonthIndex]}`
                                  : `Provision ${MONTH_SHORT_LABELS[selectedMonthIndex]}`}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => navigateTo('projects', client.id)}
                            className="text-[11px] text-slate-900 hover:text-blue-700 font-semibold cursor-pointer px-1"
                          >
                            Ops
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedClientDetail(client)}
                            className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer px-1"
                          >
                            Dossier
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SALES PIPELINE KANBAN */}
      {activeTab === 'pipeline' && (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-[1200px]">
            {pipelineStages.map((stage) => {
              const stageLeads = visibleLeads.filter((l) => l.stage === stage);
              const stageValue = stageLeads.reduce((acc, l) => acc + (l.estimatedValue || 0), 0);

              return (
                <div
                  key={stage}
                  className="flex-1 bg-slate-50/80 rounded-2xl p-3 border border-slate-200/80 flex flex-col min-w-[200px]"
                >
                  <div className="flex items-center justify-between mb-2 px-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800">{stage}</span>
                      <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 font-semibold">
                        {stageLeads.length}
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mb-3 px-1">
                    {(stageValue / 1000).toFixed(0)}k ETB
                  </div>

                  <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[550px]">
                    {stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs hover:border-blue-400 transition-all flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-bold text-slate-900 leading-snug">
                              {lead.companyName}
                            </h4>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              {lead.leadId}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                            <Users className="w-3 h-3 text-slate-400" />
                            <span>{lead.contactPerson}</span>
                          </div>
                          <div className="text-[11px] font-semibold text-blue-600 mt-2">
                            {lead.estimatedValue.toLocaleString()} ETB
                          </div>
                          {lead.notes && (
                            <p className="text-[11px] text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                              {lead.notes}
                            </p>
                          )}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                          <select
                            value={lead.stage}
                            onChange={(e) => {
                              const newStage = e.target.value as LeadStage;
                              if (newStage === 'Won' && lead.stage !== 'Won') {
                                setShowConvertModal(lead);
                                setProjectNameInput(`${lead.companyName} Campaign`);
                                setProjectBudgetInput(lead.estimatedValue);
                              } else {
                                updateLead(lead.id, { stage: newStage });
                              }
                            }}
                            className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-medium text-slate-700"
                          >
                            {pipelineStages.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>

                          {lead.stage === 'Won' && !lead.wonProjectId && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowConvertModal(lead);
                                setProjectNameInput(`${lead.companyName} Campaign`);
                                setProjectBudgetInput(lead.estimatedValue);
                              }}
                              className="text-[10px] text-emerald-700 font-bold bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-md flex items-center gap-1 border border-emerald-200 cursor-pointer"
                            >
                              <FolderPlus className="w-3 h-3" /> Convert
                            </button>
                          )}
                          {lead.wonProjectId && (
                            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3" /> Live
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROPOSALS & CONTRACTS */}
      {activeTab === 'proposals' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-2">Standard Agency Proposals</h3>
            <p className="text-xs text-slate-500 mb-4">Proposals under review by prospective partners</p>
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Safaricom Enterprise Cloud Blitz 2025
                  </h4>
                  <div className="text-[11px] text-slate-500">Proposal #OTP-PROP-24-08 · 4,200,000 ETB</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  Sent
                </span>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Ethiopian Airlines Cargo E-Commerce Documentary
                  </h4>
                  <div className="text-[11px] text-slate-500">Proposal #OTP-PROP-24-07 · 5,500,000 ETB</div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                  Negotiating
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-2">Monthly Retainer Agreements</h3>
            <p className="text-xs text-slate-500 mb-4">
              Active monthly contracts billed at General Accepted Price ({activeMonthLabel})
            </p>
            <div className="space-y-2.5">
              {activeClients.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-emerald-50/40 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClientLogoBadge name={c.companyName} logoUrl={c.logoUrl} size="sm" />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{c.companyName}</h4>
                      <div className="text-[11px] text-slate-500">
                        {c.clientId} · {c.contractValue.toLocaleString()} ETB / month ·{' '}
                        {formatPostingScheduleSummary(c.servicePackage)}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                    Monthly
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD LEAD */}
      {showAddLeadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Add New CRM Lead</h3>
              <button
                type="button"
                onClick={() => setShowAddLeadModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Company / Organization Name *</label>
                <input
                  type="text"
                  required
                  value={newLeadData.companyName}
                  onChange={(e) => setNewLeadData({ ...newLeadData, companyName: e.target.value })}
                  placeholder="e.g. Awash Wine SC"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={newLeadData.contactPerson}
                    onChange={(e) => setNewLeadData({ ...newLeadData, contactPerson: e.target.value })}
                    placeholder="e.g. Abebe Bikila"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Monthly Deal Value (ETB)</label>
                  <input
                    type="number"
                    value={newLeadData.estimatedValue}
                    onChange={(e) => setNewLeadData({ ...newLeadData, estimatedValue: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={newLeadData.email}
                    onChange={(e) => setNewLeadData({ ...newLeadData, email: e.target.value })}
                    placeholder="contact@company.com"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={newLeadData.phone}
                    onChange={(e) => setNewLeadData({ ...newLeadData, phone: e.target.value })}
                    placeholder="+251 911 ..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Lead Source</label>
                  <select
                    value={newLeadData.source}
                    onChange={(e) => setNewLeadData({ ...newLeadData, source: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden bg-white"
                  >
                    <option value="Executive Referral">Executive Referral</option>
                    <option value="Inbound Website">Inbound Website</option>
                    <option value="Cold Outreach">Cold Outreach</option>
                    <option value="Social Media Campaign">Social Media Campaign</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Initial Stage</label>
                  <select
                    value={newLeadData.stage}
                    onChange={(e) => setNewLeadData({ ...newLeadData, stage: e.target.value as LeadStage })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden bg-white"
                  >
                    {pipelineStages.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Notes &amp; Objectives</label>
                <textarea
                  rows={2}
                  value={newLeadData.notes}
                  onChange={(e) => setNewLeadData({ ...newLeadData, notes: e.target.value })}
                  placeholder="Key campaign goals, expected scope..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddLeadModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Create Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADMIN-ONLY ADD & EDIT CLIENT (POSTING SCHEDULE + AUTO/MANUAL ERP + ACCEPTED PRICE) */}
      {isAdminCanCreateClient && (
        <ClientOnboardingModal
          isOpen={showClientModal}
          onClose={() => {
            setShowClientModal(false);
            setEditingClient(null);
          }}
          employees={employees}
          actorRole={activeRole}
          actorName={activeActorName}
          editingClient={editingClient}
          existingSocialItems={socialHubItems}
          defaultStartDate={defaultModalStartDate}
          onCreateClientWithDistribution={createClientWithDistribution}
          onUpdateClientWithDistribution={updateClientWithDistribution}
          onNavigateToModule={(mod, sub) => navigateTo(mod, sub)}
        />
      )}

      {/* MODAL: CONVERT WON LEAD TO PROJECT */}
      {showConvertModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-emerald-600 mb-3">
              <div className="p-2 rounded-full bg-emerald-50">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Convert Won Deal to Project</h3>
                <p className="text-xs text-slate-500">Launch agency operations for this client</p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 mb-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Client:</span>
                <span className="font-bold text-slate-900">{showConvertModal.companyName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Deal Value:</span>
                <span className="font-bold text-emerald-600">
                  {showConvertModal.estimatedValue.toLocaleString()} ETB
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Project Name</label>
                <input
                  type="text"
                  value={projectNameInput}
                  onChange={(e) => setProjectNameInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Allocated Budget (ETB)</label>
                <input
                  type="number"
                  value={projectBudgetInput}
                  onChange={(e) => setProjectBudgetInput(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:border-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConvertModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 text-xs cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleConfirmConvert}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Launch Project</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLIENT DOSSIER MODAL */}
      {selectedClientDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3 min-w-0">
                <ClientLogoBadge
                  name={selectedClientDetail.companyName}
                  logoUrl={selectedClientDetail.logoUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-mono text-slate-400">{selectedClientDetail.clientId}</span>
                  <h3 className="text-base font-bold text-slate-900 truncate">{selectedClientDetail.companyName}</h3>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                {selectedClientDetail.status}
              </span>
            </div>

            <div className="py-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <div className="text-slate-400 text-[10px]">Contact Person</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedClientDetail.contactPerson}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <div className="text-slate-400 text-[10px]">Industry</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedClientDetail.industry}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <div className="text-slate-400 text-[10px]">Email</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedClientDetail.email}</div>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-xl">
                  <div className="text-slate-400 text-[10px]">Phone</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedClientDetail.phone}</div>
                </div>
              </div>

              <div className="p-3 bg-[#FCB713]/12 rounded-xl border border-[#FCB713]/40">
                <div className="text-[#545454] text-[10px] font-bold uppercase">
                  General Accepted Monthly Price
                </div>
                <div className="text-base font-bold font-mono text-[#1d1d1f] mt-0.5">
                  {selectedClientDetail.contractValue.toLocaleString()} ETB / month
                </div>
                <div className="text-[#545454] mt-0.5">
                  {selectedClientDetail.serviceType} ·{' '}
                  <span className="font-semibold text-[#1d1d1f]">
                    {formatPostingScheduleSummary(selectedClientDetail.servicePackage)}
                  </span>
                </div>
              </div>

              {selectedClientDetail.servicePackage && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#545454]">
                    Contracted Monthly Deliverables
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                    <div className="bg-white rounded-lg px-2 py-1 border border-slate-100">
                      <span className="text-[#545454]">Videos/mo:</span>{' '}
                      <span className="font-mono font-bold text-[#1d1d1f]">
                        {selectedClientDetail.servicePackage.videosPerMonth}
                      </span>
                    </div>
                    <div className="bg-white rounded-lg px-2 py-1 border border-slate-100">
                      <span className="text-[#545454]">Graphics/mo:</span>{' '}
                      <span className="font-mono font-bold text-[#1d1d1f]">
                        {selectedClientDetail.servicePackage.graphicsPerMonth}
                      </span>
                    </div>
                    <div className="bg-white rounded-lg px-2 py-1 border border-slate-100">
                      <span className="text-[#545454]">Websites:</span>{' '}
                      <span className="font-mono font-bold text-[#1d1d1f]">
                        {selectedClientDetail.servicePackage.websitesCount}
                      </span>
                    </div>
                    <div className="bg-white rounded-lg px-2 py-1 border border-slate-100">
                      <span className="text-[#545454]">Branding:</span>{' '}
                      <span className="font-mono font-bold text-[#1d1d1f]">
                        {selectedClientDetail.servicePackage.brandingPackagesCount}
                      </span>
                    </div>
                    <div className="bg-white rounded-lg px-2 py-1 border border-slate-100">
                      <span className="text-[#545454]">Ads:</span>{' '}
                      <span className="font-mono font-bold text-[#1d1d1f]">
                        {selectedClientDetail.servicePackage.adsCampaignsCount}
                      </span>
                    </div>
                    <div className="bg-white rounded-lg px-2 py-1 border border-slate-100">
                      <span className="text-[#545454]">Distribution:</span>{' '}
                      <span className="font-bold text-[#1d1d1f]">
                        {selectedClientDetail.servicePackage.distributionMode === 'manual' ? 'Manual' : 'Auto'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {selectedClientDetail.notes && (
                <div>
                  <div className="text-slate-500 font-semibold mb-1">Account Notes</div>
                  <p className="text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {selectedClientDetail.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap justify-end gap-2">
              {isAdminCanCreateClient && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedClientDetail;
                    setSelectedClientDetail(null);
                    openEditClientModal(target);
                  }}
                  className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-[#1d1d1f] font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Client</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const target = selectedClientDetail;
                  setSelectedClientDetail(null);
                  setReportModalClient(target);
                }}
                className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-900 font-semibold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{MONTH_SHORT_LABELS[selectedMonthIndex]} PDF Report</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedClientDetail.id;
                  setSelectedClientDetail(null);
                  navigateTo('smm', id);
                }}
                className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-900 font-semibold rounded-xl cursor-pointer"
              >
                Social Media Hub
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = selectedClientDetail.id;
                  setSelectedClientDetail(null);
                  navigateTo('projects', id);
                }}
                className="px-3.5 py-2 bg-[#FCB713] hover:bg-[#e5a40c] text-[#1d1d1f] font-bold rounded-xl cursor-pointer"
              >
                Projects &amp; Operations
              </button>
              <button
                type="button"
                onClick={() => setSelectedClientDetail(null)}
                className="px-3.5 py-2 bg-slate-900 text-white font-semibold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINTABLE MONTHLY CLIENT PROOF-OF-WORK REPORT MODAL */}
      {reportModalClient && (
        <ClientDeliverableReportModal
          client={reportModalClient}
          initialYear={selectedYear}
          initialMonthIndex={selectedMonthIndex}
          socialHubItems={socialHubItems}
          clientMonthlyQuotas={clientMonthlyQuotas}
          projects={projects}
          adCampaigns={adCampaigns}
          invoices={invoices}
          transactions={transactions}
          onClose={() => setReportModalClient(null)}
        />
      )}
    </div>
  );
};
