import { ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CellValueChangedEvent, ColDef, GetRowIdParams, GridApi, GridReadyEvent, ProcessRowParams } from 'ag-grid-community';
import { EMPTY, Observable, Subject, forkJoin, of } from 'rxjs';
import { catchError, map, startWith, switchMap } from 'rxjs/operators';

import { GRID_THEME } from '../core/constants';
import { LeaveTypeService } from '../core/leave-type.service';
import { LeaveType } from '../core/models';
import { LeaveTypeCellComponent } from './leave-type-cell.component';

const MAX_DAYS = 60;

/**
 * Admin > Leave types: a maintenance table edited in place. Double-click a cell to edit it.
 * Changed rows are marked and saved, one request per row, with "Save changes".
 */
@Component({
  selector: 'app-leave-types',
  standalone: false,
  templateUrl: './leave-types.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LeaveTypesComponent {
  readonly gridTheme = GRID_THEME;
  readonly defaultColumn: ColDef = { sortable: false, suppressHeaderMenuButton: true };
  leaveTypes: LeaveType[] = [];
  unsavedIds: string[] = [];
  errors: { leaveTypeId: string; text: string }[] = [];
  message: string | null = null;

  private gridApi: GridApi<LeaveType> | null = null;
  private readonly reload$ = new Subject<void>();

  readonly columns: ColDef<LeaveType>[] = [
    { field: 'name', headerName: 'Leave type', width: 120 },
    this.numberColumn('daysPerYear', 'Days per year'),
    this.numberColumn('carryForward', 'Carry forward'),
    this.numberColumn('noticeDays', 'Notice (days)'),
    { field: 'description', headerName: 'Description', flex: 1, editable: true, cellRenderer: LeaveTypeCellComponent },
  ];

  constructor(private leaveTypeService: LeaveTypeService) {
    this.reload$.pipe(
      startWith(undefined),
      switchMap(() => this.leaveTypeService.all().pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((leaveTypes) => { this.leaveTypes = leaveTypes; });
  }

  // ---- The grid ----

  // AG Grid calls these two itself, so they are arrow functions: "this" stays the component.
  readonly rowId = (row: GetRowIdParams<LeaveType>): string => row.data.id;
  readonly nameRow = (row: ProcessRowParams<LeaveType>): void => {
    const leaveType = row.node.data;
    if (leaveType) {
      row.eRow.setAttribute('data-testid', 'leave-type-row-' + leaveType.id);
      row.eRow.setAttribute('data-unsaved', String(this.unsavedIds.includes(leaveType.id)));
    }
  };

  onGridReady(event: GridReadyEvent<LeaveType>): void {
    this.gridApi = event.api;
  }

  onEdited(event: CellValueChangedEvent<LeaveType>): void {
    if (!this.unsavedIds.includes(event.data.id)) { this.unsavedIds = [...this.unsavedIds, event.data.id]; }
    this.redrawRows();
  }

  private numberColumn(field: 'daysPerYear' | 'carryForward' | 'noticeDays', title: string): ColDef<LeaveType> {
    return {
      field, headerName: title, width: 150, editable: true,
      cellEditor: 'agNumberCellEditor', cellRenderer: LeaveTypeCellComponent,
    };
  }

  /** Draws the rows again, so nameRow() can update their "unsaved" mark. */
  private redrawRows(): void {
    this.gridApi?.redrawRows();
  }

  // ---- Saving ----

  saveChanges(): void {
    const changed = this.leaveTypes.filter((leaveType) => this.unsavedIds.includes(leaveType.id));
    this.message = null;
    this.errors = [];
    // Saving: no takeUntilDestroyed, so it finishes even if the user leaves the screen.
    forkJoin(changed.map((leaveType) => this.saveOne(leaveType))).subscribe((results) => {
      this.redrawRows();
      if (results.every((saved) => saved)) {
        this.message = changed.length + (changed.length === 1 ? ' leave type saved.' : ' leave types saved.');
      }
    });
  }

  /** Drops the unsaved edits and reads the saved values again. */
  discardChanges(): void {
    this.message = null;
    this.errors = [];
    this.unsavedIds = [];
    this.reload$.next();
    this.redrawRows();
  }

  /** Emits whether the row was saved. A row that was not keeps the edit and stays marked. */
  private saveOne(leaveType: LeaveType): Observable<boolean> {
    if (!this.daysAreValid(leaveType)) {
      const text = `${leaveType.name}: Days must be a number from 0 to ${MAX_DAYS}.`;
      this.errors = [...this.errors, { leaveTypeId: leaveType.id, text }];
      return of(false);
    }
    return this.leaveTypeService.save(leaveType).pipe(
      map(() => {
        this.unsavedIds = this.unsavedIds.filter((id) => id !== leaveType.id);
        return true;
      }),
      catchError(() => of(false)),   // the banner shows the error
    );
  }

  private daysAreValid(leaveType: LeaveType): boolean {
    // An emptied number cell holds null, whatever the type says.
    const numbers: (number | null)[] = [leaveType.daysPerYear, leaveType.carryForward, leaveType.noticeDays];
    return numbers.every((days) => days !== null && days >= 0 && days <= MAX_DAYS);
  }
}
