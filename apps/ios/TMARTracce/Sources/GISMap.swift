import SwiftUI
import CryptoKit
import WebKit
import Security

import Darwin
import ImageIO

private enum CartoCredential {
    private static let query: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "it.tmar.gis.tracce.carto",
        kSecAttrAccount as String: "voyager"
    ]

    static func read() -> String {
        var request = query
        request[kSecReturnData as String] = true
        var item: CFTypeRef?
        guard SecItemCopyMatching(request as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return "" }
        return String(data: data, encoding: .utf8) ?? ""
    }

    static func set(_ value: String) -> Bool {
        if value.isEmpty {
            let status = SecItemDelete(query as CFDictionary)
            return status == errSecSuccess || status == errSecItemNotFound
        }
        let data = Data(value.utf8)
        let changes = [kSecValueData as String: data]
        let status = SecItemUpdate(query as CFDictionary, changes as CFDictionary)
        guard status == errSecItemNotFound else { return status == errSecSuccess }
        var entry = query
        entry[kSecValueData as String] = data
        entry[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(entry as CFDictionary, nil) == errSecSuccess
    }
}

// Only a tile key from the signed local document. No arbitrary URL, cookies,
// redirect, filesystem or GPS interface. All other web network policy is unchanged.
private final class TileRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

@MainActor
private final class SatelliteProxy: NSObject, WKScriptMessageHandlerWithReply {
    private static let server = "100.99.54.93"
    private static let client: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.urlCache = nil
        c.httpCookieStorage = nil
        c.urlCredentialStorage = nil
        c.connectionProxyDictionary = [:]
        c.timeoutIntervalForRequest = 9
        c.timeoutIntervalForResource = 14
        c.httpMaximumConnectionsPerHost = 6
        return URLSession(configuration: c, delegate: TileRedirects(), delegateQueue: nil)
    }()
    private var pending = [String: Task<String?, Never>]()
    private static func tile(_ body: Any) -> String? {
        guard let key = body as? String, key.utf8.count <= 32 else { return nil }
        let f = key.split(separator: "/", omittingEmptySubsequences: false)
        guard f.count == 4, ["gsat", "bsat", "nav"].contains(String(f[0])),
              let z = Int(f[1]), (0...(f[0] == "nav" ? 18 : 20)).contains(z),
              let x = Int(f[2]), let y = Int(f[3]),
              (0..<(1 << z)).contains(x), (0..<(1 << z)).contains(y),
              key == "\(f[0])/\(z)/\(x)/\(y)" else { return nil }
        return key
    }

    // A UDP route lookup sends no payload. Refuse carrier CGNAT and default LAN routes.
    private static func tunnelRoute() -> Bool {
        let fd = socket(AF_INET, SOCK_DGRAM, 0)
        guard fd >= 0 else { return false }
        defer { close(fd) }
        var peer = sockaddr_in()
        peer.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
        peer.sin_family = sa_family_t(AF_INET)
        peer.sin_port = UInt16(5000).bigEndian
        peer.sin_addr.s_addr = inet_addr(server)
        var length = socklen_t(MemoryLayout<sockaddr_in>.size)
        let rc = withUnsafePointer(to: &peer) { ptr in
            ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { Darwin.connect(fd, $0, length) }
        }
        var local = sockaddr_in()
        guard rc == 0, withUnsafeMutablePointer(to: &local, { ptr in
            ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { getsockname(fd, $0, &length) }
        }) == 0, UInt32(bigEndian: local.sin_addr.s_addr) & 0xffc00000 == 0x64400000 else { return false }
        var list: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&list) == 0, let first = list else { return false }
        defer { freeifaddrs(first) }
        var current = list
        while let item = current?.pointee {
            current = item.ifa_next
            guard let address = item.ifa_addr, address.pointee.sa_family == AF_INET,
                  String(cString: item.ifa_name).hasPrefix("utun") else { continue }
            if address.withMemoryRebound(to: sockaddr_in.self, capacity: 1, {
                $0.pointee.sin_addr.s_addr == local.sin_addr.s_addr
            }) { return true }
        }
        return false
    }

    private static func fetch(_ key: String) async -> String? {
        #if TMAR_SIM_QA && targetEnvironment(simulator)
        Driver.tileStatus="starting"
        #endif
        let nautical = key.hasPrefix("nav/")
        let path = nautical ? "tiles/" + String(key.dropFirst(4)) + ".png" : key + ".jpg"
        let mime = nautical ? "image/png" : "image/jpeg"
        let magic: [UInt8] = nautical ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] : [0xff, 0xd8, 0xff]
        guard UIApplication.shared.applicationState == .active, tunnelRoute(),
              let url = URL(string: "http://\(server):5000/\(path)") else { return nil }
        do {
            let (bytes, response) = try await client.data(from: url)
            #if TMAR_SIM_QA && targetEnvironment(simulator)
            Driver.tileStatus="HTTP \((response as? HTTPURLResponse)?.statusCode ?? 0) \(response.mimeType ?? "-") \(bytes.count)"
            #endif
            guard let http = response as? HTTPURLResponse, http.statusCode == 200,
                  http.url == url, http.mimeType == mime, bytes.count <= 1_048_576,
                  bytes.starts(with: magic),
                  let source = CGImageSourceCreateWithData(bytes as CFData, nil),
                  let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
                  props[kCGImagePropertyPixelWidth] as? Int == 256,
                  props[kCGImagePropertyPixelHeight] as? Int == 256 else { return nil }
            #if TMAR_SIM_QA && targetEnvironment(simulator)
            Driver.tileStatus=nautical ? "PNG OK" : "JPEG OK"
            #endif
            return bytes.base64EncodedString()
        } catch {
            #if TMAR_SIM_QA && targetEnvironment(simulator)
            Driver.tileStatus="error \((error as NSError).code)"
            #endif
            return nil
        }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.webView?.url?.absoluteString == "https://gis-ios.tmar.invalid/gis",
              let key = Self.tile(message.body), pending.count < 64 else { replyHandler(nil, "Invalid tile"); return }
        let work: Task<String?, Never>
        if let existing = pending[key] { work = existing }
        else {
            work = Task { [weak self] in
                defer { self?.pending[key] = nil }
                return await Self.fetch(key)
            }
            pending[key] = work
        }
        Task {
            if let image = await work.value { replyHandler(image, nil) }
            else { replyHandler(nil, "VPS unavailable") }
        }
    }
}

// The local map may only toggle its own presentation. Retain no web view here.
@MainActor
private final class MapPresentation: NSObject, WKScriptMessageHandler {
    weak var owner: GISMap?
    init(_ owner: GISMap) { self.owner = owner }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let owner, message.webView === owner.view, message.frameInfo.isMainFrame,
              message.body as? String == "toggle", owner.ready, !owner.failed else { return }
        owner.fullScreen.toggle()
    }
}

@MainActor
final class GISMap: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate {
    @Published private(set) var view: WKWebView?
    @Published private(set) var ready = false
    @Published private(set) var failed = false
    @Published private(set) var following = true
    @Published private(set) var offline = true
    @Published var panelOpen = false
    @Published var fullScreen = false
    @Published private(set) var rangeActive = false
    @Published private(set) var rangeHasTarget = false
    @Published private(set) var trackToolStatus = ""
    @Published private(set) var waypointPending = false
    @Published private(set) var pointPicking = false
    @Published private var cartoKey = CartoCredential.read()
    var hasCartoKey: Bool { !cartoKey.isEmpty }

    @discardableResult
    func setCartoKey(_ value: String) -> Bool {
        let key = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard CartoCredential.set(key) else { return false }
        cartoKey = key
        return true
    }

    enum TrackAction: String { case range, waypoint, target, pick, recenter }
    private var nextTrackAction = 0
    private var trackActions: [(id: Int, action: TrackAction, at: Int64)] = []
    private let entry = URL(string: "https://gis-ios.tmar.invalid/gis")!
    private let digest = "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee"
    // iOS can restore its clock after the first frame leaving full screen.
    // Keep the last measured side region until the window geometry changes.
    private var sideBounds: CGRect = .zero
    private var sideInset: CGFloat = 0
    private var sideBottom: CGFloat = 0
    private var loaded = false
    private var busy = false
    private var retry = 0
    private var timeout = 0
    private var needsReset = true
    private var id: Int64?
    private var cursor: Int64 = 0
    private var sent = 0
    private var center = true
    enum SavedTrackFraming: String { case start, end, entire }
    private var savedFraming: (id: Int64, mode: SavedTrackFraming)?
    private var savedFramingApplied = false

    func load() {
        fullScreen = false
        trackActions.removeAll()
        rangeActive = false
        rangeHasTarget = false
        waypointPending = false
        pointPicking = false
        trackToolStatus = ""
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
        cfg.applicationNameForUserAgent = "TMAR-GIS-Tool"
        cfg.websiteDataStore = .default()
        cfg.userContentController.add(MapPresentation(self), name: "tmarPresentation")
        cfg.userContentController.addScriptMessageHandler(SatelliteProxy(), contentWorld: .page, name: "tmarSatellite")
        #if TMAR_SIM_QA && targetEnvironment(simulator)
        cfg.userContentController.addUserScript(WKUserScript(source: "window.tmarTestControls=true",
             injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if !ProcessInfo.processInfo.arguments.contains("-TMARRealTiles") {
            cfg.userContentController.addUserScript(WKUserScript(source: "window.tmarTestOffline=true",
                 injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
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
        // A completed GIS reset requests a reload. Discard the old in-memory
        // document, then read the verified local bundle again. No URL is fetched.
        if page === view, loaded, action.navigationType == .reload,
           action.sourceFrame.isMainFrame, action.targetFrame?.isMainFrame == true,
           action.request.url == entry {
            decisionHandler(.cancel)
            load()
            return
        }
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
    func runTrackAction(_ action: TrackAction, _ rec: Recorder) {
        nextTrackAction += 1
        trackActions.append((nextTrackAction, action, Date().ms))
        update(rec)
    }

    func recenter(_ rec: Recorder) {
        savedFraming = nil
        center = true
        update(rec)
    }
    func frameSavedTrack(_ rec: Recorder, framing: SavedTrackFraming) {
        guard let track = rec.onMap, track.saved, track.count > 0 else { return }
        savedFraming = (track.id, framing)
        savedFramingApplied = false
        center = false
        update(rec)
    }
    func resume(_ rec: Recorder) {
        if let savedFraming, rec.onMap?.id == savedFraming.id {
            update(rec)
        } else {
            recenter(rec)
        }
    }
    // Extend the tiles under side indicators, but keep the controls clear of
    // the camera and system UI. Window regions are converted to this page,
    // which moves down when the native recording panel opens.
    private func mapEdges(_ page: WKWebView) -> [String: CGFloat] {
        guard #available(iOS 27.1, *), let window = page.window else { return [:] }
        let safe = window.safeAreaLayoutGuide.layoutFrame
        let frame = page.convert(page.bounds, to: window)
        let left = max(0, safe.minX - frame.minX)
        let measured = max(0, frame.maxX - safe.maxX)
        if sideBounds != window.bounds || left > 0 || frame.maxX < window.bounds.maxX - 1 {
            sideBounds = window.bounds
            sideInset = 0
            sideBottom = 0
        }
        if !fullScreen && measured > 0 { sideInset = measured }
        let right = max(measured,sideInset)
        guard left > 0 || right > 0 else { return [:] }
        // On collapse the web page can receive panelOpen before its frame moves.
        // Use the destination top immediately so the toggle never slides under the clock.
        let pageTop = panelOpen && !fullScreen ? frame.minY : safe.minY
        var bottom: CGFloat = 0
        for region in window.reservedRegions(kind: .occlusion) {
            let clipped = window.bounds.intersection(region.frame)
            if !clipped.isNull && clipped.maxX > safe.maxX && clipped.minX < frame.maxX {
                bottom = max(bottom, clipped.maxY)
            }
        }
        if !fullScreen && measured > 0 { sideBottom = max(sideBottom, bottom) }
        return ["left": left, "right": right, "endY": max(0,max(sideBottom,bottom) - pageTop)]
    }

    func update(_ rec: Recorder) {
        guard let page = view, !failed, !busy, UIApplication.shared.applicationState == .active else { return }
        if !ready {
            timeout += 1
            if timeout > 50 { failed = true; return }
        }
        guard loaded, page.url == entry else { return }
        let track = rec.onMap
        if savedFraming?.id != track?.id || track?.saved != true { savedFraming = nil }
        let reset = needsReset || id != track?.id
        if reset { savedFramingApplied = false }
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
        let waypointStoppedAt = rec.waypointStoppedAt
        let framing = !savedFramingApplied && !more ? savedFraming : nil
        var data: [String: Any] = ["rows": rows, "reset": reset, "more": more, "center": center,
                                   "live": rec.fresh, "panelOpen": panelOpen, "fullScreen": fullScreen,
                                   "recording": rec.current?.recording == true,
                                   "paused": rec.current?.recording == false,
                                   "waypointStoppedAt": waypointStoppedAt, "cartoKey": cartoKey,
                                   "edges": mapEdges(page)]
        if !more && !trackActions.isEmpty {
            data["trackActions"] = trackActions.map { ["id": $0.id, "kind": $0.action.rawValue, "at": $0.at] }
        }
        if let framing { data["savedTrackFraming"] = framing.mode.rawValue }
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
            if let framing, ack["framedSavedTrack"] as? Bool == true,
               self.savedFraming?.id == framing.id, self.savedFraming?.mode == framing.mode {
                self.savedFramingApplied = true
            }
            if let accepted = ack["trackAction"] as? Int {
                self.trackActions.removeAll { $0.id <= accepted }
            }
            let range = ack["rangeActive"] as? Bool ?? false
            let target = ack["rangeHasTarget"] as? Bool ?? false
            let pending = ack["waypointPending"] as? Bool ?? false
            let picking = ack["pointPicking"] as? Bool ?? false
            if self.pointPicking != picking { self.pointPicking = picking }
            let message = ack["trackToolStatus"] as? String ?? ""
            if self.rangeActive != range { self.rangeActive = range }
            if self.rangeHasTarget != target { self.rangeHasTarget = target }
            if self.waypointPending != pending { self.waypointPending = pending }
            if self.trackToolStatus != message { self.trackToolStatus = message }
            let follow = ack["follow"] as? Bool ?? false
            let offline = ack["offline"] as? Bool ?? true
            if self.following != follow { self.following = follow }
            if self.offline != offline { self.offline = offline }
            if !self.ready && !more && ack["painted"] as? Bool == true { self.ready = true }
            if ack["locate"] as? Bool == true, UIApplication.shared.applicationState == .active {
                rec.requestMapPosition()
                self.savedFraming = nil
                self.center = true
            }
            if rec.waypointStoppedAt == waypointStoppedAt {
                if ack["rangeLocate"] as? Bool == true { rec.requestMapPosition() }
                if ack["waypointLocate"] as? Bool == true {
                    rec.requestWaypointPosition()
                } else if ack["waypointPending"] as? Bool == false {
                    rec.finishWaypointPosition()
                }
            }
            if more || self.center || !self.trackActions.isEmpty || self.id != rec.onMap?.id || (ack["fullScreen"] as? Bool) != self.fullScreen { self.update(rec) }
        }
    }
}

struct MapDocument: UIViewRepresentable {
    let page: WKWebView
    func makeUIView(context: Context) -> WKWebView { page }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
