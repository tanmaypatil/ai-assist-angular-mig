import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from '@angular/cdk/dialog';
import { ReactiveFormsModule } from '@angular/forms';
import { DateAdapter, MATERIAL_ANIMATIONS, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { RouterModule } from '@angular/router';
import { AgGridAngular } from 'ag-grid-angular';

import { SharedModule } from '../shared/shared.module';
import { ApplyComponent } from './apply.component';
import {
  ApprovalActionsCellComponent, ApprovalDatesCellComponent, ApprovalEmployeeCellComponent,
  ApprovalReasonCellComponent, ApprovalSelectAllHeaderComponent, ApprovalSelectCellComponent, ApprovalWaitingCellComponent,
} from './approval-cells.component';
import { ApprovalsComponent } from './approvals.component';
import { DatePopupHeaderComponent } from './date-popup-header.component';
import { EmployeePickerDialogComponent } from './employee-picker-dialog.component';
import { EmployeePickerComponent } from './employee-picker.component';
import { LEAVE_DATE_FORMATS, LeaveDateAdapter } from './leave-date-adapter';
import { RejectDialogComponent } from './reject-dialog.component';

@NgModule({
  declarations: [
    ApplyComponent, DatePopupHeaderComponent, EmployeePickerComponent, EmployeePickerDialogComponent,
    ApprovalsComponent, RejectDialogComponent,
    ApprovalSelectAllHeaderComponent, ApprovalSelectCellComponent, ApprovalEmployeeCellComponent, ApprovalDatesCellComponent,
    ApprovalWaitingCellComponent, ApprovalReasonCellComponent, ApprovalActionsCellComponent,
  ],
  imports: [CommonModule, ReactiveFormsModule, RouterModule, DialogModule, MatDatepickerModule, AgGridAngular, SharedModule],
  providers: [
    // The date popup opens at once, as in the legacy app. During its animation it would ignore the Escape key.
    { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },
    { provide: DateAdapter, useClass: LeaveDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: LEAVE_DATE_FORMATS },
  ],
})
export class LeaveModule {}
