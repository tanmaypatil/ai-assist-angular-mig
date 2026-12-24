// Admin > Leave types: a maintenance table edited in place.
// Double-click a cell to edit it (ui-grid-edit). Changed rows are marked and saved, one request
// per row, when the user presses "Save changes" (ui-grid-row-edit).
angular.module('leaveApp').controller('LeaveTypesController', ['$scope', '$q', 'LeaveTypeService',
  function ($scope, $q, LeaveTypeService) {
    var vm = this;
    var gridApi = null;
    var MAX_DAYS = 60;
    vm.message = null;
    vm.errors = {};      // leave type ID -> message

    function numberColumn(name, title) {
      return { name: name, displayName: title, type: 'number', width: 150, cellTemplate: 'views/grid/leave-type-cell.html' };
    }

    vm.grid = {
      data: [],
      rowTemplate: 'views/grid/leave-type-row.html',
      rowHeight: 36,
      enableColumnMenus: false,
      enableSorting: false,
      enableHorizontalScrollbar: 0,
      enableVerticalScrollbar: 0,
      rowEditWaitInterval: -1,          // no automatic save: the user presses "Save changes"
      columnDefs: [
        { name: 'name', displayName: 'Leave type', enableCellEdit: false, width: 120 },
        numberColumn('daysPerYear', 'Days per year'),
        numberColumn('carryForward', 'Carry forward'),
        numberColumn('noticeDays', 'Notice (days)'),
        { name: 'description', displayName: 'Description', cellTemplate: 'views/grid/leave-type-cell.html' }
      ],
      onRegisterApi: function (api) {
        gridApi = api;
        api.rowEdit.on.saveRow($scope, saveRow);
      }
    };

    vm.unsavedCount = function () { return gridApi ? gridApi.rowEdit.getDirtyRows().length : 0; };

    function problemWith(leaveType) {
      var numbers = [leaveType.daysPerYear, leaveType.carryForward, leaveType.noticeDays];
      var allValid = numbers.every(function (days) {
        return typeof days === 'number' && days >= 0 && days <= MAX_DAYS;
      });
      return allValid ? null : 'Days must be a number from 0 to ' + MAX_DAYS + '.';
    }

    // ui-grid calls this for each changed row and expects a promise: success clears the row's
    // "changed" mark, failure turns the row red and keeps the user's edits.
    function saveRow(leaveType) {
      delete vm.errors[leaveType.id];
      var problem = problemWith(leaveType);
      if (problem) {
        vm.errors[leaveType.id] = leaveType.name + ': ' + problem;
        gridApi.rowEdit.setSavePromise(leaveType, $q.reject(problem));
        return;
      }
      gridApi.rowEdit.setSavePromise(leaveType, LeaveTypeService.save(leaveType));
    }

    vm.saveChanges = function () {
      var count = vm.unsavedCount();
      vm.message = null;
      gridApi.rowEdit.flushDirtyRows().then(function () {
        vm.message = count + (count === 1 ? ' leave type saved.' : ' leave types saved.');
      });
    };

    // Reads the saved values again; the user's unsaved edits are dropped.
    vm.discardChanges = function () {
      vm.message = null;
      vm.errors = {};
      gridApi.rowEdit.setRowsClean(vm.grid.data);
      load();
    };

    function load() {
      LeaveTypeService.all().then(function (leaveTypes) { vm.grid.data = leaveTypes; });
    }
    load();
  }]);
