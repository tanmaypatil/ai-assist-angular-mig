import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CdkTree } from '@angular/cdk/tree';

import { CurrentUserService } from '../core/current-user.service';
import { Employee } from '../core/models';

interface OrganisationNode {
  id: string;
  name: string;
  info: string;              // size of a department or team, role of a person
  level: 'department' | 'team' | 'person';
  children: OrganisationNode[];
}

/** Admin > Organisation: departments, teams and people, as a tree. */
@Component({
  selector: 'app-organisation',
  standalone: false,
  templateUrl: './organisation.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class OrganisationComponent {
  readonly departments: OrganisationNode[];

  // The tree calls this function itself, so it is an arrow function.
  readonly childrenOf = (node: OrganisationNode): OrganisationNode[] => node.children;

  constructor(currentUser: CurrentUserService) {
    const employees = currentUser.all;
    this.departments = this.valuesOf(employees, 'department').map((name) =>
      this.departmentNode(name, employees.filter((employee) => employee.department === name)));
  }

  /** True when every department and every team is open. */
  allExpanded(tree: CdkTree<OrganisationNode>): boolean {
    const teams = this.departments.flatMap((department) => department.children);
    return [...this.departments, ...teams].every((node) => tree.isExpanded(node));
  }

  toggleAll(tree: CdkTree<OrganisationNode>): void {
    if (this.allExpanded(tree)) { tree.collapseAll(); } else { tree.expandAll(); }
  }

  private departmentNode(name: string, employees: Employee[]): OrganisationNode {
    const teams = this.valuesOf(employees, 'team').map((team) =>
      this.teamNode(team, employees.filter((employee) => employee.team === team)));
    const teamCount = teams.length + (teams.length === 1 ? ' team' : ' teams');
    return { id: name, name, info: `${teamCount}, ${employees.length} people`, level: 'department', children: teams };
  }

  private teamNode(name: string, employees: Employee[]): OrganisationNode {
    const people = employees.map((employee) => this.personNode(employee));
    return { id: name, name, info: `${employees.length} people`, level: 'team', children: people };
  }

  private personNode(employee: Employee): OrganisationNode {
    const role = employee.role === 'supervisor' ? 'Supervisor' : 'Employee';
    return { id: employee.id, name: employee.name, info: role, level: 'person', children: [] };
  }

  /** The different values of one field, in alphabetical order. */
  private valuesOf(employees: Employee[], field: 'department' | 'team'): string[] {
    const values = new Set(employees.map((employee) => employee[field]));
    return [...values].sort();
  }
}
