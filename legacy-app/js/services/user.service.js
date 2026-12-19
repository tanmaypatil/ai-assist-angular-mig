// Holds the current user (there is no real login; the header switcher picks who you are).
// The choice is kept in localStorage so a reload keeps the same user.
angular.module('leaveApp').factory('UserService', ['$http', '$q', '$rootScope', 'API_BASE',
  function ($http, $q, $rootScope, API_BASE) {
    var STORAGE_KEY = 'leave.currentUserId';
    var DEFAULT_USER = 'E1003';
    var employees = [];
    var loading = null;

    function findById(id) {
      for (var i = 0; i < employees.length; i++) { if (employees[i].id === id) { return employees[i]; } }
      return null;
    }

    function ready() {
      if (!loading) {
        loading = $http.get(API_BASE + '/employees').then(function (res) {
          employees = res.data;
          var saved = window.localStorage.getItem(STORAGE_KEY);
          $rootScope.currentUser = findById(saved) || findById(DEFAULT_USER);
          return $rootScope.currentUser;
        });
      }
      return loading;
    }

    function setCurrent(id) {
      var user = findById(id);
      if (!user) { return; }
      window.localStorage.setItem(STORAGE_KEY, id);
      $rootScope.currentUser = user;
      $rootScope.$broadcast('user:changed', user);
    }

    // Employee balances change after approvals, so callers can refresh the cached copy.
    function refresh() {
      return $http.get(API_BASE + '/employees').then(function (res) {
        employees = res.data;
        $rootScope.currentUser = findById($rootScope.currentUser.id);
        return $rootScope.currentUser;
      });
    }

    return {
      ready: ready,
      refresh: refresh,
      setCurrent: setCurrent,
      current: function () { return $rootScope.currentUser; },
      all: function () { return employees; },
      findById: findById,
      isSupervisor: function () { return !!$rootScope.currentUser && $rootScope.currentUser.role === 'supervisor'; }
    };
  }]);
