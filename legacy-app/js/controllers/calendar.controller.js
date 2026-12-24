// Leave calendar: a hand-built month grid (no calendar library), Monday first.
// URL keeps the state: /calendar?month=2026-03&team=Platform&highlight=L007
angular.module('leaveApp').controller('CalendarController', [
  '$scope', '$location', 'LeaveService', 'UserService', 'LeaveRules', 'TEAMS',
  function ($scope, $location, LeaveService, UserService, LeaveRules, TEAMS) {
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
      'August', 'September', 'October', 'November', 'December'];
    var DAY = 864e5;
    $scope.weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    $scope.teams = TEAMS;
    // An object, not a plain $scope.team: the accordion gives its content a scope of its own, and
    // ng-model="team" there would create a second "team" that this controller never sees.
    $scope.filter = { team: '' };
    // Not called "accordion": uib-accordion uses that name itself and would hide ours.
    $scope.panels = { filterOpen: true };
    $scope.selected = null;

    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function isoOf(t) { return new Date(t).toISOString().slice(0, 10); }

    function readMonth() {
      var m = $location.search().month;
      if (/^\d{4}-\d{2}$/.test(m || '')) { return m; }
      return LeaveRules.todayIso().slice(0, 7);
    }

    function shiftMonth(month, delta) {
      var y = +month.slice(0, 4), m = +month.slice(5, 7) - 1 + delta;
      var d = new Date(Date.UTC(y, m, 1));
      return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1);
    }

    $scope.employeeName = function (id) {
      var e = UserService.findById(id);
      return e ? e.name : id;
    };
    $scope.firstName = function (id) { return $scope.employeeName(id).split(' ')[0]; };

    function build() {
      var params = $location.search();
      $scope.month = readMonth();
      $scope.filter.team = params.team || '';
      $scope.highlight = params.highlight || null;
      var y = +$scope.month.slice(0, 4), m = +$scope.month.slice(5, 7) - 1;
      $scope.monthLabel = MONTHS[m] + ' ' + y;

      var first = Date.UTC(y, m, 1);
      var last = Date.UTC(y, m + 1, 0);
      var start = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY;   // back to Monday
      var monthStart = isoOf(first), monthEnd = isoOf(last);

      LeaveService.between(monthStart, monthEnd).then(function (leaves) {
        // Pending and approved requests, plus the one a link asked to highlight, whatever its status.
        var visible = leaves.filter(function (l) {
          var e = UserService.findById(l.empId);
          var shown = l.status === 'Pending' || l.status === 'Approved' || l.id === $scope.highlight;
          return shown && (!$scope.filter.team || (e && e.team === $scope.filter.team));
        });
        var weeks = [];
        for (var t = start; t <= last; t += 7 * DAY) {
          var week = [];
          for (var i = 0; i < 7; i++) {
            var iso = isoOf(t + i * DAY);
            week.push({
              iso: iso,
              day: +iso.slice(8, 10),
              inMonth: iso.slice(0, 7) === $scope.month,
              weekend: i >= 5,
              today: iso === LeaveRules.todayIso(),
              leaves: visible.filter(function (l) { return l.from <= iso && iso <= l.to; })
            });
          }
          weeks.push(week);
        }
        $scope.weeks = weeks;
        $scope.selected = null;
        if ($scope.highlight) {
          visible.forEach(function (l) { if (l.id === $scope.highlight) { $scope.selected = l; } });
        }
      });
    }

    $scope.prev = function () { $location.search('month', shiftMonth($scope.month, -1)).search('highlight', null); };
    $scope.next = function () { $location.search('month', shiftMonth($scope.month, 1)).search('highlight', null); };
    $scope.changeTeam = function () { $location.search('team', $scope.filter.team || null); };
    $scope.select = function (leave) { $scope.selected = leave; };
    $scope.closeDetails = function () { $scope.selected = null; };

    // ui-router keeps this screen when only the query changes (reloadOnSearch: false) and sends
    // no event for it, so watch the URL ourselves. Changes that lead to another screen are ignored.
    var screenPath = $location.path();
    $scope.$on('$locationChangeSuccess', function () {
      if ($location.path() === screenPath) { build(); }
    });
    build();
  }]);
