import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SERVICE_LINE_LIST,
  SERVICE_LINE_DEFINITIONS,
  OPERATION_ROLE_DIRECTORY,
  getOperationRoleForUser,
  createWorkflowStagesForServiceLine,
  isStageLocked,
  isStage100PercentConfirmedForSocial,
  isProjectVisibleToSocialMediaManager,
  canRoleViewStageDetails,
  canRoleExecuteStage,
  isProductionSupervisor,
  isSocialMediaManager,
  startStageWorkflow,
  confirmStageDoneWorkflow,
  approveStageQCWorkflow,
  requestStageRevisionWorkflow,
  confirmStagePublishedWorkflow,
  confirmClientDeliveryWorkflow,
  canConfirmClientDelivery,
  ensureProjectWorkflow
} from './operationsWorkflow';
import { Project } from '../types';

function makeVideoProject(): Project {
  return {
    id: 'proj-vid-test',
    projectId: 'PRJ-VID-01',
    name: 'Telebirr Commercial Film',
    clientId: 'cli-1',
    projectManagerId: 'emp-3',
    budget: 950000,
    spent: 120000,
    startDate: '2025-01-01',
    endDate: '2025-02-01',
    priority: 'High',
    status: 'Active',
    progressPercentage: 0,
    deliverables: 'Hero commercial + 9:16 social cutdowns',
    serviceLine: 'Video Production',
    workflowStages: createWorkflowStagesForServiceLine('Video Production', 'proj-vid-test', '2025-01-01'),
    operationsEvents: [],
    createdAt: '2025-01-01'
  };
}

function makeGraphicsProject(): Project {
  return {
    id: 'proj-grx-test',
    projectId: 'PRJ-GRX-01',
    name: 'Ride Commute Easy Carousel Pack',
    clientId: 'cli-3',
    projectManagerId: 'emp-3',
    budget: 500000,
    spent: 100000,
    startDate: '2025-01-05',
    endDate: '2025-02-05',
    priority: 'Medium',
    status: 'Active',
    progressPercentage: 0,
    deliverables: '12 Promo Carousels & Hero Visuals',
    serviceLine: 'Graphics',
    workflowStages: createWorkflowStagesForServiceLine('Graphics', 'proj-grx-test', '2025-01-05'),
    operationsEvents: [],
    createdAt: '2025-01-05'
  };
}

test('All 5 agency service lines are defined with ROL-16 Video (WF-VID-04) & Graphics (WF-GRX-03) publishing stages', () => {
  assert.deepEqual(SERVICE_LINE_LIST, [
    'Video Production',
    'Graphics',
    'Website Development',
    'Branding',
    'Ads Management'
  ]);

  assert.equal(OPERATION_ROLE_DIRECTORY['ROL-16'].title, 'Social Media Manager');
  assert.equal(getOperationRoleForUser('Social Media Manager'), 'ROL-16');
  assert.equal(isSocialMediaManager('Social Media Manager'), true);

  const vidStages = SERVICE_LINE_DEFINITIONS['Video Production'].stages;
  assert.equal(vidStages.length, 4);
  assert.equal(vidStages[0].workflowCode, 'WF-VID-01');
  assert.equal(vidStages[0].roleCode, 'ROL-02');
  assert.equal(vidStages[0].eventCode, 'EVT_VID_PRE_CONFIRMED');
  assert.equal(vidStages[0].qcGate, true);

  assert.equal(vidStages[1].workflowCode, 'WF-VID-02');
  assert.equal(vidStages[1].roleCode, 'ROL-03');
  assert.equal(vidStages[1].eventCode, 'EVT_VID_SHOOT_CONFIRMED');
  assert.equal(vidStages[1].qcGate, false);

  assert.equal(vidStages[2].workflowCode, 'WF-VID-03');
  assert.equal(vidStages[2].roleCode, 'ROL-04');
  assert.equal(vidStages[2].eventCode, 'EVT_VID_POST_CONFIRMED');
  assert.equal(vidStages[2].qcGate, true);
  assert.equal(vidStages[2].requires100PercentConfirmationOnQC, true);

  assert.equal(vidStages[3].workflowCode, 'WF-VID-04');
  assert.equal(vidStages[3].roleCode, 'ROL-16');
  assert.equal(vidStages[3].eventCode, 'EVT_VID_PUBLISHED');
  assert.equal(vidStages[3].qcGate, false);
  assert.equal(vidStages[3].isSocialPublishingStage, true);

  const grxStages = SERVICE_LINE_DEFINITIONS['Graphics'].stages;
  assert.equal(grxStages.length, 3);
  assert.equal(grxStages[0].workflowCode, 'WF-GRX-01');
  assert.equal(grxStages[1].workflowCode, 'WF-GRX-02');
  assert.equal(grxStages[1].qcGate, true);
  assert.equal(grxStages[1].requires100PercentConfirmationOnQC, true);
  assert.equal(grxStages[2].workflowCode, 'WF-GRX-03');
  assert.equal(grxStages[2].roleCode, 'ROL-16');
  assert.equal(grxStages[2].eventCode, 'EVT_GRX_PUBLISHED');
  assert.equal(grxStages[2].qcGate, false);
  assert.equal(grxStages[2].isSocialPublishingStage, true);
});

test('Strict Role Boundaries (RBAC): each specialist only views and executes their own stage', () => {
  const proj = makeVideoProject();
  const stages = proj.workflowStages!;

  assert.equal(canRoleViewStageDetails('Content Developer (Video)', stages[0]), true);
  assert.equal(canRoleViewStageDetails('Content Developer (Video)', stages[1]), false);
  assert.equal(canRoleViewStageDetails('Content Developer (Video)', stages[2]), false);
  assert.equal(canRoleViewStageDetails('Content Developer (Video)', stages[3]), false);
  assert.equal(canRoleExecuteStage('Content Developer (Video)', stages[0], 0, stages), true);

  assert.equal(canRoleViewStageDetails('Cinematographer', stages[0]), false);
  assert.equal(canRoleViewStageDetails('Cinematographer', stages[1]), true);
  assert.equal(canRoleViewStageDetails('Cinematographer', stages[2]), false);
  assert.equal(canRoleExecuteStage('Cinematographer', stages[1], 1, stages), false);

  // ROL-16 only views Stage 4 (WF-VID-04), never upstream drafts, and cannot execute while WF-VID-03 is not 100% confirmed
  assert.equal(canRoleViewStageDetails('Social Media Manager', stages[0]), false);
  assert.equal(canRoleViewStageDetails('Social Media Manager', stages[1]), false);
  assert.equal(canRoleViewStageDetails('Social Media Manager', stages[2]), false);
  assert.equal(canRoleViewStageDetails('Social Media Manager', stages[3]), true);
  assert.equal(canRoleExecuteStage('Social Media Manager', stages[3], 3, stages), false);

  assert.equal(isProductionSupervisor('Production Supervisor'), true);
  assert.equal(canRoleViewStageDetails('Production Supervisor', stages[3]), true);
  assert.equal(canRoleExecuteStage('Production Supervisor', stages[0], 0, stages), false);
});

test('Video Production end-to-end: Sequential locking, QC 100% Confirmation Gate, ROL-16 EVT_VID_PUBLISHED, and Final Delivery', () => {
  let proj = makeVideoProject();
  const s1Id = proj.workflowStages![0].id;
  const s2Id = proj.workflowStages![1].id;
  const s3Id = proj.workflowStages![2].id;
  const s4Id = proj.workflowStages![3].id;

  // Draft/Not Started project is STRICTLY HIDDEN from ROL-16 Social Media Manager
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);
  assert.equal(isStageLocked(proj.workflowStages!, 0), false);
  assert.equal(isStageLocked(proj.workflowStages!, 1), true);
  assert.equal(isStageLocked(proj.workflowStages!, 2), true);
  assert.equal(isStageLocked(proj.workflowStages!, 3), true);

  // Cinematographer cannot start Stage 2 while Stage 1 is not approved
  assert.equal(startStageWorkflow(proj, s2Id, { name: 'Yonas', role: 'Cinematographer' }).ok, false);

  // Stage 1: Content Developer starts and confirms with note -> Pending QC
  proj = startStageWorkflow(proj, s1Id, { name: 'Hanna', role: 'Content Developer (Video)' }).project!;
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);

  const emptyNoteRes = confirmStageDoneWorkflow(proj, s1Id, '   ', '', {
    name: 'Hanna',
    role: 'Content Developer (Video)'
  });
  assert.equal(emptyNoteRes.ok, false);

  const conf1 = confirmStageDoneWorkflow(
    proj,
    s1Id,
    'Final 60s commercial script & 18-frame storyboard approved in Drive.',
    'https://drive.google.com/drive/folders/vid-pre-01',
    { name: 'Hanna', role: 'Content Developer (Video)' }
  );
  assert.equal(conf1.ok, true);
  assert.equal(conf1.emittedEvent?.eventCode, 'EVT_VID_PRE_CONFIRMED');
  proj = conf1.project!;
  assert.equal(proj.workflowStages![0].status, 'Confirmed - Pending QC');
  assert.equal(isStageLocked(proj.workflowStages!, 1), true);
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);

  // Supervisor requests revision -> Revision Needed -> Content Dev re-confirms -> Supervisor approves
  proj = requestStageRevisionWorkflow(proj, s1Id, 'Tighten opening 3-second hook.', {
    name: 'Kidist',
    role: 'Production Supervisor'
  }).project!;
  assert.equal(proj.workflowStages![0].status, 'Revision Needed');
  assert.equal(proj.workflowStages![0].qc_status, 'Revision Needed');
  assert.equal(proj.workflowStages![0].revisionCount, 1);

  proj = confirmStageDoneWorkflow(
    proj,
    s1Id,
    'Updated opening hook & revised shot list v2 in Drive folder.',
    'https://drive.google.com/drive/folders/vid-pre-01-v2',
    { name: 'Hanna', role: 'Content Developer (Video)' }
  ).project!;

  const app1 = approveStageQCWorkflow(proj, s1Id, 'Hook & shot list approved for set production.', {
    name: 'Kidist',
    role: 'Production Supervisor'
  });
  assert.equal(app1.ok, true);
  assert.equal(app1.unlockedNextStage?.id, s2Id);
  proj = app1.project!;
  assert.equal(proj.workflowStages![0].status, 'Approved');
  assert.equal(isStageLocked(proj.workflowStages!, 1), false);

  // Stage 2: Cinematographer confirms shoot log (QC Gate = NO -> Auto-Approved -> unlocks WF-VID-03)
  const conf2 = confirmStageDoneWorkflow(
    proj,
    s2Id,
    'Captured 4K RED footage across 3 scenes + wireless boom sync audio. Backed up on NAS-02/PRJ-VID-01.',
    'NAS-02/RawFootage/PRJ-VID-01',
    { name: 'Yonas', role: 'Cinematographer' }
  );
  assert.equal(conf2.ok, true);
  assert.equal(conf2.emittedEvent?.eventCode, 'EVT_VID_SHOOT_CONFIRMED');
  assert.equal(conf2.unlockedNextStage?.id, s3Id);
  proj = conf2.project!;

  // Stage 3 (WF-VID-03): Video Editor confirms final cut -> Pending QC (STILL strictly hidden from ROL-16!)
  const conf3 = confirmStageDoneWorkflow(
    proj,
    s3Id,
    'Master 16:9 4K ProRes + 9:16 H.264 color-graded & mixed exports ready in Final Exports folder.',
    'https://drive.google.com/drive/folders/vid-final-01',
    { name: 'Bereket', role: 'Video Editor' }
  );
  assert.equal(conf3.ok, true);
  assert.equal(conf3.emittedEvent?.eventCode, 'EVT_VID_POST_CONFIRMED');
  proj = conf3.project!;
  assert.equal(proj.workflowStages![2].status, 'Confirmed - Pending QC');
  assert.equal(proj.workflowStages![2].qc_status, 'Pending');
  assert.equal(proj.workflowStages![2].is_100_percent_confirmed, false);
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);
  assert.equal(isStageLocked(proj.workflowStages!, 3), true);

  // Revision on WF-VID-03 keeps it strictly hidden from ROL-16
  proj = requestStageRevisionWorkflow(proj, s3Id, 'Boost voiceover +2dB on 9:16 cutdown.', {
    name: 'Kidist',
    role: 'Production Supervisor'
  }).project!;
  assert.equal(proj.workflowStages![2].status, 'Revision Needed');
  assert.equal(proj.workflowStages![2].is_100_percent_confirmed, false);
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);

  // Re-confirm WF-VID-03 -> Supervisor approves as Approved (100% Confirmed)!
  proj = confirmStageDoneWorkflow(
    proj,
    s3Id,
    'Boosted VO +2dB, re-exported 9:16 & 16:9 master cuts.',
    'https://drive.google.com/drive/folders/vid-final-01-v2',
    { name: 'Bereket', role: 'Video Editor' }
  ).project!;

  // Even if Supervisor approves WITHOUT 100% confirmation flag, ROL-16 stays strictly locked & hidden
  const non100 = approveStageQCWorkflow(
    proj,
    s3Id,
    'Internal review OK, awaiting client final greenlight.',
    { name: 'Kidist', role: 'Production Supervisor' },
    { confirm100Percent: false }
  );
  assert.equal(non100.ok, true);
  assert.equal(non100.project!.workflowStages![2].is_100_percent_confirmed, false);
  assert.equal(isProjectVisibleToSocialMediaManager(non100.project!), false);
  assert.equal(isStageLocked(non100.project!.workflowStages!, 3), true);

  // Now Supervisor approves WF-VID-03 WITH 100% Confirmation Gate!
  const app3 = approveStageQCWorkflow(
    proj,
    s3Id,
    'Master video 100% client-confirmed & QC-approved for social publishing.',
    { name: 'Kidist', role: 'Production Supervisor' },
    { confirm100Percent: true }
  );
  assert.equal(app3.ok, true);
  assert.equal(app3.unlockedNextStage?.workflowCode, 'WF-VID-04');
  proj = app3.project!;
  assert.equal(proj.workflowStages![2].status, 'Approved (100% Confirmed)');
  assert.equal(proj.workflowStages![2].qc_status, 'Approved');
  assert.equal(proj.workflowStages![2].is_100_percent_confirmed, true);
  assert.equal(isStage100PercentConfirmedForSocial(proj.workflowStages![2]), true);
  assert.equal(isProjectVisibleToSocialMediaManager(proj), true);
  assert.equal(isStageLocked(proj.workflowStages!, 3), false);
  assert.equal(canConfirmClientDelivery(proj), false); // WF-VID-04 not yet Published

  // Stage 4 (WF-VID-04): Non-ROL-16 cannot confirm published
  const wrongRolePub = confirmStagePublishedWorkflow(
    proj,
    s4Id,
    { platform: 'Instagram', livePostUrl: 'https://instagram.com/reel/abc12345', publishTime: '2025-01-25 18:00' },
    { name: 'Kidist', role: 'Production Supervisor' }
  );
  assert.equal(wrongRolePub.ok, false);

  // Missing Live Post URL or Publish Time is strictly rejected
  const missingUrl = confirmStagePublishedWorkflow(
    proj,
    s4Id,
    { platform: 'Instagram', livePostUrl: '', publishTime: '2025-01-25 18:00' },
    { name: 'Liya', role: 'Social Media Manager' }
  );
  assert.equal(missingUrl.ok, false);

  // ROL-16 Social Media Manager confirms Published with Platform + Live Post URL + Publish Time -> EVT_VID_PUBLISHED!
  const pubVid = confirmStagePublishedWorkflow(
    proj,
    s4Id,
    {
      platform: 'Instagram Reels',
      livePostUrl: 'https://instagram.com/reel/telebirr-q4-live',
      publishTime: '2025-01-25 18:00',
      extraNote: 'Captions & #Telebirr hashtags verified live.'
    },
    { name: 'Liya', role: 'Social Media Manager' }
  );
  assert.equal(pubVid.ok, true);
  assert.equal(pubVid.emittedEvent?.eventCode, 'EVT_VID_PUBLISHED');
  proj = pubVid.project!;
  assert.equal(proj.workflowStages![3].status, 'Published');
  assert.ok(proj.workflowStages![3].published_url_note?.includes('Instagram Reels'));
  assert.ok(proj.workflowStages![3].published_url_note?.includes('https://instagram.com/reel/telebirr-q4-live'));
  assert.ok(proj.workflowStages![3].published_url_note?.includes('2025-01-25 18:00'));

  // Now Final Client Delivery is unlocked!
  assert.equal(canConfirmClientDelivery(proj), true);

  // Supervisor confirms Final Client Delivery -> Published -> Delivered + Billing Triggered!
  const delivered = confirmClientDeliveryWorkflow(
    proj,
    'Published reel verified & master commercial archive delivered to Telebirr.',
    'https://drive.google.com/drive/folders/telebirr-client-handover',
    { name: 'Kidist', role: 'Production Supervisor' }
  );
  assert.equal(delivered.ok, true);
  assert.equal(delivered.shouldTriggerBilling, true);
  assert.equal(delivered.emittedEvent?.eventCode, 'EVT_CLIENT_DELIVERY_CONFIRMED');
  proj = delivered.project!;
  assert.equal(proj.status, 'Completed');
  assert.equal(proj.progressPercentage, 100);
  assert.equal(proj.isArchived, true);
  assert.equal(proj.workflowStages!.every((s) => s.status === 'Delivered'), true);
});

test('Graphics Pipeline: WF-GRX-02 100% Confirmation Gate unlocks WF-GRX-03 and emits EVT_GRX_PUBLISHED', () => {
  let proj = makeGraphicsProject();
  const s1Id = proj.workflowStages![0].id;
  const s2Id = proj.workflowStages![1].id;
  const s3Id = proj.workflowStages![2].id;

  // Hidden from ROL-16 initially
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);

  // Stage 1 (WF-GRX-01, no QC gate -> auto unlocks WF-GRX-02)
  proj = confirmStageDoneWorkflow(
    proj,
    s1Id,
    'Completed Ride Commute Easy creative brief & 12-slide copy deck.',
    'https://drive.google.com/drive/folders/ride-brief',
    { name: 'Dawit', role: 'Brand Strategist' }
  ).project!;
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);

  // Stage 2 (WF-GRX-02, QC Gate = YES) -> Pending QC (still strictly hidden from ROL-16!)
  proj = confirmStageDoneWorkflow(
    proj,
    s2Id,
    'Exported all 12 Instagram & Facebook promo carousels in PNG/RGB.',
    'https://www.figma.com/file/ride-social-pack',
    { name: 'Selamawit', role: 'Graphic Designer' }
  ).project!;
  assert.equal(proj.workflowStages![1].status, 'Confirmed - Pending QC');
  assert.equal(isProjectVisibleToSocialMediaManager(proj), false);

  // Production Supervisor approves WF-GRX-02 as 100% Confirmed -> unlocks WF-GRX-03 for ROL-16!
  const app2 = approveStageQCWorkflow(
    proj,
    s2Id,
    'All 12 carousels 100% approved for live social publishing.',
    { name: 'Kidist', role: 'Production Supervisor' },
    { confirm100Percent: true }
  );
  assert.equal(app2.ok, true);
  assert.equal(app2.unlockedNextStage?.workflowCode, 'WF-GRX-03');
  proj = app2.project!;
  assert.equal(isProjectVisibleToSocialMediaManager(proj), true);

  // ROL-16 publishes WF-GRX-03 -> emits EVT_GRX_PUBLISHED
  const pubGrx = confirmStagePublishedWorkflow(
    proj,
    s3Id,
    {
      platform: 'Facebook & Instagram Carousel',
      livePostUrl: 'https://instagram.com/p/ride-commute-easy-01',
      publishTime: '2025-01-26 14:30'
    },
    { name: 'Liya', role: 'Social Media Manager' }
  );
  assert.equal(pubGrx.ok, true);
  assert.equal(pubGrx.emittedEvent?.eventCode, 'EVT_GRX_PUBLISHED');
  assert.equal(pubGrx.project!.workflowStages![2].status, 'Published');
  assert.equal(canConfirmClientDelivery(pubGrx.project!), true);
});

test('ensureProjectWorkflow upgrades legacy 3-stage Video Production project to include WF-VID-04 ROL-16 stage', () => {
  const legacyProj = makeVideoProject();
  legacyProj.workflowStages = legacyProj.workflowStages!.slice(0, 3).map((s) => ({
    ...s,
    workflowCode: undefined
  }));
  const upgraded = ensureProjectWorkflow(legacyProj);
  assert.equal(upgraded.workflowStages!.length, 4);
  assert.equal(upgraded.workflowStages![2].workflowCode, 'WF-VID-03');
  assert.equal(upgraded.workflowStages![2].requires100PercentConfirmationOnQC, true);
  assert.equal(upgraded.workflowStages![3].workflowCode, 'WF-VID-04');
  assert.equal(upgraded.workflowStages![3].roleCode, 'ROL-16');
  assert.equal(upgraded.workflowStages![3].eventCode, 'EVT_VID_PUBLISHED');
});
