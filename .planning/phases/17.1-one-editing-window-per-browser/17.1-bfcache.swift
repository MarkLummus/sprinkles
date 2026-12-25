// Phase 17.1: the app in WebKit's real back/forward cache, which Playwright's WebKit has turned off. Two WKWebViews
// over one data store are two windows of one browser. Run by 17.1-bfcache.mjs, which serves the build and compiles
// this file; the address of the build is the one argument. The Mac's WebKit, not the iPad's.
import AppKit
import WebKit

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let base = CommandLine.arguments[1]
let page = "/notebook/coconut/coconut-v2"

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
  func press(_ name: String) async {
    _ = await until("[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '\(name)')")
    _ = await js("[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '\(name)')?.click(); return 1")
  }
  func type(_ words: String) async {
    _ = await until(why)
    _ = await js("const el = \(why); el.focus(); el.setSelectionRange(el.value.length, el.value.length); document.execCommand('insertText', false, '\(words)'); return 1")
    await nap(600)
  }
  func words() async -> String { await js("return \(why)?.value ?? 'no form'") }
}

let why = "document.querySelector('textarea[aria-label=\"Why\"]')"
let notice = "document.querySelector('.sc-ask__words')?.textContent ?? ''"
nonisolated(unsafe) var passed = 0
nonisolated(unsafe) var failed = 0
func check(_ ok: Bool, _ line: String, _ seen: String = "") {
  if ok { passed += 1 } else { failed += 1 }
  print("\(ok ? "PASS" : "FAIL") \(line)\(ok || seen.isEmpty ? "" : " | \(seen)")")
}

Task { @MainActor in
  for scene in ["nobody", "still open", "closed"] {
    let store = WKWebsiteDataStore.nonPersistent()
    let a = Window(store)
    let b = Window(store)
    await a.go(base + page)
    await a.press("Next version")
    await a.type("kept words")
    _ = await a.js("window.probeMark = 1; return 1")
    await a.go(base.replacingOccurrences(of: "127.0.0.1", with: "localhost") + "/privacy")
    if scene != "nobody" {
      await b.go(base + page)
      check(await b.until("\(why)?.value === 'kept words'"), "\(scene): a page in the cache holds nobody up, and its words open in the other window", await b.words())
      await b.type(" and more")
      if scene == "closed" { await b.go(base + "/privacy"); await nap(300) }
    }
    a.view.goBack()
    _ = await a.until("location.pathname === '\(page)'")
    await nap(1500)
    check(await a.js("return window.probeMark ?? 0") == "1", "\(scene): Back shows the page out of the cache, not a fresh one")
    let words = await a.words()
    let said = await a.js("return \(notice)")
    if scene == "nobody" {
      check(words == "kept words" && said.isEmpty, "\(scene): the form goes on as it was, and nothing is said", "\(words) | \(said)")
      check(await a.js("return (await navigator.locks.query()).held.some((lock) => lock.name === 'sprinkles-pen:versions:coconut-v2') ? 'yes' : 'no'") == "yes", "\(scene): and a change from another device still waits for it: its pen lock is held")
      await a.type(" again")
      await b.go(base + page)
      check(await b.until("(\(notice)).startsWith('Sprinkles is being used in another window.')"), "\(scene): and it holds the place again", await b.js("return \(notice)"))
    } else {
      check(words == "no form", "\(scene): the form has closed", words)
      check(scene == "closed" ? said.isEmpty : said == "Sprinkles is now being used in another window. Your draft is kept.", "\(scene): \(scene == "closed" ? "nothing is said" : "the notice says so")", said)
      let row = await a.js("""
        return await new Promise((resolve) => { const open = indexedDB.open('sprinkles'); open.onsuccess = () => {
        const read = open.result.transaction('drafts').objectStore('drafts').get('coconut-v2');
        read.onsuccess = () => { open.result.close(); resolve(read.result?.payload.reason ?? 'no draft'); }; }; })
        """)
      check(row == "kept words and more", "\(scene): the stored draft is the other window's", row)
    }
  }
  print(failed == 0 ? "PROBE PASS \(passed) checks" : "PROBE FAIL \(failed) lines, \(passed) passed")
  exit(failed == 0 ? 0 : 1)
}
app.run()
