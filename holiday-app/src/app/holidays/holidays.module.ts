import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { HolidayListComponent } from './holiday-list/holiday-list.component';
import { HolidayFilterComponent } from './holiday-filter/holiday-filter.component';
import { HolidayFormComponent } from './holiday-form/holiday-form.component';
import { HolidayTypeBadgeComponent } from './holiday-type-badge/holiday-type-badge.component';

// The original feature module from the Angular 15 days. The type badge was added later
// as a standalone component (the newer style) and is simply imported here.
@NgModule({
  declarations: [HolidayListComponent, HolidayFilterComponent, HolidayFormComponent],
  imports: [CommonModule, ReactiveFormsModule, RouterModule, HolidayTypeBadgeComponent],
})
export class HolidaysModule {}
