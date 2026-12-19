import {
  AdCampaign,
  AdPlatform,
  AppModule,
  Client,
  ClientDistributionSummary,
  ClientMonthlyQuota,
  ClientOperationsFeedEntry,
  ClientPostingSchedule,
  ClientServicePackage,
  ContentAsset,
  Employee,
  Invoice,
  ManualDistributionModules,
  ManualPostingSlot,
  NotificationItem,
  OperationRoleCode,
  Project,
  ServiceLine,
  SMMPlatform,
  SocialHubItem,
  Task,
  UserRole
} from '../types';
import { createWorkflowStagesForServiceLine } from './operationsWorkflow';
import { canCreateClient } from './rbac';
import { getDaysInMonth } from './socialMediaHub';

export const SERVICE_UNIT_RATES_ETB = {
  videoPerUnit: 45000,
  graphicPerUnit: 12000,
  websitePerProject: 350000,
  brandingPerPackage: 280000,
  smmRetainerBase: 80000,
  adsManagementPerCampaign: 65000,
  copyPackPerUnit: 35000
} as const;

export const ALL_SMM_PLATFORMS: SMMPlatform[] = [
  'Instagram',
  'TikTok',
  'Facebook',
  'LinkedIn',
  'YouTube'
];

export const ALL_AD_PLATFORMS: AdPlatform[] = [
  'Meta Ads',
  'Google Ads',
  'TikTok Ads',
  'LinkedIn Ads',
  'Instagram',
  'Facebook'
];

const POSTING_TIME_SLOTS = ['09:30 AM', '11:00 AM', '01:30 PM', '03:00 PM', '05:30 PM', '07:00 PM'];

export const WEEKDAY_OPTIONS: Array<{ day: number; short: string; label: string }> = [
  { day: 1, short: 'Mon', label: 'Monday' },
  { day: 2, short: 'Tue', label: 'Tuesday' },
  { day: 3, short: 'Wed', label: 'Wednesday' },
  { day: 4, short: 'Thu', label: 'Thursday' },
  { day: 5, short: 'Fri', label: 'Friday' },
  { day: 6, short: 'Sat', label: 'Saturday' },
  { day: 0, short: 'Sun', label: 'Sunday' }
];

export const DEFAULT_MANUAL_MODULES: ManualDistributionModules = {
  projects: true,
  smm: true,
  advertising: true,
  tasks: true,
  finance: true
};

export function resolveEffectiveModules(pkg: ClientServicePackage): ManualDistributionModules {
  if (pkg.distributionMode !== 'manual') {
    return { ...DEFAULT_MANUAL_MODULES };
  }
  return {
    ...DEFAULT_MANUAL_MODULES,
    ...(pkg.manualModules || {})
  };
}

export function generateAutoPostingSlots(params: {
  companyName?: string;
  videosPerMonth: number;
  graphicsPerMonth: number;
  smmPlatforms: SMMPlatform[];
  startDate: string;
  daysOfWeek?: number[];
  defaultTime?: string;
  seedPrefix?: string;
}): ManualPostingSlot[] {
  const videosCount = Math.max(0, Math.min(30, Math.floor(params.videosPerMonth || 0)));
  const graphicsCount = Math.max(0, Math.min(40, Math.floor(params.graphicsPerMonth || 0)));
  const totalSlots = videosCount + graphicsCount;
  if (totalSlots === 0) return [];

  const platforms: SMMPlatform[] =
    params.smmPlatforms && params.smmPlatforms.length > 0 ? params.smmPlatforms : ['Instagram'];
  const parsedStart = new Date(`${params.startDate}T00:00:00Z`);
  const fallbackNow = new Date();
  const targetYear = Number.isNaN(parsedStart.getTime())
    ? fallbackNow.getUTCFullYear()
    : parsedStart.getUTCFullYear();
  const targetMonthIndex = Number.isNaN(parsedStart.getTime())
    ? fallbackNow.getUTCMonth()
    : parsedStart.getUTCMonth();
  const daysInMonth = getDaysInMonth(targetYear, targetMonthIndex);
  const monthStr = String(targetMonthIndex + 1).padStart(2, '0');

  const validDaysOfWeek = Array.isArray(params.daysOfWeek)
    ? Array.from(new Set(params.daysOfWeek.filter((d) => d >= 0 && d <= 6)))
    : [];

  // Build candidate day numbers matching preferred weekdays inside the target month
  const matchingDayNumbers: number[] = [];
  if (validDaysOfWeek.length > 0) {
    for (let day = 1; day <= daysInMonth; day++) {
      const dow = new Date(Date.UTC(targetYear, targetMonthIndex, day)).getUTCDay();
      if (validDaysOfWeek.includes(dow)) {
        matchingDayNumbers.push(day);
      }
    }
  }

  // Interleave Videos and Graphics cleanly
  const slotQueue: Array<{ type: 'Video' | 'Graphic'; indexInType: number }> = [];
  const maxLen = Math.max(videosCount, graphicsCount);
  for (let i = 1; i <= maxLen; i++) {
    if (i <= videosCount) slotQueue.push({ type: 'Video', indexInType: i });
    if (i <= graphicsCount) slotQueue.push({ type: 'Graphic', indexInType: i });
  }

  const labelBase = (params.companyName || '').trim() || 'Client';
  const timeValue = params.defaultTime?.trim();
  const prefix = params.seedPrefix || 'slot';

  return slotQueue.map((slot, idx) => {
    let dayNumber: number;
    if (matchingDayNumbers.length > 0) {
      if (slotQueue.length <= matchingDayNumbers.length) {
        const pickIdx = Math.min(
          matchingDayNumbers.length - 1,
          Math.floor((idx * matchingDayNumbers.length) / slotQueue.length)
        );
        dayNumber = matchingDayNumbers[pickIdx];
      } else {
        dayNumber = matchingDayNumbers[idx % matchingDayNumbers.length];
      }
    } else {
      dayNumber = Math.min(
        daysInMonth,
        Math.max(1, Math.floor((idx * daysInMonth) / slotQueue.length) + 1)
      );
    }

    const scheduledDate = `${targetYear}-${monthStr}-${String(dayNumber).padStart(2, '0')}`;
    const platform = platforms[idx % platforms.length] || 'Instagram';
    const scheduledTime = timeValue || POSTING_TIME_SLOTS[idx % POSTING_TIME_SLOTS.length];
    const title =
      slot.type === 'Video'
        ? `${labelBase} Video #${slot.indexInType}`
        : `${labelBase} Graphic #${slot.indexInType}`;

    return {
      id: `${prefix}-${idx + 1}`,
      title,
      contentType: slot.type,
      platform,
      scheduledDate,
      scheduledTime
    };
  });
}

export function formatPostingScheduleSummary(pkg?: ClientServicePackage): string {
  if (!pkg) return 'Not scheduled';
  const mode = pkg.distributionMode === 'manual' ? 'Manual' : 'Auto';
  const schedule: ClientPostingSchedule | undefined = pkg.postingSchedule;
  if (mode === 'Manual' && schedule?.customSlots && schedule.customSlots.length > 0) {
    return `Manual · ${schedule.customSlots.length} custom slot${schedule.customSlots.length === 1 ? '' : 's'}`;
  }
  const days = schedule?.daysOfWeek?.length ? schedule.daysOfWeek : [1, 3, 5];
  const dayNames = WEEKDAY_OPTIONS.filter((w) => days.includes(w.day)).map((w) => w.short);
  const timeStr = schedule?.defaultTime?.trim() || '10:00 AM';
  return `${dayNames.join('/')} · ${timeStr} · ${mode}`;
}

export function createDefaultServicePackage(now: Date = new Date()): ClientServicePackage {
  return {
    videosPerMonth: 4,
    graphicsPerMonth: 8,
    websitesCount: 0,
    brandingPackagesCount: 0,
    smmEnabled: true,
    smmPlatforms: ['Instagram', 'TikTok'],
    smmDurationMonths: 6,
    adsCampaignsCount: 0,
    monthlyAdBudget: 150000,
    adPlatforms: ['Meta Ads'],
    copywritingPacksPerMonth: 1,
    generateRetainerInvoice: true,
    startDate: now.toISOString().split('T')[0],
    distributionMode: 'auto',
    postingSchedule: {
      daysOfWeek: [1, 3, 5],
      defaultTime: '10:00 AM',
      customSlots: []
    },
    manualModules: { ...DEFAULT_MANUAL_MODULES }
  };
}

export interface PackageLineEstimate {
  key: string;
  label: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export function estimatePackageContractValue(pkg: ClientServicePackage): {
  total: number;
  items: PackageLineEstimate[];
} {
  const items: PackageLineEstimate[] = [];

  if (pkg.videosPerMonth > 0) {
    items.push({
      key: 'video',
      label: `Video Production (${pkg.videosPerMonth} videos/month)`,
      quantity: pkg.videosPerMonth,
      unitPrice: SERVICE_UNIT_RATES_ETB.videoPerUnit,
      amount: pkg.videosPerMonth * SERVICE_UNIT_RATES_ETB.videoPerUnit
    });
  }
  if (pkg.graphicsPerMonth > 0) {
    items.push({
      key: 'graphics',
      label: `Graphics Design (${pkg.graphicsPerMonth} designs/month)`,
      quantity: pkg.graphicsPerMonth,
      unitPrice: SERVICE_UNIT_RATES_ETB.graphicPerUnit,
      amount: pkg.graphicsPerMonth * SERVICE_UNIT_RATES_ETB.graphicPerUnit
    });
  }
  if (pkg.websitesCount > 0) {
    items.push({
      key: 'website',
      label: `Website Development (${pkg.websitesCount} site${pkg.websitesCount === 1 ? '' : 's'})`,
      quantity: pkg.websitesCount,
      unitPrice: SERVICE_UNIT_RATES_ETB.websitePerProject,
      amount: pkg.websitesCount * SERVICE_UNIT_RATES_ETB.websitePerProject
    });
  }
  if (pkg.brandingPackagesCount > 0) {
    items.push({
      key: 'branding',
      label: `Branding & Visual Identity (${pkg.brandingPackagesCount} package${pkg.brandingPackagesCount === 1 ? '' : 's'})`,
      quantity: pkg.brandingPackagesCount,
      unitPrice: SERVICE_UNIT_RATES_ETB.brandingPerPackage,
      amount: pkg.brandingPackagesCount * SERVICE_UNIT_RATES_ETB.brandingPerPackage
    });
  }
  if (pkg.smmEnabled) {
    items.push({
      key: 'smm',
      label: `Social Media Management (${pkg.smmPlatforms.length || 1} channel${(pkg.smmPlatforms.length || 1) === 1 ? '' : 's'})`,
      quantity: 1,
      unitPrice: SERVICE_UNIT_RATES_ETB.smmRetainerBase,
      amount: SERVICE_UNIT_RATES_ETB.smmRetainerBase
    });
  }
  if (pkg.adsCampaignsCount > 0) {
    items.push({
      key: 'ads',
      label: `Paid Ads Management (${pkg.adsCampaignsCount} campaign${pkg.adsCampaignsCount === 1 ? '' : 's'})`,
      quantity: pkg.adsCampaignsCount,
      unitPrice: SERVICE_UNIT_RATES_ETB.adsManagementPerCampaign,
      amount: pkg.adsCampaignsCount * SERVICE_UNIT_RATES_ETB.adsManagementPerCampaign
    });
  }
  if (pkg.copywritingPacksPerMonth > 0) {
    items.push({
      key: 'copy',
      label: `Content Strategy & Copywriting (${pkg.copywritingPacksPerMonth} pack${pkg.copywritingPacksPerMonth === 1 ? '' : 's'}/mo)`,
      quantity: pkg.copywritingPacksPerMonth,
      unitPrice: SERVICE_UNIT_RATES_ETB.copyPackPerUnit,
      amount: pkg.copywritingPacksPerMonth * SERVICE_UNIT_RATES_ETB.copyPackPerUnit
    });
  }

  const total = items.reduce((sum, item) => sum + item.amount, 0);
  return { total, items };
}

export function summarizeServicePackageLabel(pkg: ClientServicePackage): string {
  const parts: string[] = [];
  if (pkg.videosPerMonth > 0) parts.push(`${pkg.videosPerMonth} Videos/mo`);
  if (pkg.graphicsPerMonth > 0) parts.push(`${pkg.graphicsPerMonth} Graphics/mo`);
  if (pkg.websitesCount > 0) parts.push(`${pkg.websitesCount} Website${pkg.websitesCount > 1 ? 's' : ''}`);
  if (pkg.brandingPackagesCount > 0) parts.push(`${pkg.brandingPackagesCount} Branding`);
  if (pkg.smmEnabled) parts.push(`SMM (${Math.max(1, pkg.smmPlatforms.length)} ch)`);
  if (pkg.adsCampaignsCount > 0) parts.push(`${pkg.adsCampaignsCount} Ads`);
  if (pkg.copywritingPacksPerMonth > 0) parts.push(`${pkg.copywritingPacksPerMonth} Copy Pack${pkg.copywritingPacksPerMonth > 1 ? 's' : ''}`);
  return parts.length > 0 ? parts.join(' · ') : 'Custom Retainer';
}

export interface DistributionPreviewItem {
  module: AppModule;
  moduleLabel: string;
  headline: string;
  detail: string;
  rolesNotified: string[];
}

export function previewClientDistribution(
  pkg: ClientServicePackage,
  contractValue: number
): {
  totalProjects: number;
  totalScheduledPosts: number;
  totalAdCampaigns: number;
  totalTasks: number;
  hasInvoice: boolean;
  items: DistributionPreviewItem[];
} {
  const effectiveModules = resolveEffectiveModules(pkg);
  const items: DistributionPreviewItem[] = [];
  let totalProjects = 0;
  let totalTasks = 0;

  const opsLines: string[] = [];
  const opsRoles = new Set<string>(['Production Supervisor']);

  if (effectiveModules.projects) {
    if (pkg.videosPerMonth > 0) {
      totalProjects += 1;
      if (effectiveModules.tasks) totalTasks += 3;
      opsLines.push(`Video Production (${pkg.videosPerMonth}/mo)`);
      opsRoles.add('Content Developer (Video)');
      opsRoles.add('Cinematographer');
      opsRoles.add('Video Editor');
    }
    if (pkg.graphicsPerMonth > 0) {
      totalProjects += 1;
      if (effectiveModules.tasks) totalTasks += 2;
      opsLines.push(`Graphics (${pkg.graphicsPerMonth}/mo)`);
      opsRoles.add('Graphic Designer');
      opsRoles.add('Brand Strategist');
    }
    if (pkg.websitesCount > 0) {
      totalProjects += pkg.websitesCount;
      if (effectiveModules.tasks) totalTasks += pkg.websitesCount * 2;
      opsLines.push(`Website Dev (×${pkg.websitesCount})`);
      opsRoles.add('Web Developer');
    }
    if (pkg.brandingPackagesCount > 0) {
      totalProjects += pkg.brandingPackagesCount;
      if (effectiveModules.tasks) totalTasks += pkg.brandingPackagesCount * 2;
      opsLines.push(`Branding (×${pkg.brandingPackagesCount})`);
      opsRoles.add('Brand Strategist');
      opsRoles.add('Graphic Designer');
    }
    if (pkg.adsCampaignsCount > 0) {
      totalProjects += 1;
      if (effectiveModules.tasks) totalTasks += 1;
      opsLines.push(`Ads Management (${pkg.adsCampaignsCount} campaigns)`);
      opsRoles.add('Ads Specialist');
    }
  }
  if (effectiveModules.tasks && pkg.copywritingPacksPerMonth > 0) {
    totalTasks += 1;
    opsRoles.add('Brand Strategist');
  }

  if (totalProjects > 0) {
    items.push({
      module: 'projects',
      moduleLabel: 'Projects & Operations',
      headline: `${totalProjects} multi-stage workflow project${totalProjects === 1 ? '' : 's'}`,
      detail: opsLines.join(' · '),
      rolesNotified: Array.from(opsRoles)
    });
  }

  const isManualCustomSlots =
    pkg.distributionMode === 'manual' &&
    Array.isArray(pkg.postingSchedule?.customSlots) &&
    (pkg.postingSchedule?.customSlots?.length ?? 0) > 0;
  const totalScheduledPosts = effectiveModules.smm
    ? isManualCustomSlots
      ? pkg.postingSchedule!.customSlots!.length
      : pkg.videosPerMonth + pkg.graphicsPerMonth
    : 0;

  if (effectiveModules.smm && (pkg.smmEnabled || totalScheduledPosts > 0)) {
    const platforms = pkg.smmPlatforms.length > 0 ? pkg.smmPlatforms.join(', ') : 'Instagram';
    if (effectiveModules.tasks && pkg.smmEnabled) totalTasks += 1;
    items.push({
      module: 'smm',
      moduleLabel: 'Social Media Hub',
      headline: `Monthly quota (${pkg.videosPerMonth}V / ${pkg.graphicsPerMonth}G) & ${totalScheduledPosts} calendar slot${totalScheduledPosts === 1 ? '' : 's'}`,
      detail: `${formatPostingScheduleSummary(pkg)} across ${platforms}`,
      rolesNotified: ['Social Media Manager', 'Production Supervisor']
    });
  }

  const totalAdCampaigns = effectiveModules.advertising ? pkg.adsCampaignsCount : 0;
  if (totalAdCampaigns > 0) {
    const adPlatforms = pkg.adPlatforms.length > 0 ? pkg.adPlatforms.join(', ') : 'Meta Ads';
    items.push({
      module: 'advertising',
      moduleLabel: 'Advertising & Media Buying',
      headline: `${totalAdCampaigns} paid ad campaign${totalAdCampaigns === 1 ? '' : 's'}`,
      detail: `${pkg.monthlyAdBudget.toLocaleString()} ETB media spend split across ${adPlatforms}`,
      rolesNotified: ['Ads Specialist', 'Media Buyer']
    });
  }

  const hasInvoice = Boolean(effectiveModules.finance && pkg.generateRetainerInvoice && contractValue > 0);
  if (hasInvoice) {
    items.push({
      module: 'finance',
      moduleLabel: 'Finance & Receivables',
      headline: `Monthly agreed retainer invoice (${contractValue.toLocaleString()} ETB)`,
      detail: 'Billed directly at General Accepted Price in Accounts Receivable',
      rolesNotified: ['Finance Manager']
    });
  }

  return {
    totalProjects,
    totalScheduledPosts,
    totalAdCampaigns,
    totalTasks,
    hasInvoice,
    items
  };
}

export function resolveStageAssigneesFromEmployees(
  employees: Employee[]
): Partial<Record<OperationRoleCode, { id: string; name: string }>> {
  const findByMatch = (keywords: string[], fallbackDept?: string): { id: string; name: string } | undefined => {
    const lowerMatch = employees.find((e) => {
      const hay = `${e.position} ${e.department}`.toLowerCase();
      return keywords.some((kw) => hay.includes(kw));
    });
    if (lowerMatch) return { id: lowerMatch.id, name: lowerMatch.fullName };
    if (fallbackDept) {
      const deptMatch = employees.find((e) => e.department === fallbackDept);
      if (deptMatch) return { id: deptMatch.id, name: deptMatch.fullName };
    }
    return employees[0] ? { id: employees[0].id, name: employees[0].fullName } : undefined;
  };

  return {
    'ROL-01': findByMatch(['supervisor', 'director', 'operations', 'project'], 'Management'),
    'ROL-02': findByMatch(['content', 'script', 'video'], 'Video Production'),
    'ROL-03': findByMatch(['cinematograph', 'camera', 'director', 'video'], 'Video Production'),
    'ROL-04': findByMatch(['editor', 'post', 'video'], 'Video Production'),
    'ROL-05': findByMatch(['design', 'graphic', 'art', 'creative'], 'Creative & Design'),
    'ROL-06': findByMatch(['web', 'developer', 'engineer'], 'Creative & Design'),
    'ROL-07': findByMatch(['brand', 'strateg', 'marketing'], 'Marketing'),
    'ROL-08': findByMatch(['ads', 'media buyer', 'performance', 'advertis'], 'Advertising'),
    'ROL-16': findByMatch(['social media', 'smm', 'community'], 'Marketing')
  };
}

export interface ClientOnboardingDraft {
  clientId?: string;
  companyName: string;
  logoUrl?: string;
  contactPerson: string;
  phone: string;
  email: string;
  industry: string;
  address: string;
  assignedAccountManagerId: string;
  contractValue: number;
  serviceType?: string;
  status?: Client['status'];
  notes?: string;
}

export interface ClientDistributionInput {
  actorRole: UserRole;
  actorName: string;
  clientDraft: ClientOnboardingDraft;
  servicePackage: ClientServicePackage;
  employees: Employee[];
  now?: Date;
}

export interface ClientDistributionPlan {
  client: Client;
  projects: Project[];
  tasks: Task[];
  monthlyQuota: ClientMonthlyQuota | null;
  socialHubItems: SocialHubItem[];
  contentAssets: ContentAsset[];
  adCampaigns: AdCampaign[];
  invoice: Invoice | null;
  notifications: NotificationItem[];
  feedEntries: ClientOperationsFeedEntry[];
}

export type ClientDistributionResult =
  | { ok: true; plan: ClientDistributionPlan }
  | { ok: false; error: string };

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addDaysISO(baseDateStr: string, offsetDays: number): string {
  const parsed = new Date(`${baseDateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + offsetDays);
    return fallback.toISOString().split('T')[0];
  }
  parsed.setUTCDate(parsed.getUTCDate() + offsetDays);
  return parsed.toISOString().split('T')[0];
}

export function buildClientDistributionPlan(input: ClientDistributionInput): ClientDistributionResult {
  if (!canCreateClient(input.actorRole)) {
    return {
      ok: false,
      error: 'Access denied: Only Super Administrator can create client accounts and distribute ERP deliverables.'
    };
  }

  const companyName = input.clientDraft.companyName.trim();
  if (!companyName) {
    return { ok: false, error: 'Client company name is required.' };
  }

  const now = input.now ?? new Date();
  const stamp = now.getTime();
  const todayISO = now.toISOString().split('T')[0];
  const pkg: ClientServicePackage = {
    ...input.servicePackage,
    videosPerMonth: Math.max(0, Math.min(30, Math.floor(input.servicePackage.videosPerMonth || 0))),
    graphicsPerMonth: Math.max(0, Math.min(40, Math.floor(input.servicePackage.graphicsPerMonth || 0))),
    websitesCount: Math.max(0, Math.min(5, Math.floor(input.servicePackage.websitesCount || 0))),
    brandingPackagesCount: Math.max(0, Math.min(5, Math.floor(input.servicePackage.brandingPackagesCount || 0))),
    adsCampaignsCount: Math.max(0, Math.min(10, Math.floor(input.servicePackage.adsCampaignsCount || 0))),
    copywritingPacksPerMonth: Math.max(0, Math.min(10, Math.floor(input.servicePackage.copywritingPacksPerMonth || 0))),
    monthlyAdBudget: Math.max(0, Number(input.servicePackage.monthlyAdBudget) || 0),
    smmDurationMonths: Math.max(1, Math.min(24, Math.floor(input.servicePackage.smmDurationMonths || 3))),
    smmPlatforms:
      input.servicePackage.smmPlatforms && input.servicePackage.smmPlatforms.length > 0
        ? input.servicePackage.smmPlatforms
        : ['Instagram'],
    adPlatforms:
      input.servicePackage.adPlatforms && input.servicePackage.adPlatforms.length > 0
        ? input.servicePackage.adPlatforms
        : ['Meta Ads'],
    startDate: input.servicePackage.startDate || todayISO
  };

  const clientIdKey = `cli-${stamp}`;
  const clientCode =
    input.clientDraft.clientId?.trim() || `CLI-${String(stamp).slice(-4)}`;

  const assignees = resolveStageAssigneesFromEmployees(input.employees);
  const startDate = pkg.startDate;
  const contractValue = Math.max(0, Number(input.clientDraft.contractValue) || 0);

  const effectiveModules = resolveEffectiveModules(pkg);

  // Build weighted project specs so client contract value distributes proportionally
  interface ProjectSpec {
    serviceLine: ServiceLine;
    name: string;
    deliverables: string;
    durationDays: number;
    weight: number;
    tag: 'video' | 'graphics' | 'website' | 'branding' | 'ads';
  }

  const projectSpecs: ProjectSpec[] = [];

  if (effectiveModules.projects) {
    if (pkg.videosPerMonth > 0) {
      projectSpecs.push({
        serviceLine: 'Video Production',
        name: `${companyName} — Monthly Video Production (${pkg.videosPerMonth} Videos)`,
        deliverables: `${pkg.videosPerMonth} videos/month across ${pkg.smmPlatforms.join(', ')} (Scripts -> Shoot -> Edit -> 100% QC -> SMM Publish)`,
        durationDays: 30,
        weight: pkg.videosPerMonth * SERVICE_UNIT_RATES_ETB.videoPerUnit,
        tag: 'video'
      });
    }

    if (pkg.graphicsPerMonth > 0) {
      projectSpecs.push({
        serviceLine: 'Graphics',
        name: `${companyName} — Monthly Graphics & Visuals (${pkg.graphicsPerMonth} Designs)`,
        deliverables: `${pkg.graphicsPerMonth} graphic assets/month across ${pkg.smmPlatforms.join(', ')} (Brief -> Design -> 100% QC -> SMM Publish)`,
        durationDays: 30,
        weight: pkg.graphicsPerMonth * SERVICE_UNIT_RATES_ETB.graphicPerUnit,
        tag: 'graphics'
      });
    }

    for (let i = 1; i <= pkg.websitesCount; i++) {
      projectSpecs.push({
        serviceLine: 'Website Development',
        name:
          pkg.websitesCount === 1
            ? `${companyName} — Corporate Website Development`
            : `${companyName} — Website Project #${i}`,
        deliverables: 'Sitemap, UX wireframes, responsive full-stack build, SEO & QA launch',
        durationDays: 45,
        weight: SERVICE_UNIT_RATES_ETB.websitePerProject,
        tag: 'website'
      });
    }

    for (let i = 1; i <= pkg.brandingPackagesCount; i++) {
      projectSpecs.push({
        serviceLine: 'Branding',
        name:
          pkg.brandingPackagesCount === 1
            ? `${companyName} — Brand Identity & Guidelines`
            : `${companyName} — Branding Package #${i}`,
        deliverables: 'Brand discovery, positioning, visual identity system, logo suite & brand book',
        durationDays: 35,
        weight: SERVICE_UNIT_RATES_ETB.brandingPerPackage,
        tag: 'branding'
      });
    }

    if (pkg.adsCampaignsCount > 0) {
      projectSpecs.push({
        serviceLine: 'Ads Management',
        name: `${companyName} — Paid Ads Management (${pkg.adsCampaignsCount} Campaigns)`,
        deliverables: `${pkg.adsCampaignsCount} paid acquisition campaigns across ${pkg.adPlatforms.join(', ')} (Media budget: ${pkg.monthlyAdBudget.toLocaleString()} ETB/mo)`,
        durationDays: 30,
        weight: pkg.adsCampaignsCount * SERVICE_UNIT_RATES_ETB.adsManagementPerCampaign,
        tag: 'ads'
      });
    }
  }

  const totalWeight = projectSpecs.reduce((sum, spec) => sum + spec.weight, 0);
  let allocatedSoFar = 0;

  const projects: Project[] = [];
  let videoProjectId: string | undefined;
  let graphicsProjectId: string | undefined;

  projectSpecs.forEach((spec, idx) => {
    const projectId = `proj-${stamp}-${idx + 1}`;
    const isLast = idx === projectSpecs.length - 1;
    const allocatedBudget =
      contractValue === 0 || totalWeight === 0
        ? 0
        : isLast
        ? Math.max(0, contractValue - allocatedSoFar)
        : Math.round((spec.weight / totalWeight) * contractValue);
    allocatedSoFar += allocatedBudget;

    const stages = createWorkflowStagesForServiceLine(
      spec.serviceLine,
      projectId,
      startDate,
      assignees
    );

    const projectCode = `PRJ-${String(now.getFullYear()).slice(-2)}-${String((stamp % 900) + idx + 10).slice(-3)}`;

    const project: Project = {
      id: projectId,
      projectId: projectCode,
      name: spec.name,
      clientId: clientIdKey,
      projectManagerId: input.clientDraft.assignedAccountManagerId || assignees['ROL-01']?.id || 'emp-1',
      budget: allocatedBudget,
      spent: 0,
      startDate,
      endDate: addDaysISO(startDate, spec.durationDays),
      priority: 'High',
      status: 'Active',
      progressPercentage: 0,
      deliverables: spec.deliverables,
      serviceLine: spec.serviceLine,
      workflowStages: stages,
      operationsEvents: [
        {
          id: `evt-${stamp}-${idx + 1}`,
          eventCode: 'EVT_CLIENT_ONBOARD_DISTRIBUTED',
          projectId,
          actorName: input.actorName,
          actorRoleCode: 'ROL-01',
          summary: `Auto-provisioned ${spec.serviceLine} pipeline from Admin Client Onboarding`,
          note: spec.deliverables,
          timestamp: now.toISOString()
        }
      ],
      createdAt: todayISO
    };

    projects.push(project);
    if (spec.tag === 'video') videoProjectId = projectId;
    if (spec.tag === 'graphics') graphicsProjectId = projectId;
  });

  // 2. Kickoff Tasks assigned to relevant department owners (respects manualModules.tasks)
  const tasks: Task[] = [];
  let taskIdx = 1;
  const pushTask = (
    projectId: string,
    title: string,
    description: string,
    assigneeId: string,
    dueOffsetDays: number,
    estimatedHours: number
  ) => {
    if (!effectiveModules.tasks) return;
    tasks.push({
      id: `tsk-${stamp}-${taskIdx}`,
      taskId: `TSK-${String(stamp).slice(-3)}-${taskIdx}`,
      projectId,
      title,
      description,
      assigneeId,
      priority: 'High',
      status: 'Todo',
      dueDate: addDaysISO(startDate, dueOffsetDays),
      estimatedHours,
      actualHours: 0,
      createdAt: todayISO
    });
    taskIdx += 1;
  };

  if (pkg.videosPerMonth > 0 && videoProjectId) {
    pushTask(
      videoProjectId,
      `${companyName}: Script & Concept Deck (${pkg.videosPerMonth} Videos)`,
      `Prepare concepts, hooks, and shot lists for ${pkg.videosPerMonth} contracted monthly videos.`,
      assignees['ROL-02']?.id || 'emp-4',
      4,
      pkg.videosPerMonth * 2
    );
    pushTask(
      videoProjectId,
      `${companyName}: Production Shoot Schedule (${pkg.videosPerMonth} Videos)`,
      `Book studio/location and camera kits for ${pkg.videosPerMonth} monthly videos.`,
      assignees['ROL-03']?.id || 'emp-4',
      10,
      pkg.videosPerMonth * 3
    );
    pushTask(
      videoProjectId,
      `${companyName}: Post-Production Editing Queue (${pkg.videosPerMonth} Videos)`,
      `Edit, grade, and export ${pkg.videosPerMonth} monthly videos for 100% Supervisor QC.`,
      assignees['ROL-04']?.id || 'emp-4',
      18,
      pkg.videosPerMonth * 3
    );
  }

  if (pkg.graphicsPerMonth > 0 && graphicsProjectId) {
    pushTask(
      graphicsProjectId,
      `${companyName}: Creative Brief & Visual Grid (${pkg.graphicsPerMonth} Graphics)`,
      `Define visual direction and copy deck for ${pkg.graphicsPerMonth} monthly graphic deliverables.`,
      assignees['ROL-07']?.id || 'emp-3',
      3,
      4
    );
    pushTask(
      graphicsProjectId,
      `${companyName}: Design ${pkg.graphicsPerMonth} Monthly Graphics`,
      `Produce ${pkg.graphicsPerMonth} brand-compliant social graphics and submit for 100% QC.`,
      assignees['ROL-05']?.id || 'emp-5',
      12,
      pkg.graphicsPerMonth * 1.5
    );
  }

  projects
    .filter((p) => p.serviceLine === 'Website Development')
    .forEach((wp) => {
      pushTask(
        wp.id,
        `${wp.name}: UX Sitemap & Architecture`,
        'Finalize wireframes, page structure, and content requirements.',
        assignees['ROL-07']?.id || 'emp-3',
        7,
        12
      );
      pushTask(
        wp.id,
        `${wp.name}: Full-Stack Build & Responsive QA`,
        'Develop frontend, CMS/backend integrations, SEO meta, and cross-device QA.',
        assignees['ROL-06']?.id || 'emp-5',
        30,
        40
      );
    });

  projects
    .filter((p) => p.serviceLine === 'Branding')
    .forEach((bp) => {
      pushTask(
        bp.id,
        `${bp.name}: Brand Discovery & Positioning`,
        'Run stakeholder audit, audience persona mapping, and verbal identity.',
        assignees['ROL-07']?.id || 'emp-3',
        8,
        14
      );
      pushTask(
        bp.id,
        `${bp.name}: Visual Identity System & Brand Book`,
        'Craft logo system, color palette, typography, and brand guidelines PDF.',
        assignees['ROL-05']?.id || 'emp-5',
        24,
        28
      );
    });

  if (pkg.adsCampaignsCount > 0) {
    const adsProj = projects.find((p) => p.serviceLine === 'Ads Management');
    if (adsProj) {
      pushTask(
        adsProj.id,
        `${companyName}: Media Plan & Tracking Pixel Setup (${pkg.adsCampaignsCount} Campaigns)`,
        `Configure conversion tracking and allocate ${pkg.monthlyAdBudget.toLocaleString()} ETB across ${pkg.adPlatforms.join(', ')}.`,
        assignees['ROL-08']?.id || 'emp-6',
        5,
        8
      );
    }
  }

  if (pkg.copywritingPacksPerMonth > 0) {
    const anchorProjectId = videoProjectId || graphicsProjectId || projects[0]?.id || `proj-general-${stamp}`;
    pushTask(
      anchorProjectId,
      `${companyName}: Monthly Copywriting & Editorial Pack (×${pkg.copywritingPacksPerMonth})`,
      `Deliver ${pkg.copywritingPacksPerMonth} monthly copy & messaging pack(s) aligned with client tone of voice.`,
      assignees['ROL-07']?.id || 'emp-3',
      6,
      pkg.copywritingPacksPerMonth * 4
    );
  }

  if (pkg.smmEnabled) {
    const anchorProjectId = videoProjectId || graphicsProjectId || projects[0]?.id || `proj-smm-${stamp}`;
    pushTask(
      anchorProjectId,
      `${companyName}: Social Media Channel Setup & Publishing Calendar`,
      `Audit & connect ${pkg.smmPlatforms.join(', ')} for ${pkg.smmDurationMonths}-month SMM retainer.`,
      assignees['ROL-16']?.id || 'emp-3',
      4,
      6
    );
  }

  // 3. Social Media Hub: Monthly Quota + Auto/Manual Posting Schedule Slots + ContentAssets
  const useCustomSlots =
    pkg.distributionMode === 'manual' &&
    Array.isArray(pkg.postingSchedule?.customSlots) &&
    (pkg.postingSchedule?.customSlots?.length ?? 0) > 0;

  const resolvedSlots: ManualPostingSlot[] = effectiveModules.smm
    ? useCustomSlots
      ? pkg.postingSchedule!.customSlots!.map((s, idx) => ({
          id: s.id || `slot-${stamp}-${idx + 1}`,
          title: s.title?.trim() || `${companyName} ${s.contentType} #${idx + 1}`,
          contentType: s.contentType === 'Video' ? 'Video' : 'Graphic',
          platform: s.platform || pkg.smmPlatforms[0] || 'Instagram',
          scheduledDate: s.scheduledDate || startDate,
          scheduledTime: s.scheduledTime?.trim() || pkg.postingSchedule?.defaultTime || '10:00 AM'
        }))
      : generateAutoPostingSlots({
          companyName,
          videosPerMonth: pkg.videosPerMonth,
          graphicsPerMonth: pkg.graphicsPerMonth,
          smmPlatforms: pkg.smmPlatforms,
          startDate,
          daysOfWeek: pkg.postingSchedule?.daysOfWeek,
          defaultTime: pkg.postingSchedule?.defaultTime,
          seedPrefix: `slot-${stamp}`
        })
    : [];

  const hasSocialDeliverables =
    effectiveModules.smm &&
    (pkg.smmEnabled || pkg.videosPerMonth > 0 || pkg.graphicsPerMonth > 0 || resolvedSlots.length > 0);

  const monthlyQuota: ClientMonthlyQuota | null = hasSocialDeliverables
    ? {
        clientId: clientIdKey,
        videosQuota: useCustomSlots
          ? Math.max(pkg.videosPerMonth, resolvedSlots.filter((s) => s.contentType === 'Video').length)
          : pkg.videosPerMonth,
        graphicsQuota: useCustomSlots
          ? Math.max(pkg.graphicsPerMonth, resolvedSlots.filter((s) => s.contentType === 'Graphic').length)
          : pkg.graphicsPerMonth
      }
    : null;

  const socialHubItems: SocialHubItem[] = [];
  const contentAssets: ContentAsset[] = [];

  if (effectiveModules.smm && resolvedSlots.length > 0) {
    resolvedSlots.forEach((slot, idx) => {
      const itemId = `sh-${stamp}-${idx + 1}`;
      socialHubItems.push({
        id: itemId,
        clientId: clientIdKey,
        linkedProjectId: slot.contentType === 'Video' ? videoProjectId : graphicsProjectId,
        title: slot.title,
        contentType: slot.contentType,
        platform: slot.platform,
        scheduledDate: slot.scheduledDate,
        scheduledTime: slot.scheduledTime,
        status: 'Pre-Production',
        captionBrief: `${useCustomSlots ? 'Manual' : 'Auto'}-scheduled from ${companyName} posting schedule (${formatPostingScheduleSummary(pkg)}).`,
        handoffNotes: [
          {
            id: `hn-${stamp}-${idx + 1}`,
            stage: 'Pre-Production',
            roleLabel: 'Super Administrator (Client Onboarding)',
            actorName: input.actorName,
            note: `Contracted ${slot.contentType.toLowerCase()} slot distributed (${pkg.distributionMode === 'manual' ? 'Manual' : 'Auto'} ERP mode) to ${
              slot.contentType === 'Video' ? 'Video Production' : 'Graphics'
            } & Social Media Hub.`,
            timestamp: now.toISOString()
          }
        ]
      });

      contentAssets.push({
        id: `cnt-${stamp}-${idx + 1}`,
        contentId: `CNT-${String(stamp).slice(-3)}-${idx + 1}`,
        clientId: clientIdKey,
        platform: slot.platform,
        topic: slot.title,
        caption: `Scheduled ${slot.contentType} deliverable for ${companyName} on ${slot.platform}.`,
        format: slot.contentType === 'Video' ? 'Reel' : 'Static Graphic',
        assignedDesignerId: assignees['ROL-05']?.id || 'emp-5',
        assignedCopywriterId: assignees['ROL-02']?.id || 'emp-3',
        designLink: '',
        publishDate: slot.scheduledDate,
        approvalStatus: 'Pending',
        productionStatus: 'Ideation',
        createdAt: todayISO
      });
    });
  }

  // 4. Paid Advertising Campaigns (respects manualModules.advertising)
  const adCampaigns: AdCampaign[] = [];
  if (effectiveModules.advertising && pkg.adsCampaignsCount > 0) {
    const budgetPerCampaign =
      pkg.monthlyAdBudget > 0 ? Math.round(pkg.monthlyAdBudget / pkg.adsCampaignsCount) : 0;
    let adBudgetLeft = pkg.monthlyAdBudget;

    for (let i = 1; i <= pkg.adsCampaignsCount; i++) {
      const platform = pkg.adPlatforms[(i - 1) % pkg.adPlatforms.length] || 'Meta Ads';
      const allocatedBudget = i === pkg.adsCampaignsCount ? Math.max(0, adBudgetLeft) : budgetPerCampaign;
      adBudgetLeft -= allocatedBudget;

      adCampaigns.push({
        id: `cmp-${stamp}-${i}`,
        campaignId: `CMP-${String(now.getFullYear()).slice(-2)}-${String((stamp % 900) + i).padStart(3, '0')}`,
        clientId: clientIdKey,
        name: `${companyName} — ${platform} Campaign #${i}`,
        platform,
        allocatedBudget,
        actualSpend: 0,
        startDate,
        endDate: addDaysISO(startDate, 30),
        status: 'Pending Approval',
        impressions: 0,
        reach: 0,
        clicks: 0,
        leads: 0,
        conversions: 0,
        revenueGenerated: 0,
        createdAt: todayISO
      });
    }
  }

  // 5. Retainer Invoice billed directly at General Accepted Price (no synthetic unit price calculation)
  let invoice: Invoice | null = null;
  if (effectiveModules.finance && pkg.generateRetainerInvoice && contractValue > 0) {
    const scopeLabel = summarizeServicePackageLabel(pkg);
    const invoiceItems = [
      {
        description: `${companyName} — Monthly Agreed Retainer (${scopeLabel})`,
        quantity: 1,
        unitPrice: contractValue,
        amount: contractValue
      }
    ];

    const subtotal = Math.round(contractValue / 1.15);
    const tax = contractValue - subtotal;
    invoice = {
      id: `inv-${stamp}`,
      invoiceNumber: `INV-${now.getFullYear()}-${String(stamp).slice(-4)}`,
      clientId: clientIdKey,
      projectId: projects[0]?.id,
      issueDate: todayISO,
      dueDate: addDaysISO(todayISO, 15),
      subtotal,
      tax,
      total: contractValue,
      paidAmount: 0,
      balance: contractValue,
      status: 'Sent',
      items: invoiceItems,
      createdAt: todayISO
    };
  }

  // 6. Distributed Modules List + Summary
  const distributedModules: AppModule[] = ['crm'];
  if (projects.length > 0) distributedModules.push('projects');
  if (monthlyQuota) distributedModules.push('smm');
  if (adCampaigns.length > 0) distributedModules.push('advertising');
  if (invoice) distributedModules.push('finance');

  const distributionSummary: ClientDistributionSummary = {
    projectsCreated: projects.length,
    socialItemsScheduled: socialHubItems.length,
    adCampaignsCreated: adCampaigns.length,
    tasksAssigned: tasks.length,
    invoiceNumber: invoice?.invoiceNumber,
    distributedModules,
    distributedAt: now.toISOString()
  };

  const client: Client = {
    id: clientIdKey,
    clientId: clientCode,
    companyName,
    logoUrl: input.clientDraft.logoUrl?.trim() || undefined,
    contactPerson: input.clientDraft.contactPerson.trim() || 'Primary Contact',
    phone: input.clientDraft.phone.trim(),
    email: input.clientDraft.email.trim(),
    industry: input.clientDraft.industry.trim() || 'Commercial',
    address: input.clientDraft.address.trim() || 'Addis Ababa, Ethiopia',
    assignedAccountManagerId: input.clientDraft.assignedAccountManagerId || assignees['ROL-01']?.id || 'emp-1',
    contractValue,
    serviceType: input.clientDraft.serviceType?.trim() || summarizeServicePackageLabel(pkg),
    status: input.clientDraft.status || 'Active',
    notes: input.clientDraft.notes?.trim() || '',
    servicePackage: pkg,
    distributionSummary,
    createdAt: todayISO
  };

  // 7. Department Notifications & Operations Feed
  const notifications: NotificationItem[] = [];
  if (projects.length > 0) {
    notifications.push({
      id: `notif-${stamp}-ops`,
      title: `New Client Distributed: ${companyName}`,
      message: `${projects.length} operations project${projects.length === 1 ? '' : 's'} & ${tasks.length} kickoff tasks assigned across production teams.`,
      type: 'Approval',
      isRead: false,
      timestamp: 'Just now',
      linkModule: 'projects'
    });
  }
  if (socialHubItems.length > 0) {
    notifications.push({
      id: `notif-${stamp}-smm`,
      title: `SMM Quota Set: ${companyName}`,
      message: `${pkg.videosPerMonth} Videos & ${pkg.graphicsPerMonth} Graphics auto-scheduled in Social Media Hub.`,
      type: 'Deadline',
      isRead: false,
      timestamp: 'Just now',
      linkModule: 'smm'
    });
  }
  if (invoice) {
    notifications.push({
      id: `notif-${stamp}-fin`,
      title: `Retainer Invoice Issued: ${invoice.invoiceNumber}`,
      message: `${companyName} billed ${invoice.total.toLocaleString()} ETB in Accounts Receivable.`,
      type: 'Invoice',
      isRead: false,
      timestamp: 'Just now',
      linkModule: 'finance'
    });
  }

  const feedEntries: ClientOperationsFeedEntry[] =
    socialHubItems.length > 0
      ? [
          {
            id: `feed-${stamp}-onboard`,
            clientId: clientIdKey,
            itemId: socialHubItems[0].id,
            itemTitle: `${companyName} Retainer Kickoff`,
            contentType: pkg.videosPerMonth > 0 ? 'Video' : 'Graphic',
            eventCode: 'EVT_CLIENT_ONBOARD_DISTRIBUTED',
            summary: `Admin distributed ${pkg.videosPerMonth} videos & ${pkg.graphicsPerMonth} graphics across ${pkg.smmPlatforms.join(', ')}.`,
            actorName: input.actorName,
            timestamp: now.toISOString()
          }
        ]
      : [];

  return {
    ok: true,
    plan: {
      client,
      projects,
      tasks,
      monthlyQuota,
      socialHubItems,
      contentAssets,
      adCampaigns,
      invoice,
      notifications,
      feedEntries
    }
  };
}
