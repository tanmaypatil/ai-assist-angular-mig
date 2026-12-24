import { ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';

import { DATE_FORMAT, TEAMS } from '../core/constants';
import { CurrentUserService } from '../core/current-user.service';
import { todayIso } from '../core/leave.rules';
import { LeaveService } from '../core/leave.service';
import { LeaveRequest } from '../core/models';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const ONE_DAY = 24 * 60 * 60 * 1000;
const DAYS_IN_WEEK = 7;

interface CalendarDay {
  iso: string;
  day: number;
  inMonth: boolean;
  weekend: boolean;
  today: boolean;
  leaves: LeaveRequest[];
}

/** 'YYYY-MM-DD' of a time in UTC. The whole month grid is calculated in UTC. */
function isoOf(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/**
 * Leave calendar: a hand-built month grid (no calendar library), Monday first.
 * The URL keeps the state: /calendar?month=2026-03&team=Platform&highlight=L007
 */
@Component({
  selector: 'app-calendar',
  standalone: false,
  templateUrl: './calendar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class CalendarComponent {
  readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly teams = TEAMS;
  readonly dateFormat = DATE_FORMAT;

  month = '';                          // '2026-03'
  team = '';
  highlight: string | null = null;     // ID of the request a link asked to show
  weeks: CalendarDay[][] = [];
  selected: LeaveRequest | null = null;

  constructor(
    private router: Router,
    route: ActivatedRoute,
    private leaveService: LeaveService,
    private currentUser: CurrentUserService,
  ) {
    route.queryParamMap.pipe(
      tap((params) => this.readUrl(params)),
      switchMap(() => this.leaveService.between(isoOf(this.firstDay), isoOf(this.lastDay)).pipe(catchError(() => EMPTY))),
      takeUntilDestroyed(),
    ).subscribe((leaves) => this.showLeaves(leaves));
  }

  get monthLabel(): string {
    return `${MONTHS[this.monthIndex]} ${this.year}`;
  }

  employeeName(id: string): string {
    return this.currentUser.findById(id)?.name ?? id;
  }

  firstName(id: string): string {
    return this.employeeName(id).split(' ')[0];
  }

  changeMonth(step: 1 | -1): void {
    const month = isoOf(Date.UTC(this.year, this.monthIndex + step, 1)).slice(0, 7);
    this.router.navigate([], { queryParams: { month, highlight: null }, queryParamsHandling: 'merge' });
  }

  changeTeam(event: Event): void {
    const team = (event.target as HTMLSelectElement).value;
    this.router.navigate([], { queryParams: { team: team || null }, queryParamsHandling: 'merge' });
  }

  select(leave: LeaveRequest): void {
    this.selected = leave;
  }

  closeDetails(): void {
    this.selected = null;
  }

  private get year(): number {
    return Number(this.month.slice(0, 4));
  }

  private get monthIndex(): number {
    return Number(this.month.slice(5, 7)) - 1;
  }

  private get firstDay(): number {
    return Date.UTC(this.year, this.monthIndex, 1);
  }

  private get lastDay(): number {
    return Date.UTC(this.year, this.monthIndex + 1, 0);
  }

  private readUrl(params: ParamMap): void {
    const month = params.get('month') ?? '';
    this.month = /^\d{4}-\d{2}$/.test(month) ? month : todayIso().slice(0, 7);
    this.team = params.get('team') ?? '';
    this.highlight = params.get('highlight');
  }

  private showLeaves(leaves: LeaveRequest[]): void {
    const visible = leaves.filter((leave) => this.isVisible(leave));
    this.weeks = this.buildWeeks(visible);
    this.selected = visible.find((leave) => leave.id === this.highlight) ?? null;
  }

  /** Pending and approved requests, plus the one a link asked to highlight, whatever its status. */
  private isVisible(leave: LeaveRequest): boolean {
    const shownStatus = leave.status === 'Pending' || leave.status === 'Approved' || leave.id === this.highlight;
    const inTeam = !this.team || this.currentUser.findById(leave.empId)?.team === this.team;
    return shownStatus && inTeam;
  }

  private buildWeeks(leaves: LeaveRequest[]): CalendarDay[][] {
    const daysAfterMonday = (new Date(this.firstDay).getUTCDay() + 6) % DAYS_IN_WEEK;
    const firstMonday = this.firstDay - daysAfterMonday * ONE_DAY;
    const weeks: CalendarDay[][] = [];
    for (let monday = firstMonday; monday <= this.lastDay; monday += DAYS_IN_WEEK * ONE_DAY) {
      weeks.push(this.weekdays.map((_, index) => this.buildDay(monday + index * ONE_DAY, index, leaves)));
    }
    return weeks;
  }

  private buildDay(time: number, dayOfWeek: number, leaves: LeaveRequest[]): CalendarDay {
    const iso = isoOf(time);
    return {
      iso,
      day: Number(iso.slice(8, 10)),
      inMonth: iso.slice(0, 7) === this.month,
      weekend: dayOfWeek >= 5,
      today: iso === todayIso(),
      leaves: leaves.filter((leave) => leave.from <= iso && iso <= leave.to),
    };
  }
}
