import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ColDef, RowClickedEvent } from 'ag-grid-community';

import { GRID_THEME } from '../core/constants';
import { CurrentUserService } from '../core/current-user.service';
import { Employee } from '../core/models';
import { headingFilter } from '../shared/heading-filter.component';

type FilterField = 'id' | 'name' | 'team';

/**
 * The dialog of the employee picker. Clicking a row closes it and returns that employee.
 * All employees are already in memory, so this grid sorts and filters in the browser.
 */
@Component({
  selector: 'app-employee-picker-dialog',
  standalone: false,
  templateUrl: './employee-picker-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class EmployeePickerDialogComponent {
  readonly gridTheme = GRID_THEME;
  readonly defaultColumn: ColDef = { suppressHeaderMenuButton: true };
  shown: Employee[];

  private readonly everyoneElse: Employee[];
  private readonly filters: Record<FilterField, string> = { id: '', name: '', team: '' };

  readonly columns: ColDef<Employee>[] = [
    { field: 'id', headerName: 'ID', width: 100, ...this.filterBox('Filter colleagues by ID') },
    { field: 'name', headerName: 'Name', flex: 1, ...this.filterBox('Filter colleagues by name') },
    { field: 'team', headerName: 'Team', width: 130, ...this.filterBox('Filter colleagues by team') },
  ];

  constructor(
    private dialogRef: DialogRef<Employee>,
    currentUser: CurrentUserService,
    @Inject(DIALOG_DATA) excludeId: string,
  ) {
    this.everyoneElse = currentUser.all.filter((employee) => employee.id !== excludeId);
    this.shown = this.everyoneElse;
  }

  choose(event: RowClickedEvent<Employee>): void {
    this.dialogRef.close(event.data);
  }

  cancel(): void {
    this.dialogRef.close();
  }

  private filterBox(label: string): ColDef<Employee> {
    return headingFilter({ label, onFilter: (field, text) => this.applyFilter(field as FilterField, text) });
  }

  private applyFilter(field: FilterField, text: string): void {
    this.filters[field] = text.toLowerCase();
    const fields = Object.keys(this.filters) as FilterField[];
    this.shown = this.everyoneElse.filter((employee) =>
      fields.every((name) => employee[name].toLowerCase().includes(this.filters[name])));
  }
}
