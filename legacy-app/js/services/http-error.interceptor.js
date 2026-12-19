// App-wide error handling: every $http request passes through this interceptor.
// A failed request shows one banner at the top of the page (see index.html); the screen
// itself is left as it was. The banner clears when the user closes it or opens another page.
//
// A request that expects certain error codes (for example 404 when looking up an unknown
// employee ID) lists them in its config: $http.get(url, { expectedErrors: [404] }).
angular.module('leaveApp').factory('httpErrorInterceptor', ['$q', '$rootScope', function ($q, $rootScope) {
  function messageFor(status) {
    if (status <= 0) { return 'Could not reach the server. Check your connection and try again.'; }
    if (status >= 500) { return 'The server had a problem (error ' + status + '). Please try again.'; }
    return 'The request could not be completed (error ' + status + '). Please try again.';
  }

  return {
    responseError: function (rejection) {
      var expected = (rejection.config && rejection.config.expectedErrors) || [];
      if (expected.indexOf(rejection.status) === -1) {
        $rootScope.httpError = messageFor(rejection.status);
      }
      return $q.reject(rejection);   // callers still see the failure
    }
  };
}]);

angular.module('leaveApp')
  .config(['$httpProvider', '$qProvider', function ($httpProvider, $qProvider) {
    $httpProvider.interceptors.push('httpErrorInterceptor');
    // Failed requests are reported by the banner above, so screens do not catch them one by one.
    // Without this, AngularJS logs "Possibly unhandled rejection" for each of them.
    $qProvider.errorOnUnhandledRejections(false);
  }])
  .run(['$rootScope', function ($rootScope) {
    $rootScope.dismissHttpError = function () { $rootScope.httpError = null; };
    $rootScope.$on('$routeChangeSuccess', function () { $rootScope.httpError = null; });
  }]);
