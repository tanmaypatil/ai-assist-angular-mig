import { ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { EMPTY, Observable, Subject, of } from 'rxjs';
import { catchError, finalize, map, startWith, switchMap } from 'rxjs/operators';

import { DATE_FORMAT, LEAVE_KINDS, PAGE_SIZE } from '../core/constants';
import { CurrentUserService } from '../core/current-user.service';
import { EmployeeService } from '../core/employee.service';
import { RequestErrors, balanceOf, checkRequest, isWeekend, pendingDays, toIso, workingDays } from '../core/leave.rules';
import { LeaveService } from '../core/leave.service';
import { Employee, LeaveKind, LeaveRequest, NewLeaveRequest } from '../core/models';
import { RecentActionsService } from '../core/recent-actions.service';
import { trimmedText } from '../shared/trimmed-text.validator';
import { DatePopupHeaderComponent } from './date-popup-header.component';

interface ApplyForm {
  type: FormControl<LeaveKind>;
  from: FormControl<Date | null>;
  to: FormControl<Date | null>;
  reason: FormControl<string>;
}

/** Apply for leave, plus "My requests" (paged, newest first, pending ones can be cancelled). */
@Component({
  selector: 'app-apply',
  standalone: false,
  templateUrl: './apply.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApplyComponent {
  readonly kinds = LEAVE_KINDS;
  readonly pageSize = PAGE_SIZE;
  readonly dateFormat = DATE_FORMAT;
  readonly datePopupHeader = DatePopupHeaderComponent;
  readonly today = new Date();
  // Weekends cannot be clicked in the calendar. They can still be typed; checkRequest() reports those.
  readonly isWeekday = (date: Date | null): boolean => date !== null && !isWeekend(toIso(date));

  form: FormGroup<ApplyForm>;
  handOverTo: Employee | null = null;
  workingDays = 0;
  errors: RequestErrors = {};
  submitting = false;
  message: string | null = null;

  myRequests: LeaveRequest[] = [];
  total = 0;
  page = 1;
  cancelling: string | null = null;   // ID being cancelled; blocks a double click

  private activeLeaves: LeaveRequest[] = [];   // pending and approved, for the balance and overlap rules
  private readonly reloadMine$ = new Subject<void>();
  private readonly reloadActive$ = new Subject<void>();

  constructor(
    formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private currentUser: CurrentUserService,
    private employeeService: EmployeeService,
    private leaveService: LeaveService,
    private recentActions: RecentActionsService,
  ) {
    this.form = formBuilder.group<ApplyForm>({
      type: formBuilder.nonNullable.control<LeaveKind>('Annual'),
      from: formBuilder.control<Date | null>(null, Validators.required),
      to: formBuilder.control<Date | null>(null, Validators.required),
      reason: formBuilder.nonNullable.control('', trimmedText(10, Infinity)),
    });
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.checkRules());
    this.keepListsUpToDate();
    this.currentUser.switched$.pipe(takeUntilDestroyed()).subscribe(() => this.startAgainForNewUser());
  }

  get user(): Employee {
    return this.currentUser.current;
  }

  /** Managers have no one above them, so their own requests are approved automatically. */
  get isManager(): boolean {
    return !this.user.supervisorId;
  }

  get balance(): number {
    return balanceOf(this.user.balance, this.form.controls.type.value);
  }

  get pendingDays(): number {
    return pendingDays(this.activeLeaves, this.form.controls.type.value);
  }

  get canSubmit(): boolean {
    const noRuleBroken = Object.values(this.errors).every((error) => !error);
    return !this.submitting && this.form.valid && this.workingDays > 0 && noRuleBroken;
  }

  // ---- The form ----

  submit(): void {
    if (!this.canSubmit) { return; }
    this.submitting = true;
    const approvedAutomatically = this.isManager;
    // Saving: no takeUntilDestroyed, so it finishes even if the user leaves the screen.
    this.leaveService.create(this.newRequest()).pipe(
      switchMap((saved) => approvedAutomatically ? this.deductOwnBalance(saved) : of(saved)),
      finalize(() => { this.submitting = false; }),
    ).subscribe({
      next: (saved) => this.onSubmitted(saved, approvedAutomatically),
      error: () => { /* the banner shows it; the form keeps what was typed */ },
    });
  }

  private checkRules(): void {
    const { type, from, to } = this.form.getRawValue();
    const fromIso = from ? toIso(from) : null;
    const toIsoDate = to ? toIso(to) : null;
    this.workingDays = workingDays(fromIso, toIsoDate);
    this.errors = checkRequest(type, fromIso, toIsoDate, this.user.balance, this.activeLeaves);
  }

  private newRequest(): NewLeaveRequest {
    const { type, from, to, reason } = this.form.getRawValue();
    if (!from || !to) { throw new Error('submit() checks that both dates are filled in.'); }
    return {
      empId: this.user.id,
      empName: this.user.name,
      supervisorId: this.user.supervisorId,
      type,
      from: toIso(from),
      to: toIso(to),
      days: this.workingDays,
      reason: reason.trim(),
      handOverTo: this.handOverTo ? this.handOverTo.id : null,
      status: this.isManager ? 'Approved' : 'Pending',
      comment: this.isManager ? 'Approved automatically (manager)' : '',
      createdAt: new Date().toISOString(),
    };
  }

  /** An automatic approval takes the days off the balance straight away, like a normal approval. */
  private deductOwnBalance(saved: LeaveRequest): Observable<LeaveRequest> {
    return this.employeeService.deductBalance(this.user, saved.type, saved.days).pipe(
      switchMap(() => this.currentUser.refresh()),
      map(() => saved),
    );
  }

  private onSubmitted(saved: LeaveRequest, approvedAutomatically: boolean): void {
    this.message = `Leave request ${saved.id} ${approvedAutomatically ? 'approved automatically' : 'submitted'}.`;
    this.recentActions.add('applied',
      `Applied for ${saved.type} leave (${saved.id})${approvedAutomatically ? ', approved automatically' : ''}`,
      `/calendar?month=${saved.from.slice(0, 7)}&highlight=${saved.id}`);
    this.clearForm();
    this.reloadActive$.next();
    this.showFirstPage();
  }

  private clearForm(): void {
    this.handOverTo = null;
    this.form.reset();   // back to Annual, no dates, no reason, and no messages
  }

  private startAgainForNewUser(): void {
    this.clearForm();
    this.message = null;
    this.reloadActive$.next();
    this.showFirstPage();
  }

  // ---- My requests ----

  goToPage(page: number): void {
    this.router.navigate([], { queryParams: { page: page > 1 ? page : null } });
  }

  cancel(leave: LeaveRequest): void {
    if (this.cancelling) { return; }
    this.cancelling = leave.id;
    // Saving: no takeUntilDestroyed, so it finishes even if the user leaves the screen.
    this.leaveService.setStatus(leave, 'Cancelled').pipe(
      finalize(() => { this.cancelling = null; }),
    ).subscribe({
      next: () => {
        this.recentActions.add('cancelled', `Cancelled ${leave.type} leave (${leave.id})`, '/apply');
        this.reloadActive$.next();
        this.reloadMine$.next();
      },
      error: () => { /* the banner shows it; the request stays Pending */ },
    });
  }

  private showFirstPage(): void {
    if (this.page === 1) { this.reloadMine$.next(); } else { this.goToPage(1); }
  }

  private keepListsUpToDate(): void {
    this.reloadMine$.pipe(
      switchMap(() => this.leaveService.mine(this.user.id, this.page).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((result) => {
      this.myRequests = result.items;
      this.total = result.total;
    });

    this.reloadActive$.pipe(
      startWith(undefined),
      switchMap(() => this.leaveService.active(this.user.id).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((leaves) => { this.activeLeaves = leaves; });

    // The page number is in the URL: this loads the list now and on every change of page.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.page = Number(params.get('page')) || 1;
      this.reloadMine$.next();
    });
  }
}
