import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { ICellRendererAngularComp, IHeaderAngularComp } from 'ag-grid-angular';
import { ICellRendererParams, IHeaderParams } from 'ag-grid-community';

import { DATE_FORMAT } from '../core/constants';
import { daysWaiting } from '../core/leave.rules';
import { LeaveRequest } from '../core/models';

/** What the cells can ask of the Approvals screen (the grid's "context"). */
export interface ApprovalActions {
  busy: boolean;
  allSelected: boolean;
  toggleAllSelected(): void;
  isSelected(leave: LeaveRequest): boolean;
  selectWithClick(leave: LeaveRequest, click: MouseEvent): void;
  approve(leave: LeaveRequest): void;
  startReject(leave: LeaveRequest): void;
}

/** The part all cells below share: AG Grid hands over the row's leave request and the screen. */
@Directive()
abstract class ApprovalCell implements ICellRendererAngularComp {
  leave!: LeaveRequest;          // set by AG Grid, through agInit, before the cell is drawn
  screen!: ApprovalActions;

  agInit(params: ICellRendererParams<LeaveRequest, unknown, ApprovalActions>): void {
    this.refresh(params);
  }

  refresh(params: ICellRendererParams<LeaveRequest, unknown, ApprovalActions>): boolean {
    if (params.data) { this.leave = params.data; }
    this.screen = params.context;
    return true;
  }
}

/** The box in the heading: selects every request on this page. */
@Component({
  selector: 'app-approval-select-all-header',
  standalone: false,
  template: `<button type="button" class="tick" role="checkbox" aria-label="Select all"
    [attr.aria-checked]="screen.allSelected" (click)="screen.toggleAllSelected()"></button>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalSelectAllHeaderComponent implements IHeaderAngularComp {
  screen!: ApprovalActions;   // set by AG Grid, through agInit, before the heading is drawn

  agInit(params: IHeaderParams<LeaveRequest, ApprovalActions>): void {
    this.screen = params.context;
  }

  refresh(params: IHeaderParams<LeaveRequest, ApprovalActions>): boolean {
    this.screen = params.context;
    return true;
  }
}

@Component({
  selector: 'app-approval-select-cell',
  standalone: false,
  template: `<button type="button" class="tick" role="checkbox" [attr.aria-label]="'Select ' + leave.id"
    [attr.aria-checked]="screen.isSelected(leave)" (click)="screen.selectWithClick(leave, $event)"></button>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalSelectCellComponent extends ApprovalCell {}

@Component({
  selector: 'app-approval-employee-cell',
  standalone: false,
  template: `<a [routerLink]="['/employees', leave.empId]" [attr.data-testid]="'approval-employee-' + leave.id">{{ leave.empName }}</a>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalEmployeeCellComponent extends ApprovalCell {}

@Component({
  selector: 'app-approval-dates-cell',
  standalone: false,
  template: `{{ leave.from | date: dateFormat }} &ndash; {{ leave.to | date: dateFormat }}`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalDatesCellComponent extends ApprovalCell {
  readonly dateFormat = DATE_FORMAT;
}

@Component({
  selector: 'app-approval-waiting-cell',
  standalone: false,
  template: `{{ days }} days`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalWaitingCellComponent extends ApprovalCell {
  get days(): number {
    return daysWaiting(this.leave.createdAt);
  }
}

@Component({
  selector: 'app-approval-reason-cell',
  standalone: false,
  template: `<span [attr.data-testid]="'approval-reason-' + leave.id">{{ leave.reason }}</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalReasonCellComponent extends ApprovalCell {}

@Component({
  selector: 'app-approval-actions-cell',
  standalone: false,
  template: `
    <button type="button" class="btn btn-success btn-xs" [attr.data-testid]="'approve-' + leave.id"
            [disabled]="screen.busy" (click)="screen.approve(leave)">Approve</button>
    <button type="button" class="btn btn-danger btn-xs" [attr.data-testid]="'reject-' + leave.id"
            [disabled]="screen.busy" (click)="screen.startReject(leave)">Reject</button>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class ApprovalActionsCellComponent extends ApprovalCell {}
