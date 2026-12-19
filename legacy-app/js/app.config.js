angular.module('leaveApp').config(['$routeProvider', '$locationProvider',
  function ($routeProvider, $locationProvider) {
    // Clean URLs (/apply, not #!/apply) so the same tests can run against the Angular 22 app.
    $locationProvider.html5Mode(true);

    // Every route waits for the current user before its controller runs.
    var resolveUser = { currentUser: ['UserService', function (UserService) { return UserService.ready(); }] };

    $routeProvider
      .when('/apply', {
        templateUrl: 'views/apply.html', controller: 'ApplyController',
        title: 'Apply for leave', crumbs: [], resolve: resolveUser, reloadOnSearch: false
      })
      .when('/approvals', {
        templateUrl: 'views/approvals.html', controller: 'ApprovalsController', controllerAs: 'vm',
        title: 'Approvals', crumbs: [], supervisorOnly: true, resolve: resolveUser, reloadOnSearch: false
      })
      .when('/employees', {
        templateUrl: 'views/employees.html', controller: 'EmployeesController',
        title: 'Employees', crumbs: [], resolve: resolveUser, reloadOnSearch: false
      })
      .when('/employees/:id', {
        templateUrl: 'views/employee-profile.html', controller: 'EmployeeProfileController',
        title: 'Employee', crumbs: [{ label: 'Employees', path: '/employees' }], resolve: resolveUser
      })
      .when('/calendar', {
        templateUrl: 'views/calendar.html', controller: 'CalendarController',
        title: 'Leave calendar', crumbs: [], resolve: resolveUser, reloadOnSearch: false
      })
      .when('/', { redirectTo: '/apply' })
      .otherwise({ redirectTo: '/apply' });
  }]);
