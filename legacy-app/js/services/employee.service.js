angular.module('leaveApp').factory('EmployeeService', ['$http', 'API_BASE', 'SCROLL_PAGE_SIZE',
  function ($http, API_BASE, SCROLL_PAGE_SIZE) {
    // One page of employees, optionally for one team. gridParams: sort order and column filters
    // from externalFilterService. Resolves to { items, total }.
    function list(page, team, gridParams) {
      var params = angular.extend({ _page: page, _limit: SCROLL_PAGE_SIZE }, gridParams);
      if (team) { params.team = team; }
      return $http.get(API_BASE + '/employees', { params: params }).then(function (res) {
        return { items: res.data, total: parseInt(res.headers('X-Total-Count'), 10) || 0 };
      });
    }

    // Resolves to the employee, or null when the ID does not exist.
    function get(id) {
      // 404 is an expected answer here (unknown ID), so it must not show the error banner.
      return $http.get(API_BASE + '/employees/' + encodeURIComponent(id), { expectedErrors: [404] }).then(
        function (res) { return res.data; },
        function (res) { if (res.status === 404) { return null; } throw res; });
    }

    function updateBalance(employee, type, days) {
      var key = type.toLowerCase();
      var balance = angular.copy(employee.balance);
      balance[key] = balance[key] - days;
      return $http.patch(API_BASE + '/employees/' + employee.id, { balance: balance });
    }

    return { list: list, get: get, updateBalance: updateBalance };
  }]);
