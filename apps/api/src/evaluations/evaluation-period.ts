export type EvaluationFrequencyUnit = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';

export interface EvaluationPeriod {
  start: Date;
  end: Date;
}

const TIME_ZONE = 'America/La_Paz';
const EPOCH_MONDAY = Date.UTC(1970, 0, 5);

function localDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

function localMidnightToUtc(year: number, month: number, day: number): Date {
  const target = Date.UTC(year, month - 1, day);
  let guess = target;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(guess)).map(({ type, value }) => [type, value]),
    );
    const observed = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    const correction = target - observed;
    guess += correction;
    if (correction === 0) break;
  }
  return new Date(guess);
}

function calendarDateFromDayIndex(index: number) {
  const date = new Date(Date.UTC(1970, 0, 1 + index));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function mondayIndex(parts: { year: number; month: number; day: number }) {
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - daysSinceMonday);
  return Math.floor((date.getTime() - EPOCH_MONDAY) / 86_400_000);
}

export function getEvaluationPeriod(
  now: Date,
  frequencyInterval: number,
  unit: EvaluationFrequencyUnit,
): EvaluationPeriod {
  if (!Number.isInteger(frequencyInterval) || frequencyInterval < 1 || frequencyInterval > 365) {
    throw new RangeError('frequencyInterval debe estar entre 1 y 365');
  }

  const local = localDateParts(now);
  if (unit === 'DAY') {
    const dayIndex = Math.floor((Date.UTC(local.year, local.month - 1, local.day) - Date.UTC(1970, 0, 1)) / 86_400_000);
    const startIndex = Math.floor(dayIndex / frequencyInterval) * frequencyInterval;
    const start = calendarDateFromDayIndex(startIndex);
    const end = calendarDateFromDayIndex(startIndex + frequencyInterval);
    return {
      start: localMidnightToUtc(start.year, start.month, start.day),
      end: localMidnightToUtc(end.year, end.month, end.day),
    };
  }

  if (unit === 'WEEK') {
    const currentMonday = mondayIndex(local);
    const startIndex = Math.floor(currentMonday / (frequencyInterval * 7)) * frequencyInterval * 7;
    const start = calendarDateFromDayIndex(startIndex + 4);
    const end = calendarDateFromDayIndex(startIndex + 4 + frequencyInterval * 7);
    return {
      start: localMidnightToUtc(start.year, start.month, start.day),
      end: localMidnightToUtc(end.year, end.month, end.day),
    };
  }

  if (unit === 'MONTH') {
    const monthIndex = (local.year - 1970) * 12 + local.month - 1;
    const startIndex = Math.floor(monthIndex / frequencyInterval) * frequencyInterval;
    const startYear = 1970 + Math.floor(startIndex / 12);
    const startMonth = (startIndex % 12) + 1;
    const endIndex = startIndex + frequencyInterval;
    const endYear = 1970 + Math.floor(endIndex / 12);
    const endMonth = (endIndex % 12) + 1;
    return {
      start: localMidnightToUtc(startYear, startMonth, 1),
      end: localMidnightToUtc(endYear, endMonth, 1),
    };
  }

  const startYear = 1970 + Math.floor((local.year - 1970) / frequencyInterval) * frequencyInterval;
  return {
    start: localMidnightToUtc(startYear, 1, 1),
    end: localMidnightToUtc(startYear + frequencyInterval, 1, 1),
  };
}
