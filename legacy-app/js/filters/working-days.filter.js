// Usage in a template: {{ leave.from | workingDays:leave.to }}
angular.module('leaveApp').filter('workingDays', ['LeaveRules', function (LeaveRules) {
  return function (from, to) { return LeaveRules.workingDays(from, to); };
}]);
