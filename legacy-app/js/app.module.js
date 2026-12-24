// Leave Manager: a deliberately classic AngularJS 1.4 app, built on the same stack as our real
// legacy apps (ui-router 0.2, angular-ui-bootstrap, ui-grid, jQuery), used as the source of the migration.
angular.module('leaveApp', [
  'ui.router',
  'ngMessages',
  'ui.bootstrap',                 // date picker, accordion, modal, tooltip
  'ui.grid', 'ui.grid.autoResize', 'ui.grid.selection', 'ui.grid.exporter', 'ui.grid.saveState',
  'ui.grid.resizeColumns', 'ui.grid.moveColumns', 'ui.grid.infiniteScroll',
  'ui.grid.edit', 'ui.grid.rowEdit', 'ui.grid.treeView'
])
  // Relative path: the web server in front of the app forwards /api to this app's own API.
  .constant('API_BASE', '/api')
  .constant('PAGE_SIZE', 5)
  .constant('SCROLL_PAGE_SIZE', 20)       // rows fetched at a time by a grid that loads while scrolling
  .constant('TEAMS', ['Platform', 'Payments', 'Cards', 'Lending', 'Risk', 'Data']);
