// Leave Manager: a deliberately classic AngularJS 1.4 app, built on the same stack as our real
// legacy apps (ui-router 0.2, angular-ui-bootstrap, ui-grid, jQuery), used as the source of the migration.
angular.module('leaveApp', ['ui.router'])
  // Relative path: the web server in front of the app forwards /api to this app's own API.
  .constant('API_BASE', '/api')
  .constant('PAGE_SIZE', 5);
