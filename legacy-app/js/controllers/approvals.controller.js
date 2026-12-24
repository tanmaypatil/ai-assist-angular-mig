// Approvals for supervisors: pending requests of direct reports, paged.
// Uses the controllerAs style ("vm"), unlike the $scope style of ApplyController.
angular.module('leaveApp').controller('ApprovalsController', [
  '$scope', '$location', 'UserService', 'LeaveService', 'EmployeeService', 'RecentActionsService', 'PAGE_SIZE',
  function ($scope, $location, UserService, LeaveService, EmployeeService, RecentActionsService, PAGE_SIZE) {
    var vm = this;
    vm.pageSize = PAGE_SIZE;
    vm.page = 1;
    vm.total = 0;
    vm.items = [];
    vm.rejecting = null;     // ID of the row whose reject comment box is open
    vm.comment = '';
    vm.commentError = null;
    vm.busy = false;

    vm.employeeName = function (id) {
      var e = UserService.findById(id);
      return e ? e.name : id;
    };

    function readPage() { return parseInt($location.search().page, 10) || 1; }

    function load() {
      if (!UserService.isSupervisor()) { return; }
      vm.page = readPage();
      LeaveService.pendingFor(UserService.current().id, vm.page).then(function (r) {
        var lastPage = Math.max(1, Math.ceil(r.total / PAGE_SIZE));
        // Approving the only row on the last page: move back a page instead of showing an empty one.
        if (vm.page > lastPage) { vm.goToPage(lastPage); return; }
        vm.items = r.items;
        vm.total = r.total;
      });
    }

    vm.goToPage = function (p) { $location.search('page', p > 1 ? p : null); };

    vm.approveErrors = {};   // leave ID -> message, shown on that row

    // The balance is checked again at approval time, with fresh data: it may have changed
    // since the employee applied. A short balance blocks the approval and changes nothing.
    vm.approve = function (leave) {
      vm.busy = true;
      delete vm.approveErrors[leave.id];
      EmployeeService.get(leave.empId).then(function (employee) {
        var available = employee.balance[leave.type.toLowerCase()];
        if (leave.days > available) {
          vm.approveErrors[leave.id] = 'Cannot approve: ' + leave.days + ' days requested, only ' +
            available + ' ' + leave.type + (available === 1 ? ' day' : ' days') + ' left.';
          return;
        }
        return LeaveService.setStatus(leave, 'Approved').then(function () {
          return EmployeeService.updateBalance(employee, leave.type, leave.days);
        }).then(function () {
          RecentActionsService.add('approved', 'Approved ' + leave.id + ' for ' + vm.employeeName(leave.empId),
            '/employees/' + leave.empId);
          return UserService.refresh();
        }).then(load);
      }).finally(function () { vm.busy = false; });
    };

    vm.startReject = function (leave) {
      vm.rejecting = leave.id;
      vm.comment = '';
      vm.commentError = null;
    };

    vm.cancelReject = function () { vm.rejecting = null; vm.commentError = null; };

    vm.confirmReject = function (leave) {
      if (!vm.comment || !vm.comment.trim()) {
        vm.commentError = 'A comment is required to reject a request.';
        return;
      }
      vm.busy = true;
      LeaveService.setStatus(leave, 'Rejected', vm.comment.trim()).then(function () {
        RecentActionsService.add('rejected', 'Rejected ' + leave.id + ' for ' + vm.employeeName(leave.empId),
          '/employees/' + leave.empId);
        vm.rejecting = null;
        load();
      }).finally(function () { vm.busy = false; });
    };

    // ui-router keeps this screen when only the query changes (reloadOnSearch: false) and sends
    // no event for it, so watch the URL ourselves. Changes that lead to another screen are ignored.
    var screenPath = $location.path();
    $scope.$on('$locationChangeSuccess', function () {
      if ($location.path() === screenPath) { load(); }
    });
    $scope.$on('user:changed', load);
    load();
  }]);
