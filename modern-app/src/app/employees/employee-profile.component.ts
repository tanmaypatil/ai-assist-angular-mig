import { ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, Subject } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';

import { DATE_FORMAT } from '../core/constants';
import { CurrentUserService } from '../core/current-user.service';
import { EmployeeService } from '../core/employee.service';
import { LeaveService } from '../core/leave.service';
import { Employee, LeaveRequest } from '../core/models';
import { RecentActionsService } from '../core/recent-actions.service';
import { BreadcrumbService } from '../shell/breadcrumb.service';

const LATEST_REQUESTS = 5;

/** One employee's profile: details, balances and their latest leave requests. */
@Component({
  selector: 'app-employee-profile',
  standalone: false,
  templateUrl: './employee-profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class EmployeeProfileComponent {
  readonly dateFormat = DATE_FORMAT;
  id = '';
  loading = true;
  employee: Employee | null = null;
  leaves: LeaveRequest[] = [];

  private readonly profileShown$ = new Subject<string>();

  constructor(
    route: ActivatedRoute,
    private employeeService: EmployeeService,
    private leaveService: LeaveService,
    private currentUser: CurrentUserService,
    private breadcrumbs: BreadcrumbService,
    private recentActions: RecentActionsService,
  ) {
    this.profileShown$.pipe(
      switchMap((id) => this.leaveService.recentFor(id, LATEST_REQUESTS).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((leaves) => { this.leaves = leaves; });

    // Angular keeps this component when only the ID in the URL changes (a link to the supervisor),
    // so start again for every ID.
    route.paramMap.pipe(
      map((params) => params.get('id') ?? ''),
      tap((id) => this.startLoading(id)),
      switchMap((id) => this.employeeService.get(id).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((employee) => this.show(employee));
  }

  get supervisor(): Employee | null {
    return this.employee ? this.currentUser.findById(this.employee.supervisorId) : null;
  }

  private startLoading(id: string): void {
    this.id = id;
    this.loading = true;
    this.employee = null;
    this.leaves = [];
  }

  private show(employee: Employee | null): void {
    this.loading = false;
    this.employee = employee;
    if (!employee) {
      this.breadcrumbs.setLast(this.id);
      return;
    }
    const nameAndId = `${employee.name} (${employee.id})`;
    this.breadcrumbs.setLast(nameAndId);
    this.recentActions.add('viewed', 'Viewed ' + nameAndId, '/employees/' + employee.id);
    this.profileShown$.next(employee.id);
  }
}
