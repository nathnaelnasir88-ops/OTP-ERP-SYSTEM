import {
  AdCampaign,
  Asset,
  Client,
  ClientMonthlyQuota,
  Employee,
  Invoice,
  Lead,
  LeaveRequest,
  Project,
  PurchaseOrder,
  SocialHubItem,
  Task,
  Transaction,
  UserRole,
  AppModule
} from '../types';
import {
  calculateFinancialBalances,
  calculateReceivablesAndPayables
} from './calculations';
import {
  canConfirmClientDelivery,
  ensureProjectWorkflow,
  getOperationRoleForUser,
  isProjectVisibleToSocialMediaManager
} from './operationsWorkflow';
import { matchesYearMonth, MONTH_FULL_LABELS } from './socialMediaHub';

export type DashboardPersonaId =
  | 'executive'
  | 'cinematographer'
  | 'video-editor'
  | 'content-developer'
  | 'graphic-designer'
  | 'social-media-manager'
  | 'production-supervisor'
  | 'finance-manager'
  | 'marketing-ads'
  | 'web-developer'
  | 'brand-strategist'
  | 'hr-manager'
  | 'employee';

export interface RoleDashboardKPI {
  id: string;
  label: string;
  value: string | number;
  sublabel: string;
  tone?: 'default' | 'accent' | 'emerald' | 'blue' | 'amber' | 'rose';
}

export interface RoleDashboardRow {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  status: string;
  statusTone: 'neutral' | 'blue' | 'purple' | 'accent' | 'emerald' | 'rose' | 'amber';
  note?: string;
  linkUrl?: string;
  targetModule?: AppModule;
  targetSubSection?: string;
}

export interface RoleDashboardSideItem {
  id: string;
  title: string;
  detail: string;
  badge: string;
  tone?: 'neutral' | 'emerald' | 'amber' | 'rose' | 'accent';
}

export interface RoleDashboardData {
  personaId: DashboardPersonaId;
  role: UserRole;
  title: string;
  subtitle: string;
  supportsMonthFilter: boolean;
  primaryCta: {
    label: string;
    module: AppModule;
  };
  secondaryCta?: {
    label: string;
    module: AppModule;
  };
  kpis: RoleDashboardKPI[];
  tableTitle: string;
  tableSubtitle: string;
  emptyTableMessage: string;
  rows: RoleDashboardRow[];
  sidePanelTitle: string;
  sidePanelSubtitle: string;
  sideItems: RoleDashboardSideItem[];
}

export interface RoleDashboardInputs {
  role: UserRole;
  userId?: string;
  userName?: string;
  year: number;
  monthIndex: number; // 0..11
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  socialHubItems: SocialHubItem[];
  clientMonthlyQuotas: ClientMonthlyQuota[];
  transactions: Transaction[];
  invoices: Invoice[];
  adCampaigns: AdCampaign[];
  leads: Lead[];
  employees: Employee[];
  assets: Asset[];
  leaveRequests: LeaveRequest[];
  purchaseOrders: PurchaseOrder[];
  whiteBankInitialBalance: number;
  blackCashInitialBalance: number;
}

export function getDashboardPersonaForRole(role: UserRole): DashboardPersonaId {
  switch (role) {
    case 'Super Administrator':
    case 'Managing Director':
      return 'executive';
    case 'Cinematographer':
      return 'cinematographer';
    case 'Video Editor':
      return 'video-editor';
    case 'Content Developer (Video)':
      return 'content-developer';
    case 'Graphic Designer':
    case 'Designer / Content Creator':
      return 'graphic-designer';
    case 'Social Media Manager':
      return 'social-media-manager';
    case 'Production Supervisor':
    case 'Project Manager':
      return 'production-supervisor';
    case 'Finance Manager':
      return 'finance-manager';
    case 'Marketing Manager':
    case 'Ads Specialist':
    case 'Media Buyer':
      return 'marketing-ads';
    case 'Web Developer':
      return 'web-developer';
    case 'Brand Strategist':
      return 'brand-strategist';
    case 'HR Manager':
      return 'hr-manager';
    default:
      return 'employee';
  }
}

export function isExecutiveDashboardRole(role: UserRole): boolean {
  return role === 'Super Administrator' || role === 'Managing Director';
}

function getClientName(clients: Client[], clientId: string): string {
  return clients.find((c) => c.id === clientId)?.companyName || 'Agency Client';
}

function mapSocialStatusTone(
  status: SocialHubItem['status']
): RoleDashboardRow['statusTone'] {
  switch (status) {
    case 'Posted Successfully':
      return 'emerald';
    case 'Ready to Post (QC Confirmed)':
      return 'accent';
    case 'Post-Production':
      return 'purple';
    case 'Production':
      return 'blue';
    default:
      return 'neutral';
  }
}

function mapStageStatusTone(status: string): RoleDashboardRow['statusTone'] {
  if (status === 'Delivered' || status === 'Approved' || status === 'Approved (100% Confirmed)') {
    return 'emerald';
  }
  if (status === 'Published') return 'emerald';
  if (status === 'Confirmed - Pending QC') return 'amber';
  if (status === 'Revision Needed') return 'rose';
  if (status === 'In Progress') return 'blue';
  return 'neutral';
}

export function buildRoleDashboardData(input: RoleDashboardInputs): RoleDashboardData {
  const personaId = getDashboardPersonaForRole(input.role);
  const monthName = MONTH_FULL_LABELS[input.monthIndex] || 'Current Month';
  const normalizedProjects = input.projects.map((p) => ensureProjectWorkflow(p));

  const monthSocialItems = input.socialHubItems.filter((item) =>
    matchesYearMonth(item.scheduledDate, input.year, input.monthIndex)
  );

  // ===========================================================================
  // 1. CINEMATOGRAPHER (ROL-03) — Monthly Video Shoots, Footage Logs & Gear
  // ===========================================================================
  if (personaId === 'cinematographer') {
    const monthVideos = monthSocialItems.filter((i) => i.contentType === 'Video');
    const filmedVideos = monthVideos.filter(
      (i) =>
        i.status === 'Post-Production' ||
        i.status === 'Ready to Post (QC Confirmed)' ||
        i.status === 'Posted Successfully'
    );
    const activeShoots = monthVideos.filter((i) => i.status === 'Production');
    const upcomingScripts = monthVideos.filter((i) => i.status === 'Pre-Production');

    // Also inspect live Operations Video Production projects (Stage 2: Production)
    const videoProjects = normalizedProjects.filter(
      (p) => !p.isArchived && p.serviceLine === 'Video Production'
    );
    const activeOpsShoots = videoProjects.filter((p) => {
      const stg2 = (p.workflowStages || []).find((s) => s.roleCode === 'ROL-03');
      return stg2 && (stg2.status === 'In Progress' || stg2.status === 'Not Started');
    });

    const rows: RoleDashboardRow[] = monthVideos
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
      .map((item) => {
        const shootNote = item.handoffNotes.find((n) => n.stage === 'Production')?.note;
        const statusLabel =
          item.status === 'Production'
            ? 'In Shoot Now'
            : item.status === 'Pre-Production'
            ? 'Waiting Script'
            : item.status === 'Post-Production'
            ? 'Footage Sent to Edit'
            : item.status === 'Ready to Post (QC Confirmed)'
            ? 'Final Cut Approved'
            : 'Published Live';

        return {
          id: item.id,
          title: item.title,
          subtitle: `${getClientName(input.clients, item.clientId)} · ${item.platform}`,
          meta: `${item.scheduledDate} · ${item.scheduledTime}`,
          status: statusLabel,
          statusTone: mapSocialStatusTone(item.status),
          note: shootNote || item.captionBrief,
          linkUrl: item.livePostUrl,
          targetModule: 'projects',
          targetSubSection: item.clientId
        };
      });

    const gearAssets = input.assets.filter(
      (a) => a.category === 'Camera & Video' || a.category === 'Audio & Lighting'
    );

    const sideItems: RoleDashboardSideItem[] =
      gearAssets.length > 0
        ? gearAssets.map((a) => ({
            id: a.id,
            title: a.name,
            detail: `${a.category} · ${a.assetTag}`,
            badge: a.status,
            tone: a.status === 'Active' ? 'emerald' : 'amber'
          }))
        : [
            {
              id: 'gear-default',
              title: 'All production kits operational',
              detail: 'Camera, gimbal & lighting kits logged in Procurement',
              badge: 'Ready',
              tone: 'emerald'
            }
          ];

    return {
      personaId,
      role: input.role,
      title: 'Cinematographer Studio Dashboard',
      subtitle: `${monthName} ${input.year} · Video shoots filmed, footage handoffs, and camera kit readiness`,
      supportsMonthFilter: true,
      primaryCta: { label: 'Open Video Operations', module: 'projects' },
      secondaryCta: { label: 'Team Chat', module: 'messages' },
      kpis: [
        {
          id: 'filmed-month',
          label: `Videos Filmed (${monthName.slice(0, 3)})`,
          value: filmedVideos.length,
          sublabel: `Out of ${monthVideos.length} videos scheduled this month`,
          tone: 'emerald'
        },
        {
          id: 'active-shoots',
          label: 'Active Shoots Now',
          value: activeShoots.length,
          sublabel: `${activeOpsShoots.length} project shoot${activeOpsShoots.length === 1 ? '' : 's'} in pipeline`,
          tone: 'blue'
        },
        {
          id: 'incoming-scripts',
          label: 'Upcoming Scripts',
          value: upcomingScripts.length,
          sublabel: 'In Pre-Production waiting for shoot slot',
          tone: 'accent'
        },
        {
          id: 'gear-ready',
          label: 'Camera & Audio Gear',
          value: `${gearAssets.filter((a) => a.status === 'Active').length}/${gearAssets.length}`,
          sublabel: 'Production kits active & ready for set',
          tone: 'default'
        }
      ],
      tableTitle: `${monthName} ${input.year} Video Production & Shoot Log`,
      tableSubtitle: 'Every video scheduled this month with your filming & footage handoff status',
      emptyTableMessage: `No video shoots scheduled in ${monthName} ${input.year}.`,
      rows,
      sidePanelTitle: 'Camera, Audio & Lighting Kits',
      sidePanelSubtitle: 'Equipment availability for upcoming sets',
      sideItems
    };
  }

  // ===========================================================================
  // 2. VIDEO EDITOR (ROL-04) — Monthly Videos Edited, Cut Queue & Revisions
  // ===========================================================================
  if (personaId === 'video-editor') {
    const monthVideos = monthSocialItems.filter((i) => i.contentType === 'Video');
    const editedCompleted = monthVideos.filter(
      (i) => i.status === 'Ready to Post (QC Confirmed)' || i.status === 'Posted Successfully'
    );
    const inEditingNow = monthVideos.filter((i) => i.status === 'Post-Production');
    const incomingFromShoot = monthVideos.filter((i) => i.status === 'Production');

    const editProjectStages = normalizedProjects
      .filter((p) => !p.isArchived && p.serviceLine === 'Video Production')
      .map((p) => ({
        project: p,
        stage: (p.workflowStages || []).find((s) => s.roleCode === 'ROL-04')
      }))
      .filter((x) => Boolean(x.stage));

    const revisionCount = editProjectStages.filter(
      (x) => x.stage?.status === 'Revision Needed'
    ).length;

    const rows: RoleDashboardRow[] = monthVideos
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
      .map((item) => {
        const editNote =
          item.handoffNotes.find((n) => n.stage === 'Post-Production')?.note ||
          item.handoffNotes.find((n) => n.stage === 'Ready to Post (QC Confirmed)')?.note;

        const statusLabel =
          item.status === 'Posted Successfully'
            ? 'Edited & Live'
            : item.status === 'Ready to Post (QC Confirmed)'
            ? 'Edit 100% Approved'
            : item.status === 'Post-Production'
            ? 'Editing In Progress'
            : item.status === 'Production'
            ? 'Filming (Incoming)'
            : 'In Script Stage';

        return {
          id: item.id,
          title: item.title,
          subtitle: `${getClientName(input.clients, item.clientId)} · ${item.platform}`,
          meta: `Due ${item.scheduledDate} · ${item.scheduledTime}`,
          status: statusLabel,
          statusTone: mapSocialStatusTone(item.status),
          note: editNote || item.captionBrief,
          linkUrl: item.livePostUrl,
          targetModule: 'projects',
          targetSubSection: item.clientId
        };
      });

    const sideItems: RoleDashboardSideItem[] = editProjectStages.map(({ project, stage }) => ({
      id: project.id,
      title: project.name,
      detail: `${getClientName(input.clients, project.clientId)} · Due ${stage?.dueDate || project.endDate}`,
      badge: stage?.status || 'Not Started',
      tone:
        stage?.status === 'Revision Needed'
          ? 'rose'
          : stage?.status === 'Approved (100% Confirmed)'
          ? 'emerald'
          : stage?.status === 'In Progress'
          ? 'accent'
          : 'neutral'
    }));

    return {
      personaId,
      role: input.role,
      title: 'Video Editor Suite Dashboard',
      subtitle: `${monthName} ${input.year} · Videos edited this month, active cuts, and QC approvals`,
      supportsMonthFilter: true,
      primaryCta: { label: 'Open Post-Production Queue', module: 'projects' },
      secondaryCta: { label: 'Team Chat', module: 'messages' },
      kpis: [
        {
          id: 'edited-month',
          label: `Videos Edited (${monthName.slice(0, 3)})`,
          value: editedCompleted.length,
          sublabel: `${editedCompleted.filter((i) => i.status === 'Posted Successfully').length} published · ${editedCompleted.filter((i) => i.status === 'Ready to Post (QC Confirmed)').length} QC ready`,
          tone: 'emerald'
        },
        {
          id: 'editing-queue',
          label: 'In Post-Production Now',
          value: inEditingNow.length,
          sublabel: 'Active cuts on your editing timeline',
          tone: 'accent'
        },
        {
          id: 'incoming-footage',
          label: 'Incoming From Shoot',
          value: incomingFromShoot.length,
          sublabel: 'Currently filming with Cinematographer',
          tone: 'blue'
        },
        {
          id: 'revisions',
          label: 'Revisions Needed',
          value: revisionCount,
          sublabel: revisionCount > 0 ? 'Supervisor revision notes waiting' : 'Zero active revision loops',
          tone: revisionCount > 0 ? 'rose' : 'default'
        }
      ],
      tableTitle: `${monthName} ${input.year} Videos Edited & Cut Queue`,
      tableSubtitle: 'All client videos scheduled this month and their post-production status',
      emptyTableMessage: `No videos scheduled for editing in ${monthName} ${input.year}.`,
      rows,
      sidePanelTitle: 'Active Video Project Cuts (WF-VID-03)',
      sidePanelSubtitle: 'Linked agency video pipelines assigned to Post-Production',
      sideItems
    };
  }

  // ===========================================================================
  // 3. CONTENT DEVELOPER (VIDEO) (ROL-02) — Monthly Scripts & Concepts
  // ===========================================================================
  if (personaId === 'content-developer') {
    const monthVideos = monthSocialItems.filter((i) => i.contentType === 'Video');
    const scriptsCompleted = monthVideos.filter((i) => i.status !== 'Pre-Production');
    const scriptsInDraft = monthVideos.filter((i) => i.status === 'Pre-Production');
    const pendingScriptQC = normalizedProjects
      .filter((p) => !p.isArchived && p.serviceLine === 'Video Production')
      .filter((p) => (p.workflowStages || [])[0]?.status === 'Confirmed - Pending QC').length;

    const totalVideoQuota = input.clientMonthlyQuotas.reduce((sum, q) => sum + q.videosQuota, 0);

    const rows: RoleDashboardRow[] = monthVideos
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
      .map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: `${getClientName(input.clients, item.clientId)} · ${item.platform}`,
        meta: `Target ${item.scheduledDate}`,
        status: item.status === 'Pre-Production' ? 'Script In Draft' : 'Script Approved',
        statusTone: item.status === 'Pre-Production' ? 'accent' : 'emerald',
        note: item.handoffNotes.find((n) => n.stage === 'Pre-Production')?.note || item.captionBrief,
        targetModule: 'projects',
        targetSubSection: item.clientId
      }));

    const sideItems: RoleDashboardSideItem[] = input.clientMonthlyQuotas.slice(0, 5).map((q) => {
      const scheduled = monthVideos.filter((v) => v.clientId === q.clientId).length;
      return {
        id: q.clientId,
        title: getClientName(input.clients, q.clientId),
        detail: `${scheduled} scripted of ${q.videosQuota} monthly video target`,
        badge: `${scheduled}/${q.videosQuota}`,
        tone: scheduled >= q.videosQuota ? 'emerald' : 'accent'
      };
    });

    return {
      personaId,
      role: input.role,
      title: 'Content Developer Dashboard',
      subtitle: `${monthName} ${input.year} · Video scripts, storyboards, and pre-production concepts`,
      supportsMonthFilter: true,
      primaryCta: { label: 'Open Pre-Production Stages', module: 'projects' },
      secondaryCta: { label: 'Team Chat', module: 'messages' },
      kpis: [
        {
          id: 'scripts-done',
          label: `Scripts Handed Off (${monthName.slice(0, 3)})`,
          value: scriptsCompleted.length,
          sublabel: 'Moved forward to Production / Post / Live',
          tone: 'emerald'
        },
        {
          id: 'scripts-draft',
          label: 'Active Script Briefs',
          value: scriptsInDraft.length,
          sublabel: 'Currently in Pre-Production',
          tone: 'accent'
        },
        {
          id: 'script-qc',
          label: 'Pending Supervisor QC',
          value: pendingScriptQC,
          sublabel: 'Scripts waiting for ROL-01 approval',
          tone: 'amber'
        },
        {
          id: 'video-quota-total',
          label: 'Agency Video Quota',
          value: `${monthVideos.length}/${totalVideoQuota}`,
          sublabel: 'Scheduled vs contracted monthly videos',
          tone: 'default'
        }
      ],
      tableTitle: `${monthName} ${input.year} Video Scripts & Storyboards`,
      tableSubtitle: 'Monthly client video concepts and pre-production handoff notes',
      emptyTableMessage: `No video concepts scheduled in ${monthName} ${input.year}.`,
      rows,
      sidePanelTitle: 'Monthly Client Video Quotas',
      sidePanelSubtitle: 'Script coverage by client account',
      sideItems
    };
  }

  // ===========================================================================
  // 4. GRAPHIC DESIGNER / DESIGNER (ROL-05) — Monthly Graphics & Carousels
  // ===========================================================================
  if (personaId === 'graphic-designer') {
    const monthGraphics = monthSocialItems.filter((i) => i.contentType === 'Graphic');
    const graphicsDone = monthGraphics.filter(
      (i) => i.status === 'Ready to Post (QC Confirmed)' || i.status === 'Posted Successfully'
    );
    const inDesignNow = monthGraphics.filter((i) => i.status === 'Post-Production');
    const waitingBrief = monthGraphics.filter((i) => i.status === 'Pre-Production');
    const totalGraphicsQuota = input.clientMonthlyQuotas.reduce((sum, q) => sum + q.graphicsQuota, 0);

    const rows: RoleDashboardRow[] = monthGraphics
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
      .map((item) => ({
        id: item.id,
        title: item.title,
        subtitle: `${getClientName(input.clients, item.clientId)} · ${item.platform}`,
        meta: `${item.scheduledDate} · ${item.scheduledTime}`,
        status:
          item.status === 'Posted Successfully'
            ? 'Designed & Live'
            : item.status === 'Ready to Post (QC Confirmed)'
            ? 'Design 100% Approved'
            : item.status === 'Post-Production'
            ? 'Designing Now'
            : 'Brief Pending',
        statusTone: mapSocialStatusTone(item.status),
        note: item.handoffNotes.find((n) => n.stage === 'Post-Production')?.note || item.captionBrief,
        linkUrl: item.livePostUrl,
        targetModule: 'smm'
      }));

    const sideItems: RoleDashboardSideItem[] = input.clientMonthlyQuotas.slice(0, 5).map((q) => {
      const done = graphicsDone.filter((g) => g.clientId === q.clientId).length;
      return {
        id: q.clientId,
        title: getClientName(input.clients, q.clientId),
        detail: `${done} approved/posted of ${q.graphicsQuota} monthly graphics`,
        badge: `${Math.max(0, q.graphicsQuota - done)} left`,
        tone: done >= q.graphicsQuota ? 'emerald' : 'accent'
      };
    });

    return {
      personaId,
      role: input.role,
      title: 'Graphic Designer Studio Dashboard',
      subtitle: `${monthName} ${input.year} · Static graphics, carousels, and monthly design quotas`,
      supportsMonthFilter: true,
      primaryCta: { label: 'Open Social Media Hub', module: 'smm' },
      secondaryCta: { label: 'Open Design Projects', module: 'projects' },
      kpis: [
        {
          id: 'graphics-done',
          label: `Graphics Completed (${monthName.slice(0, 3)})`,
          value: graphicsDone.length,
          sublabel: `${graphicsDone.filter((i) => i.status === 'Posted Successfully').length} published · ${graphicsDone.filter((i) => i.status === 'Ready to Post (QC Confirmed)').length} QC ready`,
          tone: 'emerald'
        },
        {
          id: 'in-design',
          label: 'In Design Queue',
          value: inDesignNow.length,
          sublabel: 'Active artworks in Post-Production',
          tone: 'accent'
        },
        {
          id: 'waiting-brief',
          label: 'Upcoming Briefs',
          value: waitingBrief.length,
          sublabel: 'Copy & concepts in Pre-Production',
          tone: 'blue'
        },
        {
          id: 'graphics-quota',
          label: 'Monthly Quota Progress',
          value: `${graphicsDone.length}/${totalGraphicsQuota}`,
          sublabel: 'Completed across all active client retainers',
          tone: 'default'
        }
      ],
      tableTitle: `${monthName} ${input.year} Graphics & Carousel Deliverables`,
      tableSubtitle: 'All client graphics scheduled this month with live design status',
      emptyTableMessage: `No graphics scheduled in ${monthName} ${input.year}.`,
      rows,
      sidePanelTitle: 'Remaining Graphics Quota by Client',
      sidePanelSubtitle: `${monthName} contracted targets`,
      sideItems
    };
  }

  // ===========================================================================
  // 5. SOCIAL MEDIA MANAGER (ROL-16) — Strict 100% Confirmed Publishing Gate
  // ===========================================================================
  if (personaId === 'social-media-manager') {
    // STRICT 100% GATE: Only expose Ready to Post (QC Confirmed) and Posted Successfully!
    const readyItems = monthSocialItems.filter(
      (i) => i.status === 'Ready to Post (QC Confirmed)'
    );
    const postedItems = monthSocialItems.filter((i) => i.status === 'Posted Successfully');
    const hiddenUnconfirmed = monthSocialItems.filter(
      (i) =>
        i.status === 'Pre-Production' ||
        i.status === 'Production' ||
        i.status === 'Post-Production'
    ).length;

    const totalContracted = input.clientMonthlyQuotas.reduce(
      (sum, q) => sum + q.videosQuota + q.graphicsQuota,
      0
    );
    const remainingTotal = Math.max(0, totalContracted - postedItems.length);

    const visibleQueue = [...readyItems, ...postedItems].sort((a, b) =>
      a.scheduledDate.localeCompare(b.scheduledDate)
    );

    const rows: RoleDashboardRow[] = visibleQueue.map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: `${getClientName(input.clients, item.clientId)} · ${item.contentType} · ${item.platform}`,
      meta: `${item.scheduledDate} · ${item.scheduledTime}`,
      status: item.status === 'Posted Successfully' ? 'Posted Live' : 'Ready to Post (100%)',
      statusTone: item.status === 'Posted Successfully' ? 'emerald' : 'accent',
      note: item.publishConfirmationNote || item.captionBrief,
      linkUrl: item.livePostUrl,
      targetModule: 'smm'
    }));

    const opsConfirmedCount = normalizedProjects.filter((p) =>
      isProjectVisibleToSocialMediaManager(p)
    ).length;

    const sideItems: RoleDashboardSideItem[] = input.clientMonthlyQuotas.slice(0, 5).map((q) => {
      const clientPosted = postedItems.filter((i) => i.clientId === q.clientId).length;
      const target = q.videosQuota + q.graphicsQuota;
      return {
        id: q.clientId,
        title: getClientName(input.clients, q.clientId),
        detail: `${clientPosted} posted · ${Math.max(0, target - clientPosted)} remaining`,
        badge: `${clientPosted}/${target}`,
        tone: clientPosted >= target ? 'emerald' : 'accent'
      };
    });

    return {
      personaId,
      role: input.role,
      title: 'Social Media Manager Dashboard',
      subtitle: `${monthName} ${input.year} · Strict 100% Confirmed Publishing Gate (${hiddenUnconfirmed} unconfirmed drafts hidden)`,
      supportsMonthFilter: true,
      primaryCta: { label: 'Open Social Media Hub', module: 'smm' },
      secondaryCta: { label: 'Confirmed Ops Queue', module: 'projects' },
      kpis: [
        {
          id: 'smm-ready',
          label: 'Ready to Post (100%)',
          value: readyItems.length,
          sublabel: `${opsConfirmedCount} ops pipeline item${opsConfirmedCount === 1 ? '' : 's'} unlocked`,
          tone: 'accent'
        },
        {
          id: 'smm-posted',
          label: `Published (${monthName.slice(0, 3)})`,
          value: postedItems.length,
          sublabel: `${postedItems.filter((i) => i.contentType === 'Video').length} videos · ${postedItems.filter((i) => i.contentType === 'Graphic').length} graphics`,
          tone: 'emerald'
        },
        {
          id: 'smm-remaining',
          label: 'Monthly Quota Left',
          value: remainingTotal,
          sublabel: `Out of ${totalContracted} contracted monthly posts`,
          tone: 'default'
        },
        {
          id: 'smm-hidden',
          label: 'Blocked by QC Gate',
          value: hiddenUnconfirmed,
          sublabel: 'Drafts & revisions hidden until 100% approved',
          tone: 'amber'
        }
      ],
      tableTitle: `${monthName} ${input.year} Confirmed Publishing Queue`,
      tableSubtitle: 'Strictly 100% QC-confirmed items ready to publish and verified live posts',
      emptyTableMessage: `No 100% confirmed posts in ${monthName} ${input.year} yet.`,
      rows,
      sidePanelTitle: 'Client Monthly Fulfillment',
      sidePanelSubtitle: 'Posted vs contracted retainer targets',
      sideItems
    };
  }

  // ===========================================================================
  // 6. PRODUCTION SUPERVISOR / PROJECT MANAGER (ROL-01) — QC Gates & Bottlenecks
  // ===========================================================================
  if (personaId === 'production-supervisor') {
    const activeProjects = normalizedProjects.filter((p) => !p.isArchived);
    const pendingQCs: { project: Project; stageName: string; roleCode: string; dueDate: string }[] = [];
    const revisions: { project: Project; stageName: string }[] = [];

    for (const p of activeProjects) {
      for (const s of p.workflowStages || []) {
        if (s.status === 'Confirmed - Pending QC') {
          pendingQCs.push({ project: p, stageName: s.name, roleCode: s.roleCode, dueDate: s.dueDate });
        }
        if (s.status === 'Revision Needed') {
          revisions.push({ project: p, stageName: s.name });
        }
      }
    }

    const readyDelivery = activeProjects.filter((p) => canConfirmClientDelivery(p));

    const rows: RoleDashboardRow[] = activeProjects.map((p) => {
      const stages = p.workflowStages || [];
      const currentStage =
        stages.find(
          (s) =>
            s.status === 'Confirmed - Pending QC' ||
            s.status === 'Revision Needed' ||
            s.status === 'In Progress' ||
            s.status === 'Not Started'
        ) || stages[stages.length - 1];

      const statusText = canConfirmClientDelivery(p)
        ? 'Ready for Client Delivery'
        : currentStage
        ? `${currentStage.name} · ${currentStage.status}`
        : p.status;

      return {
        id: p.id,
        title: p.name,
        subtitle: `${getClientName(input.clients, p.clientId)} · ${p.serviceLine || 'Production'}`,
        meta: `Due ${p.endDate} · ${p.progressPercentage}%`,
        status: statusText,
        statusTone: canConfirmClientDelivery(p)
          ? 'emerald'
          : mapStageStatusTone(currentStage?.status || 'Not Started'),
        targetModule: 'projects',
        targetSubSection: p.clientId
      };
    });

    const sideItems: RoleDashboardSideItem[] =
      pendingQCs.length > 0
        ? pendingQCs.map((q, idx) => ({
            id: `${q.project.id}-${idx}`,
            title: q.project.name,
            detail: `${q.stageName} (${q.roleCode}) · Due ${q.dueDate}`,
            badge: 'Pending QC',
            tone: 'amber'
          }))
        : [
            {
              id: 'qc-clear',
              title: 'All QC Gates Cleared',
              detail: 'No stages currently waiting on supervisor review',
              badge: 'Clear',
              tone: 'emerald'
            }
          ];

    return {
      personaId,
      role: input.role,
      title: 'Production Operations Command',
      subtitle: 'Master schedule across all 5 service lines, Supervisor QC gates, and delivery readiness',
      supportsMonthFilter: false,
      primaryCta: { label: 'Open Clients & Operations', module: 'projects' },
      secondaryCta: { label: 'Social Media Hub', module: 'smm' },
      kpis: [
        {
          id: 'sup-qc',
          label: 'Pending QC Gates',
          value: pendingQCs.length,
          sublabel: 'Stages awaiting your approval or revision',
          tone: pendingQCs.length > 0 ? 'amber' : 'emerald'
        },
        {
          id: 'sup-active',
          label: 'Active Projects',
          value: activeProjects.length,
          sublabel: `Across ${new Set(activeProjects.map((p) => p.clientId)).size} active clients`,
          tone: 'blue'
        },
        {
          id: 'sup-delivery',
          label: 'Ready for Delivery',
          value: readyDelivery.length,
          sublabel: 'Unlocked for handover & billing trigger',
          tone: 'emerald'
        },
        {
          id: 'sup-revisions',
          label: 'Active Revisions',
          value: revisions.length,
          sublabel: 'Stages currently in revision loop',
          tone: revisions.length > 0 ? 'rose' : 'default'
        }
      ],
      tableTitle: 'Active Client Production Pipelines',
      tableSubtitle: 'Click any project to jump directly to its client operations board',
      emptyTableMessage: 'No active projects right now.',
      rows,
      sidePanelTitle: 'Supervisor QC Approval Queue',
      sidePanelSubtitle: 'Sequential locks waiting on ROL-01',
      sideItems
    };
  }

  // ===========================================================================
  // 7. FINANCE MANAGER — Dual-Stream Balances, Receivables & PO Approvals
  // ===========================================================================
  if (personaId === 'finance-manager') {
    const balances = calculateFinancialBalances(
      input.transactions,
      input.blackCashInitialBalance,
      input.whiteBankInitialBalance
    );
    const { accountsReceivable } = calculateReceivablesAndPayables(input.invoices);
    const pendingPOs = input.purchaseOrders.filter((po) => po.status === 'Requested');
    const unpaidInvoices = input.invoices.filter((i) => i.status !== 'Paid');

    const rows: RoleDashboardRow[] = unpaidInvoices.map((inv) => ({
      id: inv.id,
      title: `${inv.invoiceNumber} · ${getClientName(input.clients, inv.clientId)}`,
      subtitle: `Issued ${inv.issueDate} · Total ${inv.total.toLocaleString()} ETB`,
      meta: `Due ${inv.dueDate}`,
      status: inv.status,
      statusTone: inv.status === 'Overdue' ? 'rose' : inv.status === 'Partially Paid' ? 'amber' : 'blue',
      note: `Remaining balance: ${(inv.balance ?? Math.max(0, inv.total - inv.paidAmount)).toLocaleString()} ETB`,
      targetModule: 'finance'
    }));

    const sideItems: RoleDashboardSideItem[] =
      pendingPOs.length > 0
        ? pendingPOs.map((po) => ({
            id: po.id,
            title: `${po.poNumber} · ${po.vendor}`,
            detail: `${po.totalAmount.toLocaleString()} ETB · ${po.date}`,
            badge: 'Pending PO',
            tone: 'amber'
          }))
        : [
            {
              id: 'po-clear',
              title: 'No pending purchase orders',
              detail: 'All procurement requests reviewed',
              badge: 'Clear',
              tone: 'emerald'
            }
          ];

    const combinedLiquidity = balances.whiteBankBalance + balances.blackCashBalance;

    return {
      personaId,
      role: input.role,
      title: 'Finance & Treasury Dashboard',
      subtitle: 'Dual-stream ledger liquidity (White Bank & Black Cash), receivables, and purchase approvals',
      supportsMonthFilter: false,
      primaryCta: { label: 'Open Finance Ledger', module: 'finance' },
      secondaryCta: { label: 'Procurement & POs', module: 'procurement' },
      kpis: [
        {
          id: 'fin-total',
          label: 'Combined Liquidity',
          value: `${(combinedLiquidity / 1000000).toFixed(2)}M ETB`,
          sublabel: 'White Bank + Black Cash net balance',
          tone: 'emerald'
        },
        {
          id: 'fin-white',
          label: 'White Bank Stream',
          value: `${Math.round(balances.whiteBankBalance / 1000).toLocaleString()}k ETB`,
          sublabel: 'Official bank & tax-invoiceable treasury',
          tone: 'blue'
        },
        {
          id: 'fin-black',
          label: 'Black Cash Stream',
          value: `${Math.round(balances.blackCashBalance / 1000).toLocaleString()}k ETB`,
          sublabel: 'Petty cash & on-set shoot disbursements',
          tone: 'default'
        },
        {
          id: 'fin-ar',
          label: 'Accounts Receivable',
          value: `${Math.round(accountsReceivable / 1000).toLocaleString()}k ETB`,
          sublabel: `${unpaidInvoices.length} open invoice${unpaidInvoices.length === 1 ? '' : 's'} · ${pendingPOs.length} POs pending`,
          tone: unpaidInvoices.some((i) => i.status === 'Overdue') ? 'rose' : 'accent'
        }
      ],
      tableTitle: 'Open Client Invoices & Receivables',
      tableSubtitle: 'Outstanding balances requiring collection or reconciliation',
      emptyTableMessage: 'All client invoices are settled.',
      rows,
      sidePanelTitle: 'Pending Purchase Orders',
      sidePanelSubtitle: 'Awaiting Finance Manager approval',
      sideItems
    };
  }

  // ===========================================================================
  // 8. MARKETING / ADS SPECIALIST / MEDIA BUYER — Campaigns, Spend & ROAS
  // ===========================================================================
  if (personaId === 'marketing-ads') {
    const activeCampaigns = input.adCampaigns.filter((c) => c.status === 'Active');
    const totalSpend = input.adCampaigns.reduce((s, c) => s + (c.actualSpend || 0), 0);
    const totalRevenue = input.adCampaigns.reduce((s, c) => s + (c.revenueGenerated || 0), 0);
    const totalLeads = input.adCampaigns.reduce((s, c) => s + (c.leads || 0), 0);
    const blendedRoas = totalSpend > 0 ? (totalRevenue / totalSpend).toFixed(2) : '0.00';
    const openLeads = input.leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost');

    const rows: RoleDashboardRow[] = input.adCampaigns.map((camp) => {
      const roas = camp.actualSpend > 0 ? (camp.revenueGenerated / camp.actualSpend).toFixed(1) : '0.0';
      return {
        id: camp.id,
        title: camp.name,
        subtitle: `${getClientName(input.clients, camp.clientId)} · ${camp.platform}`,
        meta: `Spend ${camp.actualSpend.toLocaleString()} / ${camp.allocatedBudget.toLocaleString()} ETB`,
        status: `${camp.status} · ${roas}x ROAS`,
        statusTone: camp.status === 'Active' ? 'emerald' : camp.status === 'Pending Approval' ? 'amber' : 'neutral',
        note: `${camp.leads.toLocaleString()} leads · ${camp.clicks.toLocaleString()} clicks`,
        targetModule: 'advertising'
      };
    });

    const sideItems: RoleDashboardSideItem[] = openLeads.slice(0, 5).map((l) => ({
      id: l.id,
      title: l.companyName,
      detail: `${l.contactPerson} · ${(l.estimatedValue / 1000).toFixed(0)}k ETB`,
      badge: l.stage,
      tone: l.stage === 'Negotiation' || l.stage === 'Proposal' ? 'accent' : 'neutral'
    }));

    return {
      personaId,
      role: input.role,
      title: 'Performance Marketing & Ads Dashboard',
      subtitle: 'Live paid media spend, campaign ROAS, lead generation, and sales pipeline',
      supportsMonthFilter: false,
      primaryCta: { label: 'Open Ad Campaigns', module: 'advertising' },
      secondaryCta: { label: 'Open Operations', module: 'projects' },
      kpis: [
        {
          id: 'ads-active',
          label: 'Active Campaigns',
          value: activeCampaigns.length,
          sublabel: `Out of ${input.adCampaigns.length} managed campaigns`,
          tone: 'emerald'
        },
        {
          id: 'ads-spend',
          label: 'Total Ad Spend',
          value: `${Math.round(totalSpend / 1000).toLocaleString()}k ETB`,
          sublabel: 'Deployed across Meta, TikTok & Google',
          tone: 'blue'
        },
        {
          id: 'ads-roas',
          label: 'Blended ROAS',
          value: `${blendedRoas}x`,
          sublabel: `${totalLeads.toLocaleString()} total leads generated`,
          tone: 'accent'
        },
        {
          id: 'ads-pipeline',
          label: 'Open Sales Leads',
          value: openLeads.length,
          sublabel: 'Active opportunities in CRM funnel',
          tone: 'default'
        }
      ],
      tableTitle: 'Managed Advertising Campaigns',
      tableSubtitle: 'Live spend utilization, lead output, and ROAS performance',
      emptyTableMessage: 'No ad campaigns launched yet.',
      rows,
      sidePanelTitle: 'Active Agency Leads',
      sidePanelSubtitle: 'Current CRM opportunities',
      sideItems
    };
  }

  // ===========================================================================
  // 9. WEB DEVELOPER (ROL-06) & BRAND STRATEGIST (ROL-07)
  // ===========================================================================
  if (personaId === 'web-developer' || personaId === 'brand-strategist') {
    const targetService = personaId === 'web-developer' ? 'Website Development' : 'Branding';
    const roleCode = getOperationRoleForUser(input.role);
    const myProjects = normalizedProjects.filter(
      (p) =>
        p.serviceLine === targetService ||
        (roleCode && (p.workflowStages || []).some((s) => s.roleCode === roleCode))
    );
    const activeMyProjects = myProjects.filter((p) => !p.isArchived);
    const completedMyProjects = myProjects.filter((p) => p.isArchived || p.progressPercentage === 100);
    const pendingQC = activeMyProjects.filter((p) =>
      (p.workflowStages || []).some((s) => s.roleCode === roleCode && s.status === 'Confirmed - Pending QC')
    ).length;

    const rows: RoleDashboardRow[] = activeMyProjects.map((p) => {
      const stage = (p.workflowStages || []).find((s) => s.roleCode === roleCode) || (p.workflowStages || [])[0];
      return {
        id: p.id,
        title: p.name,
        subtitle: `${getClientName(input.clients, p.clientId)} · ${p.serviceLine}`,
        meta: `Due ${stage?.dueDate || p.endDate} · ${p.progressPercentage}%`,
        status: stage ? `${stage.name}: ${stage.status}` : p.status,
        statusTone: mapStageStatusTone(stage?.status || 'In Progress'),
        note: stage?.completionNote || p.deliverables,
        targetModule: 'projects',
        targetSubSection: p.clientId
      };
    });

    const myTasks = input.tasks.filter((t) => t.status !== 'Done').slice(0, 5);
    const sideItems: RoleDashboardSideItem[] = myTasks.map((t) => ({
      id: t.id,
      title: t.title,
      detail: `Due ${t.dueDate} · ${t.priority} priority`,
      badge: t.status,
      tone: t.status === 'In Review' ? 'amber' : t.status === 'In Progress' ? 'accent' : 'neutral'
    }));

    return {
      personaId,
      role: input.role,
      title:
        personaId === 'web-developer'
          ? 'Web Developer Workspace'
          : 'Brand Strategist Workspace',
      subtitle: `${targetService} builds, milestone stages, and QC status`,
      supportsMonthFilter: false,
      primaryCta: { label: `Open ${targetService} Projects`, module: 'projects' },
      secondaryCta: { label: 'Team Chat', module: 'messages' },
      kpis: [
        {
          id: 'spec-active',
          label: `Active ${targetService}`,
          value: activeMyProjects.length,
          sublabel: 'Projects assigned to your specialty',
          tone: 'accent'
        },
        {
          id: 'spec-completed',
          label: 'Completed / Delivered',
          value: completedMyProjects.length,
          sublabel: 'Shipped client deliverables',
          tone: 'emerald'
        },
        {
          id: 'spec-qc',
          label: 'Waiting Supervisor QC',
          value: pendingQC,
          sublabel: 'Submitted notes awaiting ROL-01 sign-off',
          tone: 'amber'
        },
        {
          id: 'spec-tasks',
          label: 'Open Sprint Tasks',
          value: myTasks.length,
          sublabel: 'Active deliverables across projects',
          tone: 'blue'
        }
      ],
      tableTitle: `Active ${targetService} Projects`,
      tableSubtitle: 'Your assigned workflow stages and upcoming delivery dates',
      emptyTableMessage: `No active ${targetService.toLowerCase()} projects right now.`,
      rows,
      sidePanelTitle: 'Upcoming Milestones & Tasks',
      sidePanelSubtitle: 'Current priority deliverables',
      sideItems
    };
  }

  // ===========================================================================
  // 10. HR MANAGER — Headcount, Leave Requests & Team Workload Capacity
  // ===========================================================================
  if (personaId === 'hr-manager') {
    const activeStaff = input.employees.filter((e) => e.status === 'Active');
    const pendingLeaves = input.leaveRequests.filter((l) => l.status === 'Pending');
    const avgCap =
      input.employees.length > 0
        ? Math.round(
            input.employees.reduce((sum, e) => sum + (e.workloadCapacity || 0), 0) /
              input.employees.length
          )
        : 0;
    const highLoadStaff = input.employees.filter((e) => (e.workloadCapacity || 0) >= 85);

    const rows: RoleDashboardRow[] = input.employees.map((emp) => ({
      id: emp.id,
      title: emp.fullName,
      subtitle: `${emp.position} · ${emp.department}`,
      meta: `Joined ${emp.joiningDate}`,
      status: `${emp.workloadCapacity}% Capacity · ${emp.status}`,
      statusTone: emp.workloadCapacity >= 90 ? 'rose' : emp.workloadCapacity >= 75 ? 'amber' : 'emerald',
      targetModule: 'hr'
    }));

    const sideItems: RoleDashboardSideItem[] =
      pendingLeaves.length > 0
        ? pendingLeaves.map((l) => ({
            id: l.id,
            title: l.employeeName || 'Team Member',
            detail: `${l.leaveType} · ${l.startDate} to ${l.endDate}`,
            badge: 'Pending',
            tone: 'amber'
          }))
        : [
            {
              id: 'leave-clear',
              title: 'No pending leave requests',
              detail: 'All team leave applications are resolved',
              badge: 'Clear',
              tone: 'emerald'
            }
          ];

    return {
      personaId,
      role: input.role,
      title: 'HR & People Operations Dashboard',
      subtitle: 'Team headcount, workload utilization, and pending leave approvals',
      supportsMonthFilter: false,
      primaryCta: { label: 'Open HR & Team', module: 'hr' },
      secondaryCta: { label: 'Agency Reports', module: 'reports' },
      kpis: [
        {
          id: 'hr-headcount',
          label: 'Active Team Members',
          value: activeStaff.length,
          sublabel: `Out of ${input.employees.length} total staff profiles`,
          tone: 'emerald'
        },
        {
          id: 'hr-leaves',
          label: 'Pending Leave Requests',
          value: pendingLeaves.length,
          sublabel: 'Awaiting HR approval decision',
          tone: pendingLeaves.length > 0 ? 'amber' : 'default'
        },
        {
          id: 'hr-capacity',
          label: 'Avg Team Capacity',
          value: `${avgCap}%`,
          sublabel: 'Agency-wide workload utilization',
          tone: 'blue'
        },
        {
          id: 'hr-overload',
          label: 'High Workload (≥85%)',
          value: highLoadStaff.length,
          sublabel: 'Specialists nearing peak allocation',
          tone: highLoadStaff.length > 0 ? 'rose' : 'default'
        }
      ],
      tableTitle: 'Team Directory & Workload Capacity',
      tableSubtitle: 'Monitor department staffing and prevent creative burnout',
      emptyTableMessage: 'No employee profiles found.',
      rows,
      sidePanelTitle: 'Pending Leave Requests',
      sidePanelSubtitle: 'Requires HR Manager review',
      sideItems
    };
  }

  // ===========================================================================
  // 11. GENERAL EMPLOYEE — Personal Tasks, Assigned Projects & Deadlines
  // ===========================================================================
  const openTasks = input.tasks.filter((t) => t.status !== 'Done');
  const doneTasks = input.tasks.filter((t) => t.status === 'Done');
  const activeProjects = normalizedProjects.filter((p) => !p.isArchived);

  const rows: RoleDashboardRow[] = openTasks.map((t) => {
    const proj = normalizedProjects.find((p) => p.id === t.projectId);
    return {
      id: t.id,
      title: t.title,
      subtitle: proj ? `${proj.name} · ${t.priority} priority` : `${t.priority} priority`,
      meta: `Due ${t.dueDate} · ${t.estimatedHours}h est.`,
      status: t.status,
      statusTone:
        t.status === 'In Review' ? 'amber' : t.status === 'In Progress' ? 'blue' : 'neutral',
      note: t.description,
      targetModule: 'projects',
      targetSubSection: proj?.clientId
    };
  });

  const sideItems: RoleDashboardSideItem[] = activeProjects.slice(0, 5).map((p) => ({
    id: p.id,
    title: p.name,
    detail: `${getClientName(input.clients, p.clientId)} · Due ${p.endDate}`,
    badge: `${p.progressPercentage}%`,
    tone: 'accent'
  }));

  return {
    personaId: 'employee',
    role: input.role,
    title: 'My Workspace Dashboard',
    subtitle: 'Your active tasks, assigned agency projects, and upcoming deadlines',
    supportsMonthFilter: false,
    primaryCta: { label: 'Open Projects', module: 'projects' },
    secondaryCta: { label: 'Team Chat', module: 'messages' },
    kpis: [
      {
        id: 'emp-open',
        label: 'Open Tasks',
        value: openTasks.length,
        sublabel: 'Assigned deliverables in queue',
        tone: 'accent'
      },
      {
        id: 'emp-done',
        label: 'Completed Tasks',
        value: doneTasks.length,
        sublabel: 'Finished deliverables logged',
        tone: 'emerald'
      },
      {
        id: 'emp-projects',
        label: 'Active Projects',
        value: activeProjects.length,
        sublabel: 'Client campaigns currently running',
        tone: 'blue'
      },
      {
        id: 'emp-review',
        label: 'In Review',
        value: openTasks.filter((t) => t.status === 'In Review').length,
        sublabel: 'Submitted for supervisor check',
        tone: 'amber'
      }
    ],
    tableTitle: 'My Active Deliverables & Tasks',
    tableSubtitle: 'Focus list ordered by priority and target deadline',
    emptyTableMessage: 'All assigned tasks are completed.',
    rows,
    sidePanelTitle: 'Active Client Projects',
    sidePanelSubtitle: 'Quick jump into project workspaces',
    sideItems
  };
}
