import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { HolidayListComponent } from './holidays/holiday-list/holiday-list.component';
import { HolidayFormComponent } from './holidays/holiday-form/holiday-form.component';
import { HrAdminGuard } from './core/hr-admin.guard';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'holidays' },
  { path: 'holidays', component: HolidayListComponent },
  { path: 'holidays/new', component: HolidayFormComponent, canActivate: [HrAdminGuard] },
  { path: 'holidays/:id/edit', component: HolidayFormComponent, canActivate: [HrAdminGuard] },
  { path: '**', redirectTo: 'holidays' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
