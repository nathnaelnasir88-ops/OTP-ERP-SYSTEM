import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoleDashboardData,
  getDashboardPersonaForRole,
  isExecutiveDashboardRole
} from './roleDashboards';
import {
  initialAdCampaigns,
  initialAssets,
  initialClients,
  initialEmployees,
  initialInvoices,
  initialLeads,
  initialLeaveRequests,
  initialProjects,
  initialPurchaseOrders,
  initialTasks,
  initialTransactions
} from '../services/mockData';
import {
  createInitialSocialHubItems,
  initialClientMonthlyQuotas
} from './socialMediaHub';

const REF_DATE = new Date(2026, 11, 15); // Dec 2026
const BASE_INPUT = {
  year: 2026,
  monthIndex: 11,
  clients: initialClients,
  projects: initialProjects,
  tasks: initialTasks,
  socialHubItems: createInitialSocialHubItems(REF_DATE),
  clientMonthlyQuotas: initialClientMonthlyQuotas,
  transactions: initialTransactions,
  invoices: initialInvoices,
  adCampaigns: initialAdCampaigns,
  leads: initialLeads,
  employees: initialEmployees,
  assets: initialAssets,
  leaveRequests: initialLeaveRequests,
  purchaseOrders: initialPurchaseOrders,
  whiteBankInitialBalance: 1450000,
  blackCashInitialBalance: 185000
};

describe('Role-Based Dashboard engine', () => {
  it('grants full executive overview only to Super Administrator and Managing Director', () => {
    assert.equal(isExecutiveDashboardRole('Super Administrator'), true);
    assert.equal(isExecutiveDashboardRole('Managing Director'), true);
    assert.equal(isExecutiveDashboardRole('Cinematographer'), false);
    assert.equal(isExecutiveDashboardRole('Video Editor'), false);
    assert.equal(isExecutiveDashboardRole('Social Media Manager'), false);
    assert.equal(isExecutiveDashboardRole('Finance Manager'), false);
  });

  it('gives Cinematographer monthly video shoots & camera kits with zero financial metrics', () => {
    const data = buildRoleDashboardData({ ...BASE_INPUT, role: 'Cinematographer' });
    assert.equal(data.personaId, 'cinematographer');
    assert.equal(data.supportsMonthFilter, true);
    assert.equal(data.kpis.length, 4);
    // All rows must be Video items (never Graphic items or invoices)
    assert.ok(data.rows.length > 0);
    assert.ok(data.rows.every((r) => !r.title.includes('INV-')));
    // Filmed count matches videos past Production stage in Dec 2026
    const filmedKpi = data.kpis.find((k) => k.id === 'filmed-month');
    assert.ok(filmedKpi && Number(filmedKpi.value) >= 5);
    // Side panel shows Camera & Audio gear
    assert.ok(data.sideItems.some((s) => s.detail.includes('Camera') || s.detail.includes('Audio')));
  });

  it('gives Video Editor monthly edited videos and cut queue', () => {
    const data = buildRoleDashboardData({ ...BASE_INPUT, role: 'Video Editor' });
    assert.equal(data.personaId, 'video-editor');
    assert.equal(data.supportsMonthFilter, true);
    const editedKpi = data.kpis.find((k) => k.id === 'edited-month');
    const inPostKpi = data.kpis.find((k) => k.id === 'editing-queue');
    assert.ok(editedKpi && Number(editedKpi.value) >= 4);
    assert.ok(inPostKpi && Number(inPostKpi.value) >= 1);
  });

  it('gives Graphic Designer monthly graphics deliverables only', () => {
    const data = buildRoleDashboardData({ ...BASE_INPUT, role: 'Graphic Designer' });
    assert.equal(data.personaId, 'graphic-designer');
    assert.equal(data.supportsMonthFilter, true);
    assert.ok(data.rows.length > 0);
    const doneKpi = data.kpis.find((k) => k.id === 'graphics-done');
    assert.ok(doneKpi && Number(doneKpi.value) >= 5);
  });

  it('enforces Strict 100% Confirmation Gate on Social Media Manager dashboard', () => {
    const data = buildRoleDashboardData({ ...BASE_INPUT, role: 'Social Media Manager' });
    assert.equal(data.personaId, 'social-media-manager');
    // Every visible row must be either Ready to Post (100%) or Posted Live (zero drafts!)
    assert.ok(data.rows.length > 0);
    assert.ok(
      data.rows.every(
        (r) => r.status === 'Ready to Post (100%)' || r.status === 'Posted Live'
      )
    );
    const blockedKpi = data.kpis.find((k) => k.id === 'smm-hidden');
    assert.ok(blockedKpi && Number(blockedKpi.value) > 0);
  });

  it('maps Finance Manager, HR Manager, Ads Specialist, and Production Supervisor to distinct personas', () => {
    assert.equal(getDashboardPersonaForRole('Finance Manager'), 'finance-manager');
    assert.equal(getDashboardPersonaForRole('HR Manager'), 'hr-manager');
    assert.equal(getDashboardPersonaForRole('Ads Specialist'), 'marketing-ads');
    assert.equal(getDashboardPersonaForRole('Production Supervisor'), 'production-supervisor');

    const fin = buildRoleDashboardData({ ...BASE_INPUT, role: 'Finance Manager' });
    assert.ok(fin.kpis.some((k) => k.id === 'fin-white'));
    assert.ok(fin.kpis.some((k) => k.id === 'fin-black'));

    const hr = buildRoleDashboardData({ ...BASE_INPUT, role: 'HR Manager' });
    assert.ok(hr.kpis.some((k) => k.id === 'hr-headcount'));
  });
});
