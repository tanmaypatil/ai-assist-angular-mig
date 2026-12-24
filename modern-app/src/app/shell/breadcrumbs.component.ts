import { ChangeDetectionStrategy, Component } from '@angular/core';

import { Crumb } from '../core/models';
import { BreadcrumbService } from './breadcrumb.service';

@Component({
  selector: 'app-breadcrumbs',
  standalone: false,
  templateUrl: './breadcrumbs.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class BreadcrumbsComponent {
  constructor(private breadcrumbs: BreadcrumbService) {}

  get trail(): Crumb[] {
    return this.breadcrumbs.trail;
  }
}
