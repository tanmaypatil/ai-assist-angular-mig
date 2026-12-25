import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatCalendar, MatDateSelectionModel, MatDatepickerContent } from '@angular/material/datepicker';

/**
 * Material's own calendar heading (month, previous, next), plus the Today, Clear and Done buttons
 * the legacy popup had. Material lets us replace only the heading, so the buttons belong to it here;
 * styles.css shows them below the days.
 */
@Component({
  selector: 'app-date-popup-header',
  standalone: false,
  templateUrl: './date-popup-header.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class DatePopupHeaderComponent {
  constructor(
    private calendar: MatCalendar<Date>,
    private selection: MatDateSelectionModel<Date | null>,
    private popup: MatDatepickerContent<Date | null>,
  ) {}

  /** Today cannot be chosen when it is a weekend, like any other weekend day. */
  get todayIsAllowed(): boolean {
    return !this.calendar.dateFilter || this.calendar.dateFilter(this.today());
  }

  chooseToday(): void {
    this.choose(this.today());
  }

  clear(): void {
    this.choose(null);
  }

  close(): void {
    this.popup.datepicker.close();
  }

  private choose(date: Date | null): void {
    this.selection.updateSelection(date, this);   // the date box and the form follow
    this.close();
  }

  /** Today at midnight, like the days in the calendar. */
  private today(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
}
