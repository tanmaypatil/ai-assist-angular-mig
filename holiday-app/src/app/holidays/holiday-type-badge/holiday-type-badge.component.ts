import { Component, Input } from '@angular/core';

import { HolidayType } from '../holiday.model';

/**
 * Added in 2024, after the team moved to standalone components for new code.
 * No changeDetection setting: written after OnPush became the team's habit for small
 * display components, so the Angular 22 default (OnPush) applies.
 */
@Component({
  selector: 'app-holiday-type-badge',
  template: `<span class="label" [class.label-success]="type === 'Public'" [class.label-default]="type === 'Optional'"
                   data-testid="type-badge">{{ type }}</span>`,
})
export class HolidayTypeBadgeComponent {
  @Input() type: HolidayType = 'Public';
}
