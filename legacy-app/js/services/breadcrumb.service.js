// Builds the breadcrumb trail from the route: Home, the route's parent crumbs, then the page itself.
// Pages whose last crumb needs loaded data (an employee's name) call setLast() once it arrives.
angular.module('leaveApp').factory('BreadcrumbService', ['$rootScope', '$location', function ($rootScope, $location) {
  function fromRoute(route) {
    if (!route) { $rootScope.breadcrumbs = []; return; }
    var trail = [{ label: 'Home', path: '/' }];
    angular.forEach(route.crumbs || [], function (c) { trail.push({ label: c.label, path: c.path }); });
    trail.push({ label: route.title, path: $location.path() });
    $rootScope.breadcrumbs = trail;
  }

  function setLast(label) {
    var trail = $rootScope.breadcrumbs || [];
    if (trail.length) { trail[trail.length - 1].label = label; }
  }

  return { fromRoute: fromRoute, setLast: setLast };
}]);
