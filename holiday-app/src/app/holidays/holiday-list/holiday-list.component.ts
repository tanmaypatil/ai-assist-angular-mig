import { ChangeDetectionStrategy, Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { switchMap, takeUntil, tap } from 'rxjs/operators';

import { Holiday, Office, OFFICES, YEARS } from '../holiday.model';
import { HolidayService } from '../holiday.service';
import { CurrentUserService } from '../../core/current-user.service';

/** Holidays of one year, filtered by office. The filter lives in the URL: /holidays?year=2026&office=Pune */
@Component({
  selector: 'app-holiday-list',
  standalone: false,
  templateUrl: './holiday-list.component.html',
  styleUrls: ['./holiday-list.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HolidayListComponent implements OnInit, OnDestroy {
  readonly years = YEARS;
  readonly offices = OFFICES;
  year = YEARS[0];
  office: Office | '' = '';
  holidays: Holiday[] = [];
  loading = false;
  isHrAdmin$: Observable<boolean>;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private holidayService: HolidayService,
    currentUser: CurrentUserService,
  ) {
    this.isHrAdmin$ = currentUser.isHrAdmin$;
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(
      tap((params) => {
        this.year = Number(params.get('year')) || YEARS[0];
        this.office = (params.get('office') as Office) || '';
        this.loading = true;
      }),
      switchMap(() => this.holidayService.list(this.year, this.office)),
      takeUntil(this.destroy$),
    ).subscribe({
      next: (holidays) => {
        this.holidays = holidays;      // a plain field: fine, because this component is Eager
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFilterChange(filter: { year: number; office: Office | '' }): void {
    this.router.navigate([], {
      queryParams: { year: filter.year, office: filter.office || null },
    });
  }
}
