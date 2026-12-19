// Leave Manager: a deliberately classic AngularJS 1.8 app, used as the source of the migration.
angular.module('leaveApp', ['ngRoute'])
  // Relative path: the web server in front of the app forwards /api to this app's own API.
  .constant('API_BASE', '/api')
  .constant('PAGE_SIZE', 5);
