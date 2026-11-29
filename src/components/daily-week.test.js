import { describe, expect, test } from 'bun:test';
import { dailyWeek, showStreakExtras } from './daily-week';

describe('Daily challenge presentation', () => {
  test('shields and milestones are hidden below 3 streak days', () => {
    expect([0, 1, 2].map(showStreakExtras)).toEqual([false, false, false]);
  });
  test('shields and milestones appear at 3 streak days', () => {
    expect(showStreakExtras(3)).toBe(true);
    expect(showStreakExtras(30)).toBe(true);
  });
  test('today is distinguished from completed, missed and future days', () => {
    const week = dailyWeek(['2026-11-23', '2026-11-25'], '2026-11-25');
    expect(week.find(d => d.day === '2026-11-23')).toMatchObject({ completed: true, today: false, future: false });
    expect(week.find(d => d.day === '2026-11-24')).toMatchObject({ completed: false, today: false, future: false });
    expect(week.find(d => d.day === '2026-11-25')).toMatchObject({ completed: true, today: true, future: false });
    expect(week.find(d => d.day === '2026-11-26')).toMatchObject({ completed: false, today: false, future: true });
  });
  test('today can remain incomplete without being marked as missed', () => {
    expect(dailyWeek([], '2026-11-25').find(d => d.today)).toMatchObject({ completed: false, future: false });
  });
  test('the current week includes future days and crosses month boundaries', () => {
    expect(dailyWeek([], '2026-12-01').map(d => d.day)).toEqual([
      '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06',
    ]);
  });
});