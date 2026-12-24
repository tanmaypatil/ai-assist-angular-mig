// Approvals worklist for supervisors: pending requests of their direct reports, in a ui-grid.
// The SERVER does the paging, sorting and filtering; the grid only shows one page.
// Uses the controllerAs style ("vm"), unlike the $scope style of ApplyController.
angular.module('leaveApp').controller('ApprovalsController', [
  '$scope', '$location', '$q', '$timeout', '$filter', 'uiGridConstants', 'UserService', 'LeaveService', 'EmployeeService',
  'RecentActionsService', 'LeaveRules', 'externalFilterService', 'gridStateService', 'PAGE_SIZE',
  function ($scope, $location, $q, $timeout, $filter, uiGridConstants, UserService, LeaveService, EmployeeService,
    RecentActionsService, LeaveRules, externalFilterService, gridStateService, PAGE_SIZE) {
    var vm = this;
    vm.pageSize = PAGE_SIZE;
    vm.page = 1;
    vm.total = 0;
    vm.busy = false;
    vm.message = null;       // result of a bulk approval
    vm.approveErrors = {};   // leave ID -> message
    vm.selectedCount = 0;

    // ---- The grid ----
    var gridApi = null;
    var gridState = null;
    var serverQuery = externalFilterService.create({
      defaultSort: [{ field: 'createdAt', direction: 'desc' }, { field: 'id', direction: 'desc' }]   // newest first
    });

    // Used by the cell and row templates in views/grid/.
    vm.isOverdue = function (leave) { return LeaveRules.isOverdue(leave.createdAt); };
    vm.daysWaiting = function (leave) { return LeaveRules.daysWaiting(leave.createdAt); };
    vm.isLongLeave = function (leave) { return LeaveRules.isLongLeave(leave.days); };

    function longLeaveCellClass(grid, row) { return vm.isLongLeave(row.entity) ? 'long-leave' : ''; }

    var typeFilterChoices = ['Annual', 'Sick', 'Casual'].map(function (type) { return { value: type, label: type }; });

    vm.grid = {
      data: [],
      appScopeProvider: { vm: vm },              // what templates reach as grid.appScope
      rowTemplate: 'views/grid/approval-row.html',
      rowLabel: function (leave) { return leave.id; },
      rowHeight: 38,
      enableColumnMenus: false,
      enableHorizontalScrollbar: uiGridConstants.scrollbars.WHEN_NEEDED,
      enableVerticalScrollbar: uiGridConstants.scrollbars.NEVER,
      // Sorting and filtering happen on the server (see externalFilterService).
      enableFiltering: true,
      useExternalFiltering: true,
      useExternalSorting: true,
      // Row selection, for bulk approval.
      enableRowSelection: true,
      enableSelectAll: true,
      // Saved state: widths, order and sorting only.
      saveFilter: false, saveSelection: false, saveFocus: false, saveScroll: false,
      // CSV export: every page, not only the rows on screen.
      exporterCsvFilename: 'pending-approvals.csv',
      exporterAllDataFn: loadAllPagesForExport,
      exporterSuppressColumns: ['actions'],
      exporterFieldCallback: exportedValue,
      columnDefs: [
        { name: 'id', displayName: 'ID', serverField: 'id', width: 80, filter: { ariaLabel: 'Filter by ID' } },
        { name: 'empName', displayName: 'Employee', serverField: 'empName', minWidth: 130, width: '*',
          filter: { ariaLabel: 'Filter by employee' }, cellTemplate: 'views/grid/approval-employee-cell.html' },
        { name: 'type', displayName: 'Type', serverField: 'type', serverMatch: 'equals', width: 100,
          filter: { ariaLabel: 'Filter by type', type: uiGridConstants.filter.SELECT, selectOptions: typeFilterChoices } },
        { name: 'from', displayName: 'Dates', serverField: 'from', width: 200, enableFiltering: false,
          cellTemplate: 'views/grid/approval-dates-cell.html' },
        { name: 'days', displayName: 'Days', serverField: 'days', width: 70, enableFiltering: false,
          cellClass: longLeaveCellClass },
        { name: 'createdAt', displayName: 'Waiting', serverField: 'createdAt', width: 95, enableFiltering: false,
          cellTemplate: 'views/grid/approval-waiting-cell.html' },
        { name: 'reason', displayName: 'Reason', serverField: 'reason', minWidth: 130, width: '*',
          filter: { ariaLabel: 'Filter by reason' }, cellTemplate: 'views/grid/approval-reason-cell.html' },
        { name: 'actions', displayName: 'Actions', width: 135, enableSorting: false, enableFiltering: false,
          enableColumnMoving: false, cellTemplate: 'views/grid/approval-actions-cell.html' }
      ],
      onRegisterApi: function (api) {
        gridApi = api;
        serverQuery.connect($scope, api, load, function () { showFirstPage(); });
        gridState = gridStateService.connect($scope, api, 'leave.approvalsGrid');
        api.selection.on.rowSelectionChanged($scope, countSelected);
        api.selection.on.rowSelectionChangedBatch($scope, countSelected);
      }
    };

    function countSelected() { vm.selectedCount = gridApi.selection.getSelectedRows().length; }

    vm.resetColumns = function () { gridState.reset(); };
    vm.hasFilters = function () { return serverQuery.hasFilters(); };

    // ---- Loading one page ----
    function readPage() { return parseInt($location.search().page, 10) || 1; }

    vm.goToPage = function (page) { $location.search('page', page > 1 ? page : null); };

    // A new filter always starts again from page 1.
    function showFirstPage() {
      if (readPage() === 1) { load(); } else { vm.goToPage(1); }
    }

    var latestRequest = 0;   // answers can arrive out of order: only the newest one is shown

    function load() {
      if (!UserService.isSupervisor()) { return; }
      latestRequest += 1;
      var thisRequest = latestRequest;
      vm.page = readPage();
      return LeaveService.pendingFor(UserService.current().id, vm.page, serverQuery.params()).then(function (result) {
        if (thisRequest !== latestRequest) { return; }
        var lastPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
        // Approving the only row on the last page: move back a page instead of showing an empty one.
        if (vm.page > lastPage) { vm.goToPage(lastPage); return; }
        if (gridApi) { gridApi.selection.clearSelectedRows(); }
        vm.selectedCount = 0;
        vm.grid.data = result.items;
        vm.grid.totalItems = result.total;
        vm.total = result.total;
      });
    }

    // ---- CSV export ----
    vm.exportCsv = function () { gridApi.exporter.csvExport('all', 'visible'); };

    // The exporter writes what is in the grid, so put every page in it, then show the current page again.
    function loadAllPagesForExport() {
      return LeaveService.allPendingFor(UserService.current().id, serverQuery.params()).then(function (allLeaves) {
        vm.grid.data = allLeaves;
        $timeout(load);   // runs after the exporter has made the file
      });
    }

    function exportedValue(grid, row, column, value) {
      var leave = row.entity;
      if (column.name === 'from') { return dateText(leave.from) + ' - ' + dateText(leave.to); }
      if (column.name === 'createdAt') { return vm.daysWaiting(leave); }
      return value;
    }

    function dateText(isoDate) { return $filter('date')(isoDate, 'dd MMM yyyy'); }

    // ---- Approving ----
    // The balance is checked again at approval time, with fresh data: it may have changed
    // since the employee applied. A short balance blocks the approval and changes nothing.
    // Resolves to true when approved, false when blocked.
    function approveOne(leave) {
      delete vm.approveErrors[leave.id];
      return EmployeeService.get(leave.empId).then(function (employee) {
        var available = employee.balance[leave.type.toLowerCase()];
        if (leave.days > available) {
          vm.approveErrors[leave.id] = 'Cannot approve: ' + leave.days + ' days requested, only ' +
            available + ' ' + leave.type + (available === 1 ? ' day' : ' days') + ' left.';
          return false;
        }
        return LeaveService.setStatus(leave, 'Approved').then(function () {
          return EmployeeService.updateBalance(employee, leave.type, leave.days);
        }).then(function () {
          return RecentActionsService.add('approved', 'Approved ' + leave.id + ' for ' + leave.empName,
            '/employees/' + leave.empId);
        }).then(function () { return true; });
      });
    }

    vm.approve = function (leave) {
      vm.busy = true;
      vm.message = null;
      approveOne(leave).then(function (approved) {
        if (approved) { return UserService.refresh().then(load); }
      }).finally(function () { vm.busy = false; });
    };

    // One after the other, not all at once: two requests of the same employee must each see
    // the balance the previous approval left.
    vm.approveSelected = function () {
      var selected = gridApi.selection.getSelectedRows();
      var approvedCount = 0;

      function approveNext(position) {
        if (position === selected.length) { return $q.when(); }
        return approveOne(selected[position]).then(function (approved) {
          if (approved) { approvedCount += 1; }
          return approveNext(position + 1);
        });
      }

      vm.busy = true;
      vm.message = null;
      approveNext(0)
        .then(function () {
          vm.message = approvedCount + ' of ' + selected.length + ' selected requests approved.';
          return UserService.refresh();
        })
        .then(load)
        .finally(function () { vm.busy = false; });
    };

    // ---- Rejecting: a Bootstrap modal opened with jQuery ----
    // The modal's HTML is at the end of views/approvals.html.
    vm.rejecting = null;     // the request in the modal
    vm.comment = '';

    vm.startReject = function (leave) {
      vm.rejecting = leave;
      vm.comment = '';
      vm.rejectForm.$setPristine();     // also clears $submitted
      vm.rejectForm.$setUntouched();
      $('#rejectModal').modal('show');
    };

    // The form's messages (ng-messages) appear once the user has tried to submit.
    vm.confirmReject = function () {
      if (vm.rejectForm.$invalid) { return; }
      var leave = vm.rejecting;
      vm.busy = true;
      LeaveService.setStatus(leave, 'Rejected', vm.comment).then(function () {
        RecentActionsService.add('rejected', 'Rejected ' + leave.id + ' for ' + leave.empName,
          '/employees/' + leave.empId);
        $('#rejectModal').modal('hide');
        load();
      }).finally(function () { vm.busy = false; });
    };

    // Bootstrap adds the grey backdrop to <body>, outside AngularJS. Leaving the screen with the
    // modal open (Back button) would leave the backdrop behind, so remove it ourselves.
    $scope.$on('$destroy', function () {
      $('#rejectModal').modal('hide');
      $('.modal-backdrop').remove();
      $('body').removeClass('modal-open');
    });

    // ui-router keeps this screen when only the query changes (reloadOnSearch: false) and sends
    // no event for it, so watch the URL ourselves. Changes that lead to another screen are ignored.
    var screenPath = $location.path();
    $scope.$on('$locationChangeSuccess', function () {
      if ($location.path() === screenPath) { load(); }
    });
    $scope.$on('user:changed', load);
    load();
  }]);
