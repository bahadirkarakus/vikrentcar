export interface CalendarDate {
  day: number;
  monthIndex: number; // 0-based (0 = Jan, 11 = Dec), matching jQuery UI data-month
  year: number;
  formatted: string; // DD/MM/YYYY as displayed by VikRentCar
}

export function buildCalendarDate(daysFromToday: number): CalendarDate {
  const target = new Date();
  target.setHours(12, 0, 0, 0);
  target.setDate(target.getDate() + daysFromToday);

  const day = target.getDate();
  const monthIndex = target.getMonth();
  const year = target.getFullYear();

  const dd = String(day).padStart(2, '0');
  const mm = String(monthIndex + 1).padStart(2, '0');

  return {
    day,
    monthIndex,
    year,
    formatted: `${dd}/${mm}/${year}`,
  };
}

function isWeekdayOffset(daysFromToday: number): boolean {
  const target = new Date();
  target.setHours(12, 0, 0, 0);
  target.setDate(target.getDate() + daysFromToday);
  const dayOfWeek = target.getDay();
  return dayOfWeek >= 1 && dayOfWeek <= 5;
}

/**
 * Builds a future [pickup, dropoff] rental window shifted to the nearest
 * offset >= startOffsetDays where both pickup and dropoff fall on weekdays
 * (Mon-Fri), avoiding branch weekend closures (e.g., Paris Place closed Sundays,
 * Florence Airport half-day Saturdays).
 */
export function getFutureRentalWindow(startOffsetDays = 10, durationDays = 3) {
  let chosenOffset = startOffsetDays;
  for (let candidate = startOffsetDays; candidate < startOffsetDays + 7; candidate++) {
    if (isWeekdayOffset(candidate) && isWeekdayOffset(candidate + durationDays)) {
      chosenOffset = candidate;
      break;
    }
  }

  return {
    pickup: buildCalendarDate(chosenOffset),
    dropoff: buildCalendarDate(chosenOffset + durationDays),
    durationDays,
  };
}
