import { ChangeDetectionStrategy, Component, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ColDef, GetRowIdParams, GridApi, GridReadyEvent, ProcessRowParams } from 'ag-grid-community';
import { EMPTY, Subject } from 'rxjs';
import { catchError, debounceTime, map, switchMap } from 'rxjs/operators';

import { GRID_THEME, TEAMS } from '../core/constants';
import { EmployeeService } from '../core/employee.service';
import { Employee, Page } from '../core/models';
import { headingFilter } from '../shared/heading-filter.component';
import { SERVER_SORTED_COLUMN, escapeForServer, sortParams } from '../shared/server-grid';
import { EmployeeNameCellComponent } from './employee-cells.component';

const ID_FORMAT = /^E\d{4}$/;
const LOAD_MORE_WHEN_ROWS_LEFT = 5;

/**
 * Employees: search by ID (opens the profile) and a grid of everyone, loaded as you scroll.
 * The team filter is in the URL (?team=Payments); the column filters are not.
 */
@Component({
  selector: 'app-employees',
  standalone: false,
  templateUrl: './employees.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class EmployeesComponent implements OnInit {
  readonly teams = TEAMS;
  readonly gridTheme = GRID_THEME;
  readonly defaultColumn = SERVER_SORTED_COLUMN;

  team = '';
  formatError: string | null = null;
  filtersOpen = true;
  employees: Employee[] = [];
  total = 0;

  private gridApi: GridApi<Employee> | null = null;
  private columnFilters: Record<string, string> = {};
  private loadedPages = 0;
  private loadingMore = false;
  private readonly pageToLoad$ = new Subject<number>();
  private readonly filterTyped$ = new Subject<void>();

  readonly columns: ColDef<Employee>[] = [
    { field: 'id', headerName: 'ID', width: 110, ...this.filterBox('Filter by ID') },
    { field: 'name', headerName: 'Name', flex: 1, cellRenderer: EmployeeNameCellComponent, ...this.filterBox('Filter by name') },
    { field: 'team', headerName: 'Team', width: 160 },
    { field: 'role', headerName: 'Role', width: 160, valueFormatter: (cell) => cell.value === 'supervisor' ? 'Supervisor' : 'Employee' },
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private employeeService: EmployeeService,
    private destroyRef: DestroyRef,
  ) {
    this.pageToLoad$.pipe(
      // switchMap: a new filter drops the answer to an older one that is still on its way.
      switchMap((page) => this.loadPage(page)),
      takeUntilDestroyed(),
    ).subscribe(({ page, result }) => this.showPage(page, result));

    this.filterTyped$.pipe(debounceTime(300), takeUntilDestroyed()).subscribe(() => this.loadFromStart());
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.team = params.get('team') ?? '';
      this.loadFromStart();
    });
  }

  submitSearch(typedId: string): void {
    const id = typedId.trim().toUpperCase();
    if (!ID_FORMAT.test(id)) {
      this.formatError = 'Enter an employee ID like E1003.';
      return;
    }
    this.formatError = null;
    this.router.navigate(['/employees', id]);
  }

  changeTeam(event: Event): void {
    const team = (event.target as HTMLSelectElement).value;
    this.router.navigate([], { queryParams: { team: team || null } });
  }

  // ---- The grid ----

  // AG Grid calls these two itself, so they are arrow functions: "this" stays the component.
  readonly rowId = (row: GetRowIdParams<Employee>): string => row.data.id;
  readonly nameRow = (row: ProcessRowParams<Employee>): void => {
    if (row.node.data) { row.eRow.setAttribute('data-testid', 'employee-row-' + row.node.data.id); }
  };

  onGridReady(event: GridReadyEvent<Employee>): void {
    this.gridApi = event.api;
  }

  loadFromStart(): void {
    this.pageToLoad$.next(1);
  }

  onScroll(): void {
    if (!this.gridApi || this.loadingMore || this.employees.length >= this.total) { return; }
    const rowsLeftBelow = this.employees.length - 1 - this.gridApi.getLastDisplayedRowIndex();
    if (rowsLeftBelow < LOAD_MORE_WHEN_ROWS_LEFT) {
      this.loadingMore = true;
      this.pageToLoad$.next(this.loadedPages + 1);
    }
  }

  private loadPage(page: number) {
    return this.employeeService.list(page, this.team, this.gridParams()).pipe(
      map((result) => ({ page, result })),
      catchError(() => {
        this.loadingMore = false;   // the banner shows the error; scrolling again tries again
        return EMPTY;
      }),
    );
  }

  private showPage(page: number, result: Page<Employee>): void {
    this.employees = page === 1 ? result.items : [...this.employees, ...result.items];
    this.total = result.total;
    this.loadedPages = page;
    this.loadingMore = false;
  }

  private gridParams(): Record<string, string> {
    const byId = { _sort: 'id', _order: 'asc' };
    const sort = this.gridApi ? sortParams(this.gridApi, byId) : byId;
    return { ...sort, ...this.columnFilters };
  }

  private filterBox(label: string): ColDef<Employee> {
    return headingFilter({ label, onFilter: (field, text) => this.onColumnFilter(field, text) });
  }

  private onColumnFilter(field: string, text: string): void {
    const parameter = field + '_like';   // the server's name for "contains"
    const otherFilters = Object.entries(this.columnFilters).filter(([name]) => name !== parameter);
    this.columnFilters = Object.fromEntries(otherFilters);
    if (text) { this.columnFilters[parameter] = escapeForServer(text); }
    this.filterTyped$.next();
  }
}
