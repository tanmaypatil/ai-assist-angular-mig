// Builds the breadcrumb trail from the state: Home, the state's parent crumbs, then the page itself.
// Paths are stored without the hash (/employees); the breadcrumbs template adds it.
// Pages whose last crumb needs loaded data (an employee's name) call setLast() once it arrives.
angular.module('leaveApp').factory('BreadcrumbService', ['$rootScope', '$location', function ($rootScope, $location) {
  function fromState(state) {
    var data = state && state.data;
    if (!data || !data.title) { $rootScope.breadcrumbs = []; return; }
    var trail = [{ label: 'Home', path: '/' }];
    angular.forEach(data.crumbs || [], function (c) { trail.push({ label: c.label, path: c.path }); });
    trail.push({ label: data.title, path: $location.path() });
    $rootScope.breadcrumbs = trail;
  }

  function setLast(label) {
    var trail = $rootScope.breadcrumbs || [];
    if (trail.length) { trail[trail.length - 1].label = label; }
  }

  return { fromState: fromState, setLast: setLast };
}]);
