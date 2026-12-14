import SwiftUI
import CryptoKit
import WebKit

// One verified local document. No URL parameter, inbound script handler, remote page or phone data store shared with Safari.
@MainActor
final class GISMap: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate {
    @Published private(set) var view: WKWebView?
    @Published private(set) var ready = false
    @Published private(set) var failed = false
    @Published private(set) var following = true
    @Published private(set) var offline = true
    private let entry = URL(string: "https://gis-ios.tmar.invalid/gis")!
    private let digest = "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee"
    private var loaded = false
    private var busy = false
    private var retry = 0
    private var timeout = 0
    private var needsReset = true
    private var id: Int64?
    private var cursor: Int64 = 0
    private var sent = 0
    private var center = true

    func load() {
        view?.navigationDelegate = nil
        view?.uiDelegate = nil
        view = nil
        failed = false
        ready = false
        loaded = false
        busy = false
        timeout = 0
        needsReset = true
        guard let html = Bundle.main.url(forResource: "coordinate_converter Claude", withExtension: "html"),
              let js = Bundle.main.url(forResource: "Live", withExtension: "js"),
              let bytes = try? Data(contentsOf: html, options: .mappedIfSafe),
              bytes.count == 11576980,
              SHA256.hash(data: bytes).map({ String(format: "%02x", $0) }).joined() == digest,
              let script = try? String(contentsOf: js, encoding: .utf8) else { failed = true; return }
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        // Do not let the web recorder start another GPS session.
        let guardGPS = """
        Object.defineProperty(navigator,"geolocation",{value:undefined,configurable:false});
        """
        cfg.userContentController.addUserScript(WKUserScript(source: guardGPS, injectionTime: .atDocumentStart,
                                                             forMainFrameOnly: true))
        cfg.userContentController.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentEnd,
                                                             forMainFrameOnly: true))
        let page = WKWebView(frame: .zero, configuration: cfg)
        page.navigationDelegate = self
        page.uiDelegate = self
        page.scrollView.contentInsetAdjustmentBehavior = .never
        page.isOpaque = false
        page.allowsLinkPreview = false
        view = page
        page.load(bytes, mimeType: "text/html", characterEncodingName: "utf-8", baseURL: entry)
    }

    func webView(_ page: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let local = page === view && !loaded && action.request.url == entry &&
            action.navigationType == .other && action.targetFrame?.isMainFrame == true
        decisionHandler(local ? .allow : .cancel)
    }
    func webView(_ page: WKWebView, didFinish navigation: WKNavigation!) {
        guard page === view, !loaded, page.url == entry else { failed = true; return }
        loaded = true
    }
    func webView(_ page: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if page === view { failed = true }
    }
    func webView(_ page: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if page === view { failed = true }
    }
    func webViewWebContentProcessDidTerminate(_ page: WKWebView) {
        guard page === view else { return }
        if retry < 1 { retry += 1; load() } else { failed = true }
    }
    private func show(_ alert: UIAlertController) -> Bool {
        guard let root = view?.window?.rootViewController, root.presentedViewController == nil,
              UIApplication.shared.applicationState == .active else { return false }
        root.present(alert, animated: true)
        return true
    }
    func webView(_ page: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: "GIS Tool", message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        if !show(a) { completionHandler() }
    }
    func webView(_ page: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: "GIS Tool", message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Annulla", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "Conferma", style: .default) { _ in completionHandler(true) })
        if !show(a) { completionHandler(false) }
    }
    func webView(_ page: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: "GIS Tool", message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Annulla", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { [weak a] _ in completionHandler(a?.textFields?.first?.text) })
        if !show(a) { completionHandler(nil) }
    }
    func recenter(_ rec: Recorder) {
        center = true
        update(rec)
    }
    func update(_ rec: Recorder) {
        guard let page = view, !failed, !busy, UIApplication.shared.applicationState == .active else { return }
        if !ready {
            timeout += 1
            if timeout > 50 { failed = true; return }
        }
        guard loaded, page.url == entry else { return }
        let track = rec.onMap
        let reset = needsReset || id != track?.id
        let offset = reset ? 0 : sent
        let start = reset ? 0 : cursor
        var samples = [Sample]()
        if let t = track, offset < t.count {
            do { samples = try rec.mapBatch(id: t.id, after: start) }
            catch { failed = true; return }
            guard !samples.isEmpty else { failed = true; return }
        }
        let end = offset + samples.count
        let more = end < (track?.count ?? 0)
        let rows = samples.map { [$0.fix.lat, $0.fix.lon, Double($0.segment)] }
        var data: [String: Any] = ["rows": rows, "reset": reset, "more": more, "center": center,
                                   "live": rec.fresh]
        if let p = rec.position { data["pin"] = [p.lat, p.lon, p.accuracy, Double(p.ms)] }
        if let course = rec.course { data["course"] = course }
        center = false
        busy = true
        let next = samples.last?.fix.ms ?? start
        page.callAsyncJavaScript("return window.tmarDisplay?.frame(payload) ?? null",
                                 arguments: ["payload": data], in: nil, in: .page) { [weak self, weak rec] result in
            guard let self, self.view === page, let rec else { return }
            self.busy = false
            guard case .success(let raw) = result, let ack = raw as? [String:Any],
                  ack["n"] as? Int == end else {
                self.needsReset = true
                self.ready = false
                return
            }
            self.timeout = 0
            self.needsReset = false
            self.id = track?.id
            self.cursor = next
            self.sent = end
            let follow = ack["follow"] as? Bool ?? false
            let offline = ack["offline"] as? Bool ?? true
            if self.following != follow { self.following = follow }
            if self.offline != offline { self.offline = offline }
            if !self.ready && !more && ack["painted"] as? Bool == true { self.ready = true }
            if more || self.center || self.id != rec.onMap?.id { self.update(rec) }
        }
    }
}

struct MapDocument: UIViewRepresentable {
    let page: WKWebView
    func makeUIView(context: Context) -> WKWebView { page }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
