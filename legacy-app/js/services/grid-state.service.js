// gridStateService: remembers a grid's column widths, column order and sorting in localStorage
// (ui-grid-save-state), so the user finds the grid as they left it.
angular.module('leaveApp').factory('gridStateService', ['$timeout', function ($timeout) {
  // Call once from the grid's onRegisterApi. Returns { reset }.
  function connect(scope, gridApi, storageKey) {
    var originalState = null;

    function save() { window.localStorage.setItem(storageKey, JSON.stringify(gridApi.saveState.save())); }

    function restoreSaved() {
      var saved = window.localStorage.getItem(storageKey);
      if (saved) { gridApi.saveState.restore(scope, JSON.parse(saved)); }
    }

    // The columns exist only after the grid has drawn itself once.
    $timeout(function () {
      originalState = gridApi.saveState.save();
      restoreSaved();
      gridApi.colResizable.on.columnSizeChanged(scope, save);
      gridApi.colMovable.on.columnPositionChanged(scope, save);
      gridApi.core.on.sortChanged(scope, save);
    });

    function reset() {
      gridApi.saveState.restore(scope, originalState);
      window.localStorage.removeItem(storageKey);
    }

    return { reset: reset };
  }

  return { connect: connect };
}]);
