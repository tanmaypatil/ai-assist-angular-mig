// Left navigation menu: links by role, active item, pending-approvals badge, collapse toggle
// (kept in localStorage) and the recent actions panel.
angular.module('leaveApp').directive('sideNav', [function () {
  return {
    restrict: 'E',
    templateUrl: 'views/partials/side-nav.html',
    controllerAs: 'nav',
    controller: ['$scope', '$rootScope', '$location', 'UserService', 'LeaveService',
      function ($scope, $rootScope, $location, UserService, LeaveService) {
        var nav = this;
        var COLLAPSE_KEY = 'leave.navCollapsed';

        nav.collapsed = window.localStorage.getItem(COLLAPSE_KEY) === 'true';
        $rootScope.navCollapsed = nav.collapsed;
        nav.pendingCount = 0;

        nav.isSupervisor = function () { return UserService.isSupervisor(); };

        // /employees stays active on child pages such as /employees/E1003.
        nav.isActive = function (path) {
          var current = $location.path();
          return current === path || current.indexOf(path + '/') === 0;
        };

        nav.toggle = function () {
          nav.collapsed = !nav.collapsed;
          $rootScope.navCollapsed = nav.collapsed;
          window.localStorage.setItem(COLLAPSE_KEY, String(nav.collapsed));
        };

        function refreshBadge() {
          if (!UserService.isSupervisor()) { nav.pendingCount = 0; return; }
          LeaveService.pendingCount(UserService.current().id).then(function (n) { nav.pendingCount = n; });
        }

        UserService.ready().then(refreshBadge);
        $scope.$on('user:changed', refreshBadge);
        $scope.$on('leaves:changed', refreshBadge);
      }]
  };
}]);
