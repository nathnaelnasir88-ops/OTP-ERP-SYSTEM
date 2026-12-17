import {
  OperationRoleCode,
  OperationsEventLog,
  Project,
  ServiceLine,
  StageHandoffNote,
  StageStatus,
  UserRole,
  WorkflowStage
} from '../types';

export interface OperationRoleDefinition {
  code: OperationRoleCode;
  title: UserRole;
  shortTitle: string;
  scope: string;
  routine: string;
  badgeColor: string;
}

export const OPERATION_ROLE_DIRECTORY: Record<OperationRoleCode, OperationRoleDefinition> = {
  'ROL-01': {
    code: 'ROL-01',
    title: 'Production Supervisor',
    shortTitle: 'Supervisor',
    scope: 'Overarching Operations Lead across all 5 service lines (Video Production, Graphics, Website Development, Branding, Ads Management).',
    routine: 'Maintain master production schedule, enforce milestones & deadlines, assign stage owners, review QC gates (Approve / Request Revision), and confirm Final Client Delivery to trigger billing & archive.',
    badgeColor: '#1d1d1f'
  },
  'ROL-02': {
    code: 'ROL-02',
    title: 'Content Developer (Video)',
    shortTitle: 'Video Content Dev',
    scope: 'Video Production — Stage 1: Pre-Production',
    routine: 'Analyze client brief, ideate concepts, write scripts, create storyboards, and prepare shot list.',
    badgeColor: '#1d7dfa'
  },
  'ROL-03': {
    code: 'ROL-03',
    title: 'Cinematographer',
    shortTitle: 'Cinematographer',
    scope: 'Video Production — Stage 2: Production',
    routine: 'Set up camera, lighting & audio; direct/film on set; capture raw video & audio; log shoot details.',
    badgeColor: '#f73b9b'
  },
  'ROL-04': {
    code: 'ROL-04',
    title: 'Video Editor',
    shortTitle: 'Video Editor',
    scope: 'Video Production — Stage 3: Post-Production',
    routine: 'Ingest footage, assemble rough cuts, sound design, color grading, VFX, and render final video.',
    badgeColor: '#8b5cf6'
  },
  'ROL-05': {
    code: 'ROL-05',
    title: 'Graphic Designer',
    shortTitle: 'Graphic Designer',
    scope: 'Graphics, Branding & Ad Creatives Production',
    routine: 'Produce key visuals, identity systems, social carousels, ad creative variations, and print/digital export packages.',
    badgeColor: '#1ec94c'
  },
  'ROL-06': {
    code: 'ROL-06',
    title: 'Web Developer',
    shortTitle: 'Web Developer',
    scope: 'Website Development — Build & QA Launch',
    routine: 'Build responsive frontend/backend modules, configure CMS/analytics, run cross-device QA, SEO, and launch checks.',
    badgeColor: '#0ea5e9'
  },
  'ROL-07': {
    code: 'ROL-07',
    title: 'Brand Strategist',
    shortTitle: 'Brand Strategist',
    scope: 'Discovery, Creative Briefs, Wireframes & Brand Strategy',
    routine: 'Conduct research, define positioning/messaging pillars, structure creative briefs, and deliver UX/UI sitemaps.',
    badgeColor: '#f59e0b'
  },
  'ROL-08': {
    code: 'ROL-08',
    title: 'Ads Specialist',
    shortTitle: 'Ads Specialist',
    scope: 'Ads Management — Media Planning & Campaign Launch',
    routine: 'Architect funnel media plans, budget splits, pixel/CAPI tracking verification, and live ad set deployment.',
    badgeColor: '#ef4444'
  }
};

export interface StageTemplate {
  stageNumber: number;
  name: string;
  roleCode: OperationRoleCode;
  roleTitle: UserRole;
  routineSummary: string;
  routineChecklist: string[];
  notePromptLabel: string;
  notePlaceholder: string;
  eventCode: string;
  qcGate: boolean;
  defaultOffsetDays: number;
}

export interface ServiceLineDefinition {
  id: ServiceLine;
  code: string;
  shortName: string;
  description: string;
  accentColor: string;
  stages: StageTemplate[];
}

export const SERVICE_LINE_DEFINITIONS: Record<ServiceLine, ServiceLineDefinition> = {
  'Video Production': {
    id: 'Video Production',
    code: 'SVC-A',
    shortName: 'Video Production',
    description: 'End-to-end commercial, documentary & social video pipeline from script to master export.',
    accentColor: '#1d7dfa',
    stages: [
      {
        stageNumber: 1,
        name: 'Pre-Production',
        roleCode: 'ROL-02',
        roleTitle: 'Content Developer (Video)',
        routineSummary: 'Analyze client brief, ideate concepts, write scripts, create storyboards, prepare shot list.',
        routineChecklist: [
          'Analyze client brief & target KPIs',
          'Ideate visual concept & hook structure',
          'Write full script & voiceover cues',
          'Prepare storyboard frames & master shot list'
        ],
        notePromptLabel: 'Script / Concept Note',
        notePlaceholder: 'Summarize final script, approved storyboard beats, shot list highlights, and external Drive folder link...',
        eventCode: 'EVT_VID_PRE_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 7
      },
      {
        stageNumber: 2,
        name: 'Production',
        roleCode: 'ROL-03',
        roleTitle: 'Cinematographer',
        routineSummary: 'Set up camera, lighting & audio; direct/film on set; capture raw video & audio; log shoot details.',
        routineChecklist: [
          'Configure camera, lens, lighting & audio rigs',
          'Direct & capture all storyboarded scenes on set',
          'Verify clean raw video + sync audio takes',
          'Log camera cards, LUTs & raw footage storage path'
        ],
        notePromptLabel: 'Shoot Log & Footage Location Note',
        notePlaceholder: 'Log shoot day summary, best takes, camera/audio card IDs, and NAS/Google Drive raw footage path...',
        eventCode: 'EVT_VID_SHOOT_CONFIRMED',
        qcGate: false,
        defaultOffsetDays: 16
      },
      {
        stageNumber: 3,
        name: 'Post-Production',
        roleCode: 'ROL-04',
        roleTitle: 'Video Editor',
        routineSummary: 'Ingest footage, assemble rough cuts, sound design, color grading, VFX, render final video.',
        routineChecklist: [
          'Ingest & proxy raw footage from shoot log',
          'Assemble narrative rough & fine cuts',
          'Mix sound design, licensed music & voiceover',
          'Apply color grade, motion/VFX & export master cuts'
        ],
        notePromptLabel: 'Final Cut Note & Export Path',
        notePlaceholder: 'Detail aspect ratios rendered (16:9, 9:16), color/sound specs, and final export folder reference...',
        eventCode: 'EVT_VID_POST_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 26
      }
    ]
  },
  Graphics: {
    id: 'Graphics',
    code: 'SVC-B',
    shortName: 'Graphics',
    description: 'Campaign key visuals, social media carousels, OOH print layouts, and asset packaging.',
    accentColor: '#1ec94c',
    stages: [
      {
        stageNumber: 1,
        name: 'Creative Brief & Copy Direction',
        roleCode: 'ROL-07',
        roleTitle: 'Brand Strategist',
        routineSummary: 'Review campaign goals, define visual direction, key messaging, dimensions, and copy hierarchy.',
        routineChecklist: [
          'Confirm campaign objectives & audience persona',
          'Draft headline, sub-copy & CTA hierarchy',
          'List required print & digital format specs',
          'Reference moodboard & brand compliance notes'
        ],
        notePromptLabel: 'Creative Brief & Copy Reference Note',
        notePlaceholder: 'Summarize visual direction, copy deck highlights, and brief folder link...',
        eventCode: 'EVT_GFX_BRIEF_CONFIRMED',
        qcGate: false,
        defaultOffsetDays: 5
      },
      {
        stageNumber: 2,
        name: 'Visual Design & Layout',
        roleCode: 'ROL-05',
        roleTitle: 'Graphic Designer',
        routineSummary: 'Design hero visuals, social carousels, print layouts, and responsive format adaptations.',
        routineChecklist: [
          'Craft hero key visual concept',
          'Build platform-specific layouts & carousels',
          'Apply typography, grid & color compliance',
          'Organize working Figma/Canva/Adobe artboards'
        ],
        notePromptLabel: 'Design Summary & Working Folder Reference',
        notePlaceholder: 'List completed artboards, layout variations, and Figma/Drive review link...',
        eventCode: 'EVT_GFX_DESIGN_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 14
      },
      {
        stageNumber: 3,
        name: 'Final Export & Asset Packaging',
        roleCode: 'ROL-05',
        roleTitle: 'Graphic Designer',
        routineSummary: 'Incorporate QC polish, export print-ready CMYK & web RGB packs, and verify naming conventions.',
        routineChecklist: [
          'Apply all Supervisor QC refinements',
          'Export print-ready PDF/CMYK with bleed',
          'Export compressed PNG/JPG/WebP social packs',
          'Verify final handoff folder structure'
        ],
        notePromptLabel: 'Final Export Note & Package Path',
        notePlaceholder: 'Confirm file counts, color profiles verified, and final Drive folder path...',
        eventCode: 'EVT_GFX_EXPORT_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 20
      }
    ]
  },
  'Website Development': {
    id: 'Website Development',
    code: 'SVC-C',
    shortName: 'Website Dev',
    description: 'Corporate websites, landing pages, and web applications from UX spec to QA launch.',
    accentColor: '#0ea5e9',
    stages: [
      {
        stageNumber: 1,
        name: 'Discovery, Sitemap & UI Wireframe',
        roleCode: 'ROL-07',
        roleTitle: 'Brand Strategist',
        routineSummary: 'Map information architecture, user flows, wireframes, and functional content specs.',
        routineChecklist: [
          'Define sitemap & conversion user journeys',
          'Complete desktop & mobile wireframe specs',
          'Finalize page copy & SEO keyword map',
          'Confirm third-party integration requirements'
        ],
        notePromptLabel: 'Sitemap & Wireframe Reference Note',
        notePlaceholder: 'Summarize approved sitemap, key UX specs, and Figma wireframe URL...',
        eventCode: 'EVT_WEB_SPEC_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 8
      },
      {
        stageNumber: 2,
        name: 'Frontend & Backend Build',
        roleCode: 'ROL-06',
        roleTitle: 'Web Developer',
        routineSummary: 'Develop responsive components, CMS/API logic, forms, and deploy to staging environment.',
        routineChecklist: [
          'Build responsive mobile/tablet/desktop UI',
          'Connect CMS, forms & backend integrations',
          'Install analytics, Meta Pixel & tag manager',
          'Deploy full build to staging link'
        ],
        notePromptLabel: 'Staging URL & Build Implementation Note',
        notePlaceholder: 'Share staging URL, completed modules, CMS credentials note, and repo branch reference...',
        eventCode: 'EVT_WEB_BUILD_CONFIRMED',
        qcGate: false,
        defaultOffsetDays: 22
      },
      {
        stageNumber: 3,
        name: 'Cross-Device QA, SEO & Launch Prep',
        roleCode: 'ROL-06',
        roleTitle: 'Web Developer',
        routineSummary: 'Run mobile/desktop QA, speed & SEO checks, SSL verification, and production deployment readiness.',
        routineChecklist: [
          'Pass mobile, tablet & desktop QA checklist',
          'Verify Core Web Vitals & image optimization',
          'Validate meta tags, OpenGraph & sitemap.xml',
          'Confirm SSL, DNS & rollback backup plan'
        ],
        notePromptLabel: 'QA Report & Production Launch Note',
        notePlaceholder: 'Summarize QA sign-off, Lighthouse score, DNS readiness, and production documentation link...',
        eventCode: 'EVT_WEB_QA_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 30
      }
    ]
  },
  Branding: {
    id: 'Branding',
    code: 'SVC-D',
    shortName: 'Branding',
    description: 'Brand positioning, logo & visual identity design, and comprehensive brand guidelines books.',
    accentColor: '#f59e0b',
    stages: [
      {
        stageNumber: 1,
        name: 'Brand Audit & Positioning Strategy',
        roleCode: 'ROL-07',
        roleTitle: 'Brand Strategist',
        routineSummary: 'Conduct market audit, define brand archetype, tone of voice, and core messaging pillars.',
        routineChecklist: [
          'Complete competitor & category audit',
          'Define brand promise, archetype & values',
          'Write tone of voice & tagline directions',
          'Assemble executive positioning deck'
        ],
        notePromptLabel: 'Brand Strategy Deck Note & Link',
        notePlaceholder: 'Highlight strategic positioning pillars and link to strategy presentation deck...',
        eventCode: 'EVT_BRD_AUDIT_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 10
      },
      {
        stageNumber: 2,
        name: 'Visual Identity & Logo System',
        roleCode: 'ROL-05',
        roleTitle: 'Graphic Designer',
        routineSummary: 'Develop primary/secondary logos, color palette, typography pairing, and application mockups.',
        routineChecklist: [
          'Craft primary logomark & wordmark lockups',
          'Define primary/secondary color specifications',
          'Establish display & body typography system',
          'Render stationery, digital & signage mockups'
        ],
        notePromptLabel: 'Identity Concepts & Presentation Note',
        notePlaceholder: 'Summarize logo system rationale, color/font tokens, and presentation folder URL...',
        eventCode: 'EVT_BRD_IDENTITY_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 20
      },
      {
        stageNumber: 3,
        name: 'Master Brand Guidelines Book',
        roleCode: 'ROL-05',
        roleTitle: 'Graphic Designer',
        routineSummary: 'Compile usage rules, clear-space grids, dos/don\'ts, vector master files, and brand manual.',
        routineChecklist: [
          'Compile complete brand usage guidelines PDF',
          'Package SVG, EPS, PNG & font license notes',
          'Include social & corporate stationery templates',
          'Audit final master brand folder structure'
        ],
        notePromptLabel: 'Brand Book Summary & Master Folder Path',
        notePlaceholder: 'Confirm brand book page count, vector master pack, and client-ready Drive folder link...',
        eventCode: 'EVT_BRD_BOOK_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 30
      }
    ]
  },
  'Ads Management': {
    id: 'Ads Management',
    code: 'SVC-E',
    shortName: 'Ads Management',
    description: 'Performance media planning, conversion ad creative production, and tracked multi-platform launch.',
    accentColor: '#f73b9b',
    stages: [
      {
        stageNumber: 1,
        name: 'Audience Research & Media Plan',
        roleCode: 'ROL-08',
        roleTitle: 'Ads Specialist',
        routineSummary: 'Define funnel objectives, audience segments, channel budget split, and CPA/ROAS targets.',
        routineChecklist: [
          'Define conversion funnel & target KPIs',
          'Build lookalike, interest & retargeting audiences',
          'Allocate spend across Meta, TikTok & Google',
          'Prepare UTM naming convention & media sheet'
        ],
        notePromptLabel: 'Media Plan & Budget Allocation Note',
        notePlaceholder: 'Detail target channels, budget pacing, KPI targets, and media plan sheet URL...',
        eventCode: 'EVT_ADS_PLAN_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 5
      },
      {
        stageNumber: 2,
        name: 'Ad Creative Pack & Copy Variations',
        roleCode: 'ROL-05',
        roleTitle: 'Graphic Designer',
        routineSummary: 'Produce high-CTR ad visuals, motion hooks, and multi-aspect placement variations.',
        routineChecklist: [
          'Create feed (1:1, 4:5) & story/reel (9:16) sets',
          'Design A/B testing hook & CTA variations',
          'Verify platform text-overlay safe zones',
          'Organize approved ad creative Drive folder'
        ],
        notePromptLabel: 'Ad Creative Pack & Folder Reference Note',
        notePlaceholder: 'List creative sets delivered, A/B variants included, and ad assets Drive folder link...',
        eventCode: 'EVT_ADS_CREATIVE_CONFIRMED',
        qcGate: false,
        defaultOffsetDays: 12
      },
      {
        stageNumber: 3,
        name: 'Campaign Launch & Tracking QA',
        roleCode: 'ROL-08',
        roleTitle: 'Ads Specialist',
        routineSummary: 'Configure Meta/TikTok pixels & CAPI, assemble ad sets, verify events, and publish live.',
        routineChecklist: [
          'Verify Pixel, CAPI & conversion event firing',
          'Configure ad sets, placements & UTM parameters',
          'Verify billing limits & daily pacing caps',
          'Publish campaigns & log live Campaign IDs'
        ],
        notePromptLabel: 'Campaign Launch & Tracking Verification Note',
        notePlaceholder: 'Record live Campaign IDs, Pixel/CAPI test status, and live dashboard link...',
        eventCode: 'EVT_ADS_LAUNCH_CONFIRMED',
        qcGate: true,
        defaultOffsetDays: 18
      }
    ]
  }
};

export const SERVICE_LINE_LIST: ServiceLine[] = [
  'Video Production',
  'Graphics',
  'Website Development',
  'Branding',
  'Ads Management'
];

export function getOperationRoleForUser(userRole: UserRole): OperationRoleCode | null {
  switch (userRole) {
    case 'Super Administrator':
    case 'Managing Director':
    case 'Production Supervisor':
    case 'Project Manager':
      return 'ROL-01';
    case 'Content Developer (Video)':
      return 'ROL-02';
    case 'Cinematographer':
      return 'ROL-03';
    case 'Video Editor':
      return 'ROL-04';
    case 'Graphic Designer':
    case 'Designer / Content Creator':
      return 'ROL-05';
    case 'Web Developer':
      return 'ROL-06';
    case 'Brand Strategist':
    case 'Marketing Manager':
    case 'Social Media Manager':
      return 'ROL-07';
    case 'Ads Specialist':
    case 'Media Buyer':
      return 'ROL-08';
    default:
      return null;
  }
}

export function isProductionSupervisor(userRole: UserRole): boolean {
  return getOperationRoleForUser(userRole) === 'ROL-01';
}

export function isStageLocked(stages: WorkflowStage[], stageIndex: number): boolean {
  if (stageIndex <= 0) return false;
  const previousStage = stages[stageIndex - 1];
  if (!previousStage) return false;
  return previousStage.status !== 'Approved' && previousStage.status !== 'Delivered';
}

export function canRoleViewStageDetails(
  userRole: UserRole,
  stage: WorkflowStage,
  userEmployeeId?: string
): boolean {
  if (isProductionSupervisor(userRole)) return true;
  const opRole = getOperationRoleForUser(userRole);
  if (opRole && opRole === stage.roleCode) return true;
  if (userEmployeeId && stage.assigneeId && stage.assigneeId === userEmployeeId) return true;
  return false;
}

export function canRoleExecuteStage(
  userRole: UserRole,
  stage: WorkflowStage,
  stageIndex: number,
  stages: WorkflowStage[],
  userEmployeeId?: string
): boolean {
  if (isStageLocked(stages, stageIndex)) return false;
  if (
    stage.status === 'Confirmed - Pending QC' ||
    stage.status === 'Approved' ||
    stage.status === 'Delivered'
  ) {
    return false;
  }

  // Strict Role Boundaries: ROL-01 supervises & approves QC, while stage execution belongs to the stage's assigned role
  const opRole = getOperationRoleForUser(userRole);
  if (opRole === stage.roleCode) return true;
  if (userEmployeeId && stage.assigneeId && stage.assigneeId === userEmployeeId && !isProductionSupervisor(userRole)) {
    return true;
  }
  return false;
}

export function createWorkflowStagesForServiceLine(
  serviceLine: ServiceLine,
  projectId: string,
  startDateIso: string,
  defaultAssignees?: Partial<Record<OperationRoleCode, { id: string; name: string }>>
): WorkflowStage[] {
  const def = SERVICE_LINE_DEFINITIONS[serviceLine];
  const baseDate = new Date(startDateIso || new Date().toISOString().split('T')[0]);
  const safeBaseTime = Number.isNaN(baseDate.getTime()) ? Date.now() : baseDate.getTime();

  return def.stages.map((tpl) => {
    const due = new Date(safeBaseTime + tpl.defaultOffsetDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];
    const assigned = defaultAssignees?.[tpl.roleCode];
    return {
      id: `${projectId}-stg-${tpl.stageNumber}`,
      stageNumber: tpl.stageNumber,
      name: tpl.name,
      roleCode: tpl.roleCode,
      roleTitle: tpl.roleTitle,
      routineSummary: tpl.routineSummary,
      routineChecklist: [...tpl.routineChecklist],
      notePromptLabel: tpl.notePromptLabel,
      notePlaceholder: tpl.notePlaceholder,
      eventCode: tpl.eventCode,
      qcGate: tpl.qcGate,
      status: 'Not Started',
      assigneeId: assigned?.id,
      assigneeName: assigned?.name,
      dueDate: due,
      revisionCount: 0,
      history: []
    };
  });
}

export function calculateWorkflowProgress(stages: WorkflowStage[], isDelivered?: boolean): number {
  if (isDelivered) return 100;
  if (!stages || stages.length === 0) return 0;

  const weightByStatus: Record<StageStatus, number> = {
    'Not Started': 0,
    'In Progress': 0.25,
    'Revision Needed': 0.35,
    'Confirmed - Pending QC': 0.7,
    Approved: 0.92,
    Delivered: 1
  };

  const sum = stages.reduce((acc, stg) => acc + (weightByStatus[stg.status] ?? 0), 0);
  return Math.min(100, Math.round((sum / stages.length) * 100));
}

export function canConfirmClientDelivery(project: Project): boolean {
  const stages = project.workflowStages || [];
  if (stages.length === 0) return false;
  if (project.isArchived || project.deliveredAt) return false;
  return stages.every((s) => s.status === 'Approved');
}

export interface WorkflowActor {
  name: string;
  role: UserRole;
  employeeId?: string;
}

export interface WorkflowMutationResult {
  ok: boolean;
  error?: string;
  project?: Project;
  emittedEvent?: OperationsEventLog;
  unlockedNextStage?: WorkflowStage | null;
  shouldTriggerBilling?: boolean;
}

function nowTimestamp(): string {
  const d = new Date();
  return `${d.toISOString().split('T')[0]} ${d.toTimeString().slice(0, 5)}`;
}

export function startStageWorkflow(
  project: Project,
  stageId: string,
  actor: WorkflowActor
): WorkflowMutationResult {
  const stages = project.workflowStages || [];
  const idx = stages.findIndex((s) => s.id === stageId);
  if (idx === -1) return { ok: false, error: 'Stage not found in project workflow.' };

  const stage = stages[idx];
  if (isStageLocked(stages, idx)) {
    return { ok: false, error: `Stage ${stage.stageNumber} (${stage.name}) is locked until Stage ${stage.stageNumber - 1} is approved.` };
  }

  if (!canRoleExecuteStage(actor.role, stage, idx, stages, actor.employeeId)) {
    return {
      ok: false,
      error: `Strict RBAC violation: Only ${stage.roleTitle} (${stage.roleCode}) can execute "${stage.name}".`
    };
  }

  if (stage.status !== 'Not Started' && stage.status !== 'Revision Needed') {
    return { ok: false, error: `Stage "${stage.name}" cannot be started from status "${stage.status}".` };
  }

  const ts = nowTimestamp();
  const actorCode = getOperationRoleForUser(actor.role) || stage.roleCode;
  const noteEntry: StageHandoffNote = {
    id: `hn-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    action: 'STARTED',
    actorName: actor.name,
    actorRole: actor.role,
    actorRoleCode: actorCode,
    note:
      stage.status === 'Revision Needed'
        ? `Resumed stage to address Supervisor revision feedback.`
        : `Started work on Stage ${stage.stageNumber}: ${stage.name}.`,
    timestamp: ts
  };

  const nextStages = stages.map((s, i) =>
    i === idx
      ? {
          ...s,
          status: 'In Progress' as StageStatus,
          history: [noteEntry, ...s.history]
        }
      : s
  );

  const updatedProject: Project = {
    ...project,
    status: project.status === 'Planning' ? 'Active' : project.status,
    progressPercentage: calculateWorkflowProgress(nextStages, false),
    workflowStages: nextStages
  };

  return { ok: true, project: updatedProject };
}

export function confirmStageDoneWorkflow(
  project: Project,
  stageId: string,
  completionNote: string,
  externalDriveRef: string | undefined,
  actor: WorkflowActor
): WorkflowMutationResult {
  const trimmedNote = (completionNote || '').trim();
  if (trimmedNote.length < 5) {
    return {
      ok: false,
      error: 'A Completion Note (at least 5 characters summarizing deliverables or external folder reference) is required before confirming done.'
    };
  }

  const stages = project.workflowStages || [];
  const idx = stages.findIndex((s) => s.id === stageId);
  if (idx === -1) return { ok: false, error: 'Stage not found in project workflow.' };

  const stage = stages[idx];
  if (isStageLocked(stages, idx)) {
    return {
      ok: false,
      error: `Sequential Stage Lock: Stage ${stage.stageNumber} cannot be confirmed until Stage ${stage.stageNumber - 1} is approved.`
    };
  }

  if (!canRoleExecuteStage(actor.role, stage, idx, stages, actor.employeeId)) {
    return {
      ok: false,
      error: `Strict RBAC violation: Only ${stage.roleTitle} (${stage.roleCode}) can confirm "${stage.name}".`
    };
  }

  const ts = nowTimestamp();
  const cleanDriveRef = externalDriveRef?.trim() || undefined;
  const nextStatus: StageStatus = stage.qcGate ? 'Confirmed - Pending QC' : 'Approved';
  const actorCode = getOperationRoleForUser(actor.role) || stage.roleCode;

  const handoffNote: StageHandoffNote = {
    id: `hn-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    action: 'CONFIRMED_DONE',
    actorName: actor.name,
    actorRole: actor.role,
    actorRoleCode: actorCode,
    note: trimmedNote,
    externalDriveRef: cleanDriveRef,
    eventCode: stage.eventCode,
    timestamp: ts
  };

  const nextStages = stages.map((s, i) =>
    i === idx
      ? {
          ...s,
          status: nextStatus,
          completionNote: trimmedNote,
          externalDriveRef: cleanDriveRef,
          confirmedAt: ts,
          confirmedBy: actor.name,
          approvedAt: stage.qcGate ? s.approvedAt : ts,
          approvedBy: stage.qcGate ? s.approvedBy : 'Auto-Unlocked (No QC Gate)',
          history: [handoffNote, ...s.history]
        }
      : s
  );

  const unlockedNextStage = !stage.qcGate && idx + 1 < nextStages.length ? nextStages[idx + 1] : null;

  const emittedEvent: OperationsEventLog = {
    id: `evt-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    eventCode: stage.eventCode,
    projectId: project.id,
    stageId: stage.id,
    stageName: stage.name,
    actorName: actor.name,
    actorRoleCode: actorCode,
    summary: stage.qcGate
      ? `${stage.name} confirmed by ${actor.name} (${stage.roleCode}) -> Pending Production Supervisor QC Gate.`
      : `${stage.name} confirmed by ${actor.name} (${stage.roleCode}) -> Auto-approved (QC Gate: NO)${
          unlockedNextStage ? `, unlocked Stage ${unlockedNextStage.stageNumber}: ${unlockedNextStage.name}` : ''
        }.`,
    note: trimmedNote,
    externalDriveRef: cleanDriveRef,
    timestamp: ts
  };

  const updatedProject: Project = {
    ...project,
    status: nextStatus === 'Confirmed - Pending QC' ? 'In Review' : 'Active',
    progressPercentage: calculateWorkflowProgress(nextStages, false),
    workflowStages: nextStages,
    operationsEvents: [emittedEvent, ...(project.operationsEvents || [])]
  };

  return {
    ok: true,
    project: updatedProject,
    emittedEvent,
    unlockedNextStage
  };
}

export function approveStageQCWorkflow(
  project: Project,
  stageId: string,
  qcNote: string,
  actor: WorkflowActor
): WorkflowMutationResult {
  if (!isProductionSupervisor(actor.role)) {
    return {
      ok: false,
      error: 'Strict RBAC violation: Only Production Supervisor (ROL-01) can approve QC gates.'
    };
  }

  const trimmedQc = (qcNote || '').trim();
  if (trimmedQc.length < 3) {
    return {
      ok: false,
      error: 'Please enter a QC Approval Note before clicking Confirm Approval.'
    };
  }

  const stages = project.workflowStages || [];
  const idx = stages.findIndex((s) => s.id === stageId);
  if (idx === -1) return { ok: false, error: 'Stage not found in project workflow.' };

  const stage = stages[idx];
  if (stage.status !== 'Confirmed - Pending QC') {
    return {
      ok: false,
      error: `Stage "${stage.name}" is not awaiting QC approval (current status: ${stage.status}).`
    };
  }

  const ts = nowTimestamp();
  const handoffNote: StageHandoffNote = {
    id: `hn-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    action: 'QC_APPROVED',
    actorName: actor.name,
    actorRole: actor.role,
    actorRoleCode: 'ROL-01',
    note: trimmedQc,
    eventCode: 'EVT_SUPERVISOR_QC_APPROVED',
    timestamp: ts
  };

  const nextStages = stages.map((s, i) =>
    i === idx
      ? {
          ...s,
          status: 'Approved' as StageStatus,
          qcNote: trimmedQc,
          approvedAt: ts,
          approvedBy: actor.name,
          history: [handoffNote, ...s.history]
        }
      : s
  );

  const unlockedNextStage = idx + 1 < nextStages.length ? nextStages[idx + 1] : null;

  const emittedEvent: OperationsEventLog = {
    id: `evt-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    eventCode: 'EVT_SUPERVISOR_QC_APPROVED',
    projectId: project.id,
    stageId: stage.id,
    stageName: stage.name,
    actorName: actor.name,
    actorRoleCode: 'ROL-01',
    summary: unlockedNextStage
      ? `Production Supervisor approved Stage ${stage.stageNumber} (${stage.name}) -> Unlocked Stage ${unlockedNextStage.stageNumber}: ${unlockedNextStage.name}.`
      : `Production Supervisor approved final Stage ${stage.stageNumber} (${stage.name}) -> Ready for Final Client Delivery.`,
    note: trimmedQc,
    timestamp: ts
  };

  const anyPendingQC = nextStages.some((s) => s.status === 'Confirmed - Pending QC');

  const updatedProject: Project = {
    ...project,
    status: anyPendingQC ? 'In Review' : 'Active',
    progressPercentage: calculateWorkflowProgress(nextStages, false),
    workflowStages: nextStages,
    operationsEvents: [emittedEvent, ...(project.operationsEvents || [])]
  };

  return {
    ok: true,
    project: updatedProject,
    emittedEvent,
    unlockedNextStage
  };
}

export function requestStageRevisionWorkflow(
  project: Project,
  stageId: string,
  revisionNote: string,
  actor: WorkflowActor
): WorkflowMutationResult {
  if (!isProductionSupervisor(actor.role)) {
    return {
      ok: false,
      error: 'Strict RBAC violation: Only Production Supervisor (ROL-01) can request QC revisions.'
    };
  }

  const trimmedRev = (revisionNote || '').trim();
  if (trimmedRev.length < 3) {
    return {
      ok: false,
      error: 'Please enter a Revision Note detailing required changes before clicking Request Revision.'
    };
  }

  const stages = project.workflowStages || [];
  const idx = stages.findIndex((s) => s.id === stageId);
  if (idx === -1) return { ok: false, error: 'Stage not found in project workflow.' };

  const stage = stages[idx];
  if (stage.status !== 'Confirmed - Pending QC') {
    return {
      ok: false,
      error: `Stage "${stage.name}" must be in "Confirmed - Pending QC" to request a revision.`
    };
  }

  const ts = nowTimestamp();
  const handoffNote: StageHandoffNote = {
    id: `hn-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    action: 'REVISION_REQUESTED',
    actorName: actor.name,
    actorRole: actor.role,
    actorRoleCode: 'ROL-01',
    note: trimmedRev,
    eventCode: 'EVT_SUPERVISOR_REVISION_REQUESTED',
    timestamp: ts
  };

  const nextStages = stages.map((s, i) =>
    i === idx
      ? {
          ...s,
          status: 'Revision Needed' as StageStatus,
          revisionNote: trimmedRev,
          revisionCount: (s.revisionCount || 0) + 1,
          history: [handoffNote, ...s.history]
        }
      : s
  );

  const emittedEvent: OperationsEventLog = {
    id: `evt-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    eventCode: 'EVT_SUPERVISOR_REVISION_REQUESTED',
    projectId: project.id,
    stageId: stage.id,
    stageName: stage.name,
    actorName: actor.name,
    actorRoleCode: 'ROL-01',
    summary: `Production Supervisor requested revision on Stage ${stage.stageNumber} (${stage.name}). Next stage remains locked.`,
    note: trimmedRev,
    timestamp: ts
  };

  const updatedProject: Project = {
    ...project,
    status: 'Active',
    progressPercentage: calculateWorkflowProgress(nextStages, false),
    workflowStages: nextStages,
    operationsEvents: [emittedEvent, ...(project.operationsEvents || [])]
  };

  return {
    ok: true,
    project: updatedProject,
    emittedEvent,
    unlockedNextStage: null
  };
}

export function confirmClientDeliveryWorkflow(
  project: Project,
  deliveryNote: string,
  deliveryDriveRef: string | undefined,
  actor: WorkflowActor
): WorkflowMutationResult {
  if (!isProductionSupervisor(actor.role)) {
    return {
      ok: false,
      error: 'Strict RBAC violation: Only Production Supervisor (ROL-01) can confirm Final Client Delivery.'
    };
  }

  if (!canConfirmClientDelivery(project)) {
    return {
      ok: false,
      error: 'All production stages must be Approved before confirming Final Client Delivery.'
    };
  }

  const trimmedNote = (deliveryNote || '').trim();
  if (trimmedNote.length < 3) {
    return {
      ok: false,
      error: 'Please enter a Final Client Delivery Note summarizing handover details.'
    };
  }

  const ts = nowTimestamp();
  const cleanDriveRef = deliveryDriveRef?.trim() || undefined;
  const stages = project.workflowStages || [];

  const deliveryEntry: StageHandoffNote = {
    id: `hn-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    action: 'CLIENT_DELIVERED',
    actorName: actor.name,
    actorRole: actor.role,
    actorRoleCode: 'ROL-01',
    note: trimmedNote,
    externalDriveRef: cleanDriveRef,
    eventCode: 'EVT_CLIENT_DELIVERY_CONFIRMED',
    timestamp: ts
  };

  const deliveredStages = stages.map((s, idx) => ({
    ...s,
    status: 'Delivered' as StageStatus,
    history: idx === stages.length - 1 ? [deliveryEntry, ...s.history] : s.history
  }));

  const emittedEvent: OperationsEventLog = {
    id: `evt-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    eventCode: 'EVT_CLIENT_DELIVERY_CONFIRMED',
    projectId: project.id,
    actorName: actor.name,
    actorRoleCode: 'ROL-01',
    summary: `Final Client Delivery confirmed by ${actor.name} (ROL-01). Billing invoice triggered and project archived.`,
    note: trimmedNote,
    externalDriveRef: cleanDriveRef,
    timestamp: ts
  };

  const updatedProject: Project = {
    ...project,
    status: 'Completed',
    progressPercentage: 100,
    deliveryNote: trimmedNote,
    deliveryDriveRef: cleanDriveRef,
    deliveredAt: ts,
    deliveredBy: actor.name,
    isArchived: true,
    workflowStages: deliveredStages,
    operationsEvents: [emittedEvent, ...(project.operationsEvents || [])]
  };

  return {
    ok: true,
    project: updatedProject,
    emittedEvent,
    shouldTriggerBilling: true
  };
}

export function inferServiceLineFromProject(project: Project): ServiceLine {
  if (project.serviceLine) return project.serviceLine;
  const text = `${project.name} ${project.deliverables}`.toLowerCase();
  if (text.includes('video') || text.includes('commercial') || text.includes('drone') || text.includes('reel')) {
    return 'Video Production';
  }
  if (text.includes('brand') || text.includes('rebrand') || text.includes('guideline')) {
    return 'Branding';
  }
  if (text.includes('web') || text.includes('site') || text.includes('portal') || text.includes('landing')) {
    return 'Website Development';
  }
  if (text.includes('ads') || text.includes('media buy') || text.includes('campaign')) {
    return 'Ads Management';
  }
  return 'Graphics';
}

export function ensureProjectWorkflow(project: Project): Project {
  if (project.workflowStages && project.workflowStages.length > 0 && project.serviceLine) {
    return project;
  }
  const serviceLine = inferServiceLineFromProject(project);
  const stages = createWorkflowStagesForServiceLine(serviceLine, project.id, project.startDate);
  if (project.status === 'Completed') {
    return {
      ...project,
      serviceLine,
      isArchived: project.isArchived ?? true,
      workflowStages: stages.map((s) => ({
        ...s,
        status: 'Delivered'
      })),
      operationsEvents: project.operationsEvents || []
    };
  }
  return {
    ...project,
    serviceLine,
    workflowStages: stages,
    operationsEvents: project.operationsEvents || []
  };
}
