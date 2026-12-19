// <leave-status-badge status="leave.status"></leave-status-badge>
//
// Written in the newer AngularJS 1.5+ style, .component() with lifecycle hooks, on purpose:
// real legacy apps mix this style with the older .directive() style (see pager, side-nav),
// and the migration has to handle both.
angular.module('leaveApp').component('leaveStatusBadge', {
  bindings: { status: '<' },                       // one-way input, like @Input() in Angular
  template: '<span class="label status-badge" data-testid="status-badge" ' +
    'ng-class="$ctrl.cssClass">{{ $ctrl.status }}</span>',
  controller: [function () {
    var ctrl = this;

    function update() { ctrl.cssClass = 'status-' + (ctrl.status || '').toLowerCase(); }

    // Runs once, after the bindings are set (Angular: ngOnInit).
    ctrl.$onInit = function () { update(); };

    // Runs whenever an input changes, e.g. Pending becomes Cancelled (Angular: ngOnChanges).
    ctrl.$onChanges = function (changes) {
      if (changes.status) { update(); }
    };
  }]
});
