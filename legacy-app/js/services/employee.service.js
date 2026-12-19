angular.module('leaveApp').factory('EmployeeService', ['$http', 'API_BASE', 'PAGE_SIZE',
  function ($http, API_BASE, PAGE_SIZE) {
    // One page of employees, optionally for one team. Resolves to { items, total }.
    function list(page, team) {
      var params = { _page: page, _limit: PAGE_SIZE, _sort: 'id', _order: 'asc' };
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
