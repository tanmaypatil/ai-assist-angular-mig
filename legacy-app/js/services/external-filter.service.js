// externalFilterService: turns what the user does in a ui-grid header (sorting, column filters)
// into query parameters, so the SERVER sorts and filters. Used by every grid with server-side data.
//
// A column takes part when its columnDef names the server's field:
//   { field: 'type', serverField: 'type', serverMatch: 'equals' }   exact match (dropdown filters)
//   { field: 'reason', serverField: 'reason' }                      "contains" match (text filters)
angular.module('leaveApp').factory('externalFilterService', ['$timeout', function ($timeout) {
  var TYPING_PAUSE_MS = 300;   // wait until the user stops typing before asking the server

  // The server reads a "contains" filter as a regular expression, so characters that are
  // special there must be escaped: a user typing "(" means the character "(".
  function escapeForServer(text) { return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // options.defaultSort: [{ field: 'createdAt', direction: 'desc' }, ...], used until the user sorts.
  function create(options) {
    var sort = options.defaultSort;
    var filters = {};              // e.g. { type: 'Casual', reason_like: 'family' }
    var typingTimer = null;

    function readSort(sortColumns) {
      if (sortColumns.length === 0) { sort = options.defaultSort; return; }
      sort = sortColumns.map(function (column) {
        return { field: column.colDef.serverField, direction: column.sort.direction };
      });
      // Rows with equal values need a fixed order, or they could jump between pages.
      sort.push({ field: 'id', direction: 'asc' });
    }

    function readFilters(columns) {
      filters = {};
      columns.forEach(function (column) {
        var term = column.filters[0] && column.filters[0].term;
        var serverField = column.colDef.serverField;
        if (!term || !serverField) { return; }
        if (column.colDef.serverMatch === 'equals') {
          filters[serverField] = term;
        } else {
          filters[serverField + '_like'] = escapeForServer(term);
        }
      });
    }

    // Call once from the grid's onRegisterApi.
    // onSort() runs after the sort order changed, onFilter() after the filters changed.
    function connect(scope, gridApi, onSort, onFilter) {
      gridApi.core.on.sortChanged(scope, function (grid, sortColumns) {
        readSort(sortColumns);
        onSort();
      });
      gridApi.core.on.filterChanged(scope, function () {
        $timeout.cancel(typingTimer);
        typingTimer = $timeout(function () {
          readFilters(gridApi.grid.columns);
          onFilter();
        }, TYPING_PAUSE_MS);
      });
      scope.$on('$destroy', function () { $timeout.cancel(typingTimer); });
    }

    // The query parameters for the server: sort order plus filters.
    function params() {
      var sortParams = {
        _sort: sort.map(function (s) { return s.field; }).join(','),
        _order: sort.map(function (s) { return s.direction; }).join(',')
      };
      return angular.extend(sortParams, filters);
    }

    function hasFilters() { return Object.keys(filters).length > 0; }

    return { connect: connect, params: params, hasFilters: hasFilters };
  }

  return { create: create };
}]);
