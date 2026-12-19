// Page frame: the "Signed in as" switcher and the collapsed state of the left menu.
angular.module('leaveApp').controller('ShellController', ['$rootScope', 'UserService',
  function ($rootScope, UserService) {
    var shell = this;
    shell.employees = [];

    UserService.ready().then(function (user) {
      shell.employees = UserService.all();
      shell.selectedUserId = user.id;
    });

    shell.userLabel = function (e) {
      return e.name + ' (' + e.id + ')' + (e.role === 'supervisor' ? ', supervisor' : '');
    };

    shell.switchUser = function () { UserService.setCurrent(shell.selectedUserId); };

    shell.navCollapsed = function () { return !!$rootScope.navCollapsed; };
  }]);
