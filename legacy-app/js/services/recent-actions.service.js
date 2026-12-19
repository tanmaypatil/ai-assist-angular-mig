// The current user's recent actions, stored in the API so they survive a reload and reset with test data.
angular.module('leaveApp').factory('RecentActionsService', ['$http', '$rootScope', 'API_BASE', 'UserService',
  function ($http, $rootScope, API_BASE, UserService) {
    var LIMIT = 5;

    // Newest first. IDs increase with each action, so sorting by ID is stable even with a frozen clock.
    function latest() {
      return $http.get(API_BASE + '/actions', {
        params: { userId: UserService.current().id, _sort: 'id', _order: 'desc', _limit: LIMIT }
      }).then(function (res) { return res.data; });
    }

    // type: applied | cancelled | approved | rejected | viewed
    function add(type, label, url) {
      return latest().then(function (items) {
        // Viewing the same page twice in a row is one action, not two.
        if (type === 'viewed' && items.length && items[0].type === 'viewed' && items[0].url === url) { return; }
        return $http.post(API_BASE + '/actions', {
          userId: UserService.current().id, type: type, label: label, url: url, at: new Date().toISOString()
        }).then(function () { $rootScope.$broadcast('actions:changed'); });
      });
    }

    return { latest: latest, add: add, LIMIT: LIMIT };
  }]);
