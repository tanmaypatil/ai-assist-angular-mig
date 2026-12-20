import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { Office } from '../holiday.model';

/** Year and office dropdowns. Gets its values from the parent and reports changes back up. */
@Component({
  selector: 'app-holiday-filter',
  standalone: false,
  template: `
    <div class="form-inline filter-bar">
      <label for="year-filter">Year</label>
      <select id="year-filter" class="form-control input-sm" data-testid="year-filter"
              [value]="year" (change)="emit($any($event.target).value, office)">
        @for (y of years; track y) {
          <option [value]="y" [selected]="y === year">{{ y }}</option>
        }
      </select>
      <label for="office-filter">Office</label>
      <select id="office-filter" class="form-control input-sm" data-testid="office-filter"
              (change)="emit(year, $any($event.target).value)">
        <option value="" [selected]="!office">All offices</option>
        @for (o of offices; track o) {
          <option [value]="o" [selected]="o === office">{{ o }}</option>
        }
      </select>
    </div>
  `,
  styles: [`.filter-bar { display: flex; gap: 8px; align-items: center; margin-bottom: 12px; } label { margin: 0; }`],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HolidayFilterComponent {
  @Input() years: number[] = [];
  @Input() offices: Office[] = [];
  @Input() year = 0;
  @Input() office: Office | '' = '';
  @Output() filterChange = new EventEmitter<{ year: number; office: Office | '' }>();

  emit(year: number | string, office: Office | ''): void {
    this.filterChange.emit({ year: Number(year), office });
  }
}
