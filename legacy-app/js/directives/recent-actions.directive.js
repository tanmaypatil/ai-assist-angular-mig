// "Recent actions" panel in the left menu: the current user's last 5 actions, newest first.
angular.module('leaveApp').directive('recentActions', [function () {
  return {
    restrict: 'E',
    templateUrl: 'views/partials/recent-actions.html',
    controllerAs: 'recent',
    controller: ['$scope', 'UserService', 'RecentActionsService',
      function ($scope, UserService, RecentActionsService) {
        var recent = this;
        recent.items = [];

        function load() {
          RecentActionsService.latest().then(function (items) { recent.items = items; });
        }

        UserService.ready().then(load);
        $scope.$on('actions:changed', load);
        $scope.$on('user:changed', load);
      }]
  };
}]);
