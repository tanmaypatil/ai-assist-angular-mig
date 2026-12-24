// Admin > Organisation: departments > teams > people, as a tree in a ui-grid (ui-grid-tree-view).
angular.module('leaveApp').controller('OrganisationController', ['UserService',
  function (UserService) {
    var vm = this;
    var gridApi = null;

    vm.grid = {
      data: [],
      appScopeProvider: vm,
      rowTemplate: 'views/grid/organisation-row.html',
      rowLabel: function (item) { return item.name; },
      rowHeight: 34,
      enableColumnMenus: false,
      enableSorting: false,             // sorting would mix up the levels
      enableHorizontalScrollbar: 0,
      showTreeExpandNoChildren: false,
      columnDefs: [
        { name: 'name', displayName: 'Name', cellTemplate: 'views/grid/organisation-name-cell.html' },
        { name: 'info', displayName: 'Role or size', width: 220 }
      ],
      onRegisterApi: function (api) { gridApi = api; }
    };

    vm.expandAll = function () { gridApi.treeBase.expandAllRows(); };
    vm.collapseAll = function () { gridApi.treeBase.collapseAllRows(); };

    // The different values of one field, in alphabetical order.
    function valuesOf(employees, field) {
      var values = [];
      employees.forEach(function (employee) {
        if (values.indexOf(employee[field]) === -1) { values.push(employee[field]); }
      });
      return values.sort();
    }

    // ui-grid's tree is a flat list in display order. $$treeLevel gives the depth of a row that
    // has children; rows without it (the people) belong to the last such row above them.
    function buildRows(employees) {
      var rows = [];
      valuesOf(employees, 'department').forEach(function (department) {
        var inDepartment = employees.filter(function (e) { return e.department === department; });
        var teams = valuesOf(inDepartment, 'team');
        rows.push({ id: department, name: department, $$treeLevel: 0,
          info: teams.length + (teams.length === 1 ? ' team, ' : ' teams, ') + inDepartment.length + ' people' });

        teams.forEach(function (team) {
          var inTeam = inDepartment.filter(function (e) { return e.team === team; });
          rows.push({ id: team, name: team, $$treeLevel: 1, info: inTeam.length + ' people' });
          inTeam.forEach(function (e) {
            rows.push({ id: e.id, name: e.name, isPerson: true, info: e.role === 'supervisor' ? 'Supervisor' : 'Employee' });
          });
        });
      });
      return rows;
    }

    vm.grid.data = buildRows(UserService.all());
  }]);
