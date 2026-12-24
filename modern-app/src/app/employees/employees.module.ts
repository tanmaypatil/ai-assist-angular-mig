import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';

import { SharedModule } from '../shared/shared.module';
import { EmployeeNameCellComponent } from './employee-cells.component';
import { EmployeeProfileComponent } from './employee-profile.component';
import { EmployeesComponent } from './employees.component';

@NgModule({
  declarations: [EmployeesComponent, EmployeeProfileComponent, EmployeeNameCellComponent],
  imports: [CommonModule, RouterModule, AgGridAngular, SharedModule],
})
export class EmployeesModule {}
