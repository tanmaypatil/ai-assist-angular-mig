// <employee-picker selected="form.handOverTo" exclude-id="currentUserId"></employee-picker>
//
// A read-only box with a "Choose" button. The button opens a modal ($uibModal, from
// angular-ui-bootstrap) holding a ui-grid of employees; clicking a row picks that person.
// "selected" is the chosen employee object, or null.
angular.module('leaveApp').directive('employeePicker', [function () {
  return {
    restrict: 'E',
    scope: {},
    bindToController: { selected: '=', excludeId: '=' },
    controllerAs: 'picker',
    templateUrl: 'views/partials/employee-picker.html',
    controller: ['$uibModal', function ($uibModal) {
      var picker = this;

      picker.open = function () {
        var modal = $uibModal.open({
          templateUrl: 'views/partials/employee-picker-modal.html',
          controller: 'EmployeePickerModalController',
          controllerAs: 'vm',
          ariaLabelledBy: 'picker-title',
          resolve: { excludeId: function () { return picker.excludeId; } }
        });
        modal.result.then(
          function (employee) { picker.selected = employee; },
          function () { /* closed without choosing: keep the current choice */ });
      };

      picker.clear = function () { picker.selected = null; };
    }]
  };
}]);

angular.module('leaveApp').controller('EmployeePickerModalController', [
  '$scope', '$uibModalInstance', 'uiGridConstants', 'UserService', 'excludeId',
  function ($scope, $uibModalInstance, uiGridConstants, UserService, excludeId) {
    var vm = this;
    vm.gridReady = false;

    // All employees are already in memory, so this grid sorts and filters in the browser.
    var everyoneElse = UserService.all().filter(function (employee) { return employee.id !== excludeId; });

    vm.grid = {
      data: everyoneElse,
      rowHeight: 34,
      enableColumnMenus: false,
      enableHorizontalScrollbar: uiGridConstants.scrollbars.NEVER,
      enableFiltering: true,
      multiSelect: false,
      enableRowHeaderSelection: false,   // no checkbox: clicking anywhere on the row picks it
      columnDefs: [
        { name: 'id', displayName: 'ID', width: 100, filter: { ariaLabel: 'Filter colleagues by ID' } },
        { name: 'name', displayName: 'Name', filter: { ariaLabel: 'Filter colleagues by name' } },
        { name: 'team', displayName: 'Team', width: 130, filter: { ariaLabel: 'Filter colleagues by team' } }
      ],
      onRegisterApi: function (api) {
        api.selection.on.rowSelectionChanged($scope, function (row) { $uibModalInstance.close(row.entity); });
      }
    };

    // ui-grid measures its width once, when it is created. Inside a modal that is still opening
    // the width is wrong, so create the grid only after the modal is on screen.
    $uibModalInstance.rendered.then(function () { vm.gridReady = true; });

    vm.cancel = function () { $uibModalInstance.dismiss('cancel'); };
  }]);
