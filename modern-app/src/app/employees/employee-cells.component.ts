import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';

import { Employee } from '../core/models';

/** The Name column of the employee grid: a link to the profile. */
@Component({
  selector: 'app-employee-name-cell',
  standalone: false,
  template: `<a [routerLink]="['/employees', employee.id]" [attr.data-testid]="'employee-link-' + employee.id">{{ employee.name }}</a>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class EmployeeNameCellComponent implements ICellRendererAngularComp {
  employee!: Employee;   // set by AG Grid, through agInit, before the cell is drawn

  agInit(params: ICellRendererParams<Employee>): void {
    this.refresh(params);
  }

  refresh(params: ICellRendererParams<Employee>): boolean {
    if (params.data) { this.employee = params.data; }
    return true;
  }
}
