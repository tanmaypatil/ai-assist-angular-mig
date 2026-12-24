import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CdkTreeModule } from '@angular/cdk/tree';
import { RouterModule } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';

import { LeaveTypeCellComponent } from './leave-type-cell.component';
import { LeaveTypesComponent } from './leave-types.component';
import { OrganisationComponent } from './organisation.component';

@NgModule({
  declarations: [LeaveTypesComponent, LeaveTypeCellComponent, OrganisationComponent],
  imports: [CommonModule, RouterModule, CdkTreeModule, AgGridAngular],
})
export class AdminModule {}
