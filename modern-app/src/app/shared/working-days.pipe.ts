import { Pipe, PipeTransform } from '@angular/core';

import { workingDays } from '../core/leave.rules';

/** {{ leave.from | workingDays: leave.to }} */
@Pipe({ name: 'workingDays', standalone: false })
export class WorkingDaysPipe implements PipeTransform {
  transform(from: string, to: string): number {
    return workingDays(from, to);
  }
}
