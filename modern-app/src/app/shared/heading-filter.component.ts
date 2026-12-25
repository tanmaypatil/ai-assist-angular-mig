import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IFloatingFilterDisplayAngularComp } from 'ag-grid-angular';
import { ColDef, FloatingFilterDisplayParams } from 'ag-grid-community';

export interface HeadingFilterOptions {
  label: string;             // read by screen readers and tests, e.g. 'Filter by type'
  choices?: string[];        // given: a dropdown. Left out: a text box
  onFilter: (field: string, text: string) => void;
}

/** The part of a column definition that puts a filter box under the column's title. */
export function headingFilter(options: HeadingFilterOptions): ColDef {
  return {
    filter: true,
    floatingFilter: true,
    floatingFilterComponent: HeadingFilterComponent,
    floatingFilterComponentParams: options,
    suppressFloatingFilterButton: true,
    suppressHeaderFilterButton: true,
  };
}

/** The filter box itself. It only reports what the user typed; the screen decides what to load. */
@Component({
  selector: 'app-heading-filter',
  standalone: false,
  templateUrl: './heading-filter.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HeadingFilterComponent implements IFloatingFilterDisplayAngularComp {
  options!: HeadingFilterOptions;   // set by AG Grid, through agInit, before the box is drawn
  text = '';                        // what is in the box now
  private field = '';

  agInit(params: FloatingFilterDisplayParams & HeadingFilterOptions): void {
    this.options = params;
    this.field = params.column.getColId();
  }

  refresh(): void {
    // AG Grid calls this when its own filter changes. We never use that filter: nothing to update.
  }

  onInput(event: Event): void {
    const box = event.target as HTMLInputElement | HTMLSelectElement;
    this.setText(box.value);
  }

  clear(box: HTMLElement): void {
    this.setText('');
    box.focus();
  }

  private setText(text: string): void {
    this.text = text;
    this.options.onFilter(this.field, text);
  }
}
