import AppKit
import WebKit

// The Mac's own WebKit keeps a page that left the site in its real back/forward cache, connection and all.
// Run by the .mjs beside this file, which serves both builds.
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let base = CommandLine.arguments[1]
let entry = CommandLine.arguments[2]
let version = "/notebook/coconut/coconut-v2"
let elsewhere = base.replacingOccurrences(of: "127.0.0.1", with: "localhost")
let field = "document.querySelector('textarea[aria-label=\"Recipe name\"]')"
let newer = "[...document.scripts].some((s) => s.getAttribute('src') === '\(entry)') && document.querySelector('.shell') !== null"
let waiting = "document.querySelector('.app-boot')?.textContent === 'Close other Sprinkles tabs to finish updating.'"

var passes = 0
var failures = 0
func check(_ ok: Bool, _ line: String, _ seen: String = "") {
  if ok { passes += 1 } else { failures += 1 }
  print(ok ? "PASS \(line)" : "FAIL \(line) | \(seen)")
}

final class Loads: NSObject, WKNavigationDelegate {
  var done: CheckedContinuation<Void, Never>?
  func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) { done?.resume(); done = nil }
}
func nap(_ ms: UInt64) async { try? await Task.sleep(nanoseconds: ms * 1_000_000) }

@MainActor final class Window {
  let view: WKWebView
  let loads = Loads()
  let window: NSWindow
  init(_ store: WKWebsiteDataStore) {
    let configuration = WKWebViewConfiguration()
    configuration.websiteDataStore = store
    let frame = NSRect(x: 0, y: 0, width: 1366, height: 1024)
    view = WKWebView(frame: frame, configuration: configuration)
    window = NSWindow(contentRect: frame.offsetBy(dx: -5000, dy: 0), styleMask: [.borderless], backing: .buffered, defer: false)
    window.contentView = view
    window.orderBack(nil)
    view.navigationDelegate = loads
  }
  func go(_ address: String) async {
    await withCheckedContinuation { next in
      loads.done = next
      view.load(URLRequest(url: URL(string: address)!))
    }
  }
  func js(_ body: String) async -> String {
    do { return "\(try await view.callAsyncJavaScript(body, arguments: [:], in: nil, contentWorld: .page) ?? "nil")" } catch { return "ERR \(error)" }
  }
  func until(_ test: String, _ ms: Int = 6000) async -> Bool {
    for _ in 0..<(ms / 50) {
      if await js("return (\(test)) ? 'yes' : 'no'") == "yes" { return true }
      await nap(50)
    }
    return false
  }
}

enum Scene: String, CaseIterable {
  case typedBefore = "typed, cached before the newer opens"
  case typedWaiting = "typed, cached while the newer waits"
  case untouched = "untouched, cached before the newer opens"
}

Task { @MainActor in
  for scene in Scene.allCases {
    let name = scene.rawValue
    _ = await Window(.nonPersistent()).go(base + "/__old")
    let store = WKWebsiteDataStore.nonPersistent()
    let a = Window(store)
    let b = Window(store)
    await a.go(base + version)
    let rename = "[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Rename')"
    _ = await a.until("\(rename) !== undefined")
    await nap(500)
    _ = await a.js("\(rename).click(); return 1")
    _ = await a.until("\(field) !== null")
    let was = await a.js("return \(field).value")
    if scene != .untouched {
      _ = await a.js("const el = \(field); el.focus(); el.setSelectionRange(el.value.length, el.value.length); document.execCommand('insertText', false, ' xyz'); return 1")
    }
    _ = await a.js("globalThis.__same = 1; return 1")
    await nap(300)
    if scene == .typedWaiting {
      _ = await Window(.nonPersistent()).go(base + "/__new")
      await b.go(base + "/notebook")
      await nap(1500)
      let held = await a.js("return \(field)?.value ?? 'no form'")
      let waits = await b.until(waiting, 100)
      check(held == was + " xyz" && waits, "\(name): the old window holds and the newer one waits", "\(held), newer waits \(waits)")
      await a.go(elsewhere + "/privacy")
    } else {
      await a.go(elsewhere + "/privacy")
      _ = await Window(.nonPersistent()).go(base + "/__new")
      await b.go(base + "/notebook")
    }
    let from = Date()
    let opened = await b.until(newer, 5000)
    let ms = Int(Date().timeIntervalSince(from) * 1000)
    check(opened && ms < 1500, "\(name): the newer window opens", "opened \(opened) after \(ms) ms")
    a.view.goBack()
    await nap(2500)
    if scene != .untouched {
      let same = await a.js("return globalThis.__same ?? 0")
      let words = await a.js("return \(field)?.value ?? 'no form'")
      check(same == "1" && words == was + " xyz", "\(name): Back shows the same page with its words", "same page \(same), \(words)")
    }
  }
  print(failures == 0 ? "PROBE PASS \(passes) checks" : "PROBE FAIL \(failures) lines, \(passes) passed")
  exit(failures == 0 ? 0 : 1)
}
app.run()
