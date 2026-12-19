import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClientMonthlyReportData,
  buildMonthlyRetainerRolloverPlan,
  calculateClientProfitability,
  formatBottleneckChatAlert,
  scanOperationsBottlenecks,
  shouldAwardFirstPassQCBonus
} from './agencyAutomations';
import {
  initialAdCampaigns,
  initialClients,
  initialEmployees,
  initialInvoices,
  initialProjects,
  initialTransactions
} from '../services/mockData';
import {
  createInitialSocialHubItems,
  initialClientMonthlyQuotas
} from './socialMediaHub';
import { ensureProjectWorkflow } from './operationsWorkflow';
import { WorkflowStage } from '../types';

test('Agency Automations Engine', async (t) => {
  await t.test('awards first-pass QC bonus strictly when qcGate is true and revisionCount is 0', () => {
    const cleanQCStage = { qcGate: true, revisionCount: 0 } as WorkflowStage;
    const revisedQCStage = { qcGate: true, revisionCount: 1 } as WorkflowStage;
    const nonQCStage = { qcGate: false, revisionCount: 0 } as WorkflowStage;

    assert.equal(shouldAwardFirstPassQCBonus(cleanQCStage), true);
    assert.equal(shouldAwardFirstPassQCBonus(revisedQCStage), false);
    assert.equal(shouldAwardFirstPassQCBonus(nonQCStage), false);
  });

  await t.test('calculates per-client profitability accurately from contract, invoices, project & ad spend', () => {
    const client = initialClients[0];
    const prof = calculateClientProfitability({
      client,
      projects: initialProjects,
      invoices: initialInvoices,
      adCampaigns: initialAdCampaigns,
      transactions: initialTransactions
    });

    assert.equal(prof.clientId, client.id);
    assert.ok(prof.contractValue > 0);
    assert.equal(prof.netProfit, Math.max(prof.contractValue, prof.invoicedTotal, prof.collectedRevenue) - prof.totalCosts);
    assert.ok(['Healthy', 'Watch', 'At Risk'].includes(prof.health));
  });

  await t.test('scans overdue stages and pending QC gates across active projects and formats chat alert', () => {
    const normalized = initialProjects.map((p) => ensureProjectWorkflow(p));
    const alerts = scanOperationsBottlenecks({
      projects: normalized,
      clients: initialClients,
      referenceDate: new Date('2026-12-19T12:00:00Z')
    });

    assert.ok(alerts.length > 0, 'Expected overdue/QC bottleneck alerts against 2026 reference date');
    const chatText = formatBottleneckChatAlert(alerts);
    assert.ok(chatText.includes('Operations Bottleneck Alert'));
  });

  await t.test('rolls over monthly retainer deliverables for an existing client into a future month without duplicating client', () => {
    const client = initialClients[0];
    const quota = initialClientMonthlyQuotas.find((q) => q.clientId === client.id);
    const res = buildMonthlyRetainerRolloverPlan({
      client,
      existingQuota: quota,
      actorRole: 'Super Administrator',
      actorName: 'Dawit Mekonnen',
      employees: initialEmployees,
      targetYear: 2027,
      targetMonthIndex: 0, // January 2027
      includeInvoice: true,
      now: new Date('2026-12-19T12:00:00Z')
    });

    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.plan.client.id, client.id);
    assert.ok(res.plan.projects.every((p) => p.clientId === client.id && p.name.includes('January 2027')));
    assert.ok(res.plan.socialHubItems.every((s) => s.clientId === client.id && s.scheduledDate.startsWith('2027-01-')));
    assert.ok(res.plan.invoice && res.plan.invoice.clientId === client.id);
  });

  await t.test('builds complete monthly client proof-of-work deliverable report with live links and quotas', () => {
    const client = initialClients[0];
    const items = createInitialSocialHubItems(new Date('2026-12-15T00:00:00Z'));
    const report = buildClientMonthlyReportData({
      client,
      year: 2026,
      monthIndex: 11, // Dec
      socialHubItems: items,
      clientMonthlyQuotas: initialClientMonthlyQuotas,
      projects: initialProjects,
      adCampaigns: initialAdCampaigns,
      invoices: initialInvoices,
      transactions: initialTransactions
    });

    assert.equal(report.monthLabel, 'December 2026');
    assert.equal(report.videosQuota, 8);
    assert.equal(report.graphicsQuota, 12);
    assert.ok(report.publishedItems.length > 0);
  });
});
