angular.module('leaveApp').run(['$rootScope', '$state', 'UserService', 'BreadcrumbService',
  function ($rootScope, $state, UserService, BreadcrumbService) {
    // ui-router 0.2 makes $state available in templates only if we put it on $rootScope.
    $rootScope.$state = $state;

    // Role check: employees who open Approvals go to Apply for leave instead.
    // (ui-router 0.2 announces every navigation with a $stateChangeStart event.)
    $rootScope.$on('$stateChangeStart', function (event, toState) {
      if (toState.data && toState.data.supervisorOnly) {
        UserService.ready().then(function () {
          if (!UserService.isSupervisor()) {
            $state.go('app.apply', { page: null }, { location: 'replace' });
          }
        });
      }
    });

    // Breadcrumbs are rebuilt from the state on every navigation.
    $rootScope.$on('$stateChangeSuccess', function (event, toState) {
      BreadcrumbService.fromState(toState);
    });

    // If the user switches to an employee while on a supervisor-only page, leave it.
    $rootScope.$on('user:changed', function () {
      if ($state.current.data && $state.current.data.supervisorOnly && !UserService.isSupervisor()) {
        $state.go('app.apply', { page: null });
      }
    });
  }]);
