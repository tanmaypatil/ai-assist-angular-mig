import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { BreadcrumbsComponent } from './breadcrumbs.component';
import { LayoutComponent } from './layout.component';
import { RecentActionsComponent } from './recent-actions.component';
import { SideNavComponent } from './side-nav.component';

@NgModule({
  declarations: [LayoutComponent, SideNavComponent, BreadcrumbsComponent, RecentActionsComponent],
  imports: [CommonModule, RouterModule],
})
export class ShellModule {}
