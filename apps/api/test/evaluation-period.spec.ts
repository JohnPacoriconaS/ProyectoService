import { describe, expect, it } from 'vitest';
import { getEvaluationPeriod } from '../src/evaluations/evaluation-period.js';

describe('evaluation calendar periods in America/La_Paz', () => {
  it('uses local calendar-month boundaries and groups two months from the epoch anchor', () => {
    const january = getEvaluationPeriod(new Date('2026-01-31T20:00:00.000Z'), 1, 'MONTH');
    expect(january.start.toISOString()).toBe('2026-01-01T04:00:00.000Z');
    expect(january.end.toISOString()).toBe('2026-02-01T04:00:00.000Z');

    const quarter = getEvaluationPeriod(new Date('2026-05-18T12:00:00.000Z'), 3, 'MONTH');
    expect(quarter.start.toISOString()).toBe('2026-04-01T04:00:00.000Z');
    expect(quarter.end.toISOString()).toBe('2026-07-01T04:00:00.000Z');
  });

  it('uses Monday-based local weeks and multi-week windows', () => {
    const week = getEvaluationPeriod(new Date('2026-12-06T15:00:00.000Z'), 1, 'WEEK');
    expect(week.start.toISOString()).toBe('2026-11-30T04:00:00.000Z');
    expect(week.end.toISOString()).toBe('2026-12-07T04:00:00.000Z');

    const twoWeeks = getEvaluationPeriod(new Date('2026-12-06T15:00:00.000Z'), 2, 'WEEK');
    expect(twoWeeks.start.toISOString()).toBe('2026-11-23T04:00:00.000Z');
    expect(twoWeeks.end.toISOString()).toBe('2026-12-07T04:00:00.000Z');
  });

  it('handles leap years for year windows', () => {
    const year = getEvaluationPeriod(new Date('2024-06-15T12:00:00.000Z'), 1, 'YEAR');
    expect(year.start.toISOString()).toBe('2024-01-01T04:00:00.000Z');
    expect(year.end.toISOString()).toBe('2025-01-01T04:00:00.000Z');
    expect(year.end.getTime() - year.start.getTime()).toBe(366 * 86_400_000);

    const twoYearWindow = getEvaluationPeriod(new Date('2025-12-31T23:00:00.000Z'), 2, 'YEAR');
    expect(twoYearWindow.start.toISOString()).toBe('2024-01-01T04:00:00.000Z');
    expect(twoYearWindow.end.toISOString()).toBe('2026-01-01T04:00:00.000Z');
  });

  it('anchors multi-month intervals and handles leap-day month ends', () => {
    const sixMonths = getEvaluationPeriod(new Date('2026-02-28T15:00:00.000Z'), 6, 'MONTH');
    expect(sixMonths.start.toISOString()).toBe('2026-01-01T04:00:00.000Z');
    expect(sixMonths.end.toISOString()).toBe('2026-07-01T04:00:00.000Z');

    const leapFebruary = getEvaluationPeriod(new Date('2024-02-29T15:00:00.000Z'), 1, 'MONTH');
    expect(leapFebruary.start.toISOString()).toBe('2024-02-01T04:00:00.000Z');
    expect(leapFebruary.end.toISOString()).toBe('2024-03-01T04:00:00.000Z');
  });

  it('uses local midnight for day intervals and rejects invalid intervals', () => {
    const day = getEvaluationPeriod(new Date('2026-04-12T20:30:00.000Z'), 1, 'DAY');
    expect(day.start.toISOString()).toBe('2026-04-12T04:00:00.000Z');
    expect(day.end.toISOString()).toBe('2026-04-13T04:00:00.000Z');
    expect(() => getEvaluationPeriod(new Date(), 0, 'MONTH')).toThrow(RangeError);
  });
});
