// <leave-status-badge status="leave.status"></leave-status-badge>
//
// AngularJS 1.4 style: a directive with an isolate scope and a controller (.component(),
// $onInit and $onChanges only arrived in 1.5). bindToController puts "status" on the
// controller, so the template reads it as badge.status.
angular.module('leaveApp').directive('leaveStatusBadge', [function () {
  return {
    restrict: 'E',
    scope: {},
    bindToController: { status: '=' },          // two-way: 1.4 has no one-way '<' binding
    controllerAs: 'badge',
    template: '<span class="label status-badge" data-testid="status-badge" ' +
      'ng-class="badge.cssClass">{{ badge.status }}</span>',
    controller: ['$scope', function ($scope) {
      var badge = this;

      // Recompute the colour whenever the status changes, e.g. Pending becomes Cancelled.
      $scope.$watch(function () { return badge.status; }, function (status) {
        badge.cssClass = 'status-' + (status || '').toLowerCase();
      });
    }]
  };
}]);
