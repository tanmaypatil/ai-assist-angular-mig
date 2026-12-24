import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LeaveTypesComponent } from './admin/leave-types.component';
import { OrganisationComponent } from './admin/organisation.component';
import { CalendarComponent } from './calendar/calendar.component';
import { CurrentUserResolver } from './core/current-user.resolver';
import { SupervisorGuard } from './core/supervisor.guard';
import { EmployeeProfileComponent } from './employees/employee-profile.component';
import { EmployeesComponent } from './employees/employees.component';
import { ApplyComponent } from './leave/apply.component';
import { ApprovalsComponent } from './leave/approvals.component';
import { LayoutComponent } from './shell/layout.component';

// Each screen's data holds what the frame needs: the title, its breadcrumb parents and whether
// only supervisors may open it.
const screens: Routes = [
  { path: 'apply', component: ApplyComponent, data: { title: 'Apply for leave' } },
  { path: 'employees', component: EmployeesComponent, data: { title: 'Employees' } },
  {
    path: 'employees/:id', component: EmployeeProfileComponent,
    data: { title: 'Employee', crumbs: [{ label: 'Employees', path: '/employees' }] },
  },
  { path: 'calendar', component: CalendarComponent, data: { title: 'Leave calendar' } },
  {
    path: 'approvals', component: ApprovalsComponent, canActivate: [SupervisorGuard],
    data: { title: 'Approvals', supervisorOnly: true },
  },
  {
    path: 'admin/leave-types', component: LeaveTypesComponent, canActivate: [SupervisorGuard],
    data: { title: 'Leave types', supervisorOnly: true },
  },
  {
    path: 'admin/organisation', component: OrganisationComponent, canActivate: [SupervisorGuard],
    data: { title: 'Organisation', supervisorOnly: true },
  },
  // Home and unknown addresses go to Apply for leave.
  { path: '', pathMatch: 'full', redirectTo: 'apply' },
  { path: '**', redirectTo: 'apply' },
];

const routes: Routes = [
  { path: '', component: LayoutComponent, resolve: { currentUser: CurrentUserResolver }, children: screens },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { useHash: true })],   // #/apply, as in the legacy app
  exports: [RouterModule],
})
export class AppRoutingModule {}
