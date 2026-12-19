import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClientDistributionPlan,
  createDefaultServicePackage,
  estimatePackageContractValue,
  previewClientDistribution
} from './clientDistribution';
import { canCreateClient } from './rbac';
import { initialEmployees } from '../services/mockData';
import { UserRole } from '../types';

test('Client Onboarding RBAC & ERP Distribution Engine', async (t) => {
  await t.test('canCreateClient strictly allows ONLY Super Administrator and blocks all other roles', () => {
    const allRoles: UserRole[] = [
      'Super Administrator',
      'Managing Director',
      'Production Supervisor',
      'Finance Manager',
      'Marketing Manager',
      'Project Manager',
      'Social Media Manager',
      'Designer / Content Creator',
      'Content Developer (Video)',
      'Cinematographer',
      'Video Editor',
      'Graphic Designer',
      'Web Developer',
      'Brand Strategist',
      'Ads Specialist',
      'Media Buyer',
      'HR Manager',
      'Employee'
    ];

    for (const role of allRoles) {
      assert.equal(
        canCreateClient(role),
        role === 'Super Administrator',
        `Expected canCreateClient(${role}) to be ${role === 'Super Administrator'}`
      );
    }

    const denied = buildClientDistributionPlan({
      actorRole: 'Marketing Manager',
      actorName: 'Hanna Bekele',
      clientDraft: {
        companyName: 'Unauthorized Corp',
        contactPerson: 'Test User',
        phone: '+251911000000',
        email: 'test@example.com',
        industry: 'Tech',
        address: 'Addis Ababa',
        assignedAccountManagerId: 'emp-3',
        contractValue: 500000
      },
      servicePackage: createDefaultServicePackage(new Date('2026-12-01T10:00:00Z')),
      employees: initialEmployees,
      now: new Date('2026-12-01T10:00:00Z')
    });

    assert.equal(denied.ok, false);
  });

  await t.test('distributes a full 360-degree client package across Projects, SMM Hub, Ads, Tasks & Finance', () => {
    const fixedNow = new Date('2026-12-05T09:00:00Z');
    const pkg = {
      videosPerMonth: 4,
      graphicsPerMonth: 6,
      websitesCount: 1,
      brandingPackagesCount: 1,
      smmEnabled: true,
      smmPlatforms: ['Instagram', 'TikTok', 'LinkedIn'] as const,
      smmDurationMonths: 6,
      adsCampaignsCount: 2,
      monthlyAdBudget: 200000,
      adPlatforms: ['Meta Ads', 'Google Ads'] as const,
      copywritingPacksPerMonth: 2,
      generateRetainerInvoice: true,
      startDate: '2026-12-05'
    };

    const estimate = estimatePackageContractValue({
      ...pkg,
      smmPlatforms: [...pkg.smmPlatforms],
      adPlatforms: [...pkg.adPlatforms]
    });
    assert.ok(estimate.total > 0, 'Estimate total must be positive');

    const res = buildClientDistributionPlan({
      actorRole: 'Super Administrator',
      actorName: 'Dawit Mekonnen',
      clientDraft: {
        companyName: 'Abyssinia Coffee Roasters',
        contactPerson: 'Selam Tesfaye',
        phone: '+251 911 223 344',
        email: 'selam@abyssiniacoffee.et',
        industry: 'FMCG & Export',
        address: 'Bole, Addis Ababa',
        assignedAccountManagerId: 'emp-3',
        contractValue: estimate.total
      },
      servicePackage: {
        ...pkg,
        smmPlatforms: [...pkg.smmPlatforms],
        adPlatforms: [...pkg.adPlatforms]
      },
      employees: initialEmployees,
      now: fixedNow
    });

    assert.equal(res.ok, true);
    if (!res.ok) return;

    const { plan } = res;
    // 5 service lines: Video Production + Graphics + Website + Branding + Ads Management
    assert.equal(plan.projects.length, 5);
    const serviceLines = plan.projects.map((p) => p.serviceLine);
    assert.deepEqual(serviceLines, [
      'Video Production',
      'Graphics',
      'Website Development',
      'Branding',
      'Ads Management'
    ]);

    // Budgets across projects sum cleanly to contractValue
    const sumProjectBudgets = plan.projects.reduce((sum, p) => sum + p.budget, 0);
    assert.equal(sumProjectBudgets, estimate.total);

    // Every project has sequential RBAC workflow stages initialized
    for (const p of plan.projects) {
      assert.ok((p.workflowStages?.length || 0) >= 2, `Project ${p.serviceLine} should have stages`);
    }

    // SMM Monthly Quota & Calendar Items
    assert.deepEqual(plan.monthlyQuota, {
      clientId: plan.client.id,
      videosQuota: 4,
      graphicsQuota: 6
    });
    assert.equal(plan.socialHubItems.length, 10);
    assert.equal(plan.socialHubItems.filter((i) => i.contentType === 'Video').length, 4);
    assert.equal(plan.socialHubItems.filter((i) => i.contentType === 'Graphic').length, 6);
    assert.ok(
      plan.socialHubItems.every((i) => i.status === 'Pre-Production' && i.scheduledDate.startsWith('2026-12-')),
      'All newly distributed social items start in Pre-Production in the target month'
    );

    // Linked project IDs connect SMM Hub items directly to Operations Projects
    const vidProj = plan.projects.find((p) => p.serviceLine === 'Video Production')!;
    const gfxProj = plan.projects.find((p) => p.serviceLine === 'Graphics')!;
    assert.ok(plan.socialHubItems.filter((i) => i.contentType === 'Video').every((i) => i.linkedProjectId === vidProj.id));
    assert.ok(plan.socialHubItems.filter((i) => i.contentType === 'Graphic').every((i) => i.linkedProjectId === gfxProj.id));

    // Ad Campaigns
    assert.equal(plan.adCampaigns.length, 2);
    assert.equal(
      plan.adCampaigns.reduce((s, c) => s + c.allocatedBudget, 0),
      200000
    );

    // Auto-issued Finance Invoice
    assert.ok(plan.invoice, 'Expected auto-issued invoice');
    assert.equal(plan.invoice?.total, estimate.total);
    assert.equal(plan.invoice?.balance, estimate.total);
    assert.equal(plan.invoice?.status, 'Sent');

    // Summary stored on client object
    assert.equal(plan.client.distributionSummary?.projectsCreated, 5);
    assert.equal(plan.client.distributionSummary?.socialItemsScheduled, 10);
    assert.equal(plan.client.distributionSummary?.adCampaignsCreated, 2);
    assert.ok(plan.tasks.length >= 10);
  });

  await t.test('creates zero unnecessary projects or campaigns when counts are zero', () => {
    const fixedNow = new Date('2026-12-05T09:00:00Z');
    const pkg = {
      videosPerMonth: 0,
      graphicsPerMonth: 0,
      websitesCount: 1,
      brandingPackagesCount: 0,
      smmEnabled: false,
      smmPlatforms: ['Instagram'] as const,
      smmDurationMonths: 3,
      adsCampaignsCount: 0,
      monthlyAdBudget: 0,
      adPlatforms: ['Meta Ads'] as const,
      copywritingPacksPerMonth: 0,
      generateRetainerInvoice: false,
      startDate: '2026-12-05'
    };

    const preview = previewClientDistribution(
      { ...pkg, smmPlatforms: [...pkg.smmPlatforms], adPlatforms: [...pkg.adPlatforms] },
      350000
    );
    assert.equal(preview.totalProjects, 1);
    assert.equal(preview.totalScheduledPosts, 0);
    assert.equal(preview.totalAdCampaigns, 0);
    assert.equal(preview.hasInvoice, false);

    const res = buildClientDistributionPlan({
      actorRole: 'Super Administrator',
      actorName: 'Dawit Mekonnen',
      clientDraft: {
        companyName: 'Nile Tech Web Only',
        contactPerson: 'Yonas T',
        phone: '',
        email: 'yonas@niletech.et',
        industry: 'Software',
        address: 'Addis Ababa',
        assignedAccountManagerId: 'emp-1',
        contractValue: 350000
      },
      servicePackage: {
        ...pkg,
        smmPlatforms: [...pkg.smmPlatforms],
        adPlatforms: [...pkg.adPlatforms]
      },
      employees: initialEmployees,
      now: fixedNow
    });

    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.plan.projects.length, 1);
    assert.equal(res.plan.projects[0].serviceLine, 'Website Development');
    assert.equal(res.plan.socialHubItems.length, 0);
    assert.equal(res.plan.monthlyQuota, null);
    assert.equal(res.plan.adCampaigns.length, 0);
    assert.equal(res.plan.invoice, null);
  });

  await t.test('Auto posting schedule places all slots strictly on chosen weekdays and default time', () => {
    const fixedNow = new Date('2026-12-01T09:00:00Z');
    const pkg = {
      ...createDefaultServicePackage(fixedNow),
      videosPerMonth: 3,
      graphicsPerMonth: 3,
      distributionMode: 'auto' as const,
      postingSchedule: {
        daysOfWeek: [1, 3, 5], // Mon, Wed, Fri
        defaultTime: '02:30 PM',
        customSlots: []
      },
      startDate: '2026-12-01'
    };

    const res = buildClientDistributionPlan({
      actorRole: 'Super Administrator',
      actorName: 'Dawit Mekonnen',
      clientDraft: {
        companyName: 'Zema Acoustic Studio',
        contactPerson: 'Saron G.',
        phone: '+251911555555',
        email: 'saron@zema.et',
        industry: 'Music & Media',
        address: 'Addis Ababa',
        assignedAccountManagerId: 'emp-3',
        contractValue: 275000 // Direct General Accepted Price
      },
      servicePackage: pkg,
      employees: initialEmployees,
      now: fixedNow
    });

    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.plan.socialHubItems.length, 6);
    for (const item of res.plan.socialHubItems) {
      const dow = new Date(`${item.scheduledDate}T00:00:00Z`).getUTCDay();
      assert.ok([1, 3, 5].includes(dow), `Expected ${item.scheduledDate} (dow=${dow}) to be Mon/Wed/Fri`);
      assert.equal(item.scheduledTime, '02:30 PM');
    }
    // General Accepted Price preserved unmodified on Client & Invoice
    assert.equal(res.plan.client.contractValue, 275000);
    assert.equal(res.plan.invoice?.total, 275000);
    assert.equal(res.plan.invoice?.items?.length, 1);
    assert.equal(res.plan.invoice?.items?.[0]?.amount, 275000);
  });

  await t.test('Manual ERP distribution respects custom posting slots and disabled ERP modules', () => {
    const fixedNow = new Date('2026-12-02T09:00:00Z');
    const customSlots = [
      {
        id: 'cs-1',
        title: 'Launch Teaser Reel',
        contentType: 'Video' as const,
        platform: 'TikTok' as const,
        scheduledDate: '2026-12-08',
        scheduledTime: '04:00 PM'
      },
      {
        id: 'cs-2',
        title: 'Hero Promo Carousel',
        contentType: 'Graphic' as const,
        platform: 'Instagram' as const,
        scheduledDate: '2026-12-15',
        scheduledTime: '11:30 AM'
      }
    ];

    const pkg = {
      ...createDefaultServicePackage(fixedNow),
      videosPerMonth: 1,
      graphicsPerMonth: 1,
      adsCampaignsCount: 2,
      monthlyAdBudget: 100000,
      generateRetainerInvoice: true,
      distributionMode: 'manual' as const,
      postingSchedule: {
        daysOfWeek: [2],
        defaultTime: '11:30 AM',
        customSlots
      },
      manualModules: {
        projects: false, // Manually disabled
        smm: true,
        advertising: false, // Manually disabled
        tasks: false, // Manually disabled
        finance: true
      },
      startDate: '2026-12-02'
    };

    const preview = previewClientDistribution(pkg, 185000);
    assert.equal(preview.totalProjects, 0);
    assert.equal(preview.totalAdCampaigns, 0);
    assert.equal(preview.totalTasks, 0);
    assert.equal(preview.totalScheduledPosts, 2);
    assert.equal(preview.hasInvoice, true);

    const res = buildClientDistributionPlan({
      actorRole: 'Super Administrator',
      actorName: 'Dawit Mekonnen',
      clientDraft: {
        companyName: 'Manual Control Brands',
        contactPerson: 'Biniam A.',
        phone: '+251911777777',
        email: 'biniam@manualbrands.et',
        industry: 'Retail',
        address: 'Addis Ababa',
        assignedAccountManagerId: 'emp-3',
        contractValue: 185000
      },
      servicePackage: pkg,
      employees: initialEmployees,
      now: fixedNow
    });

    assert.equal(res.ok, true);
    if (!res.ok) return;
    assert.equal(res.plan.projects.length, 0);
    assert.equal(res.plan.adCampaigns.length, 0);
    assert.equal(res.plan.tasks.length, 0);
    assert.equal(res.plan.socialHubItems.length, 2);
    assert.equal(res.plan.socialHubItems[0].title, 'Launch Teaser Reel');
    assert.equal(res.plan.socialHubItems[0].scheduledDate, '2026-12-08');
    assert.equal(res.plan.socialHubItems[0].scheduledTime, '04:00 PM');
    assert.equal(res.plan.socialHubItems[1].title, 'Hero Promo Carousel');
    assert.equal(res.plan.socialHubItems[1].scheduledDate, '2026-12-15');
    assert.equal(res.plan.invoice?.total, 185000);
  });
});
