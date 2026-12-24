// Employees: search by ID (opens the profile) and a paged list of everyone, filterable by team.
angular.module('leaveApp').controller('EmployeesController', ['$scope', '$location', 'EmployeeService', 'PAGE_SIZE',
  function ($scope, $location, EmployeeService, PAGE_SIZE) {
    var ID_FORMAT = /^E\d{4}$/;
    $scope.pageSize = PAGE_SIZE;
    $scope.teams = ['Platform', 'Payments'];
    $scope.search = { id: '' };
    $scope.formatError = null;
    $scope.items = [];
    $scope.total = 0;

    $scope.submitSearch = function () {
      var id = ($scope.search.id || '').trim().toUpperCase();
      if (!ID_FORMAT.test(id)) {
        $scope.formatError = 'Enter an employee ID like E1003.';
        return;
      }
      $scope.formatError = null;
      $location.search({}).path('/employees/' + id);
    };

    function load() {
      var params = $location.search();
      $scope.page = parseInt(params.page, 10) || 1;
      $scope.team = params.team || '';
      EmployeeService.list($scope.page, $scope.team).then(function (r) {
        $scope.items = r.items;
        $scope.total = r.total;
      });
    }

    $scope.goToPage = function (p) { $location.search('page', p > 1 ? p : null); };

    // A new filter always starts again from page 1.
    $scope.changeTeam = function () {
      $location.search({ team: $scope.team || null, page: null });
    };

    // ui-router keeps this screen when only the query changes (reloadOnSearch: false) and sends
    // no event for it, so watch the URL ourselves. Changes that lead to another screen are ignored.
    var screenPath = $location.path();
    $scope.$on('$locationChangeSuccess', function () {
      if ($location.path() === screenPath) { load(); }
    });
    load();
  }]);
