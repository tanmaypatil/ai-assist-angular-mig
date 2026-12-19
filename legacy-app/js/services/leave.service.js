angular.module('leaveApp').factory('LeaveService', ['$http', '$q', '$rootScope', 'API_BASE', 'PAGE_SIZE',
  function ($http, $q, $rootScope, API_BASE, PAGE_SIZE) {

    function paged(params, page) {
      params._page = page;
      params._limit = PAGE_SIZE;
      return $http.get(API_BASE + '/leaves', { params: params }).then(function (res) {
        return { items: res.data, total: parseInt(res.headers('X-Total-Count'), 10) || 0 };
      });
    }

    // My requests, newest first.
    function mine(empId, page) {
      return paged({ empId: empId, _sort: 'createdAt,id', _order: 'desc,desc' }, page);
    }

    // Pending requests of a supervisor's direct reports, most recently submitted first.
    function pendingFor(supervisorId, page) {
      return paged({ supervisorId: supervisorId, status: 'Pending', _sort: 'createdAt,id', _order: 'desc,desc' }, page);
    }

    function pendingCount(supervisorId) {
      return paged({ supervisorId: supervisorId, status: 'Pending' }, 1).then(function (r) { return r.total; });
    }

    // Pending and approved requests of one employee (used for the overlap rule).
    function active(empId) {
      return $http.get(API_BASE + '/leaves', { params: { empId: empId, status: ['Pending', 'Approved'] } })
        .then(function (res) { return res.data; });
    }

    // Latest requests of one employee, by leave date.
    function recentFor(empId, limit) {
      return $http.get(API_BASE + '/leaves', { params: { empId: empId, _sort: 'from', _order: 'desc', _limit: limit } })
        .then(function (res) { return res.data; });
    }

    // Requests of any status that touch a date range, for the calendar.
    function between(from, to) {
      return $http.get(API_BASE + '/leaves', { params: { from_lte: to, to_gte: from } })
        .then(function (res) { return res.data; });
    }

    function create(request) {
      return $http.post(API_BASE + '/leaves', request).then(function (res) { notify(); return res.data; });
    }

    function setStatus(leave, status, comment) {
      var patch = { status: status };
      if (comment !== undefined) { patch.comment = comment; }
      return $http.patch(API_BASE + '/leaves/' + leave.id, patch).then(function (res) { notify(); return res.data; });
    }

    function notify() { $rootScope.$broadcast('leaves:changed'); }

    return {
      mine: mine, pendingFor: pendingFor, pendingCount: pendingCount, active: active,
      recentFor: recentFor, between: between, create: create, setStatus: setStatus
    };
  }]);
