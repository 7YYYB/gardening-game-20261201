/**
 * 14-day Spring season calendar, weather schedule, Market Festival rules,
 * and clean day-to-day progression.
 */

export const SEASON_LENGTH = 14;

export const SEASON_DAYS = [
  { day: 1, weather: 'sunny', label: 'Warm Sun', isFestival: false, festivalName: '' },
  { day: 2, weather: 'sunny', label: 'Warm Sun', isFestival: false, festivalName: '' },
  { day: 3, weather: 'breeze', label: 'Mild Breeze', isFestival: false, festivalName: '' },
  { day: 4, weather: 'rain', label: 'Spring Rain', isFestival: false, festivalName: '' },
  { day: 5, weather: 'sunny', label: 'Golden Sun', isFestival: false, festivalName: '' },
  { day: 6, weather: 'breeze', label: 'Mild Breeze', isFestival: false, festivalName: '' },
  { day: 7, weather: 'sunny', label: 'Festival Sun', isFestival: true, festivalName: 'Mid-Spring Market' },
  { day: 8, weather: 'rain', label: 'Spring Rain', isFestival: false, festivalName: '' },
  { day: 9, weather: 'sunny', label: 'Warm Sun', isFestival: false, festivalName: '' },
  { day: 10, weather: 'sunny', label: 'Dry Heat', isFestival: false, festivalName: '' },
  { day: 11, weather: 'rain', label: 'Evening Shower', isFestival: false, festivalName: '' },
  { day: 12, weather: 'breeze', label: 'Mild Breeze', isFestival: false, festivalName: '' },
  { day: 13, weather: 'sunny', label: 'Golden Sun', isFestival: false, festivalName: '' },
  { day: 14, weather: 'sunny', label: 'Crown Sun', isFestival: true, festivalName: 'Crown Harvest' },
];

export class SeasonCalendar {
  constructor(initialDay = 1) {
    this.seasonName = 'Spring';
    this.day = initialDay;
    this.week = initialDay <= 7 ? 1 : 2;
  }

  getToday() {
    return SEASON_DAYS[Math.min(this.day - 1, SEASON_LENGTH - 1)];
  }

  getTomorrow() {
    if (this.day >= SEASON_LENGTH) return null;
    return SEASON_DAYS[this.day];
  }

  getVisibleWeekDays() {
    const start = this.day <= 7 ? 0 : 7;
    return SEASON_DAYS.slice(start, start + 7);
  }

  daysUntilFestival() {
    if (this.day <= 7) return 7 - this.day;
    return Math.max(0, 14 - this.day);
  }

  nextDay() {
    if (this.day < SEASON_LENGTH) {
      this.day += 1;
    } else {
      this.day = 1;
    }
    this.week = this.day <= 7 ? 1 : 2;
    return this.getToday();
  }
}
