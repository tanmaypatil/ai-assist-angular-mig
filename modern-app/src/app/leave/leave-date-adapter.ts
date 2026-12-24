import { Injectable } from '@angular/core';
import { MatDateFormats, NativeDateAdapter } from '@angular/material/core';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATE_BOX = 'date-box';   // our name for the format of the text in the box
const MONDAY = 1;

/** Tells Angular Material's date picker to show 08 May 2026, and to read that or 2026-05-08. */
@Injectable()
export class LeaveDateAdapter extends NativeDateAdapter {
  override parse(value: unknown): Date | null {
    const text = String(value ?? '').trim();
    if (!text) { return null; }

    const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);          // 2026-05-08
    if (isoDate) { return this.realDate(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3])); }

    const shownDate = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(text);   // 08 May 2026
    if (shownDate) { return this.realDate(Number(shownDate[3]), MONTHS.indexOf(shownDate[2]), Number(shownDate[1])); }

    return this.invalid();
  }

  override format(date: Date, displayFormat: object | string): string {
    if (displayFormat !== DATE_BOX) { return super.format(date, displayFormat as object); }
    const day = String(date.getDate()).padStart(2, '0');
    return `${day} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  override getFirstDayOfWeek(): number {
    return MONDAY;
  }

  /** The date, or "invalid" when it does not exist, such as 31 February. */
  private realDate(year: number, month: number, day: number): Date {
    const date = new Date(year, month, day);
    return date.getMonth() === month && date.getDate() === day ? date : this.invalid();
  }
}

export const LEAVE_DATE_FORMATS: MatDateFormats = {
  parse: { dateInput: DATE_BOX },
  display: {
    dateInput: DATE_BOX,
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
  },
};
