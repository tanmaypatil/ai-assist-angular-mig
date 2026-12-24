import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { LeaveStatus } from '../core/models';

/** A coloured label: Pending, Approved, Rejected or Cancelled. */
@Component({
  selector: 'app-leave-status-badge',
  standalone: false,
  template: `<span class="label status-badge" [class]="'status-' + status.toLowerCase()" data-testid="status-badge">{{ status }}</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LeaveStatusBadgeComponent {
  @Input({ required: true }) status: LeaveStatus = 'Pending';
}
