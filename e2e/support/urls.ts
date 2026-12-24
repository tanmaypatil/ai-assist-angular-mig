/**
 * Screen addresses.
 *
 * The leave app uses hash URLs, as our real ui-router 0.2 apps do: the screen's path comes
 * after "#", for example http://localhost:8080/#/employees/E1004.
 * Tests always open screens through appUrl(), so if the URL style ever changes, only this
 * file changes. URL checks (toHaveURL(/\/employees\/E1004$/)) work with both styles.
 */
const HASH_PREFIX = '/#';

export function appUrl(path: string): string {
  return HASH_PREFIX + path;      // '/apply?page=2'  becomes  '/#/apply?page=2'
}

/** The href a link inside the app has for a screen, for example '#/employees/E1004'. */
export function linkHref(path: string): string {
  return '#' + path;
}
