import { Injectable } from '@angular/core';

import { Crumb } from '../core/models';

/** The breadcrumb trail: Home, the screen's parents, then the screen itself. */
@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  trail: Crumb[] = [];

  /** Called on every change of screen, with the title and parents from the route's data. */
  build(title: string, parents: Crumb[], path: string): void {
    this.trail = [{ label: 'Home', path: '/' }, ...parents, { label: title, path }];
  }

  /** For screens whose last crumb needs loaded data, such as an employee's name. */
  setLast(label: string): void {
    const last = this.trail[this.trail.length - 1];
    if (last) { last.label = label; }
  }
}
