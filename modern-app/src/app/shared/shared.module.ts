import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { HeadingFilterComponent } from './heading-filter.component';
import { LeaveStatusBadgeComponent } from './leave-status-badge.component';
import { PagerComponent } from './pager.component';
import { WorkingDaysPipe } from './working-days.pipe';

@NgModule({
  declarations: [PagerComponent, LeaveStatusBadgeComponent, WorkingDaysPipe, HeadingFilterComponent],
  imports: [CommonModule],
  exports: [PagerComponent, LeaveStatusBadgeComponent, WorkingDaysPipe],
})
export class SharedModule {}
