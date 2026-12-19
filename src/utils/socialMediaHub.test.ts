import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceSocialHubItemPure,
  buildMonthDays,
  calculateClientMonthKPIs,
  calculateTwelveMonthSummaries,
  canPublishSocialHubItem,
  createInitialSocialHubItems,
  deriveSocialStatusFromProject,
  getDaysInMonth,
  getPipelineSteps,
  initialClientMonthlyQuotas,
  publishSocialHubItemPure
} from './socialMediaHub';
import { Project, SocialHubItem } from '../types';
import { createWorkflowStagesForServiceLine } from './operationsWorkflow';

describe('Social Media Hub pure engine', () => {
  it('computes exact days per month including leap years', () => {
    assert.equal(getDaysInMonth(2024, 1), 29); // Feb 2024 leap year
    assert.equal(getDaysInMonth(2025, 1), 28); // Feb 2025 non-leap year
    assert.equal(getDaysInMonth(2026, 3), 30); // April 2026
    assert.equal(getDaysInMonth(2026, 11), 31); // December 2026

    const dec2026 = buildMonthDays(2026, 11);
    assert.equal(dec2026.days.length, 31);
    assert.equal(dec2026.days[0].dateStr, '2026-12-01');
    assert.equal(dec2026.days[30].dateStr, '2026-12-31');
  });

  it('defines 5 pipeline stages for Video and 4 pipeline stages for Graphic (skipping Production)', () => {
    const videoSteps = getPipelineSteps('Video');
    const graphicSteps = getPipelineSteps('Graphic');

    assert.deepEqual(
      videoSteps.map((s) => s.status),
      [
        'Pre-Production',
        'Production',
        'Post-Production',
        'Ready to Post (QC Confirmed)',
        'Posted Successfully'
      ]
    );

    assert.deepEqual(
      graphicSteps.map((s) => s.status),
      [
        'Pre-Production',
        'Post-Production',
        'Ready to Post (QC Confirmed)',
        'Posted Successfully'
      ]
    );
  });

  it('enforces Strict Publishing Lock until Ready to Post (QC Confirmed) and updates quota on publish', () => {
    const refDate = new Date(2026, 11, 15); // Dec 2026
    const items = createInitialSocialHubItems(refDate);
    const quota = initialClientMonthlyQuotas.find((q) => q.clientId === 'cli-1');

    const beforeKpis = calculateClientMonthKPIs(items, quota, 'cli-1', 2026, 11);
    assert.equal(beforeKpis.videos.total, 8);
    assert.equal(beforeKpis.videos.posted, 2);
    assert.equal(beforeKpis.videos.remaining, 6);
    assert.equal(beforeKpis.graphics.total, 12);
    assert.equal(beforeKpis.graphics.posted, 3);
    assert.equal(beforeKpis.graphics.remaining, 9);
    assert.equal(beforeKpis.readyToPost, 2);

    // Locked item in Post-Production cannot be published directly
    const lockedItem = items.find((i) => i.id === 'sh-108') as SocialHubItem;
    assert.equal(canPublishSocialHubItem(lockedItem), false);
    const blockedRes = publishSocialHubItemPure(lockedItem, {
      livePostUrl: 'https://tiktok.com/@telebirr/test',
      confirmationNote: 'Trying to bypass QC'
    });
    assert.equal(blockedRes.ok, false);

    // QC-Confirmed Video item can be published -> Videos Posted +1, Remaining -1
    const readyItem = items.find((i) => i.id === 'sh-106') as SocialHubItem;
    assert.equal(canPublishSocialHubItem(readyItem), true);
    const pubRes = publishSocialHubItemPure(readyItem, {
      livePostUrl: 'https://instagram.com/reel/sanduq-live',
      confirmationNote: 'Published live on Instagram Reels'
    });
    assert.equal(pubRes.ok, true);
    assert.equal(pubRes.item?.status, 'Posted Successfully');
    assert.equal(pubRes.feedEntry?.eventCode, 'EVT_VID_PUBLISHED');

    const updatedList = items.map((i) => (i.id === 'sh-106' && pubRes.item ? pubRes.item : i));
    const afterKpis = calculateClientMonthKPIs(updatedList, quota, 'cli-1', 2026, 11);
    assert.equal(afterKpis.videos.posted, beforeKpis.videos.posted + 1);
    assert.equal(afterKpis.videos.remaining, beforeKpis.videos.remaining - 1);
    assert.equal(afterKpis.readyToPost, beforeKpis.readyToPost - 1);
  });

  it('advances a Video item step-by-step through all 5 stages via Simulate Operations Advance', () => {
    let item: SocialHubItem = {
      id: 'sim-vid',
      clientId: 'cli-1',
      title: 'Test Video Reel',
      contentType: 'Video',
      platform: 'Instagram',
      scheduledDate: '2026-12-18',
      scheduledTime: '10:00 AM',
      status: 'Pre-Production',
      handoffNotes: []
    };

    const expectedFlow = [
      'Production',
      'Post-Production',
      'Ready to Post (QC Confirmed)',
      'Posted Successfully'
    ];

    for (const expectedStatus of expectedFlow) {
      const res = advanceSocialHubItemPure(item);
      assert.equal(res.ok, true);
      assert.equal(res.item?.status, expectedStatus);
      item = res.item!;
    }
    assert.equal(item.handoffNotes.length, 4);
    assert.ok(item.livePostUrl);
  });

  it('calculates 12-month summaries accurately across all 12 months', () => {
    const refDate = new Date(2026, 11, 15);
    const items = createInitialSocialHubItems(refDate);
    const quota = initialClientMonthlyQuotas.find((q) => q.clientId === 'cli-1');
    const summary = calculateTwelveMonthSummaries(items, quota, 'cli-1', 2026);
    assert.equal(summary.length, 12);
    assert.equal(summary[11].shortLabel, 'Dec');
    assert.equal(summary[11].completedCount, 5);
    assert.equal(summary[11].totalTarget, 20);
    assert.equal(summary[10].shortLabel, 'Nov');
    assert.equal(summary[10].completedCount, 2);
  });

  it('derives live Ready to Post status from a linked Project when WF-VID-03 is 100% Confirmed', () => {
    const stages = createWorkflowStagesForServiceLine('Video Production', '2026-12-01', '2026-12-28');
    stages[0].status = 'Approved';
    stages[1].status = 'Approved';
    stages[2].status = 'Approved (100% Confirmed)';
    stages[2].qc_status = 'Approved';
    stages[2].is_100_percent_confirmed = true;
    stages[2].qcNote = 'Final video 100% confirmed';

    const mockProject: Project = {
      id: 'proj-sync-test',
      projectId: 'PRJ-26-99',
      name: 'Synced Reel',
      clientId: 'cli-2',
      projectManagerId: 'emp-1',
      serviceLine: 'Video Production',
      workflowStages: stages,
      startDate: '2026-12-01',
      endDate: '2026-12-28',
      budget: 500000,
      spent: 0,
      deliverables: 'Reel',
      status: 'Active',
      priority: 'High',
      progressPercentage: 75,
      createdAt: '2026-12-01'
    };

    const derived = deriveSocialStatusFromProject(mockProject);
    assert.equal(derived.status, 'Ready to Post (QC Confirmed)');
    assert.equal(derived.contentType, 'Video');
  });
});
