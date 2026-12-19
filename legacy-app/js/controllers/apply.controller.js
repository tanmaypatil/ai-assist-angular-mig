// Apply for leave, plus "My requests" (paged, newest first, pending ones can be cancelled).
// Deliberately uses $scope and $scope.$watch, the classic AngularJS style.
angular.module('leaveApp').controller('ApplyController', [
  '$scope', '$location', 'UserService', 'LeaveService', 'LeaveRules', 'RecentActionsService', 'PAGE_SIZE',
  function ($scope, $location, UserService, LeaveService, LeaveRules, RecentActionsService, PAGE_SIZE) {
    $scope.types = ['Annual', 'Sick', 'Casual'];
    $scope.pageSize = PAGE_SIZE;
    $scope.form = { type: 'Annual', from: null, to: null, reason: '' };
    $scope.errors = {};
    $scope.workingDays = 0;
    $scope.submitting = false;
    $scope.message = null;

    var activeLeaves = [];   // pending and approved requests, for the overlap rule

    function user() { return UserService.current(); }

    $scope.balanceFor = function (type) { return user().balance[type.toLowerCase()]; };

    // Recompute working days and re-check the rules whenever a field changes.
    $scope.$watch('form', function () {
      var from = LeaveRules.toIso($scope.form.from);
      var to = LeaveRules.toIso($scope.form.to);
      $scope.workingDays = LeaveRules.workingDays(from, to);
      validate(from, to);
    }, true);

    function validate(from, to) {
      var e = {};
      if (from && from < LeaveRules.todayIso()) { e.past = 'From date cannot be in the past.'; }
      if (from && to && to < from) { e.range = 'To date must be on or after the from date.'; }
      if ($scope.form.reason && $scope.form.reason.trim().length < 10) {
        e.reason = 'Reason must be at least 10 characters.';
      }
      if (from && to && !e.range) {
        var available = $scope.balanceFor($scope.form.type);
        if ($scope.workingDays > available) {
          e.balance = 'Not enough ' + $scope.form.type + ' balance: ' + $scope.workingDays +
            ' days requested, ' + available + ' available.';
        }
        for (var i = 0; i < activeLeaves.length; i++) {
          var l = activeLeaves[i];
          if (LeaveRules.overlaps(from, to, l.from, l.to)) {
            e.overlap = 'You already have a leave request for these dates (' + l.id + ').';
            break;
          }
        }
      }
      $scope.errors = e;
    }

    $scope.canSubmit = function () {
      var f = $scope.form;
      return !$scope.submitting && f.type && f.from && f.to && f.reason && f.reason.trim().length >= 10 &&
        $scope.workingDays > 0 && Object.keys($scope.errors).length === 0;
    };

    $scope.submit = function () {
      if (!$scope.canSubmit()) { return; }
      $scope.submitting = true;
      var from = LeaveRules.toIso($scope.form.from);
      var request = {
        empId: user().id, supervisorId: user().supervisorId, type: $scope.form.type,
        from: from, to: LeaveRules.toIso($scope.form.to), days: $scope.workingDays,
        reason: $scope.form.reason.trim(), status: 'Pending', comment: '', createdAt: new Date().toISOString()
      };
      LeaveService.create(request).then(function (saved) {
        $scope.message = 'Leave request ' + saved.id + ' submitted.';
        RecentActionsService.add('applied', 'Applied for ' + saved.type + ' leave (' + saved.id + ')',
          '/calendar?month=' + saved.from.slice(0, 7) + '&highlight=' + saved.id);
        $scope.form = { type: 'Annual', from: null, to: null, reason: '' };
        $scope.applyForm.$setPristine();
        $scope.applyForm.$setUntouched();
        loadActive();
        goToPage(1);
        loadMine();
      }).finally(function () { $scope.submitting = false; });
    };

    // ---- My requests ----
    $scope.page = 1;
    $scope.total = 0;
    $scope.mine = [];

    function readPage() { return parseInt($location.search().page, 10) || 1; }

    function loadMine() {
      $scope.page = readPage();
      LeaveService.mine(user().id, $scope.page).then(function (r) {
        $scope.mine = r.items;
        $scope.total = r.total;
      });
    }

    function loadActive() {
      LeaveService.active(user().id).then(function (items) { activeLeaves = items; });
    }

    function goToPage(p) { $location.search('page', p > 1 ? p : null); }
    $scope.goToPage = goToPage;

    $scope.cancel = function (leave) {
      LeaveService.setStatus(leave, 'Cancelled').then(function () {
        RecentActionsService.add('cancelled', 'Cancelled ' + leave.type + ' leave (' + leave.id + ')', '/apply');
        loadActive();
        loadMine();
      });
    };

    $scope.calendarLink = function (leave) {
      return '/calendar?month=' + leave.from.slice(0, 7) + '&highlight=' + leave.id;
    };

    $scope.$on('$routeUpdate', loadMine);       // page changed in the URL (pager, Back button)
    $scope.$on('user:changed', function () {    // switched user: start from their first page
      $scope.form = { type: 'Annual', from: null, to: null, reason: '' };
      $scope.message = null;
      loadActive();
      if (readPage() !== 1) { goToPage(1); } else { loadMine(); }
    });

    loadActive();
    loadMine();
  }]);
