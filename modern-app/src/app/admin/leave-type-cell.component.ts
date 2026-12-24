import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';

import { LeaveType } from '../core/models';

/** An editable cell of the Leave types grid, with a name for the tests. */
@Component({
  selector: 'app-leave-type-cell',
  standalone: false,
  template: `<span [attr.data-testid]="testId">{{ value }}</span>`,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class LeaveTypeCellComponent implements ICellRendererAngularComp {
  testId = '';
  value: string | number | null = null;

  agInit(params: ICellRendererParams<LeaveType, string | number>): void {
    this.refresh(params);
  }

  refresh(params: ICellRendererParams<LeaveType, string | number>): boolean {
    this.testId = `leave-type-${params.data?.id}-${params.column?.getColId()}`;
    this.value = params.value ?? null;
    return true;
  }
}
