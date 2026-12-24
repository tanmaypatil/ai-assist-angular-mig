import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Checks a required text without counting spaces at its ends, as AngularJS's ng-model did. */
export function trimmedText(minLength: number, maxLength: number): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const length = control.value.trim().length;
    if (length === 0) { return { required: true }; }
    if (length < minLength) { return { minlength: true }; }
    if (length > maxLength) { return { maxlength: true }; }
    return null;
  };
}
