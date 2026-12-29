// The line shown when the device's store does not open. A window still on an older build cannot open a database that a
// newer one has raised, and reloading gives it the older build again, so that case says what does help.
// Both lines are Mark's words.
export const OPEN_FAILED_LINE = 'Couldn’t open your recipes. Try reloading.';
export const NEWER_BUILD_LINE = 'A newer Sprinkles is in use in this browser. Close every Sprinkles tab and window, then open it again.';

export function openFailureLine(error) {
  return error?.name === 'VersionError' ? NEWER_BUILD_LINE : OPEN_FAILED_LINE;
}
