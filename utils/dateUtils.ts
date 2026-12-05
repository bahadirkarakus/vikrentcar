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

export function getFutureRentalWindow(startOffsetDays = 10, durationDays = 3) {
  return {
    pickup: buildCalendarDate(startOffsetDays),
    dropoff: buildCalendarDate(startOffsetDays + durationDays),
    durationDays,
  };
}
