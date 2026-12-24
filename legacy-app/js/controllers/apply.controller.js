// Apply for leave, plus "My requests" (paged, newest first, pending ones can be cancelled).
// Deliberately uses $scope and $scope.$watch, the classic AngularJS style.
angular.module('leaveApp').controller('ApplyController', [
  '$scope', '$location', 'UserService', 'LeaveService', 'EmployeeService', 'LeaveRules', 'RecentActionsService', 'PAGE_SIZE',
  function ($scope, $location, UserService, LeaveService, EmployeeService, LeaveRules, RecentActionsService, PAGE_SIZE) {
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

    // Days already asked for in pending requests of this type. Approved requests are already
    // taken off the balance, so only pending ones are counted.
    $scope.pendingDays = function (type) {
      var total = 0;
      angular.forEach(activeLeaves, function (l) { if (l.status === 'Pending' && l.type === type) { total += l.days; } });
      return total;
    };

    // Managers have no one above them, so their own requests are approved automatically.
    $scope.isManager = function () { return !user().supervisorId; };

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
      // From and To must be weekdays: a request cannot start or end on a Saturday or Sunday.
      if ((from && LeaveRules.isWeekend(from)) || (to && LeaveRules.isWeekend(to))) {
        e.weekend = 'From date and to date must be weekdays.';
      }
      if ($scope.form.reason && $scope.form.reason.trim().length < 10) {
        e.reason = 'Reason must be at least 10 characters.';
      }
      if (from && to && !e.range) {
        var pending = $scope.pendingDays($scope.form.type);
        var available = $scope.balanceFor($scope.form.type) - pending;
        if ($scope.workingDays > available) {
          e.balance = 'Not enough ' + $scope.form.type + ' balance: ' + $scope.workingDays +
            ' days requested, ' + available + ' available' + (pending ? ' (' + pending + ' already pending)' : '') + '.';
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
      var manager = $scope.isManager();
      var request = {
        empId: user().id, supervisorId: user().supervisorId, type: $scope.form.type,
        from: from, to: LeaveRules.toIso($scope.form.to), days: $scope.workingDays,
        reason: $scope.form.reason.trim(),
        status: manager ? 'Approved' : 'Pending',
        comment: manager ? 'Approved automatically (manager)' : '',
        createdAt: new Date().toISOString()
      };
      LeaveService.create(request).then(function (saved) {
        if (!manager) { return saved; }
        // An automatic approval takes the days off the balance straight away, like a normal approval.
        return EmployeeService.updateBalance(user(), saved.type, saved.days)
          .then(function () { return UserService.refresh(); })
          .then(function () { return saved; });
      }).then(function (saved) {
        $scope.message = manager
          ? 'Leave request ' + saved.id + ' approved automatically.'
          : 'Leave request ' + saved.id + ' submitted.';
        RecentActionsService.add('applied', 'Applied for ' + saved.type + ' leave (' + saved.id + ')' +
          (manager ? ', approved automatically' : ''),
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

    $scope.cancelling = null;   // ID being cancelled; blocks a double click from cancelling twice
    $scope.cancel = function (leave) {
      if ($scope.cancelling) { return; }
      $scope.cancelling = leave.id;
      LeaveService.setStatus(leave, 'Cancelled').then(function () {
        RecentActionsService.add('cancelled', 'Cancelled ' + leave.type + ' leave (' + leave.id + ')', '/apply');
        loadActive();
        loadMine();
      }).finally(function () { $scope.cancelling = null; });
    };

    $scope.calendarLink = function (leave) {
      return '#/calendar?month=' + leave.from.slice(0, 7) + '&highlight=' + leave.id;
    };

    // ui-router keeps this screen when only the query changes (reloadOnSearch: false) and sends
    // no event for it, so watch the URL ourselves. Changes that lead to another screen are ignored.
    var screenPath = $location.path();
    $scope.$on('$locationChangeSuccess', function () {
      if ($location.path() === screenPath) { loadMine(); }
    });
    $scope.$on('user:changed', function () {    // switched user: start from their first page
      $scope.form = { type: 'Annual', from: null, to: null, reason: '' };
      $scope.message = null;
      loadActive();
      if (readPage() !== 1) { goToPage(1); } else { loadMine(); }
    });

    loadActive();
    loadMine();
  }]);
