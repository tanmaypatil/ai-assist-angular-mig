// Screens are ui-router states. URLs are hash URLs (#/apply), as in our real ui-router 0.2 apps.
//
// "app" is an abstract parent state: it draws the page frame (views/layout.html) and loads the
// current user once. Every screen is a child state ("app.apply" and so on) drawn inside the
// frame's <div ui-view>, so the frame stays on screen when you move between screens.
//
// Each state's data holds what the frame needs: the page title, its breadcrumb parents and
// whether only supervisors may open it. Child states inherit data from "app".
angular.module('leaveApp').config(['$stateProvider', '$urlRouterProvider',
  function ($stateProvider, $urlRouterProvider) {
    $stateProvider
      .state('app', {
        abstract: true,
        url: '',
        templateUrl: 'views/layout.html',
        resolve: {
          // Every screen waits for the current user before its controller runs.
          currentUser: ['UserService', function (UserService) { return UserService.ready(); }]
        }
      })
      .state('app.apply', {
        // Query parameters must be declared in a ui-router 0.2 URL. reloadOnSearch: false keeps
        // the controller when only the query changes (paging); the controller reloads its list.
        url: '/apply?page',
        templateUrl: 'views/apply.html', controller: 'ApplyController',
        reloadOnSearch: false,
        data: { title: 'Apply for leave', crumbs: [] }
      })
      .state('app.approvals', {
        url: '/approvals?page',
        templateUrl: 'views/approvals.html', controller: 'ApprovalsController', controllerAs: 'vm',
        reloadOnSearch: false,
        data: { title: 'Approvals', crumbs: [], supervisorOnly: true }
      })
      .state('app.employees', {
        url: '/employees?team',
        templateUrl: 'views/employees.html', controller: 'EmployeesController',
        reloadOnSearch: false,
        data: { title: 'Employees', crumbs: [] }
      })
      .state('app.employee', {
        url: '/employees/:id',
        templateUrl: 'views/employee-profile.html', controller: 'EmployeeProfileController',
        data: { title: 'Employee', crumbs: [{ label: 'Employees', path: '/employees' }] }
      })
      .state('app.calendar', {
        url: '/calendar?month&team&highlight',
        templateUrl: 'views/calendar.html', controller: 'CalendarController',
        reloadOnSearch: false,
        data: { title: 'Leave calendar', crumbs: [] }
      })
      .state('app.leaveTypes', {
        url: '/admin/leave-types',
        templateUrl: 'views/admin/leave-types.html', controller: 'LeaveTypesController', controllerAs: 'vm',
        data: { title: 'Leave types', crumbs: [], supervisorOnly: true }
      })
      .state('app.organisation', {
        url: '/admin/organisation',
        templateUrl: 'views/admin/organisation.html', controller: 'OrganisationController', controllerAs: 'vm',
        data: { title: 'Organisation', crumbs: [], supervisorOnly: true }
      });

    // Home (#/ or no hash at all) and unknown URLs go to Apply for leave.
    $urlRouterProvider.when('', '/apply');
    $urlRouterProvider.when('/', '/apply');
    $urlRouterProvider.otherwise('/apply');
  }]);
