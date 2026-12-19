import {
  ClientMonthlyQuota,
  ClientOperationsFeedEntry,
  Project,
  SMMPlatform,
  SocialHubContentType,
  SocialHubHandoffNote,
  SocialHubItem,
  SocialHubStageStatus
} from '../types';
import { ensureProjectWorkflow } from './operationsWorkflow';

export const MONTH_SHORT_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
] as const;

export const MONTH_FULL_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
] as const;

export const SOCIAL_HUB_PLATFORMS: SMMPlatform[] = [
  'Instagram',
  'TikTok',
  'Facebook',
  'LinkedIn',
  'YouTube'
];

export interface PipelineStepDefinition {
  status: SocialHubStageStatus;
  shortLabel: string;
  roleLabel: string;
  defaultActor: string;
  defaultSimulationNote: string;
}

const VIDEO_PIPELINE_STEPS: PipelineStepDefinition[] = [
  {
    status: 'Pre-Production',
    shortLabel: 'Pre-Production',
    roleLabel: 'Content Dev (ROL-02)',
    defaultActor: 'Hanna Girma',
    defaultSimulationNote: 'Script, hook breakdown, and shot list confirmed in production brief.'
  },
  {
    status: 'Production',
    shortLabel: 'Production',
    roleLabel: 'Cinematographer (ROL-03)',
    defaultActor: 'Yonas Bekele',
    defaultSimulationNote: 'Principal shoot wrapped; raw 4K footage and clean audio logged to NAS.'
  },
  {
    status: 'Post-Production',
    shortLabel: 'Post-Production',
    roleLabel: 'Video Editor (ROL-04)',
    defaultActor: 'Bereket Alemu',
    defaultSimulationNote: 'Final cut graded, captions burned in, audio mastered, and export verified.'
  },
  {
    status: 'Ready to Post (QC Confirmed)',
    shortLabel: 'QC Confirmed',
    roleLabel: 'Production Supervisor (ROL-01)',
    defaultActor: 'Kidist Tsegaye',
    defaultSimulationNote: '100% QC Confirmed — brand compliance, pacing, and captions approved for publishing.'
  },
  {
    status: 'Posted Successfully',
    shortLabel: 'Posted',
    roleLabel: 'Social Media Manager (ROL-16)',
    defaultActor: 'Liya Mekonnen',
    defaultSimulationNote: 'Published live across target platform with verified caption & hashtags.'
  }
];

const GRAPHIC_PIPELINE_STEPS: PipelineStepDefinition[] = [
  {
    status: 'Pre-Production',
    shortLabel: 'Pre-Production',
    roleLabel: 'Content Dev (ROL-02)',
    defaultActor: 'Hanna Girma',
    defaultSimulationNote: 'Copy hierarchy, headline hooks, and visual brief confirmed for design.'
  },
  {
    status: 'Post-Production',
    shortLabel: 'Post-Production',
    roleLabel: 'Graphic Designer (ROL-05)',
    defaultActor: 'Selamawit Kebede',
    defaultSimulationNote: 'High-res carousel/static frames exported to brand specs and folder logged.'
  },
  {
    status: 'Ready to Post (QC Confirmed)',
    shortLabel: 'QC Confirmed',
    roleLabel: 'Production Supervisor (ROL-01)',
    defaultActor: 'Kidist Tsegaye',
    defaultSimulationNote: '100% QC Confirmed — typography, logo safe area, and messaging cleared to post.'
  },
  {
    status: 'Posted Successfully',
    shortLabel: 'Posted',
    roleLabel: 'Social Media Manager (ROL-16)',
    defaultActor: 'Liya Mekonnen',
    defaultSimulationNote: 'Published live on schedule with final captions, alt text, and hashtags.'
  }
];

export function getPipelineSteps(contentType: SocialHubContentType): PipelineStepDefinition[] {
  return contentType === 'Video' ? VIDEO_PIPELINE_STEPS : GRAPHIC_PIPELINE_STEPS;
}

export function getStageIndex(
  contentType: SocialHubContentType,
  status: SocialHubStageStatus
): number {
  const steps = getPipelineSteps(contentType);
  const idx = steps.findIndex((s) => s.status === status);
  return idx >= 0 ? idx : 0;
}

export function getNextPipelineStep(
  contentType: SocialHubContentType,
  currentStatus: SocialHubStageStatus
): PipelineStepDefinition | null {
  const steps = getPipelineSteps(contentType);
  const idx = steps.findIndex((s) => s.status === currentStatus);
  if (idx < 0 || idx >= steps.length - 1) return null;
  return steps[idx + 1];
}

export function canPublishSocialHubItem(item: Pick<SocialHubItem, 'status'>): boolean {
  return item.status === 'Ready to Post (QC Confirmed)';
}

export function isInProductionStatus(status: SocialHubStageStatus): boolean {
  return (
    status === 'Pre-Production' ||
    status === 'Production' ||
    status === 'Post-Production'
  );
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  // monthIndex is 0-based (0 = Jan, 11 = Dec)
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function formatIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export interface CalendarDayCell {
  dateStr: string;
  dayNumber: number;
  weekdayIndex: number; // 0 = Sun ... 6 = Sat
}

export function buildMonthDays(year: number, monthIndex: number): {
  leadingEmptyCells: number;
  days: CalendarDayCell[];
} {
  const totalDays = getDaysInMonth(year, monthIndex);
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const days: CalendarDayCell[] = [];
  for (let d = 1; d <= totalDays; d++) {
    days.push({
      dateStr: formatIsoDate(year, monthIndex, d),
      dayNumber: d,
      weekdayIndex: (firstWeekday + d - 1) % 7
    });
  }
  return { leadingEmptyCells: firstWeekday, days };
}

export function matchesYearMonth(dateStr: string, year: number, monthIndex: number): boolean {
  if (!dateStr || dateStr.length < 7) return false;
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  return dateStr.startsWith(prefix);
}

export interface QuotaBucketMetrics {
  total: number;
  posted: number;
  remaining: number;
  scheduled: number;
  percent: number;
}

export interface ClientMonthKPIs {
  videos: QuotaBucketMetrics;
  graphics: QuotaBucketMetrics;
  inProduction: number;
  inProductionBreakdown: {
    preProduction: number;
    production: number;
    postProduction: number;
  };
  readyToPost: number;
  totalPosted: number;
  totalContracted: number;
}

export function calculateClientMonthKPIs(
  items: SocialHubItem[],
  quota: ClientMonthlyQuota | undefined,
  clientId: string,
  year: number,
  monthIndex: number
): ClientMonthKPIs {
  const monthItems = items.filter(
    (item) => item.clientId === clientId && matchesYearMonth(item.scheduledDate, year, monthIndex)
  );

  const videosTotal = quota?.videosQuota ?? 8;
  const graphicsTotal = quota?.graphicsQuota ?? 12;

  const videoItems = monthItems.filter((i) => i.contentType === 'Video');
  const graphicItems = monthItems.filter((i) => i.contentType === 'Graphic');

  const videosPosted = videoItems.filter((i) => i.status === 'Posted Successfully').length;
  const graphicsPosted = graphicItems.filter((i) => i.status === 'Posted Successfully').length;

  const preProduction = monthItems.filter((i) => i.status === 'Pre-Production').length;
  const production = monthItems.filter((i) => i.status === 'Production').length;
  const postProduction = monthItems.filter((i) => i.status === 'Post-Production').length;
  const readyToPost = monthItems.filter((i) => i.status === 'Ready to Post (QC Confirmed)').length;

  return {
    videos: {
      total: videosTotal,
      posted: videosPosted,
      remaining: Math.max(0, videosTotal - videosPosted),
      scheduled: videoItems.length,
      percent: videosTotal > 0 ? Math.min(100, Math.round((videosPosted / videosTotal) * 100)) : 0
    },
    graphics: {
      total: graphicsTotal,
      posted: graphicsPosted,
      remaining: Math.max(0, graphicsTotal - graphicsPosted),
      scheduled: graphicItems.length,
      percent:
        graphicsTotal > 0 ? Math.min(100, Math.round((graphicsPosted / graphicsTotal) * 100)) : 0
    },
    inProduction: preProduction + production + postProduction,
    inProductionBreakdown: {
      preProduction,
      production,
      postProduction
    },
    readyToPost,
    totalPosted: videosPosted + graphicsPosted,
    totalContracted: videosTotal + graphicsTotal
  };
}

export interface MonthSummaryMetric {
  monthIndex: number;
  shortLabel: string;
  fullLabel: string;
  completedCount: number;
  totalTarget: number;
  scheduledCount: number;
  readyCount: number;
}

export function calculateTwelveMonthSummaries(
  items: SocialHubItem[],
  quota: ClientMonthlyQuota | undefined,
  clientId: string,
  year: number
): MonthSummaryMetric[] {
  const totalTarget = (quota?.videosQuota ?? 8) + (quota?.graphicsQuota ?? 12);
  return MONTH_SHORT_LABELS.map((shortLabel, monthIndex) => {
    const monthItems = items.filter(
      (i) => i.clientId === clientId && matchesYearMonth(i.scheduledDate, year, monthIndex)
    );
    const completedCount = monthItems.filter((i) => i.status === 'Posted Successfully').length;
    const readyCount = monthItems.filter((i) => i.status === 'Ready to Post (QC Confirmed)').length;
    return {
      monthIndex,
      shortLabel,
      fullLabel: MONTH_FULL_LABELS[monthIndex],
      completedCount,
      totalTarget,
      scheduledCount: monthItems.length,
      readyCount
    };
  });
}

/**
 * Derive live Social Media Hub status & handoff notes from a linked Project in Project & Operations.
 * Ensures changes in Operations immediately reflect in Social Media Hub.
 */
export function deriveSocialStatusFromProject(project: Project): {
  status: SocialHubStageStatus;
  contentType: SocialHubContentType;
  handoffNotes: SocialHubHandoffNote[];
  livePostUrl?: string;
  postedAt?: string;
  postedBy?: string;
} {
  const normalized = ensureProjectWorkflow(project);
  const stages = normalized.workflowStages || [];
  const isGraphics = normalized.serviceLine === 'Graphics';
  const contentType: SocialHubContentType = isGraphics ? 'Graphic' : 'Video';

  const socialStage = stages.find((s) => s.isSocialPublishingStage);
  const postStage = stages.find((s) => s.requires100PercentConfirmationOnQC);

  let status: SocialHubStageStatus = 'Pre-Production';

  if (socialStage && (socialStage.status === 'Published' || socialStage.status === 'Delivered')) {
    status = 'Posted Successfully';
  } else if (
    postStage &&
    postStage.status === 'Approved (100% Confirmed)' &&
    postStage.qc_status === 'Approved' &&
    postStage.is_100_percent_confirmed === true
  ) {
    status = 'Ready to Post (QC Confirmed)';
  } else if (isGraphics) {
    const stg1 = stages[0];
    if (stg1 && (stg1.status === 'Approved' || stg1.status === 'Delivered')) {
      status = 'Post-Production';
    } else {
      status = 'Pre-Production';
    }
  } else {
    const stg1 = stages[0];
    const stg2 = stages[1];
    if (stg2 && (stg2.status === 'Approved' || stg2.status === 'Delivered')) {
      status = 'Post-Production';
    } else if (stg1 && (stg1.status === 'Approved' || stg1.status === 'Delivered')) {
      status = 'Production';
    } else {
      status = 'Pre-Production';
    }
  }

  const handoffNotes: SocialHubHandoffNote[] = [];
  for (const stg of stages) {
    let mappedStage: SocialHubStageStatus = 'Pre-Production';
    if (stg.isSocialPublishingStage) mappedStage = 'Posted Successfully';
    else if (stg.name.toLowerCase().includes('post')) mappedStage = 'Post-Production';
    else if (stg.stageNumber === 2 && !isGraphics) mappedStage = 'Production';
    else mappedStage = 'Pre-Production';

    if (stg.completionNote) {
      handoffNotes.push({
        id: `sync-note-${stg.id}`,
        stage: mappedStage,
        roleLabel: `${stg.roleTitle} (${stg.roleCode})`,
        actorName: stg.confirmedBy || stg.assigneeName || stg.roleTitle,
        note: stg.completionNote,
        timestamp: stg.confirmedAt || stg.dueDate
      });
    }
    if (stg.qcNote && (stg.status === 'Approved' || stg.status === 'Approved (100% Confirmed)')) {
      handoffNotes.push({
        id: `sync-qc-${stg.id}`,
        stage: stg.requires100PercentConfirmationOnQC ? 'Ready to Post (QC Confirmed)' : mappedStage,
        roleLabel: 'Production Supervisor (ROL-01)',
        actorName: stg.approvedBy || 'Kidist Tsegaye',
        note: stg.qcNote,
        timestamp: stg.approvedAt || stg.dueDate
      });
    }
    if (stg.published_url_note && (stg.status === 'Published' || stg.status === 'Delivered')) {
      handoffNotes.push({
        id: `sync-pub-${stg.id}`,
        stage: 'Posted Successfully',
        roleLabel: 'Social Media Manager (ROL-16)',
        actorName: stg.confirmedBy || 'Liya Mekonnen',
        note: stg.published_url_note,
        timestamp: stg.confirmedAt || stg.publishedTime || stg.dueDate
      });
    }
  }

  return {
    status,
    contentType,
    handoffNotes,
    livePostUrl: socialStage?.publishedLiveUrl,
    postedAt: socialStage?.publishedTime || socialStage?.confirmedAt,
    postedBy: socialStage?.confirmedBy
  };
}

export function advanceSocialHubItemPure(
  item: SocialHubItem,
  options?: {
    customNote?: string;
    actorName?: string;
    timestamp?: string;
    livePostUrl?: string;
  }
): { ok: boolean; item?: SocialHubItem; feedEntry?: ClientOperationsFeedEntry; error?: string } {
  const nextStep = getNextPipelineStep(item.contentType, item.status);
  if (!nextStep) {
    return { ok: false, error: 'Item has already reached Posted Successfully.' };
  }

  const ts = options?.timestamp || new Date().toISOString().replace('T', ' ').slice(0, 16);
  const actor = options?.actorName || nextStep.defaultActor;
  const noteText = options?.customNote?.trim() || nextStep.defaultSimulationNote;

  const newNote: SocialHubHandoffNote = {
    id: `hn-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    stage: nextStep.status,
    roleLabel: nextStep.roleLabel,
    actorName: actor,
    note: noteText,
    timestamp: ts
  };

  const isPublishingStep = nextStep.status === 'Posted Successfully';
  const simUrl =
    options?.livePostUrl?.trim() ||
    (isPublishingStep
      ? `https://${item.platform.toLowerCase()}.com/opentech/${item.id}`
      : item.livePostUrl);

  const updated: SocialHubItem = {
    ...item,
    status: nextStep.status,
    handoffNotes: [...item.handoffNotes, newNote],
    ...(isPublishingStep
      ? {
          livePostUrl: simUrl,
          publishConfirmationNote: noteText,
          postedAt: ts,
          postedBy: actor
        }
      : {})
  };

  const eventCode = isPublishingStep
    ? item.contentType === 'Video'
      ? 'EVT_VID_PUBLISHED'
      : 'EVT_GRX_PUBLISHED'
    : nextStep.status === 'Ready to Post (QC Confirmed)'
    ? 'EVT_QC_100_CONFIRMED'
    : 'EVT_OPS_STAGE_ADVANCED';

  const feedEntry: ClientOperationsFeedEntry = {
    id: `feed-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    clientId: item.clientId,
    itemId: item.id,
    itemTitle: item.title,
    contentType: item.contentType,
    eventCode,
    summary: isPublishingStep
      ? `Published "${item.title}" live on ${item.platform} (${item.contentType} quota updated).`
      : `Moved "${item.title}" to ${nextStep.status} — ${noteText}`,
    actorName: actor,
    livePostUrl: isPublishingStep ? simUrl : undefined,
    timestamp: ts
  };

  return { ok: true, item: updated, feedEntry };
}

export function publishSocialHubItemPure(
  item: SocialHubItem,
  payload: {
    livePostUrl: string;
    confirmationNote: string;
    actorName?: string;
    timestamp?: string;
  }
): { ok: boolean; item?: SocialHubItem; feedEntry?: ClientOperationsFeedEntry; error?: string } {
  if (!canPublishSocialHubItem(item)) {
    return {
      ok: false,
      error:
        'Publishing Lock Active: Item must reach "Ready to Post (QC Confirmed)" before it can be marked as Posted Successfully.'
    };
  }

  const liveUrl = payload.livePostUrl.trim();
  const note = payload.confirmationNote.trim();
  if (!liveUrl) {
    return { ok: false, error: 'Live Post URL is required to confirm publishing.' };
  }
  if (note.length < 4) {
    return { ok: false, error: 'Please enter a brief confirmation note before publishing.' };
  }

  const ts = payload.timestamp || new Date().toISOString().replace('T', ' ').slice(0, 16);
  const actor = payload.actorName || 'Liya Mekonnen';

  const handoffNote: SocialHubHandoffNote = {
    id: `hn-pub-${Date.now()}`,
    stage: 'Posted Successfully',
    roleLabel: 'Social Media Manager (ROL-16)',
    actorName: actor,
    note: `${note} · Live URL: ${liveUrl}`,
    timestamp: ts
  };

  const updated: SocialHubItem = {
    ...item,
    status: 'Posted Successfully',
    livePostUrl: liveUrl,
    publishConfirmationNote: note,
    postedAt: ts,
    postedBy: actor,
    handoffNotes: [...item.handoffNotes, handoffNote]
  };

  const feedEntry: ClientOperationsFeedEntry = {
    id: `feed-pub-${Date.now()}`,
    clientId: item.clientId,
    itemId: item.id,
    itemTitle: item.title,
    contentType: item.contentType,
    eventCode: item.contentType === 'Video' ? 'EVT_VID_PUBLISHED' : 'EVT_GRX_PUBLISHED',
    summary: `Published "${item.title}" on ${item.platform}. Posted count +1, Remaining -1.`,
    actorName: actor,
    livePostUrl: liveUrl,
    timestamp: ts
  };

  return { ok: true, item: updated, feedEntry };
}

export const initialClientMonthlyQuotas: ClientMonthlyQuota[] = [
  { clientId: 'cli-1', videosQuota: 8, graphicsQuota: 12 },
  { clientId: 'cli-2', videosQuota: 6, graphicsQuota: 10 },
  { clientId: 'cli-3', videosQuota: 6, graphicsQuota: 12 },
  { clientId: 'cli-4', videosQuota: 4, graphicsQuota: 8 },
  { clientId: 'cli-5', videosQuota: 6, graphicsQuota: 10 }
];

export function createInitialSocialHubItems(referenceDate: Date = new Date()): SocialHubItem[] {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth(); // 0-indexed current month
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const d = (day: number) => formatIsoDate(year, month, Math.min(day, getDaysInMonth(year, month)));
  const p = (day: number) =>
    formatIsoDate(prevYear, prevMonth, Math.min(day, getDaysInMonth(prevYear, prevMonth)));

  return [
    // =========================================================================
    // CLIENT 1: Telebirr (Ethio Telecom) — Quota: 8 Videos, 12 Graphics
    // =========================================================================
    {
      id: 'sh-101',
      clientId: 'cli-1',
      title: 'Instant Utility Pay 30s Reel',
      contentType: 'Video',
      platform: 'Instagram',
      scheduledDate: d(2),
      scheduledTime: '10:00 AM',
      status: 'Posted Successfully',
      livePostUrl: 'https://instagram.com/reel/telebirr-utility-pay',
      publishConfirmationNote: 'Amharic + English captions verified; pinned to Reels grid.',
      postedAt: `${d(2)} 10:04`,
      postedBy: 'Liya Mekonnen',
      captionBrief: 'Pay electricity & water bills in 10 seconds with Telebirr SuperApp.',
      handoffNotes: [
        {
          id: 'hn-101-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Hook script & 3-scene storyboard approved by account director.',
          timestamp: `${d(1)} 09:30`
        },
        {
          id: 'hn-101-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: 'Shot on Sony FX3 in Bole; raw clips stored in NAS/Telebirr/Utility30s.',
          timestamp: `${d(1)} 14:15`
        },
        {
          id: 'hn-101-3',
          stage: 'Post-Production',
          roleLabel: 'Video Editor (ROL-04)',
          actorName: 'Bereket Alemu',
          note: '9:16 vertical master cut exported with dynamic kinetic captions.',
          timestamp: `${d(1)} 17:45`
        },
        {
          id: 'hn-101-4',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed — audio mix and Telebirr logo lockup approved.',
          timestamp: `${d(2)} 08:30`
        },
        {
          id: 'hn-101-5',
          stage: 'Posted Successfully',
          roleLabel: 'Social Media Manager (ROL-16)',
          actorName: 'Liya Mekonnen',
          note: 'Live on Instagram Reels. Early engagement strong.',
          timestamp: `${d(2)} 10:04`
        }
      ]
    },
    {
      id: 'sh-102',
      clientId: 'cli-1',
      title: 'Zero-Fee QR Merchant Carousel',
      contentType: 'Graphic',
      platform: 'Facebook',
      scheduledDate: d(4),
      scheduledTime: '11:30 AM',
      status: 'Posted Successfully',
      livePostUrl: 'https://facebook.com/telebirr/posts/qr-merchant-carousel',
      publishConfirmationNote: '6-slide carousel published with merchant signup CTA link.',
      postedAt: `${d(4)} 11:32`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: [
        {
          id: 'hn-102-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: '6-slide copy deck & CTA copy finalized.',
          timestamp: `${d(3)} 10:00`
        },
        {
          id: 'hn-102-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'Exported 1080x1350 PNG slides in Drive/Telebirr/QR-Carousel.',
          timestamp: `${d(3)} 15:20`
        },
        {
          id: 'hn-102-3',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed — brand colors and fee disclaimer verified.',
          timestamp: `${d(4)} 09:00`
        },
        {
          id: 'hn-102-4',
          stage: 'Posted Successfully',
          roleLabel: 'Social Media Manager (ROL-16)',
          actorName: 'Liya Mekonnen',
          note: 'Published on Facebook with tracked UTM link.',
          timestamp: `${d(4)} 11:32`
        }
      ]
    },
    {
      id: 'sh-103',
      clientId: 'cli-1',
      title: 'Diaspora Remittance Explainer',
      contentType: 'Video',
      platform: 'TikTok',
      scheduledDate: d(6),
      scheduledTime: '02:00 PM',
      status: 'Posted Successfully',
      livePostUrl: 'https://tiktok.com/@telebirr/video/diaspora-remittance',
      publishConfirmationNote: 'Live on TikTok with trending audio bed and bilingual captions.',
      postedAt: `${d(6)} 14:02`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: [
        {
          id: 'hn-103-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: '45s script tailored for US/EU diaspora audience.',
          timestamp: `${d(4)} 11:00`
        },
        {
          id: 'hn-103-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: 'Studio green-screen shoot wrapped.',
          timestamp: `${d(5)} 10:30`
        },
        {
          id: 'hn-103-3',
          stage: 'Post-Production',
          roleLabel: 'Video Editor (ROL-04)',
          actorName: 'Bereket Alemu',
          note: 'Motion graphics UI overlay and color pass finished.',
          timestamp: `${d(5)} 17:15`
        },
        {
          id: 'hn-103-4',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed for TikTok release.',
          timestamp: `${d(6)} 09:10`
        },
        {
          id: 'hn-103-5',
          stage: 'Posted Successfully',
          roleLabel: 'Social Media Manager (ROL-16)',
          actorName: 'Liya Mekonnen',
          note: 'Posted on TikTok; live URL logged.',
          timestamp: `${d(6)} 14:02`
        }
      ]
    },
    {
      id: 'sh-104',
      clientId: 'cli-1',
      title: 'Fuel Station Tap-to-Pay Static',
      contentType: 'Graphic',
      platform: 'Instagram',
      scheduledDate: d(8),
      scheduledTime: '09:30 AM',
      status: 'Posted Successfully',
      livePostUrl: 'https://instagram.com/p/telebirr-fuel-tap',
      publishConfirmationNote: 'Published to Instagram feed + mirrored to Stories.',
      postedAt: `${d(8)} 09:31`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: [
        {
          id: 'hn-104-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Copy & promotional offer text verified.',
          timestamp: `${d(7)} 09:00`
        },
        {
          id: 'hn-104-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'Final static artwork uploaded to Drive/Telebirr/FuelTap.',
          timestamp: `${d(7)} 14:30`
        },
        {
          id: 'hn-104-3',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed.',
          timestamp: `${d(7)} 17:00`
        }
      ]
    },
    {
      id: 'sh-105',
      clientId: 'cli-1',
      title: 'SuperApp Mini-Apps Spotlight',
      contentType: 'Graphic',
      platform: 'LinkedIn',
      scheduledDate: d(10),
      scheduledTime: '04:00 PM',
      status: 'Posted Successfully',
      livePostUrl: 'https://linkedin.com/posts/telebirr-mini-apps',
      publishConfirmationNote: 'Executive B2B carousel live on LinkedIn.',
      postedAt: `${d(10)} 16:05`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: [
        {
          id: 'hn-105-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Partner ecosystem milestones drafted.',
          timestamp: `${d(9)} 10:00`
        },
        {
          id: 'hn-105-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'PDF carousel formatted for LinkedIn feed.',
          timestamp: `${d(9)} 15:40`
        },
        {
          id: 'hn-105-3',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed for corporate LinkedIn channel.',
          timestamp: `${d(10)} 11:00`
        }
      ]
    },
    {
      id: 'sh-106',
      clientId: 'cli-1',
      title: 'Telebirr Sanduq Savings 45s Reel',
      contentType: 'Video',
      platform: 'Instagram',
      scheduledDate: d(12),
      scheduledTime: '11:00 AM',
      status: 'Ready to Post (QC Confirmed)',
      captionBrief: 'Grow your daily savings automatically with Telebirr Sanduq.',
      handoffNotes: [
        {
          id: 'hn-106-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Script & savings calculator callouts confirmed.',
          timestamp: `${d(9)} 09:45`
        },
        {
          id: 'hn-106-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: 'Talent interview & b-roll wrapped at Merkato & Bole.',
          timestamp: `${d(10)} 15:20`
        },
        {
          id: 'hn-106-3',
          stage: 'Post-Production',
          roleLabel: 'Video Editor (ROL-04)',
          actorName: 'Bereket Alemu',
          note: 'Final cut exported (4K + 1080p Reels) in NAS/Telebirr/Sanduq45s.',
          timestamp: `${d(11)} 14:10`
        },
        {
          id: 'hn-106-4',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed — approved for Social Media Manager publishing.',
          timestamp: `${d(11)} 17:30`
        }
      ]
    },
    {
      id: 'sh-107',
      clientId: 'cli-1',
      title: 'Holiday Cashback Promo Poster',
      contentType: 'Graphic',
      platform: 'Instagram',
      scheduledDate: d(14),
      scheduledTime: '01:00 PM',
      status: 'Ready to Post (QC Confirmed)',
      captionBrief: 'Get 5% instant cashback on every QR payment this weekend.',
      handoffNotes: [
        {
          id: 'hn-107-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Promo headline, terms, and hashtag set finalized.',
          timestamp: `${d(11)} 11:00`
        },
        {
          id: 'hn-107-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'Square & 4:5 exports saved in Drive/Telebirr/HolidayCashback.',
          timestamp: `${d(12)} 16:00`
        },
        {
          id: 'hn-107-3',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed — ready for scheduled slot.',
          timestamp: `${d(13)} 10:15`
        }
      ]
    },
    {
      id: 'sh-108',
      clientId: 'cli-1',
      title: 'Street Vox-Pop: Cashless Addis',
      contentType: 'Video',
      platform: 'TikTok',
      scheduledDate: d(17),
      scheduledTime: '05:30 PM',
      status: 'Post-Production',
      captionBrief: 'Addis shoppers share how fast Telebirr makes daily errands.',
      handoffNotes: [
        {
          id: 'hn-108-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Interview questions and consent checklist finalized.',
          timestamp: `${d(12)} 10:00`
        },
        {
          id: 'hn-108-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: '14 street interviews filmed; wireless lav audio verified.',
          timestamp: `${d(14)} 16:40`
        },
        {
          id: 'hn-108-3',
          stage: 'Post-Production',
          roleLabel: 'Video Editor (ROL-04)',
          actorName: 'Bereket Alemu',
          note: 'Rough assembly complete; finalizing Amharic subtitle animations.',
          timestamp: `${d(15)} 11:30`
        }
      ]
    },
    {
      id: 'sh-109',
      clientId: 'cli-1',
      title: 'Telebirr SuperApp Q4 Commercial Film',
      contentType: 'Video',
      platform: 'YouTube',
      scheduledDate: d(20),
      scheduledTime: '06:00 PM',
      linkedProjectId: 'proj-1',
      status: 'Pre-Production',
      captionBrief: 'Flagship 60s commercial film linked live to Operations PRJ-24-01.',
      handoffNotes: [
        {
          id: 'hn-109-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Linked to Operations workflow PRJ-24-01 — script & storyboard in review.',
          timestamp: `${d(14)} 09:00`
        }
      ]
    },
    {
      id: 'sh-110',
      clientId: 'cli-1',
      title: 'Merchant Onboarding Checklist Infographic',
      contentType: 'Graphic',
      platform: 'Facebook',
      scheduledDate: d(22),
      scheduledTime: '10:30 AM',
      status: 'Post-Production',
      handoffNotes: [
        {
          id: 'hn-110-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: '4-step onboarding copy approved.',
          timestamp: `${d(15)} 09:15`
        },
        {
          id: 'hn-110-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'Vector icons & typography polish underway.',
          timestamp: `${d(16)} 13:00`
        }
      ]
    },
    {
      id: 'sh-111',
      clientId: 'cli-1',
      title: 'Behind-the-Scenes Studio Teaser',
      contentType: 'Video',
      platform: 'Instagram',
      scheduledDate: d(25),
      scheduledTime: '03:00 PM',
      status: 'Production',
      handoffNotes: [
        {
          id: 'hn-111-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Shot list for BTS reel confirmed.',
          timestamp: `${d(15)} 10:00`
        },
        {
          id: 'hn-111-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: 'On-set gimbal capture scheduled with lighting team.',
          timestamp: `${d(17)} 09:30`
        }
      ]
    },
    {
      id: 'sh-112',
      clientId: 'cli-1',
      title: 'Month-End Airtime Bonus Graphic',
      contentType: 'Graphic',
      platform: 'Instagram',
      scheduledDate: d(28),
      scheduledTime: '09:00 AM',
      status: 'Pre-Production',
      handoffNotes: [
        {
          id: 'hn-112-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Drafting promotional copy & visual concept.',
          timestamp: `${d(18)} 11:00`
        }
      ]
    },
    // Previous month historical posts for Telebirr (populates 12-Month Strip!)
    {
      id: 'sh-190',
      clientId: 'cli-1',
      title: 'SuperApp v3.2 Launch Recap Reel',
      contentType: 'Video',
      platform: 'Instagram',
      scheduledDate: p(5),
      scheduledTime: '11:00 AM',
      status: 'Posted Successfully',
      livePostUrl: 'https://instagram.com/reel/telebirr-v32-recap',
      postedAt: `${p(5)} 11:02`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: []
    },
    {
      id: 'sh-191',
      clientId: 'cli-1',
      title: 'Micro-Credit Eligibility Guide',
      contentType: 'Graphic',
      platform: 'Facebook',
      scheduledDate: p(14),
      scheduledTime: '02:00 PM',
      status: 'Posted Successfully',
      livePostUrl: 'https://facebook.com/telebirr/posts/micro-credit-guide',
      postedAt: `${p(14)} 14:01`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: []
    },

    // =========================================================================
    // CLIENT 2: Dashen Bank SC — Quota: 6 Videos, 10 Graphics
    // =========================================================================
    {
      id: 'sh-201',
      clientId: 'cli-2',
      title: 'Amole Instant Loan Walkthrough',
      contentType: 'Video',
      platform: 'YouTube',
      scheduledDate: d(3),
      scheduledTime: '10:00 AM',
      status: 'Posted Successfully',
      livePostUrl: 'https://youtube.com/watch?v=dashen-amole-loan',
      publishConfirmationNote: 'Published to Dashen Bank YouTube Shorts & main feed.',
      postedAt: `${d(3)} 10:05`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: [
        {
          id: 'hn-201-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Compliance-cleared script finalized.',
          timestamp: `${d(1)} 10:00`
        },
        {
          id: 'hn-201-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: 'Branch & studio walkthrough captured.',
          timestamp: `${d(2)} 11:00`
        },
        {
          id: 'hn-201-3',
          stage: 'Post-Production',
          roleLabel: 'Video Editor (ROL-04)',
          actorName: 'Bereket Alemu',
          note: 'Final mastered edit exported.',
          timestamp: `${d(2)} 16:30`
        },
        {
          id: 'hn-201-4',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed.',
          timestamp: `${d(3)} 08:45`
        }
      ]
    },
    {
      id: 'sh-202',
      clientId: 'cli-2',
      title: 'Forex Rate Weekly Briefing Card',
      contentType: 'Graphic',
      platform: 'LinkedIn',
      scheduledDate: d(5),
      scheduledTime: '08:30 AM',
      status: 'Posted Successfully',
      livePostUrl: 'https://linkedin.com/posts/dashen-forex-weekly',
      publishConfirmationNote: 'Verified rates and published cleanly.',
      postedAt: `${d(5)} 08:33`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: [
        {
          id: 'hn-202-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Treasury data copy confirmed.',
          timestamp: `${d(4)} 14:00`
        },
        {
          id: 'hn-202-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'Branded data card exported.',
          timestamp: `${d(4)} 16:45`
        },
        {
          id: 'hn-202-3',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed.',
          timestamp: `${d(5)} 08:00`
        }
      ]
    },
    {
      id: 'sh-203',
      clientId: 'cli-2',
      title: 'Contactless Visa Card Benefits',
      contentType: 'Graphic',
      platform: 'Instagram',
      scheduledDate: d(9),
      scheduledTime: '12:00 PM',
      status: 'Posted Successfully',
      livePostUrl: 'https://instagram.com/p/dashen-visa-tap',
      publishConfirmationNote: 'Carousel live on Instagram & Facebook.',
      postedAt: `${d(9)} 12:04`,
      postedBy: 'Liya Mekonnen',
      handoffNotes: [
        {
          id: 'hn-203-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Card perks copy finalized.',
          timestamp: `${d(7)} 10:00`
        },
        {
          id: 'hn-203-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: '5-slide metallic gold carousel delivered.',
          timestamp: `${d(8)} 15:00`
        },
        {
          id: 'hn-203-3',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed.',
          timestamp: `${d(9)} 09:30`
        }
      ]
    },
    {
      id: 'sh-204',
      clientId: 'cli-2',
      title: 'Dashen Mobile Banking 45s Promo Reel',
      contentType: 'Video',
      platform: 'Instagram',
      scheduledDate: d(13),
      scheduledTime: '02:30 PM',
      linkedProjectId: 'proj-7',
      status: 'Ready to Post (QC Confirmed)',
      captionBrief: 'Linked to Operations PRJ-24-07 — 100% QC Confirmed and ready for one-click publish.',
      handoffNotes: [
        {
          id: 'hn-204-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: '45s mobile banking promo script approved.',
          timestamp: `${d(8)} 10:00`
        },
        {
          id: 'hn-204-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: 'Shot at Dashen HQ; raw footage archived.',
          timestamp: `${d(9)} 16:00`
        },
        {
          id: 'hn-204-3',
          stage: 'Post-Production',
          roleLabel: 'Video Editor (ROL-04)',
          actorName: 'Bereket Alemu',
          note: 'Master 9:16 & 16:9 renders verified.',
          timestamp: `${d(11)} 14:30`
        },
        {
          id: 'hn-204-4',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed (PRJ-24-07) — cleared for ROL-16 live posting.',
          timestamp: `${d(12)} 10:45`
        }
      ]
    },
    {
      id: 'sh-205',
      clientId: 'cli-2',
      title: 'SME Business Account Launch Poster',
      contentType: 'Graphic',
      platform: 'Facebook',
      scheduledDate: d(16),
      scheduledTime: '11:00 AM',
      status: 'Ready to Post (QC Confirmed)',
      handoffNotes: [
        {
          id: 'hn-205-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'SME benefits & call-center CTA approved.',
          timestamp: `${d(12)} 11:30`
        },
        {
          id: 'hn-205-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'Final artwork saved in Drive/Dashen/SME-Launch.',
          timestamp: `${d(14)} 15:10`
        },
        {
          id: 'hn-205-3',
          stage: 'Ready to Post (QC Confirmed)',
          roleLabel: 'Production Supervisor (ROL-01)',
          actorName: 'Kidist Tsegaye',
          note: '100% QC Confirmed — approved to publish.',
          timestamp: `${d(15)} 09:20`
        }
      ]
    },
    {
      id: 'sh-206',
      clientId: 'cli-2',
      title: 'Customer Story: Addis Roastery Export',
      contentType: 'Video',
      platform: 'LinkedIn',
      scheduledDate: d(19),
      scheduledTime: '03:00 PM',
      status: 'Production',
      handoffNotes: [
        {
          id: 'hn-206-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Founder interview script & b-roll outline finalized.',
          timestamp: `${d(13)} 10:00`
        },
        {
          id: 'hn-206-2',
          stage: 'Production',
          roleLabel: 'Cinematographer (ROL-03)',
          actorName: 'Yonas Bekele',
          note: 'Shooting on-location at roastery facility.',
          timestamp: `${d(16)} 14:00`
        }
      ]
    },
    {
      id: 'sh-207',
      clientId: 'cli-2',
      title: 'Cybersecurity Pin Safety Carousel',
      contentType: 'Graphic',
      platform: 'Instagram',
      scheduledDate: d(23),
      scheduledTime: '01:00 PM',
      status: 'Post-Production',
      handoffNotes: [
        {
          id: 'hn-207-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: '5 safety tips approved by security compliance.',
          timestamp: `${d(15)} 10:15`
        },
        {
          id: 'hn-207-2',
          stage: 'Post-Production',
          roleLabel: 'Graphic Designer (ROL-05)',
          actorName: 'Selamawit Kebede',
          note: 'Designing 5 illustrated slides in Figma/Illustrator.',
          timestamp: `${d(17)} 11:45`
        }
      ]
    },
    {
      id: 'sh-208',
      clientId: 'cli-2',
      title: 'Year-End Dividend Announcement Teaser',
      contentType: 'Video',
      platform: 'TikTok',
      scheduledDate: d(27),
      scheduledTime: '04:30 PM',
      status: 'Pre-Production',
      handoffNotes: [
        {
          id: 'hn-208-1',
          stage: 'Pre-Production',
          roleLabel: 'Content Dev (ROL-02)',
          actorName: 'Hanna Girma',
          note: 'Drafting 30s kinetic stats script.',
          timestamp: `${d(18)} 09:30`
        }
      ]
    }
  ];
}

export function createInitialSocialOperationsFeed(
  referenceDate: Date = new Date()
): ClientOperationsFeedEntry[] {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const d = (day: number) => formatIsoDate(year, month, Math.min(day, getDaysInMonth(year, month)));

  return [
    {
      id: 'feed-init-1',
      clientId: 'cli-1',
      itemId: 'sh-106',
      itemTitle: 'Telebirr Sanduq Savings 45s Reel',
      contentType: 'Video',
      eventCode: 'EVT_QC_100_CONFIRMED',
      summary: 'Production Supervisor confirmed 100% QC — unlocked for Social Media Manager.',
      actorName: 'Kidist Tsegaye',
      timestamp: `${d(11)} 17:30`
    },
    {
      id: 'feed-init-2',
      clientId: 'cli-1',
      itemId: 'sh-105',
      itemTitle: 'SuperApp Mini-Apps Spotlight',
      contentType: 'Graphic',
      eventCode: 'EVT_GRX_PUBLISHED',
      summary: 'Published live on LinkedIn. Graphics Posted +1, Remaining -1.',
      actorName: 'Liya Mekonnen',
      livePostUrl: 'https://linkedin.com/posts/telebirr-mini-apps',
      timestamp: `${d(10)} 16:05`
    },
    {
      id: 'feed-init-3',
      clientId: 'cli-2',
      itemId: 'sh-204',
      itemTitle: 'Dashen Mobile Banking 45s Promo Reel',
      contentType: 'Video',
      eventCode: 'EVT_QC_100_CONFIRMED',
      summary: 'Synced from Operations PRJ-24-07 — 100% QC Confirmed & Ready to Post.',
      actorName: 'Kidist Tsegaye',
      timestamp: `${d(12)} 10:45`
    }
  ];
}
