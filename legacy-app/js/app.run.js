angular.module('leaveApp').run(['$rootScope', '$location', 'UserService', 'BreadcrumbService',
  function ($rootScope, $location, UserService, BreadcrumbService) {
    // Role check: employees who open /approvals go to /apply instead.
    $rootScope.$on('$routeChangeStart', function (event, next) {
      if (next && next.$$route && next.$$route.supervisorOnly) {
        UserService.ready().then(function () {
          if (!UserService.isSupervisor()) {
            $location.path('/apply').search({}).replace();
          }
        });
      }
    });

    // Breadcrumbs are rebuilt from the route on every navigation.
    $rootScope.$on('$routeChangeSuccess', function (event, current) {
      BreadcrumbService.fromRoute(current && current.$$route);
    });

    // If the user switches to an employee while on a supervisor-only page, leave it.
    $rootScope.$on('user:changed', function () {
      if ($location.path() === '/approvals' && !UserService.isSupervisor()) {
        $location.path('/apply').search({});
      }
    });
  }]);
