// Phase 15 (OFFL-03, D-09, D-11, 15-RESEARCH Q6): is this a Safari tab, and is the device an iPad or an
// iPhone? Pure functions over values passed in, with no import, so they test under node. readDevice is the
// one place that touches the browser.
//
// Safari is Apple's vendor with both Version/ and Safari/ in the user agent. An in-app web view carries
// no Safari/ token, and every iOS browser reports Apple's vendor, so the named browsers (Chrome, Firefox,
// Edge, Opera, the Google app and DuckDuckGo) are refused by their own tokens. A Home Screen app is
// standalone, so it is never a Safari tab. An iPad in desktop-class mode reports itself as a Mac
// (platform MacIntel, no iPad in the user agent) and is told apart by its touch points; the spike read
// five on the iPad and none on the Mac (15-SPIKE.md, "What the iPad's Safari tab and Home Screen app say
// about themselves").

const APPLE_VENDOR = 'Apple Computer, Inc.';
const OTHER_BROWSERS = /CriOS|FxiOS|EdgiOS|OPiOS|GSA|DuckDuckGo|Chrome\/|Chromium/;

// matchMedia is bound when taken from the window: calling it detached throws "Illegal invocation".
export function readDevice(nav = globalThis.navigator, matchMedia = globalThis.matchMedia?.bind(globalThis)) {
  let displayStandalone = false;
  try {
    displayStandalone = typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches === true;
  } catch {
    displayStandalone = false;
  }
  return {
    ua: nav?.userAgent ?? '',
    platform: nav?.platform ?? '',
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
    vendor: nav?.vendor ?? '',
    standalone: nav?.standalone === true || displayStandalone,
  };
}

export function isSafariTab(device) {
  return (
    device.vendor === APPLE_VENDOR &&
    device.ua.includes('Version/') &&
    device.ua.includes('Safari/') &&
    !OTHER_BROWSERS.test(device.ua) &&
    !device.standalone
  );
}

export function iosDevice(device) {
  if (device.ua.includes('iPad') || (device.platform === 'MacIntel' && device.maxTouchPoints > 1)) return 'ipad';
  if (device.ua.includes('iPhone')) return 'iphone';
  return null;
}

export function isIosSafariTab(device) {
  return isSafariTab(device) && iosDevice(device) !== null;
}
