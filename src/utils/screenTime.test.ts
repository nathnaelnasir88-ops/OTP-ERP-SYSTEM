import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDailyGoalProgress,
  calculateFocusRate,
  formatDuration,
  getModuleTimeBreakdown,
  recordScreenTimeTick,
  summarizeTeamScreenTime
} from './screenTime';
import { UserTimeRewardRecord } from '../types';

const sampleRecord: UserTimeRewardRecord = {
  userId: 'usr-1',
  fullName: 'Dawit Mekonnen',
  role: 'Super Administrator',
  department: 'Management',
  todayActiveMinutes: 120,
  todayPauseMinutes: 30,
  weeklyActiveMinutes: 900,
  totalActiveMinutes: 3000,
  totalPauseMinutes: 400,
  tasksCompletedCount: 10,
  deliverablesApprovedCount: 5,
  streakDays: 4,
  manualBonusPoints: 0,
  redeemedPoints: 0,
  lastActiveTimestamp: '2026-12-19T10:00:00.000Z',
  dailyHistory: [],
  moduleMinutes: {
    crm: 60,
    projects: 40,
    smm: 20
  }
};

test('ERP Screen Time pure engine', async (t) => {
  await t.test('formatDuration formats minutes and hours cleanly', () => {
    assert.equal(formatDuration(0), '0m');
    assert.equal(formatDuration(45), '45m');
    assert.equal(formatDuration(65), '1h 05m');
    assert.equal(formatDuration(480), '8h 00m');
  });

  await t.test('calculateFocusRate computes active ratio without NaN', () => {
    assert.equal(calculateFocusRate(0, 0), 100);
    assert.equal(calculateFocusRate(120, 30), 80);
    assert.equal(calculateFocusRate(0, 45), 0);
  });

  await t.test('calculateDailyGoalProgress caps at 100% and computes remaining time', () => {
    const partial = calculateDailyGoalProgress(240, 480);
    assert.equal(partial.percent, 50);
    assert.equal(partial.remainingMinutes, 240);
    assert.equal(partial.reachedGoal, false);

    const complete = calculateDailyGoalProgress(520, 480);
    assert.equal(complete.percent, 100);
    assert.equal(complete.remainingMinutes, 0);
    assert.equal(complete.reachedGoal, true);
  });

  await t.test('recordScreenTimeTick increments active time and per-module breakdown or idle time', () => {
    const afterActive = recordScreenTimeTick(sampleRecord, {
      isIdle: false,
      activeModule: 'crm',
      minutesDelta: 15,
      timestampISO: '2026-12-19T10:15:00.000Z'
    });
    assert.equal(afterActive.todayActiveMinutes, 135);
    assert.equal(afterActive.weeklyActiveMinutes, 915);
    assert.equal(afterActive.totalActiveMinutes, 3015);
    assert.equal(afterActive.moduleMinutes?.crm, 75);
    assert.equal(afterActive.todayPauseMinutes, 30);

    const afterIdle = recordScreenTimeTick(afterActive, {
      isIdle: true,
      activeModule: 'crm',
      minutesDelta: 5
    });
    assert.equal(afterIdle.todayActiveMinutes, 135);
    assert.equal(afterIdle.todayPauseMinutes, 35);
    assert.equal(afterIdle.totalPauseMinutes, 405);
  });

  await t.test('getModuleTimeBreakdown sorts modules descending by minutes spent', () => {
    const breakdown = getModuleTimeBreakdown(sampleRecord.moduleMinutes, 120);
    assert.equal(breakdown.length, 3);
    assert.equal(breakdown[0].module, 'crm');
    assert.equal(breakdown[0].percent, 50);
    assert.equal(breakdown[1].module, 'projects');
    assert.equal(breakdown[2].module, 'smm');
  });

  await t.test('summarizeTeamScreenTime aggregates team ERP hours and average focus rate', () => {
    const second: UserTimeRewardRecord = {
      ...sampleRecord,
      userId: 'usr-2',
      fullName: 'Hanna Bekele',
      todayActiveMinutes: 300,
      todayPauseMinutes: 0,
      weeklyActiveMinutes: 1500
    };
    const summary = summarizeTeamScreenTime([sampleRecord, second], 480);
    assert.equal(summary.totalActiveTodayMinutes, 420);
    assert.equal(summary.totalWeeklyMinutes, 2400);
    assert.equal(summary.averageFocusRate, 90);
    assert.equal(summary.members[0].fullName, 'Hanna Bekele');
  });
});
