/*
 * Lists what an AngularJS application consists of. It only reads files; it changes nothing.
 *
 *   node tools/discover-angularjs.mjs path/to/old-app > docs/migration/inventory.md
 *
 * It searches the text of the code, so treat the numbers as a starting point, not as proof.
 * It needs Node.js only, no packages, and runs on Windows, macOS and Linux.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const appFolder = process.argv[2];
if (!appFolder) {
  console.error('Usage: node tools/discover-angularjs.mjs path/to/old-app');
  process.exit(1);
}

const SKIPPED_FOLDERS = ['node_modules', 'bower_components', 'dist', 'build', 'target', 'vendor', 'lib', '.git', 'coverage'];
const READ_EXTENSIONS = ['.js', '.ts', '.html', '.htm', '.jsp', '.cshtml'];
const LARGEST_OWN_FILE = 500_000;   // bytes; anything larger is almost always a library

// What to look for in the code: [name in the report, pattern].
const BUILDING_BLOCKS = [
  ['Modules', /\.module\(\s*['"]([^'"]+)['"]\s*,\s*\[/g],
  ['Routes and states', /(?:\.state\(\s*|\.when\(\s*)['"]([^'"]+)['"]/g],
  ['Controllers', /\.controller\(\s*['"]([^'"]+)['"]/g],
  ['Services and factories', /\.(?:service|factory|provider)\(\s*['"]([^'"]+)['"]/g],
  ['Directives and components', /\.(?:directive|component)\(\s*['"]([^'"]+)['"]/g],
  ['Filters', /\.filter\(\s*['"]([^'"]+)['"]\s*,\s*(?:\[|function)/g],
];

const POINTS_TO_CHECK = [
  ['$rootScope events ($broadcast, $emit, $on)', /\$(?:broadcast|emit|on)\(/g],
  ['$watch, $watchCollection, $watchGroup', /\$watch(?:Collection|Group)?\(/g],
  ['$timeout and $interval', /\$(?:timeout|interval)\(/g],
  ['jQuery used directly', /(?:\$|jQuery)\(\s*['"#.]|angular\.element\(/g],
  ['HTTP calls ($http, $resource, Restangular)', /\$http\b[.(]|\$resource\(|Restangular\./g],
  ['HTTP interceptors', /interceptors\.push/g],
  ['Browser storage', /(?:localStorage|sessionStorage|\$cookies|\$cookieStore)\b/g],
  ['Changed library templates ($templateCache.put, decorator)', /\$templateCache\.put\(|\.decorator\(/g],
  ['HTML written by code (ng-bind-html, $sce, $compile)', /ng-bind-html|\$sce\.|\$compile\(/g],
  ['ng-model-options', /ng-model-options/g],
  ['Keyboard handlers', /ng-key(?:down|up|press)|\.key(?:down|up|press)\(/g],
  ['Translations', /\$translate|\|\s*translate\b/g],
];

// Libraries that give users behaviour the application's own code never mentions.
const WIDGETS = [
  ['ui-grid', /ui-grid|uiGrid/g],
  ['ng-grid / ngTable / smart-table', /ng-grid=|ng-table|st-table/g],
  ['AG Grid', /ag-grid|agGrid/g],
  ['Kendo UI', /kendo-/g],
  ['Bootstrap dialogs', /\$uibModal|\$modal\b|\.modal\(|data-toggle=["']modal/g],
  ['Bootstrap collapse, dropdown, tabs (data-toggle)', /data-toggle=["'](?!modal)/g],
  ['ui-bootstrap widgets (uib-*)', /\buib-[a-z-]+/g],
  ['Date pickers', /datepicker|datetimepicker/gi],
  ['ui-select, select2, typeahead', /ui-select|select2|typeahead/g],
  ['File upload', /ngf-select|file-upload|type=["']file/g],
  ['Charts', /highcharts|chart\.js|nvd3|c3\.generate|d3\./gi],
  ['Angular Material (AngularJS)', /<md-[a-z-]+/g],
];

const skippedHere = [];   // reported at the top, in case one of them holds the application's own code

/** All files of the application itself, without libraries and build results. */
function listOwnFiles(folder) {
  const files = [];
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    const details = statSync(path);
    if (details.isDirectory()) {
      if (SKIPPED_FOLDERS.includes(name)) { skippedHere.push(relative(appFolder, path)); } else { files.push(...listOwnFiles(path)); }
    } else if (READ_EXTENSIONS.includes(extname(name)) && !name.includes('.min.') && details.size < LARGEST_OWN_FILE) {
      files.push(path);
    }
  }
  return files;
}

/** The files that contain the pattern, with the number of times: "views/a.html (3)". */
function whereFound(files, pattern) {
  const places = [];
  let total = 0;
  for (const file of files) {
    const count = [...file.text.matchAll(pattern)].length;
    if (count > 0) {
      total += count;
      places.push(`${file.name} (${count})`);
    }
  }
  return { total, places };
}

function printBuildingBlocks(files) {
  console.log('## Building blocks\n');
  for (const [title, pattern] of BUILDING_BLOCKS) {
    console.log(`### ${title}\n`);
    let found = 0;
    for (const file of files) {
      for (const match of file.text.matchAll(pattern)) {
        console.log(`- \`${match[1]}\` in ${file.name}`);
        found += 1;
      }
    }
    if (found === 0) { console.log('- None found'); }
    console.log('');
  }
}

function printTable(title, checks, files) {
  console.log(`## ${title}\n`);
  console.log('| What | Times | Where |\n| --- | --- | --- |');
  for (const [name, pattern] of checks) {
    const { total, places } = whereFound(files, pattern);
    if (total > 0) { console.log(`| ${name} | ${total} | ${places.join(', ')} |`); }
  }
  console.log('');
}

/** Library versions from package.json and bower.json, if the application has them. */
function printLibraries() {
  console.log('## Libraries\n');
  for (const name of ['package.json', 'bower.json']) {
    for (const folder of [appFolder, join(appFolder, '..')]) {
      let content;
      try { content = JSON.parse(readFileSync(join(folder, name), 'utf8')); } catch { continue; }   // no such file here
      console.log(`From ${name}:\n`);
      for (const [library, version] of Object.entries(content.dependencies ?? {})) { console.log(`- ${library} ${version}`); }
      console.log('');
      break;
    }
  }
}

function printScriptTags(files) {
  console.log('## Scripts loaded by the pages\n');
  for (const file of files) {
    for (const match of file.text.matchAll(/<script[^>]+src=["']([^"']+)["']/g)) { console.log(`- ${match[1]} (${file.name})`); }
  }
  console.log('');
}

const ownFiles = listOwnFiles(appFolder).map((path) => ({
  name: relative(appFolder, path).replaceAll('\\', '/'),
  text: readFileSync(path, 'utf8'),
}));
const codeFiles = ownFiles.filter((file) => !/\.(spec|test)\.[jt]s$/.test(file.name));
const lineCount = codeFiles.reduce((total, file) => total + file.text.split('\n').length, 0);

console.log(`# Inventory of ${appFolder}\n`);
console.log(`${codeFiles.length} files, ${lineCount} lines, without libraries and tests.`);
console.log(`Folders not read: ${skippedHere.join(', ') || 'none'}. Check that they hold no code of your own.\n`);
printLibraries();
printScriptTags(codeFiles);
printBuildingBlocks(codeFiles);
printTable('Widgets that bring their own behaviour', WIDGETS, codeFiles);
printTable('Points to check by hand', POINTS_TO_CHECK, codeFiles);
