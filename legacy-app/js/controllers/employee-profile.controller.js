// One employee's profile: details, balances and their latest leave requests.
angular.module('leaveApp').controller('EmployeeProfileController', [
  '$scope', '$stateParams', 'EmployeeService', 'LeaveService', 'UserService', 'BreadcrumbService', 'RecentActionsService',
  function ($scope, $stateParams, EmployeeService, LeaveService, UserService, BreadcrumbService, RecentActionsService) {
    var id = $stateParams.id;
    $scope.loading = true;
    $scope.notFound = false;
    $scope.employee = null;
    $scope.leaves = [];

    $scope.supervisorName = function () {
      var s = $scope.employee && UserService.findById($scope.employee.supervisorId);
      return s ? s.name : null;
    };

    $scope.calendarLink = function (leave) {
      return '#/calendar?month=' + leave.from.slice(0, 7) + '&highlight=' + leave.id;
    };

    EmployeeService.get(id).then(function (employee) {
      $scope.loading = false;
      if (!employee) {
        $scope.notFound = true;
        $scope.notFoundId = id;
        BreadcrumbService.setLast(id);
        return;
      }
      $scope.employee = employee;
      BreadcrumbService.setLast(employee.name + ' (' + employee.id + ')');
      RecentActionsService.add('viewed', 'Viewed ' + employee.name + ' (' + employee.id + ')', '/employees/' + employee.id);
      LeaveService.recentFor(employee.id, 5).then(function (items) { $scope.leaves = items; });
    });
  }]);
