// Employees: search by ID (opens the profile) and a grid of everyone, loaded as you scroll.
// The team filter is in the URL (?team=Payments); the column filters are not.
angular.module('leaveApp').controller('EmployeesController', [
  '$scope', '$location', 'EmployeeService', 'externalFilterService', 'infiniteScrollService', 'TEAMS',
  function ($scope, $location, EmployeeService, externalFilterService, infiniteScrollService, TEAMS) {
    var ID_FORMAT = /^E\d{4}$/;
    $scope.teams = TEAMS;
    $scope.search = { id: '' };
    $scope.formatError = null;
    $scope.total = 0;

    // ---- Search by ID ----
    $scope.submitSearch = function () {
      var id = ($scope.search.id || '').trim().toUpperCase();
      if (!ID_FORMAT.test(id)) {
        $scope.formatError = 'Enter an employee ID like E1003.';
        return;
      }
      $scope.formatError = null;
      $location.search({}).path('/employees/' + id);
    };

    // ---- The grid: the server sorts and filters, rows arrive as the user scrolls ----
    var serverQuery = externalFilterService.create({ defaultSort: [{ field: 'id', direction: 'asc' }] });

    var scroller = infiniteScrollService.create({
      fetchPage: function (page) { return EmployeeService.list(page, $scope.team, serverQuery.params()); },
      onRows: function (rows, total) {
        $scope.grid.data = rows;
        $scope.total = total;
      }
    });

    $scope.roleText = function (employee) { return employee.role === 'supervisor' ? 'Supervisor' : 'Employee'; };

    $scope.grid = {
      data: [],
      appScopeProvider: $scope,
      rowTemplate: 'views/grid/employee-row.html',
      rowHeight: 34,
      enableColumnMenus: false,
      enableHorizontalScrollbar: 0,
      enableFiltering: true,
      useExternalFiltering: true,
      useExternalSorting: true,
      infiniteScrollRowsFromEnd: 5,      // ask for more when 5 rows are left below
      columnDefs: [
        { name: 'id', displayName: 'ID', serverField: 'id', width: 110, filter: { ariaLabel: 'Filter by ID' } },
        { name: 'name', displayName: 'Name', serverField: 'name', filter: { ariaLabel: 'Filter by name' },
          cellTemplate: 'views/grid/employee-name-cell.html' },
        { name: 'team', displayName: 'Team', serverField: 'team', width: 160, enableFiltering: false },
        { name: 'role', displayName: 'Role', serverField: 'role', width: 160, enableFiltering: false,
          cellTemplate: 'views/grid/employee-role-cell.html' }
      ],
      onRegisterApi: function (api) {
        serverQuery.connect($scope, api, scroller.restart, scroller.restart);
        scroller.connect($scope, api);
        load();
      }
    };

    function load() {
      $scope.team = $location.search().team || '';
      scroller.restart();
    }

    $scope.changeTeam = function () { $location.search({ team: $scope.team || null }); };

    // ui-router keeps this screen when only the query changes (reloadOnSearch: false) and sends
    // no event for it, so watch the URL ourselves. Changes that lead to another screen are ignored.
    var screenPath = $location.path();
    $scope.$on('$locationChangeSuccess', function () {
      if ($location.path() === screenPath) { load(); }
    });
  }]);
