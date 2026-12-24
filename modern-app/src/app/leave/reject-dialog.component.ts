import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { FormBuilder, FormControl } from '@angular/forms';

import { LeaveRequest } from '../core/models';
import { trimmedText } from '../shared/trimmed-text.validator';

/** Asks for the reason of a rejection. Closes with the comment, or with nothing when cancelled. */
@Component({
  selector: 'app-reject-dialog',
  standalone: false,
  templateUrl: './reject-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class RejectDialogComponent {
  comment: FormControl<string>;
  triedToConfirm = false;   // the messages appear only after the first try

  constructor(
    formBuilder: FormBuilder,
    private dialogRef: DialogRef<string>,
    @Inject(DIALOG_DATA) public leave: LeaveRequest,
  ) {
    this.comment = formBuilder.nonNullable.control('', trimmedText(1, 200));
  }

  cancel(): void {
    this.dialogRef.close();
  }

  confirm(): void {
    this.triedToConfirm = true;
    if (this.comment.valid) { this.dialogRef.close(this.comment.value.trim()); }
  }
}
