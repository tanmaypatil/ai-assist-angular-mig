// Business rules for leave requests, kept in one place. All dates are 'YYYY-MM-DD' strings.
angular.module('leaveApp').factory('LeaveRules', [function () {
  var DAY = 864e5;

  function toTime(isoDate) {
    var p = isoDate.split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }

  // Monday to Friday between from and to, both included. Weekends do not count.
  function workingDays(from, to) {
    if (!from || !to || to < from) { return 0; }
    var count = 0;
    for (var t = toTime(from); t <= toTime(to); t += DAY) {
      var day = new Date(t).getUTCDay();
      if (day !== 0 && day !== 6) { count++; }
    }
    return count;
  }

  // Saturday or Sunday? (getUTCDay: 0 = Sunday, 6 = Saturday)
  function isWeekend(isoDate) {
    var day = new Date(toTime(isoDate)).getUTCDay();
    return day === 0 || day === 6;
  }

  // Local calendar date of a Date object, as 'YYYY-MM-DD'.
  function toIso(date) {
    if (!date) { return null; }
    var m = date.getMonth() + 1, d = date.getDate();
    return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
  }

  function todayIso() { return toIso(new Date()); }

  // Two date ranges overlap when neither ends before the other starts.
  function overlaps(aFrom, aTo, bFrom, bTo) { return aFrom <= bTo && bFrom <= aTo; }

  // Approvals worklist: a request waiting more than 5 days is overdue; 3 days or more is a long leave.
  var OVERDUE_AFTER_DAYS = 5;
  var LONG_LEAVE_DAYS = 3;

  function daysWaiting(createdAt) {
    var submittedOn = toIso(new Date(createdAt));
    return Math.round((toTime(todayIso()) - toTime(submittedOn)) / DAY);
  }
  function isOverdue(createdAt) { return daysWaiting(createdAt) > OVERDUE_AFTER_DAYS; }
  function isLongLeave(days) { return days >= LONG_LEAVE_DAYS; }

  return {
    daysWaiting: daysWaiting, isOverdue: isOverdue, isLongLeave: isLongLeave,
    workingDays: workingDays, isWeekend: isWeekend, toIso: toIso, todayIso: todayIso, overlaps: overlaps
  };
}]);
