import { ChangeDetectionStrategy, Component, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Dialog } from '@angular/cdk/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { ColDef, GetRowIdParams, GridApi, GridReadyEvent, ProcessRowParams, RowClassRules } from 'ag-grid-community';
import { EMPTY, Observable, Subject, from, of } from 'rxjs';
import { catchError, concatMap, debounceTime, filter, finalize, map, switchMap, toArray } from 'rxjs/operators';

import { GRID_THEME, LEAVE_KINDS, PAGE_SIZE } from '../core/constants';
import { CurrentUserService } from '../core/current-user.service';
import { EmployeeService } from '../core/employee.service';
import { approvalError, isLongLeave, isOverdue } from '../core/leave.rules';
import { LeaveService } from '../core/leave.service';
import { LeaveRequest, Page } from '../core/models';
import { RecentActionsService } from '../core/recent-actions.service';
import { headingFilter } from '../shared/heading-filter.component';
import { SERVER_SORTED_COLUMN, escapeForServer, sortParams } from '../shared/server-grid';
import {
  ApprovalActions, ApprovalActionsCellComponent, ApprovalDatesCellComponent, ApprovalEmployeeCellComponent,
  ApprovalReasonCellComponent, ApprovalSelectAllHeaderComponent, ApprovalSelectCellComponent, ApprovalWaitingCellComponent,
} from './approval-cells.component';
import { approvalsCsv, downloadCsv } from './approvals.csv';
import { RejectDialogComponent } from './reject-dialog.component';
import { readSavedColumns } from './saved-columns';

const COLUMNS_KEY = 'leave.approvalsGrid';
const NEWEST_FIRST = { _sort: 'createdAt,id', _order: 'desc,desc' };

/**
 * Approvals worklist for supervisors: pending requests of their direct reports.
 * The SERVER does the paging, sorting and filtering; the grid only shows one page.
 */
@Component({
  selector: 'app-approvals',
  standalone: false,
  templateUrl: './approvals.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalsComponent implements ApprovalActions {
  readonly pageSize = PAGE_SIZE;
  readonly gridTheme = GRID_THEME;
  readonly defaultColumn = SERVER_SORTED_COLUMN;

  leaves: LeaveRequest[] = [];
  total = 0;
  page = 1;
  busy = false;
  message: string | null = null;                              // result of a bulk approval
  approveErrors: { leaveId: string; text: string }[] = [];    // approvals blocked by a short balance
  selectedIds: string[] = [];
  private lastSelectedId: string | null = null;               // where a Shift + click starts

  private gridApi: GridApi<LeaveRequest> | null = null;
  private columnFilters: Record<string, string> = {};
  private readonly reload$ = new Subject<void>();
  private readonly filterTyped$ = new Subject<void>();

  readonly columns: ColDef<LeaveRequest>[] = [
    { colId: 'select', width: 34, sortable: false, resizable: false, lockPosition: 'left', headerComponent: ApprovalSelectAllHeaderComponent, cellRenderer: ApprovalSelectCellComponent },
    { field: 'id', headerName: 'ID', width: 80, ...this.filterBox('Filter by ID') },
    { field: 'empName', headerName: 'Employee', flex: 1, minWidth: 130, cellRenderer: ApprovalEmployeeCellComponent, ...this.filterBox('Filter by employee') },
    { field: 'type', headerName: 'Type', width: 100, ...this.filterBox('Filter by type', LEAVE_KINDS) },
    { field: 'from', headerName: 'Dates', width: 205, cellRenderer: ApprovalDatesCellComponent },
    { field: 'days', headerName: 'Days', width: 70, cellClassRules: { 'long-leave': (cell) => isLongLeave(cell.value) } },
    { field: 'createdAt', headerName: 'Waiting', width: 95, cellRenderer: ApprovalWaitingCellComponent },
    { field: 'reason', headerName: 'Reason', flex: 1, minWidth: 130, cellRenderer: ApprovalReasonCellComponent, tooltipField: 'reason', ...this.filterBox('Filter by reason') },
    { colId: 'actions', headerName: 'Actions', width: 140, sortable: false, suppressMovable: true, cellRenderer: ApprovalActionsCellComponent },
  ];
  readonly rowColours: RowClassRules<LeaveRequest> = {
    'row-overdue': (row) => row.data !== undefined && isOverdue(row.data.createdAt),
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private dialog: Dialog,
    private destroyRef: DestroyRef,
    private currentUser: CurrentUserService,
    private leaveService: LeaveService,
    private employeeService: EmployeeService,
    private recentActions: RecentActionsService,
  ) {
    this.reload$.pipe(
      filter(() => this.gridApi !== null && this.currentUser.isSupervisor),
      // switchMap: a new filter drops the answer to an older one that is still on its way.
      switchMap(() => this.leaveService.pendingFor(this.currentUser.current.id, this.page, this.gridParams()).pipe(
        catchError(() => EMPTY),   // the banner shows the error; keep listening for the next reload
      )),
      takeUntilDestroyed(),
    ).subscribe((result) => this.showPage(result));

    // The page number is in the URL.
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.page = Number(params.get('page')) || 1;
      this.reload$.next();
    });
    this.filterTyped$.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => this.showFirstPage());
    this.currentUser.switched$.pipe(takeUntilDestroyed()).subscribe(() => this.reload$.next());
  }

  get hasFilters(): boolean {
    return Object.keys(this.columnFilters).length > 0;
  }

  // ---- The grid ----

  // AG Grid calls these two itself, so they are arrow functions: "this" stays the component.
  readonly rowId = (row: GetRowIdParams<LeaveRequest>): string => row.data.id;
  readonly nameRow = (row: ProcessRowParams<LeaveRequest>): void => {
    const leave = row.node.data;
    if (leave) {
      row.eRow.setAttribute('data-testid', 'approval-row-' + leave.id);
      row.eRow.setAttribute('data-overdue', String(isOverdue(leave.createdAt)));
    }
  };

  onGridReady(event: GridReadyEvent<LeaveRequest>): void {
    this.gridApi = event.api;
    this.restoreColumns(event.api);
    this.reload$.next();
  }

  onSortChanged(): void {
    this.saveColumns();
    this.reload$.next();
  }

  goToPage(page: number): void {
    this.router.navigate([], { queryParams: { page: page > 1 ? page : null } });
  }

  private showPage(result: Page<LeaveRequest>): void {
    const lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
    // Approving the only row on the last page: move back a page instead of showing an empty one.
    if (this.page > lastPage) {
      this.goToPage(lastPage);
      return;
    }
    this.selectedIds = [];
    this.lastSelectedId = null;
    this.leaves = result.items;
    this.total = result.total;
  }

  /** A new filter always starts again from page 1. */
  private showFirstPage(): void {
    if (this.page === 1) { this.reload$.next(); } else { this.goToPage(1); }
  }

  private gridParams(): Record<string, string> {
    const sort = this.gridApi ? sortParams(this.gridApi, NEWEST_FIRST) : NEWEST_FIRST;
    return { ...sort, ...this.columnFilters };
  }

  private filterBox(label: string, choices?: string[]): ColDef<LeaveRequest> {
    return headingFilter({ label, choices, onFilter: (field, text) => this.onColumnFilter(field, text) });
  }

  private onColumnFilter(field: string, text: string): void {
    // The type is chosen from a list, so it must match exactly. The other filters mean "contains".
    const parameter = field === 'type' ? 'type' : field + '_like';
    const otherFilters = Object.entries(this.columnFilters).filter(([name]) => name !== parameter);
    this.columnFilters = Object.fromEntries(otherFilters);
    if (text) { this.columnFilters[parameter] = field === 'type' ? text : escapeForServer(text); }
    this.filterTyped$.next();
  }

  // ---- Column widths, order and sorting, remembered in this browser ----

  saveColumns(): void {
    if (this.gridApi) { localStorage.setItem(COLUMNS_KEY, JSON.stringify(this.gridApi.getColumnState())); }
  }

  resetColumns(): void {
    this.gridApi?.resetColumnState();
    localStorage.removeItem(COLUMNS_KEY);
  }

  private restoreColumns(gridApi: GridApi<LeaveRequest>): void {
    const saved = localStorage.getItem(COLUMNS_KEY);
    if (saved) { gridApi.applyColumnState({ state: readSavedColumns(saved), applyOrder: true }); }
  }

  // ---- Selecting rows ----

  get allSelected(): boolean {
    return this.leaves.length > 0 && this.selectedIds.length === this.leaves.length;
  }

  toggleAllSelected(): void {
    this.selectedIds = this.allSelected ? [] : this.leaves.map((leave) => leave.id);
  }

  isSelected(leave: LeaveRequest): boolean {
    return this.selectedIds.includes(leave.id);
  }

  /** A click selects or deselects one row. Shift + click selects all rows since the last one. */
  selectWithClick(leave: LeaveRequest, click: MouseEvent): void {
    if (click.shiftKey) { this.selectRowsUpTo(leave); } else { this.toggleSelected(leave); }
    this.lastSelectedId = leave.id;
  }

  private selectRowsUpTo(leave: LeaveRequest): void {
    const ids = this.leaves.map((row) => row.id);
    const clicked = ids.indexOf(leave.id);
    // Nothing selected yet: start at the top row.
    const start = this.lastSelectedId === null ? 0 : ids.indexOf(this.lastSelectedId);
    const rowsInBetween = ids.slice(Math.min(start, clicked), Math.max(start, clicked) + 1);
    const newlySelected = rowsInBetween.filter((id) => !this.selectedIds.includes(id));
    this.selectedIds = [...this.selectedIds, ...newlySelected];
  }

  private toggleSelected(leave: LeaveRequest): void {
    this.selectedIds = this.isSelected(leave)
      ? this.selectedIds.filter((id) => id !== leave.id)
      : [...this.selectedIds, leave.id];
  }

  // ---- CSV: every matching request, not only this page ----

  exportCsv(): void {
    this.leaveService.allPendingFor(this.currentUser.current.id, this.gridParams())
      .pipe(catchError(() => EMPTY), takeUntilDestroyed(this.destroyRef))
      .subscribe((leaves) => downloadCsv('pending-approvals.csv', approvalsCsv(leaves, this.columnOrder())));
  }

  /** The names of the columns, from left to right as the user arranged them. */
  private columnOrder(): string[] {
    return this.gridApi ? this.gridApi.getAllDisplayedColumns().map((column) => column.getColId()) : [];
  }

  // ---- Approving ----
  // Saving: none of these use takeUntilDestroyed. Approving is two requests (status, then balance)
  // and must finish even if the user leaves the screen.

  approve(leave: LeaveRequest): void {
    this.busy = true;
    this.message = null;
    this.approveOne(leave).pipe(
      switchMap((approved) => approved ? this.currentUser.refresh() : EMPTY),
      catchError(() => EMPTY),   // the banner shows the error
      finalize(() => { this.busy = false; }),
    ).subscribe(() => this.reload$.next());
  }

  approveSelected(): void {
    const selected = this.leaves.filter((leave) => this.isSelected(leave));
    this.busy = true;
    this.message = null;
    // One after the other: two requests of the same employee must each see the balance the
    // previous approval left.
    from(selected).pipe(
      concatMap((leave) => this.approveOne(leave)),
      toArray(),
      switchMap((results) => {
        const approvedCount = results.filter((approved) => approved).length;
        this.message = `${approvedCount} of ${selected.length} selected requests approved.`;
        return this.currentUser.refresh();
      }),
      catchError(() => EMPTY),   // the banner shows the error
      finalize(() => { this.busy = false; }),
    ).subscribe(() => this.reload$.next());
  }

  /**
   * The balance is checked again with fresh data: it may have changed since the employee applied.
   * Emits true when approved, false when the balance is too short and nothing was changed.
   */
  private approveOne(leave: LeaveRequest): Observable<boolean> {
    this.approveErrors = this.approveErrors.filter((error) => error.leaveId !== leave.id);
    return this.employeeService.get(leave.empId).pipe(
      switchMap((employee) => {
        if (!employee) { return of(false); }
        const problem = approvalError(leave, employee.balance);
        if (problem) {
          this.approveErrors = [...this.approveErrors, { leaveId: leave.id, text: problem }];
          return of(false);
        }
        return this.leaveService.setStatus(leave, 'Approved').pipe(
          concatMap(() => this.employeeService.deductBalance(employee, leave.type, leave.days)),
          map(() => {
            this.recentActions.add('approved', `Approved ${leave.id} for ${leave.empName}`, '/employees/' + leave.empId);
            return true;
          }),
        );
      }),
    );
  }

  // ---- Rejecting ----

  startReject(leave: LeaveRequest): void {
    this.dialog.open<string>(RejectDialogComponent, {
      data: leave, ariaLabelledBy: 'reject-title', panelClass: 'leave-dialog', autoFocus: 'dialog',
    }).closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((comment) => {
      if (comment) { this.reject(leave, comment); }   // empty when the user cancelled
    });
  }

  private reject(leave: LeaveRequest, comment: string): void {
    this.busy = true;
    this.leaveService.setStatus(leave, 'Rejected', comment).pipe(
      catchError(() => EMPTY),   // the banner shows the error
      finalize(() => { this.busy = false; }),
    ).subscribe(() => {
      this.recentActions.add('rejected', `Rejected ${leave.id} for ${leave.empName}`, '/employees/' + leave.empId);
      this.reload$.next();
    });
  }
}
