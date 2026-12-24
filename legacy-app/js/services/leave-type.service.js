angular.module('leaveApp').factory('LeaveTypeService', ['$http', 'API_BASE', function ($http, API_BASE) {
  function all() {
    return $http.get(API_BASE + '/leaveTypes').then(function (res) { return res.data; });
  }

  function save(leaveType) {
    var changes = {
      daysPerYear: leaveType.daysPerYear,
      carryForward: leaveType.carryForward,
      noticeDays: leaveType.noticeDays,
      description: leaveType.description
    };
    return $http.patch(API_BASE + '/leaveTypes/' + leaveType.id, changes).then(function (res) { return res.data; });
  }

  return { all: all, save: save };
}]);
