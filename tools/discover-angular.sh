#!/usr/bin/env bash
# Reports which Angular choices an app has actually made, by counting patterns in its code.
# Usage: ./tools/discover-angular.sh path/to/angular-app
# Mixed counts (some OnPush, some Eager) are themselves a finding: the decision register must pick one.
cd "${1:-.}" || exit 1
files() { grep -rlE "$1" src --include="$2" 2>/dev/null | wc -l | tr -d ' '; }
hits()  { grep -rhoE "$1" src --include="$2" 2>/dev/null | wc -l | tr -d ' '; }

echo "Angular version:        $(node -p "require('./package.json').dependencies['@angular/core']")"
echo "Components:             $(files '@Component' '*.ts')"
echo "  set to OnPush:        $(files 'ChangeDetectionStrategy.OnPush' '*.ts')"
echo "  set to Eager/Default: $(files 'ChangeDetectionStrategy.(Default|Eager)' '*.ts')"
echo "  no setting (= OnPush in v22): $(( $(files '@Component' '*.ts') - $(files 'ChangeDetectionStrategy' '*.ts') ))"
echo "zone.js in build:       $(grep -qs zone.js angular.json && echo yes || echo no)"
echo "Zoneless provider:      $(files 'provideZonelessChangeDetection' '*.ts') files"
echo "NgModules:              $(files '@NgModule' '*.ts') files"
echo "standalone: false:      $(files 'standalone: *false' '*.ts') files"
echo "Bootstrap:              $(grep -rhoE 'bootstrapModule|bootstrapApplication' src/main.ts | head -1)"
echo "Old *ngIf/*ngFor:       $(hits '\*ng(If|For|Switch)' '*.html')"
echo "New @if/@for:           $(( $(hits '@(if|for|switch) *\(' '*.html') + $(hits '@(if|for|switch) *\(' '*.ts') ))"
echo "signal() state:         $(hits '\bsignal(<[^>]*>)?\(' '*.ts')"
echo "BehaviorSubject:        $(hits 'BehaviorSubject' '*.ts')"
echo "async pipe:             $(( $(hits '\| *async' '*.html') + $(hits '\| *async' '*.ts') ))"
echo ".subscribe() calls:     $(hits '\.subscribe\(' '*.ts')"
echo "  cleaned with takeUntil(destroy\$): $(hits 'takeUntil\(this\.destroy\$\)' '*.ts')"
echo "  cleaned with takeUntilDestroyed(): $(hits 'takeUntilDestroyed\(' '*.ts')"
echo "Reactive forms:         $(files 'FormGroup|FormBuilder' '*.ts') files"
echo "ngModel bindings:       $(hits 'ngModel' '*.html')"
echo "Signal Forms:           $(files '@angular/forms/signals' '*.ts') files"
echo "httpResource/resource:  $(hits '(httpResource|\bresource)\(' '*.ts')"
echo "Interceptors:           class $(hits 'implements +HttpInterceptor' '*.ts'), functional $(hits 'HttpInterceptorFn' '*.ts')"
echo "@Input/@Output:         $(hits '@(Input|Output)\(' '*.ts')"
echo "input()/output():       $(hits '= *(input|output)(<[^>]*>)?\(' '*.ts')"
echo "Constructor injection:  $(hits 'constructor\(' '*.ts') constructors"
echo "inject():               $(hits '= *inject\(' '*.ts')"
echo "Class guards:           $(hits 'implements +Can(Activate|Deactivate|Match)' '*.ts')"
echo "Functional guards:      $(hits 'Can(Activate|Deactivate|Match)Fn' '*.ts')"
echo "Lazy routes:            $(hits 'load(Component|Children)' '*.ts')"
echo "Test runner:            $(grep -oE '"(karma|jest|vitest)"' package.json | tr '\n' ' ')"
