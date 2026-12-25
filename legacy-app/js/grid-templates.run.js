// ui-grid 3.1 draws its select boxes and tree buttons as plain <div>s, and ui-bootstrap's tooltip
// has no role. Screen readers and tests cannot recognise them. These replacements keep the
// libraries' behaviour and add a role, a label or a test ID. A grid names its rows with the gridOptions.rowLabel function.
angular.module('leaveApp').run(['$templateCache', function ($templateCache) {
  $templateCache.put('ui-grid/selectionRowHeaderButtons',
    '<div class="ui-grid-selection-row-header-buttons ui-grid-icon-ok" role="checkbox" tabindex="0" ' +
    '     ng-class="{\'ui-grid-row-selected\': row.isSelected}" ' +
    '     aria-checked="{{ !!row.isSelected }}" aria-label="Select {{ grid.options.rowLabel(row.entity) }}" ' +
    '     data-testid="select-{{ grid.options.rowLabel(row.entity) }}" ' +
    '     ng-click="selectButtonClick(row, $event)">&nbsp;</div>');

  $templateCache.put('ui-grid/selectionSelectAllButtons',
    '<div class="ui-grid-selection-row-header-buttons ui-grid-icon-ok" ng-class="{\'ui-grid-all-selected\': grid.selection.selectAll}"' +
    ' role="checkbox" aria-checked="{{ !!grid.selection.selectAll }}" aria-label="Select all" ng-click="headerButtonClick($event)"></div>');

  $templateCache.put('ui-grid/treeBaseExpandAllButtons',
    '<div class="ui-grid-tree-base-row-header-buttons" role="button" tabindex="0" aria-label="Show or hide everything"' +
    '     data-testid="org-toggle-all" aria-expanded="{{ !!grid.treeBase.expandAll }}"' +
    '     ng-class="{\'ui-grid-icon-minus-squared\': grid.treeBase.numberLevels > 0 && grid.treeBase.expandAll,' +
    '                \'ui-grid-icon-plus-squared\': grid.treeBase.numberLevels > 0 && !grid.treeBase.expandAll}"' +
    '     ng-click="headerButtonClick($event)"></div>');

  $templateCache.put('ui-grid/treeBaseRowHeaderButtons',
    '<div class="ui-grid-tree-base-row-header-buttons" ng-class="{\'ui-grid-tree-base-header\': row.treeLevel > -1}">' +
    '  <span ng-if="row.treeNode.children.length" role="button" tabindex="0" ' +
    '        aria-expanded="{{ row.treeNode.state === \'expanded\' }}" ' +
    '        aria-label="Show or hide {{ grid.options.rowLabel(row.entity) }}" ' +
    '        data-testid="toggle-{{ row.entity.id }}" ng-click="treeButtonClick(row, $event)" ' +
    '        ng-style="{\'padding-left\': grid.options.treeIndent * row.treeLevel + \'px\'}">' +
    '    <i ng-class="row.treeNode.state === \'expanded\' ? \'ui-grid-icon-minus-squared\' : \'ui-grid-icon-plus-squared\'"></i>' +
    '  </span>' +
    '</div>');

  $templateCache.put('uib/template/tooltip/tooltip-popup.html',
    '<div class="tooltip-arrow"></div>' +
    '<div class="tooltip-inner" role="tooltip" ng-bind="content"></div>');
}]);
