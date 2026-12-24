import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

/** Reusable pager: "Showing 6-10 of 23", Previous, page numbers, Next. */
@Component({
  selector: 'app-pager',
  standalone: false,
  templateUrl: './pager.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class PagerComponent {
  @Input({ required: true }) page = 1;
  @Input({ required: true }) total = 0;
  @Input({ required: true }) pageSize = 1;
  @Input({ required: true }) testId = '';
  @Output() readonly pageChange = new EventEmitter<number>();

  get pageCount(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get pages(): number[] {
    return Array.from({ length: this.pageCount }, (_, index) => index + 1);
  }

  get first(): number {
    return (this.page - 1) * this.pageSize + 1;
  }

  get last(): number {
    return Math.min(this.page * this.pageSize, this.total);
  }

  go(page: number): void {
    if (page < 1 || page > this.pageCount || page === this.page) { return; }
    this.pageChange.emit(page);
  }
}
