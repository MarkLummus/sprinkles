// Phase 15 (OFFL-03, D-09, D-11, 15-RESEARCH Q6, threat T-15-45): the device reading, in the node
// environment. The Mac and the iPad are the user agents, platforms and touch points Mark's runs pasted
// (15-SPIKE.md "Runs", each labelled with its row id); the iPhone and the other iOS browsers are
// research's examples, as the spike ran none of them (phone work deferred).
import { describe, it, expect } from 'vitest';
import { readDevice, isSafariTab, isIosSafariTab, iosDevice } from './safariTab.js';

const APPLE = 'Apple Computer, Inc.';
const GOOGLE = 'Google Inc.';

// check-spike-mac: Safari on the Mac, a tab.
const MAC_SAFARI = {
  ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15',
  platform: 'MacIntel',
  maxTouchPoints: 0,
  vendor: APPLE,
  standalone: false,
};
// check-spike-ipad-tab: Safari on the iPad, a tab. It reports itself as a Mac; only the touch points differ.
const IPAD_SAFARI = { ...MAC_SAFARI, maxTouchPoints: 5 };
// check-spike-ipad-home-screen: the iPad's Home Screen app (standalone true).
const IPAD_HOME_SCREEN = { ...IPAD_SAFARI, standalone: true };
// An iPhone's Safari tab: not run in the spike (phone work deferred); the user agent is Safari's own form.
const IPHONE_SAFARI = {
  ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  platform: 'iPhone',
  maxTouchPoints: 5,
  vendor: APPLE,
  standalone: false,
};
// Chrome on the Mac: Google's vendor, a Chrome/ token.
const MAC_CHROME = {
  ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  platform: 'MacIntel',
  maxTouchPoints: 0,
  vendor: GOOGLE,
  standalone: false,
};
// Other iOS browsers all report Apple's vendor, so only their own tokens tell them from Safari.
const iosBrowser = (ua) => ({ ...IPHONE_SAFARI, ua });
const CRIOS = iosBrowser(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.6723.37 Mobile/15E148 Safari/604.1',
);
const FXIOS = iosBrowser(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/131.0 Mobile/15E148 Safari/605.1.15',
);
const EDGIOS = iosBrowser(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 EdgiOS/130.0.2849.80 Mobile/15E148 Safari/605.1.15',
);
const OPIOS = iosBrowser(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1 OPiOS/16.0.15.124050',
);
const GSA = iosBrowser(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) GSA/330.0.664589264 Mobile/15E148 Safari/604.1',
);
const DUCKDUCKGO = iosBrowser(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15',
);
// An in-app web view: Apple's vendor, Mobile/, and neither Version/ nor Safari/.
const IN_APP_WEB_VIEW = iosBrowser(
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
);
// The same on the iPad, in desktop-class mode: a Mac's words with no Safari/ token.
const IPAD_IN_APP_WEB_VIEW = {
  ...IPAD_SAFARI,
  ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)',
};

describe('isSafariTab', () => {
  it('is true for the Mac Safari tab (check-spike-mac)', () => {
    expect(isSafariTab(MAC_SAFARI)).toBe(true);
  });

  it('is true for the iPad Safari tab (check-spike-ipad-tab)', () => {
    expect(isSafariTab(IPAD_SAFARI)).toBe(true);
  });

  it('is true for an iPhone Safari tab', () => {
    expect(isSafariTab(IPHONE_SAFARI)).toBe(true);
  });

  it('is false for each of them when standalone (a Home Screen app, check-spike-ipad-home-screen)', () => {
    expect(isSafariTab(IPAD_HOME_SCREEN)).toBe(false);
    expect(isSafariTab({ ...MAC_SAFARI, standalone: true })).toBe(false);
    expect(isSafariTab({ ...IPHONE_SAFARI, standalone: true })).toBe(false);
  });

  it('is false for Chrome on the Mac (Google vendor)', () => {
    expect(isSafariTab(MAC_CHROME)).toBe(false);
  });

  it('is false for Chrome with Apple vendor and a Safari/ token (the Chrome/ token alone refuses it)', () => {
    expect(isSafariTab({ ...MAC_CHROME, vendor: APPLE })).toBe(false);
  });

  it('is false for Chromium', () => {
    expect(isSafariTab({ ...MAC_CHROME, vendor: APPLE, ua: MAC_SAFARI.ua + ' Chromium/140.0' })).toBe(false);
  });

  it('is false for each other iOS browser, though each reports Apple\'s vendor', () => {
    for (const [name, device] of Object.entries({ CriOS: CRIOS, FxiOS: FXIOS, EdgiOS: EDGIOS, OPiOS: OPIOS, GSA, DuckDuckGo: DUCKDUCKGO })) {
      expect(device.vendor, name).toBe(APPLE);
      expect(isSafariTab(device), name).toBe(false);
    }
  });

  it('is false for an in-app web view: no Safari/ token', () => {
    expect(isSafariTab(IN_APP_WEB_VIEW)).toBe(false);
    expect(isSafariTab(IPAD_IN_APP_WEB_VIEW)).toBe(false);
  });

  it('is false for a web view with Version/ and no Safari/ token', () => {
    expect(isSafariTab({ ...IPHONE_SAFARI, ua: IPHONE_SAFARI.ua.replace(' Safari/604.1', '') })).toBe(false);
    expect(isSafariTab({ ...MAC_SAFARI, ua: MAC_SAFARI.ua.replace(' Safari/605.1.15', '') })).toBe(false);
  });

  it("is false for Safari's own user agent without Apple's vendor", () => {
    expect(isSafariTab({ ...MAC_SAFARI, vendor: GOOGLE })).toBe(false);
    expect(isSafariTab({ ...MAC_SAFARI, vendor: '' })).toBe(false);
  });

  it('is false for a user agent with Safari/ but no Version/ and for the empty device', () => {
    expect(isSafariTab({ ...MAC_SAFARI, ua: MAC_SAFARI.ua.replace('Version/27.2 ', '') })).toBe(false);
    expect(isSafariTab(readDevice({}, null))).toBe(false);
  });
});

describe('iosDevice and isIosSafariTab', () => {
  it('reads the iPad as an iPad, though it reports a Mac, by its touch points', () => {
    expect(iosDevice(IPAD_SAFARI)).toBe('ipad');
    expect(isIosSafariTab(IPAD_SAFARI)).toBe(true);
  });

  it('reads an iPad that says iPad in its user agent as an iPad', () => {
    expect(iosDevice({ ...IPAD_SAFARI, platform: 'iPad', maxTouchPoints: 0, ua: IPHONE_SAFARI.ua.replace('iPhone', 'iPad') })).toBe('ipad');
  });

  it('reads the iPhone as an iPhone', () => {
    expect(iosDevice(IPHONE_SAFARI)).toBe('iphone');
    expect(isIosSafariTab(IPHONE_SAFARI)).toBe(true);
  });

  it('reads the Mac as neither: no touch points', () => {
    expect(iosDevice(MAC_SAFARI)).toBeNull();
    expect(isIosSafariTab(MAC_SAFARI)).toBe(false);
  });

  it('does not read a Mac with one touch point as an iPad (more than one is needed)', () => {
    expect(iosDevice({ ...MAC_SAFARI, maxTouchPoints: 1 })).toBeNull();
  });

  it('is not an iOS Safari tab in a Home Screen app, in Chrome, in another iOS browser or in an in-app web view', () => {
    expect(isIosSafariTab(IPAD_HOME_SCREEN)).toBe(false);
    expect(isIosSafariTab({ ...IPAD_SAFARI, vendor: GOOGLE, ua: MAC_CHROME.ua })).toBe(false);
    expect(isIosSafariTab(CRIOS)).toBe(false);
    expect(isIosSafariTab(IN_APP_WEB_VIEW)).toBe(false);
  });
});

describe('readDevice', () => {
  const nav = {
    userAgent: IPAD_SAFARI.ua,
    platform: 'MacIntel',
    maxTouchPoints: 5,
    vendor: APPLE,
  };

  it('reads the values the functions use', () => {
    expect(readDevice(nav, () => ({ matches: false }))).toEqual(IPAD_SAFARI);
  });

  it('reads standalone from navigator.standalone', () => {
    expect(readDevice({ ...nav, standalone: true }, () => ({ matches: false })).standalone).toBe(true);
    expect(readDevice({ ...nav, standalone: false }, () => ({ matches: false })).standalone).toBe(false);
  });

  it('reads standalone from the display-mode media query', () => {
    const asked = [];
    const device = readDevice(nav, (query) => {
      asked.push(query);
      return { matches: true };
    });
    expect(device.standalone).toBe(true);
    expect(asked).toEqual(['(display-mode: standalone)']);
  });

  it('is not standalone when matchMedia is missing or throws', () => {
    expect(readDevice(nav, null).standalone).toBe(false);
    expect(
      readDevice(nav, () => {
        throw new Error('no');
      }).standalone,
    ).toBe(false);
  });

  it('reads an empty device from a missing navigator', () => {
    expect(readDevice(null, null)).toEqual({ ua: '', platform: '', maxTouchPoints: 0, vendor: '', standalone: false });
  });
});
