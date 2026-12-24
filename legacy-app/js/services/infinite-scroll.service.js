// infiniteScrollService: loads a ui-grid's rows page by page as the user scrolls down.
//
//   var scroller = infiniteScrollService.create({
//     fetchPage: function (page) { return promise of { items, total } },
//     onRows: function (rows, total) { show them }
//   });
//   scroller.connect($scope, gridApi);   // in onRegisterApi
//   scroller.restart();                  // first load, and after every sort or filter change
angular.module('leaveApp').factory('infiniteScrollService', ['$timeout', function ($timeout) {
  function create(options) {
    var gridApi = null;
    var rows = [];
    var total = 0;
    var page = 0;
    var latestRestart = 0;   // to ignore answers that arrive after a newer restart

    function hasMore() { return rows.length < total; }

    function restart() {
      latestRestart += 1;
      var thisRestart = latestRestart;
      return options.fetchPage(1).then(function (result) {
        if (thisRestart !== latestRestart) { return; }
        page = 1;
        rows = result.items;
        total = result.total;
        options.onRows(rows, total);
        // Wait until the grid has taken over the new rows, then go back to the top.
        $timeout(function () { gridApi.infiniteScroll.resetScroll(false, hasMore()); });
      });
    }

    function loadMore() {
      var thisRestart = latestRestart;
      gridApi.infiniteScroll.saveScrollPercentage();   // so the list does not jump
      return options.fetchPage(page + 1).then(function (result) {
        if (thisRestart !== latestRestart) { return; }
        page += 1;
        rows = rows.concat(result.items);
        total = result.total;
        options.onRows(rows, total);
        return gridApi.infiniteScroll.dataLoaded(false, hasMore());
      }, function () {
        gridApi.infiniteScroll.dataLoaded(false, true);   // failed: let the user scroll to try again
      });
    }

    function connect(scope, api) {
      gridApi = api;
      gridApi.infiniteScroll.on.needLoadMoreData(scope, loadMore);
    }

    return { connect: connect, restart: restart };
  }

  return { create: create };
}]);
