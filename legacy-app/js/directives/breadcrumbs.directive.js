// Breadcrumb trail; data comes from BreadcrumbService via $rootScope.breadcrumbs.
angular.module('leaveApp').directive('breadcrumbs', [function () {
  return {
    restrict: 'E',
    template:
      '<nav aria-label="Breadcrumb" data-testid="breadcrumbs" ng-if="breadcrumbs.length">' +
      '  <ol class="breadcrumb">' +
      '    <li ng-repeat="c in breadcrumbs" ng-class="{active: $last}">' +
      '      <a ng-if="!$last" ng-href="#{{ c.path }}" data-testid="crumb-{{ $index }}">{{ c.label }}</a>' +
      '      <span ng-if="$last" aria-current="page" data-testid="crumb-current">{{ c.label }}</span>' +
      '    </li>' +
      '  </ol>' +
      '</nav>'
  };
}]);
