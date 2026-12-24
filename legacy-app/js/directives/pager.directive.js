// Reusable pager: "Showing 6-10 of 23", Previous, page numbers, Next.
// <pager page="vm.page" total="vm.total" page-size="5" test-id="approvals-pager" on-change="vm.goToPage(page)"></pager>
angular.module('leaveApp').directive('pager', [function () {
  return {
    restrict: 'E',
    // '=' bindings: AngularJS 1.4 has no one-way '<' binding.
    scope: { page: '=', total: '=', pageSize: '=', testId: '@', onChange: '&' },
    templateUrl: 'views/partials/pager.html',
    link: function (scope) {
      function rebuild() {
        scope.pageCount = Math.max(1, Math.ceil((scope.total || 0) / scope.pageSize));
        scope.first = scope.total ? (scope.page - 1) * scope.pageSize + 1 : 0;
        scope.last = Math.min(scope.page * scope.pageSize, scope.total || 0);
        scope.pages = [];
        for (var i = 1; i <= scope.pageCount; i++) { scope.pages.push(i); }
      }
      scope.go = function (p) {
        if (p < 1 || p > scope.pageCount || p === scope.page) { return; }
        scope.onChange({ page: p });
      };
      scope.$watchGroup(['page', 'total', 'pageSize'], rebuild);
    }
  };
}]);
