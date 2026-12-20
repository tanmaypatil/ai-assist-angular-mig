export type HolidayType = 'Public' | 'Optional';

/** 'All' means the holiday applies to every office. */
export type Office = 'All' | 'Pune' | 'Bengaluru' | 'Hyderabad';

export interface Holiday {
  id?: number;
  name: string;
  date: string;          // YYYY-MM-DD
  office: Office;
  type: HolidayType;
}

export const OFFICES: Office[] = ['Pune', 'Bengaluru', 'Hyderabad'];
export const YEARS: number[] = [2026, 2027];
