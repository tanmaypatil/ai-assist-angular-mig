import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { Holiday, OFFICES } from '../holiday.model';
import { HolidayService } from '../holiday.service';

/** Add a holiday (/holidays/new) or edit one (/holidays/7/edit). HR admins only (see HrAdminGuard). */
@Component({
  selector: 'app-holiday-form',
  standalone: false,
  templateUrl: './holiday-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HolidayFormComponent implements OnInit, OnDestroy {
  readonly offices = ['All', ...OFFICES];
  form: FormGroup;
  editingId: number | null = null;
  notFound = false;
  saving = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private holidayService: HolidayService,
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      date: ['', Validators.required],
      office: ['All', Validators.required],
      type: ['Public', Validators.required],
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { return; }
    this.editingId = Number(id);
    this.holidayService.get(this.editingId)
      .pipe(takeUntil(this.destroy$))
      .subscribe((holiday) => {
        if (holiday) { this.form.patchValue(holiday); } else { this.notFound = true; }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  hasError(field: string, error: string): boolean {
    const control = this.form.get(field);
    return !!control && control.touched && control.hasError(error);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const holiday = this.form.value as Holiday;
    const request = this.editingId
      ? this.holidayService.update(this.editingId, holiday)
      : this.holidayService.create(holiday);
    request.pipe(takeUntil(this.destroy$)).subscribe({
      next: (saved) => this.router.navigate(['/holidays'], { queryParams: { year: saved.date.slice(0, 4) } }),
      error: () => { this.saving = false; },
    });
  }
}
