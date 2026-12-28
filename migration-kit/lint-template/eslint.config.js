// TEMPLATE. Lint rules that keep the migrated code easy to read and to fix by hand.
// They enforce section 8 of docs/migration/MIGRATION_GUIDE.md. Copy this file into the new app.
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

const TOO_NEW = 'Not used in this migration: see "Proven features only" in the migration guide.';

module.exports = tseslint.config(
  {
    files: ['**/*.ts'],
    extends: [eslint.configs.recommended, ...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      // Small, simple functions
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-lines-per-function': ['error', 60],
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],

      // No tricks
      'no-nested-ternary': 'error',
      'no-sequences': 'error',
      'no-param-reassign': 'error',
      '@typescript-eslint/no-unused-expressions': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': 'error',

      // Proven features only
      'no-restricted-imports': ['error', {
        paths: [
          {
            name: '@angular/core',
            importNames: ['signal', 'computed', 'effect', 'linkedSignal', 'resource', 'input', 'output', 'model'],
            message: TOO_NEW,
          },
          { name: '@angular/core/rxjs-interop', importNames: ['toSignal', 'toObservable', 'rxResource'], message: TOO_NEW },
          { name: '@angular/common/http', importNames: ['httpResource'], message: TOO_NEW },
          { name: '@angular/forms/signals', message: TOO_NEW },
        ],
      }],

      // The guide chooses constructor injection and explicit Eager change detection.
      '@angular-eslint/prefer-inject': 'off',
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended],
  },
);
