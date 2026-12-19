import {
  AdCampaign,
  Client,
  ClientMonthlyQuota,
  Invoice,
  Project,
  SocialHubItem,
  Transaction,
  UserRole,
  WorkflowStage
} from '../types';
import {
  buildClientDistributionPlan,
  ClientDistributionPlan,
  ClientDistributionResult,
  createDefaultServicePackage
} from './clientDistribution';
import {
  calculateClientMonthKPIs,
  matchesYearMonth,
  MONTH_FULL_LABELS
} from './socialMediaHub';
import { Employee } from '../types';

export const FIRST_PASS_QC_BONUS_POINTS = 50;

// ============================================================================
// 1. FIRST-PASS SUPERVISOR QC REWARD AUTOMATION
// ============================================================================
export function shouldAwardFirstPassQCBonus(stage: WorkflowStage): boolean {
  return Boolean(stage.qcGate && (stage.revisionCount || 0) === 0);
}

// ============================================================================
// 2. CLIENT PROFITABILITY ENGINE
// ============================================================================
export interface ClientProfitabilityRecord {
  clientId: string;
  companyName: string;
  contractValue: number;
  invoicedTotal: number;
  collectedRevenue: number;
  outstandingReceivables: number;
  projectSpend: number;
  adSpend: number;
  directExpenses: number;
  totalCosts: number;
  netProfit: number;
  marginPercent: number;
  health: 'Healthy' | 'Watch' | 'At Risk';
  activeProjectsCount: number;
}

export function calculateClientProfitability(params: {
  client: Client;
  projects: Project[];
  invoices: Invoice[];
  adCampaigns: AdCampaign[];
  transactions: Transaction[];
}): ClientProfitabilityRecord {
  const { client, projects, invoices, adCampaigns, transactions } = params;

  const clientProjects = projects.filter((p) => p.clientId === client.id);
  const clientInvoices = invoices.filter((i) => i.clientId === client.id);
  const clientAds = adCampaigns.filter((c) => c.clientId === client.id);

  const invoicedTotal = clientInvoices.reduce((s, i) => s + (i.total || 0), 0);
  const collectedRevenue = clientInvoices.reduce((s, i) => s + (i.paidAmount || 0), 0);
  const outstandingReceivables = clientInvoices.reduce(
    (s, i) => s + (i.status === 'Paid' ? 0 : i.balance ?? Math.max(0, (i.total || 0) - (i.paidAmount || 0))),
    0
  );

  const projectSpend = clientProjects.reduce((s, p) => s + (p.spent || 0), 0);
  const adSpend = clientAds.reduce((s, c) => s + (c.actualSpend || 0), 0);

  const lowerName = client.companyName.toLowerCase();
  const directExpenses = transactions
    .filter(
      (t) =>
        t.type === 'Expense' &&
        !t.isReversal &&
        `${t.sourceOrClient} ${t.details} ${t.description}`.toLowerCase().includes(lowerName)
    )
    .reduce((s, t) => s + (t.cashAmount || 0) + (t.bankAmount || 0), 0);

  const revenueBasis = Math.max(client.contractValue || 0, invoicedTotal, collectedRevenue);
  const totalCosts = projectSpend + adSpend + directExpenses;
  const netProfit = revenueBasis - totalCosts;
  const marginPercent =
    revenueBasis > 0 ? Number(((netProfit / revenueBasis) * 100).toFixed(1)) : 0;

  const health: ClientProfitabilityRecord['health'] =
    marginPercent >= 35 ? 'Healthy' : marginPercent >= 15 ? 'Watch' : 'At Risk';

  return {
    clientId: client.id,
    companyName: client.companyName,
    contractValue: client.contractValue || 0,
    invoicedTotal,
    collectedRevenue,
    outstandingReceivables,
    projectSpend,
    adSpend,
    directExpenses,
    totalCosts,
    netProfit,
    marginPercent,
    health,
    activeProjectsCount: clientProjects.filter((p) => !p.isArchived && p.status === 'Active').length
  };
}

// ============================================================================
// 3. CROSS-CLIENT OVERDUE STAGE & QC BOTTLENECK SCANNER
// ============================================================================
export type BottleneckKind = 'OVERDUE_STAGE' | 'QC_GATE_BOTTLENECK' | 'REVISION_LOOP';

export interface OperationsBottleneckAlert {
  id: string;
  kind: BottleneckKind;
  severity: 'High' | 'Medium';
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  stageId: string;
  stageName: string;
  roleTitle: UserRole;
  assigneeName: string;
  dueDate: string;
  daysOverdue: number;
  summary: string;
}

const TERMINAL_STAGE_STATUSES = new Set([
  'Approved',
  'Approved (100% Confirmed)',
  'Published',
  'Delivered'
]);

export function scanOperationsBottlenecks(params: {
  projects: Project[];
  clients: Client[];
  referenceDate?: Date;
}): OperationsBottleneckAlert[] {
  const { projects, clients } = params;
  const ref = params.referenceDate ?? new Date();
  const refUtc = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());

  const alerts: OperationsBottleneckAlert[] = [];

  for (const project of projects) {
    if (project.isArchived || project.status === 'Completed' || project.status === 'Cancelled') {
      continue;
    }
    const clientName =
      clients.find((c) => c.id === project.clientId)?.companyName || 'Agency Client';

    for (const stage of project.workflowStages || []) {
      if (TERMINAL_STAGE_STATUSES.has(stage.status)) continue;

      const parsedDue = stage.dueDate ? new Date(`${stage.dueDate}T00:00:00Z`) : null;
      const daysOverdue =
        parsedDue && !Number.isNaN(parsedDue.getTime())
          ? Math.floor((refUtc - parsedDue.getTime()) / (24 * 60 * 60 * 1000))
          : 0;

      const assigneeName = stage.assigneeName || stage.roleTitle;

      if (stage.status === 'Confirmed - Pending QC') {
        alerts.push({
          id: `bn-qc-${project.id}-${stage.id}`,
          kind: 'QC_GATE_BOTTLENECK',
          severity: daysOverdue > 0 ? 'High' : 'Medium',
          clientId: project.clientId,
          clientName,
          projectId: project.id,
          projectName: project.name,
          stageId: stage.id,
          stageName: stage.name,
          roleTitle: 'Production Supervisor',
          assigneeName: 'Production Supervisor',
          dueDate: stage.dueDate,
          daysOverdue: Math.max(0, daysOverdue),
          summary: `${clientName} · ${project.name} (${stage.name}) is awaiting Supervisor QC approval.`
        });
      } else if (stage.status === 'Revision Needed') {
        alerts.push({
          id: `bn-rev-${project.id}-${stage.id}`,
          kind: 'REVISION_LOOP',
          severity: (stage.revisionCount || 0) >= 2 || daysOverdue > 0 ? 'High' : 'Medium',
          clientId: project.clientId,
          clientName,
          projectId: project.id,
          projectName: project.name,
          stageId: stage.id,
          stageName: stage.name,
          roleTitle: stage.roleTitle,
          assigneeName,
          dueDate: stage.dueDate,
          daysOverdue: Math.max(0, daysOverdue),
          summary: `${clientName} · ${project.name} (${stage.name}) needs revision #${Math.max(1, stage.revisionCount || 1)} by ${assigneeName}.`
        });
      } else if (daysOverdue > 0 && (stage.status === 'In Progress' || stage.status === 'Not Started')) {
        alerts.push({
          id: `bn-ovd-${project.id}-${stage.id}`,
          kind: 'OVERDUE_STAGE',
          severity: daysOverdue >= 3 ? 'High' : 'Medium',
          clientId: project.clientId,
          clientName,
          projectId: project.id,
          projectName: project.name,
          stageId: stage.id,
          stageName: stage.name,
          roleTitle: stage.roleTitle,
          assigneeName,
          dueDate: stage.dueDate,
          daysOverdue,
          summary: `${clientName} · ${project.name} (${stage.name}) is ${daysOverdue}d overdue (owner: ${assigneeName}).`
        });
      }
    }
  }

  return alerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'High' ? -1 : 1;
    return b.daysOverdue - a.daysOverdue;
  });
}

export function formatBottleneckChatAlert(alerts: OperationsBottleneckAlert[]): string {
  if (alerts.length === 0) {
    return 'Operations Radar Check: Zero overdue stages or QC bottlenecks across active clients.';
  }
  const top = alerts.slice(0, 5);
  const lines = [
    `Operations Bottleneck Alert (${alerts.length} item${alerts.length === 1 ? '' : 's'} need action):`,
    ...top.map((a, idx) => `${idx + 1}. [${a.kind.replace(/_/g, ' ')}] ${a.summary}`)
  ];
  if (alerts.length > top.length) {
    lines.push(`...and ${alerts.length - top.length} more item(s) in Projects & Operations.`);
  }
  return lines.join('\n');
}

// ============================================================================
// 4. ONE-CLICK MONTHLY RETAINER ROLLOVER
// ============================================================================
export function getNextMonthYear(referenceDate: Date = new Date()): {
  year: number;
  monthIndex: number;
  startDateISO: string;
  label: string;
} {
  const next = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() + 1, 1));
  const year = next.getUTCFullYear();
  const monthIndex = next.getUTCMonth();
  const mm = String(monthIndex + 1).padStart(2, '0');
  return {
    year,
    monthIndex,
    startDateISO: `${year}-${mm}-01`,
    label: `${MONTH_FULL_LABELS[monthIndex]} ${year}`
  };
}

export function buildMonthlyRetainerRolloverPlan(params: {
  client: Client;
  existingQuota?: ClientMonthlyQuota;
  actorRole: UserRole;
  actorName: string;
  employees: Employee[];
  targetYear: number;
  targetMonthIndex: number;
  includeInvoice: boolean;
  now?: Date;
}): ClientDistributionResult {
  const { client, existingQuota, targetYear, targetMonthIndex, includeInvoice } = params;
  const mm = String(targetMonthIndex + 1).padStart(2, '0');
  const startDate = `${targetYear}-${mm}-01`;

  const basePkg = client.servicePackage || createDefaultServicePackage(params.now);
  const videosPerMonth = existingQuota?.videosQuota ?? basePkg.videosPerMonth;
  const graphicsPerMonth = existingQuota?.graphicsQuota ?? basePkg.graphicsPerMonth;

  // Monthly rollover renews recurring deliverables (Videos, Graphics, SMM, Ads, Copy) without rebuilding one-off Websites/Branding
  const rolloverPkg = {
    ...basePkg,
    videosPerMonth,
    graphicsPerMonth,
    websitesCount: 0,
    brandingPackagesCount: 0,
    generateRetainerInvoice: includeInvoice,
    startDate
  };

  const res = buildClientDistributionPlan({
    actorRole: params.actorRole,
    actorName: params.actorName,
    clientDraft: {
      clientId: client.clientId,
      companyName: client.companyName,
      contactPerson: client.contactPerson,
      phone: client.phone,
      email: client.email,
      industry: client.industry,
      address: client.address,
      assignedAccountManagerId: client.assignedAccountManagerId,
      contractValue: client.contractValue,
      serviceType: client.serviceType,
      status: client.status,
      notes: client.notes
    },
    servicePackage: rolloverPkg,
    employees: params.employees,
    now: params.now
  });

  if (!res.ok) return res;

  // Re-point generated records cleanly to the existing client.id (do not duplicate Client record)
  const monthLabel = `${MONTH_FULL_LABELS[targetMonthIndex]} ${targetYear}`;
  const plan: ClientDistributionPlan = {
    ...res.plan,
    client: {
      ...client,
      servicePackage: client.servicePackage || rolloverPkg
    },
    projects: res.plan.projects.map((p) => ({
      ...p,
      clientId: client.id,
      name: `${p.name} (${monthLabel})`
    })),
    monthlyQuota: res.plan.monthlyQuota
      ? { ...res.plan.monthlyQuota, clientId: client.id }
      : null,
    socialHubItems: res.plan.socialHubItems.map((item) => ({
      ...item,
      clientId: client.id
    })),
    contentAssets: res.plan.contentAssets.map((a) => ({
      ...a,
      clientId: client.id
    })),
    adCampaigns: res.plan.adCampaigns.map((c) => ({
      ...c,
      clientId: client.id,
      name: `${c.name} (${monthLabel})`
    })),
    invoice: res.plan.invoice
      ? {
          ...res.plan.invoice,
          clientId: client.id
        }
      : null,
    feedEntries: res.plan.feedEntries.map((f) => ({
      ...f,
      clientId: client.id,
      itemTitle: `${client.companyName} · ${monthLabel} Retainer Rollover`,
      summary: `Rolled over ${videosPerMonth} videos & ${graphicsPerMonth} graphics for ${monthLabel}.`
    }))
  };

  return { ok: true, plan };
}

// ============================================================================
// 5. MONTHLY CLIENT PROOF-OF-WORK & DELIVERABLE REPORT BUILDER
// ============================================================================
export interface ClientMonthlyReportData {
  client: Client;
  monthLabel: string;
  year: number;
  monthIndex: number;
  videosQuota: number;
  videosPosted: number;
  graphicsQuota: number;
  graphicsPosted: number;
  inProductionCount: number;
  readyToPostCount: number;
  overallCompletionPct: number;
  publishedItems: SocialHubItem[];
  inProgressItems: SocialHubItem[];
  projects: Project[];
  adCampaigns: AdCampaign[];
  totalAdSpend: number;
  totalAdLeads: number;
  totalAdRevenue: number;
  blendedRoas: number;
  invoices: Invoice[];
  totalInvoiced: number;
  totalPaid: number;
  remainingBalance: number;
  profitability: ClientProfitabilityRecord;
}

export function buildClientMonthlyReportData(params: {
  client: Client;
  year: number;
  monthIndex: number;
  socialHubItems: SocialHubItem[];
  clientMonthlyQuotas: ClientMonthlyQuota[];
  projects: Project[];
  adCampaigns: AdCampaign[];
  invoices: Invoice[];
  transactions: Transaction[];
}): ClientMonthlyReportData {
  const {
    client,
    year,
    monthIndex,
    socialHubItems,
    clientMonthlyQuotas,
    projects,
    adCampaigns,
    invoices,
    transactions
  } = params;

  const quota = clientMonthlyQuotas.find((q) => q.clientId === client.id) || {
    clientId: client.id,
    videosQuota: client.servicePackage?.videosPerMonth || 0,
    graphicsQuota: client.servicePackage?.graphicsPerMonth || 0
  };

  const kpis = calculateClientMonthKPIs(socialHubItems, quota, client.id, year, monthIndex);
  const monthItems = socialHubItems
    .filter((i) => i.clientId === client.id && matchesYearMonth(i.scheduledDate, year, monthIndex))
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  const publishedItems = monthItems.filter((i) => i.status === 'Posted Successfully');
  const inProgressItems = monthItems.filter((i) => i.status !== 'Posted Successfully');

  const totalTarget = kpis.videos.total + kpis.graphics.total;
  const totalPosted = kpis.videos.posted + kpis.graphics.posted;
  const overallCompletionPct =
    totalTarget > 0 ? Math.min(100, Math.round((totalPosted / totalTarget) * 100)) : 0;

  const clientProjects = projects.filter((p) => p.clientId === client.id);
  const clientAds = adCampaigns.filter((c) => c.clientId === client.id);
  const clientInvoices = invoices.filter((i) => i.clientId === client.id);

  const totalAdSpend = clientAds.reduce((s, c) => s + (c.actualSpend || 0), 0);
  const totalAdLeads = clientAds.reduce((s, c) => s + (c.leads || 0), 0);
  const totalAdRevenue = clientAds.reduce((s, c) => s + (c.revenueGenerated || 0), 0);
  const blendedRoas = totalAdSpend > 0 ? Number((totalAdRevenue / totalAdSpend).toFixed(2)) : 0;

  const profitability = calculateClientProfitability({
    client,
    projects,
    invoices,
    adCampaigns,
    transactions
  });

  return {
    client,
    monthLabel: `${MONTH_FULL_LABELS[monthIndex]} ${year}`,
    year,
    monthIndex,
    videosQuota: kpis.videos.total,
    videosPosted: kpis.videos.posted,
    graphicsQuota: kpis.graphics.total,
    graphicsPosted: kpis.graphics.posted,
    inProductionCount: kpis.inProduction,
    readyToPostCount: kpis.readyToPost,
    overallCompletionPct,
    publishedItems,
    inProgressItems,
    projects: clientProjects,
    adCampaigns: clientAds,
    totalAdSpend,
    totalAdLeads,
    totalAdRevenue,
    blendedRoas,
    invoices: clientInvoices,
    totalInvoiced: profitability.invoicedTotal,
    totalPaid: profitability.collectedRevenue,
    remainingBalance: profitability.outstandingReceivables,
    profitability
  };
}
