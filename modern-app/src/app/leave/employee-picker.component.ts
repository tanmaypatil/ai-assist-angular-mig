import { ChangeDetectionStrategy, Component, DestroyRef, EventEmitter, Input, Output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Dialog } from '@angular/cdk/dialog';

import { Employee } from '../core/models';
import { EmployeePickerDialogComponent } from './employee-picker-dialog.component';

/** A read-only box with a "Choose" button that opens a dialog with a grid of employees. */
@Component({
  selector: 'app-employee-picker',
  standalone: false,
  templateUrl: './employee-picker.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class EmployeePickerComponent {
  @Input({ required: true }) selected: Employee | null = null;
  @Input({ required: true }) excludeId = '';
  @Output() readonly selectedChange = new EventEmitter<Employee | null>();

  constructor(private dialog: Dialog, private destroyRef: DestroyRef) {}

  get selectedText(): string {
    return this.selected ? `${this.selected.name} (${this.selected.id})` : '';
  }

  open(): void {
    this.dialog.open<Employee>(EmployeePickerDialogComponent, {
      data: this.excludeId, ariaLabelledBy: 'picker-title', panelClass: 'leave-dialog', autoFocus: 'dialog',
    }).closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((employee) => {
      if (employee) { this.selectedChange.emit(employee); }   // empty when the user cancelled
    });
  }

  clear(): void {
    this.selectedChange.emit(null);
  }
}
