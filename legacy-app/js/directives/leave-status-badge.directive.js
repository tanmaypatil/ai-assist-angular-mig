// <leave-status-badge status="leave.status"></leave-status-badge>
angular.module('leaveApp').directive('leaveStatusBadge', [function () {
  return {
    restrict: 'E',
    scope: { status: '<' },
    template: '<span class="label status-badge" data-testid="status-badge" ' +
      'ng-class="\'status-\' + (status | lowercase)">{{ status }}</span>'
  };
}]);
