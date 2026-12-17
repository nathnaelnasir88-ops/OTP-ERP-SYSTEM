import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SERVICE_LINE_LIST,
  SERVICE_LINE_DEFINITIONS,
  createWorkflowStagesForServiceLine,
  isStageLocked,
  canRoleViewStageDetails,
  canRoleExecuteStage,
  isProductionSupervisor,
  startStageWorkflow,
  confirmStageDoneWorkflow,
  approveStageQCWorkflow,
  requestStageRevisionWorkflow,
  confirmClientDeliveryWorkflow,
  canConfirmClientDelivery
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

test('All 5 agency service lines are defined with exact stages and event codes', () => {
  assert.deepEqual(SERVICE_LINE_LIST, [
    'Video Production',
    'Graphics',
    'Website Development',
    'Branding',
    'Ads Management'
  ]);

  const vidStages = SERVICE_LINE_DEFINITIONS['Video Production'].stages;
  assert.equal(vidStages.length, 3);
  assert.equal(vidStages[0].roleCode, 'ROL-02');
  assert.equal(vidStages[0].eventCode, 'EVT_VID_PRE_CONFIRMED');
  assert.equal(vidStages[0].qcGate, true);

  assert.equal(vidStages[1].roleCode, 'ROL-03');
  assert.equal(vidStages[1].eventCode, 'EVT_VID_SHOOT_CONFIRMED');
  assert.equal(vidStages[1].qcGate, false);

  assert.equal(vidStages[2].roleCode, 'ROL-04');
  assert.equal(vidStages[2].eventCode, 'EVT_VID_POST_CONFIRMED');
  assert.equal(vidStages[2].qcGate, true);
});

test('Strict Role Boundaries (RBAC): each specialist only views and executes their own stage', () => {
  const proj = makeVideoProject();
  const stages = proj.workflowStages!;

  // ROL-02 Content Developer (Video) can view & execute Stage 1, NOT Stage 2 or 3
  assert.equal(canRoleViewStageDetails('Content Developer (Video)', stages[0]), true);
  assert.equal(canRoleViewStageDetails('Content Developer (Video)', stages[1]), false);
  assert.equal(canRoleViewStageDetails('Content Developer (Video)', stages[2]), false);
  assert.equal(canRoleExecuteStage('Content Developer (Video)', stages[0], 0, stages), true);

  // ROL-03 Cinematographer can view Stage 2, NOT Stage 1 or 3, and cannot execute while Stage 2 is locked
  assert.equal(canRoleViewStageDetails('Cinematographer', stages[0]), false);
  assert.equal(canRoleViewStageDetails('Cinematographer', stages[1]), true);
  assert.equal(canRoleViewStageDetails('Cinematographer', stages[2]), false);
  assert.equal(canRoleExecuteStage('Cinematographer', stages[1], 1, stages), false);

  // ROL-01 Production Supervisor views all stages, supervises QC, does not execute specialist stage
  assert.equal(isProductionSupervisor('Production Supervisor'), true);
  assert.equal(canRoleViewStageDetails('Production Supervisor', stages[0]), true);
  assert.equal(canRoleViewStageDetails('Production Supervisor', stages[1]), true);
  assert.equal(canRoleViewStageDetails('Production Supervisor', stages[2]), true);
  assert.equal(canRoleExecuteStage('Production Supervisor', stages[0], 0, stages), false);
});

test('Sequential stage locking, note-only validation, QC gate, revision loop, auto-unlock, and final delivery', () => {
  let proj = makeVideoProject();
  const s1Id = proj.workflowStages![0].id;
  const s2Id = proj.workflowStages![1].id;
  const s3Id = proj.workflowStages![2].id;

  // Initially Stage 1 is unlocked; Stage 2 & 3 are locked
  assert.equal(isStageLocked(proj.workflowStages!, 0), false);
  assert.equal(isStageLocked(proj.workflowStages!, 1), true);
  assert.equal(isStageLocked(proj.workflowStages!, 2), true);

  // Cinematographer cannot start Stage 2 while Stage 1 is not approved
  const blockedStart = startStageWorkflow(proj, s2Id, { name: 'Yonas', role: 'Cinematographer' });
  assert.equal(blockedStart.ok, false);

  // Content Developer starts Stage 1
  const started1 = startStageWorkflow(proj, s1Id, { name: 'Hanna', role: 'Content Developer (Video)' });
  assert.equal(started1.ok, true);
  proj = started1.project!;
  assert.equal(proj.workflowStages![0].status, 'In Progress');

  // Empty Completion Note is strictly rejected
  const emptyNoteRes = confirmStageDoneWorkflow(proj, s1Id, '   ', '', {
    name: 'Hanna',
    role: 'Content Developer (Video)'
  });
  assert.equal(emptyNoteRes.ok, false);

  // Confirm Stage 1 with required Script/Concept Note -> Pending QC (QC Gate = YES), Stage 2 STILL locked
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

  // Non-supervisor cannot approve QC gate
  const nonSupApprove = approveStageQCWorkflow(proj, s1Id, 'Looks good', {
    name: 'Hanna',
    role: 'Content Developer (Video)'
  });
  assert.equal(nonSupApprove.ok, false);

  // Supervisor requests revision -> Revision Needed loop, Stage 2 remains locked
  const rev1 = requestStageRevisionWorkflow(proj, s1Id, 'Tighten opening 3-second hook for TikTok cut.', {
    name: 'Dawit',
    role: 'Production Supervisor'
  });
  assert.equal(rev1.ok, true);
  proj = rev1.project!;
  assert.equal(proj.workflowStages![0].status, 'Revision Needed');
  assert.equal(proj.workflowStages![0].revisionCount, 1);
  assert.equal(isStageLocked(proj.workflowStages!, 1), true);

  // Content Developer re-confirms Stage 1 after revision -> Pending QC
  const reconf1 = confirmStageDoneWorkflow(
    proj,
    s1Id,
    'Updated opening hook & revised shot list v2 in Drive folder.',
    'https://drive.google.com/drive/folders/vid-pre-01-v2',
    { name: 'Hanna', role: 'Content Developer (Video)' }
  );
  assert.equal(reconf1.ok, true);
  proj = reconf1.project!;
  assert.equal(proj.workflowStages![0].status, 'Confirmed - Pending QC');

  // Supervisor approves Stage 1 QC Gate -> Approved & Stage 2 UNLOCKS!
  const app1 = approveStageQCWorkflow(proj, s1Id, 'Hook & shot list approved for set production.', {
    name: 'Dawit',
    role: 'Production Supervisor'
  });
  assert.equal(app1.ok, true);
  assert.equal(app1.unlockedNextStage?.id, s2Id);
  proj = app1.project!;
  assert.equal(proj.workflowStages![0].status, 'Approved');
  assert.equal(isStageLocked(proj.workflowStages!, 1), false);
  assert.equal(isStageLocked(proj.workflowStages!, 2), true);

  // Stage 2: Cinematographer confirms shoot log (QC Gate = NO -> Auto-Approved & IMMEDIATELY unlocks Stage 3!)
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
  assert.equal(proj.workflowStages![1].status, 'Approved');
  assert.equal(isStageLocked(proj.workflowStages!, 2), false);

  // Stage 3: Video Editor confirms final cut (QC Gate = YES) -> Pending QC
  const conf3 = confirmStageDoneWorkflow(
    proj,
    s3Id,
    'Master 16:9 4K ProRes + 9:16 H.264 color-graded & mixed exports ready in Final Exports folder.',
    'https://drive.google.com/drive/folders/vid-final-01',
    { name: 'Abel', role: 'Video Editor' }
  );
  assert.equal(conf3.ok, true);
  assert.equal(conf3.emittedEvent?.eventCode, 'EVT_VID_POST_CONFIRMED');
  proj = conf3.project!;
  assert.equal(proj.workflowStages![2].status, 'Confirmed - Pending QC');
  assert.equal(canConfirmClientDelivery(proj), false);

  // Supervisor approves Stage 3 -> unlocks Final Client Delivery
  const app3 = approveStageQCWorkflow(proj, s3Id, 'Master cut passed audio/color QC. Ready for client handover.', {
    name: 'Dawit',
    role: 'Production Supervisor'
  });
  assert.equal(app3.ok, true);
  proj = app3.project!;
  assert.equal(canConfirmClientDelivery(proj), true);

  // Supervisor confirms Final Client Delivery -> Delivered, Archived, Billing Triggered!
  const delivered = confirmClientDeliveryWorkflow(
    proj,
    'Handed over master commercial folder to Telebirr marketing lead and received client sign-off.',
    'https://drive.google.com/drive/folders/telebirr-client-handover',
    { name: 'Dawit', role: 'Production Supervisor' }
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
