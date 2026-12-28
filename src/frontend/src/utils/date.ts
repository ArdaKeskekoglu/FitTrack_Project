const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(value: string): boolean {
  const trimmed = value.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isFutureIsoDate(
  value: string,
  today: string = getTodayIsoDate(),
): boolean {
  if (!isValidIsoDate(value)) {
    return false;
  }
  return value.trim() > today;
}

export function formatDisplayDate(isoDate: string): string {
  const match = ISO_DATE_PATTERN.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export interface WeekDayInfo {
  iso: string;
  shortLabel: string;
  dayNumber: string;
}

const WEEKDAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export function getCurrentWeekRange(now: Date = new Date()): {
  from: string;
  to: string;
  days: WeekDayInfo[];
} {
  const dayOfWeek = now.getDay();
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offsetToMonday,
  );

  const days: WeekDayInfo[] = [];
  for (let i = 0; i < 7; i += 1) {
    const current = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i,
    );
    days.push({
      iso: getTodayIsoDate(current),
      shortLabel: WEEKDAY_LABELS[i] ?? '',
      dayNumber: String(current.getDate()).padStart(2, '0'),
    });
  }

  return {
    from: days[0]!.iso,
    to: days[6]!.iso,
    days,
  };
}
