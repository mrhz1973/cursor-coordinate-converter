// Isolated QA host, never part of the GIS runtime or a distribution build.
// The page is read from the app's own resources. No server or sensor access.
import Foundation
import UIKit
import WebKit
import CryptoKit

@main
final class FieldApp: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: session.role)
        configuration.delegateClass = FieldSession.self
        return configuration
    }
}

final class FieldSession: UIResponder, UIWindowSceneDelegate, WKNavigationDelegate {
    var window: UIWindow?
    private let root = UIViewController()
    private let prompt = UILabel()
    private var page: WKWebView?
    private var stage = "start"
    private var mode = ""
    private var loaded = false
    private var readyForSwitch = false
    private var away = false
    private var finished = false
    private let entry = URL(string: "https://gis345.invalid/gis")!
    private let expected = "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee"
    private let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]

    private func url(_ name: String) -> URL {
        folder.appendingPathComponent("gis-check-" + name + ".json")
    }

    private func message(_ value: String) {
        prompt.text = value
        prompt.accessibilityLabel = value
    }

    private func write(_ name: String, _ row: [String: Any]) throws {
        let data = try JSONSerialization.data(withJSONObject: row, options: [.sortedKeys])
        guard data.count <= 32768 else { throw CocoaError(.fileWriteUnknown) }
        guard !FileManager.default.fileExists(atPath: url(name).path) else { throw CocoaError(.fileWriteFileExists) }
        try data.write(to: url(name), options: .atomic)
    }

    private func stop(_ reason: String) {
        guard !finished else { return }
        finished = true
        readyForSwitch = false
        message("Prova interrotta. Mantieni i dati per la verifica.")
        try? write("failure", ["ok": false, "stage": stage, "reason": String(reason.prefix(140))])
    }

    private func read(_ name: String) throws -> [String: Any] {
        let data = try Data(contentsOf: url(name))
        guard let value = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              value["ok"] as? Bool == true else { throw CocoaError(.fileReadCorruptFile) }
        return value
    }

    private func nextStage() throws -> String {
        let sequence = ["start", "away", "return", "partial", "complete"]
        let stored = sequence.filter { FileManager.default.fileExists(atPath: url($0).path) }
        guard !FileManager.default.fileExists(atPath: url("failure").path),
              stored == Array(sequence.prefix(stored.count)) else { throw CocoaError(.fileReadCorruptFile) }
        for name in stored { _ = try read(name) }
        switch stored.count {
        case 0: return "start"
        case 3: return "partial"
        case 4: return "complete"
        case 5: return "done"
        default: throw CocoaError(.fileReadCorruptFile)
        }
    }

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let host = scene as? UIWindowScene else { return }
        let frame = UIWindow(windowScene: host)
        window = frame
        root.view.backgroundColor = .systemBackground
        prompt.textAlignment = .center
        prompt.textColor = .label
        prompt.font = .preferredFont(forTextStyle: .headline)
        prompt.numberOfLines = 0
        prompt.translatesAutoresizingMaskIntoConstraints = false
        root.view.addSubview(prompt)
        let safe = root.view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            prompt.topAnchor.constraint(equalTo: safe.topAnchor, constant: 8),
            prompt.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 12),
            prompt.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -12)
        ])
        frame.rootViewController = root
        frame.makeKeyAndVisible()
        message("GIS 345 · Prova locale in corso. Attendi.")
        do {
            var directory = folder
            var flags = URLResourceValues()
            flags.isExcludedFromBackup = true
            try directory.setResourceValues(flags)
            stage = try nextStage()
            if stage == "done" {
                finished = true
                message("Prova terminata. Risultato disponibile sul dispositivo.")
                return
            }
            guard let choice = Bundle.main.object(forInfoDictionaryKey: "GISQA") as? String,
                  ["field", "recovery"].contains(choice),
                  let html = Bundle.main.url(forResource: "runtime", withExtension: "html"),
                  let js = Bundle.main.url(forResource: "checks", withExtension: "js") else {
                stop("bundle"); return
            }
            mode = choice
            let bytes = try Data(contentsOf: html, options: .mappedIfSafe)
            let digest = SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
            guard bytes.count == 11576980, digest == expected else { stop("runtime checksum"); return }
            let script = try String(contentsOf: js, encoding: .utf8)
            // Only in-memory top-level data, no URLRequest, no local listener.
            let block = #"[{"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}}]"#
            WKContentRuleListStore.default().compileContentRuleList(
                forIdentifier: "BlockHTTP345", encodedContentRuleList: block
            ) { [weak self] rules, error in
                guard let owner = self, !owner.finished else { return }
                guard error == nil, let rules = rules else { owner.stop("content filter"); return }
                owner.open(bytes, script, rules)
            }
        } catch { stop("local preparation or incomplete stage") }
    }

    private func open(_ bytes: Data, _ script: String, _ rules: WKContentRuleList) {
        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()
        cfg.userContentController.add(rules)
        cfg.userContentController.addUserScript(WKUserScript(source: script,
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let view = WKWebView(frame: .zero, configuration: cfg)
        view.navigationDelegate = self
        view.isUserInteractionEnabled = false
        view.translatesAutoresizingMaskIntoConstraints = false
        root.view.addSubview(view)
        NSLayoutConstraint.activate([
            view.topAnchor.constraint(equalTo: prompt.bottomAnchor, constant: 8),
            view.bottomAnchor.constraint(equalTo: root.view.bottomAnchor),
            view.leadingAnchor.constraint(equalTo: root.view.leadingAnchor),
            view.trailingAnchor.constraint(equalTo: root.view.trailingAnchor)
        ])
        page = view
        view.load(bytes, mimeType: "text/html", characterEncodingName: "utf-8", baseURL: entry)
    }

    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let allowed = !loaded && action.targetFrame?.isMainFrame == true &&
            action.request.url == entry && action.navigationType == .other
        if !allowed { stop("non-local navigation") }
        decisionHandler(allowed ? .allow : .cancel)
    }
    func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        stop("provisional navigation \((error as NSError).code)")
    }
    func webView(_ view: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        stop("navigation \((error as NSError).code)")
    }
    func webViewWebContentProcessDidTerminate(_ view: WKWebView) { stop("web process ended") }
    func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
        guard !loaded, view.url == entry else { stop("unexpected document"); return }
        loaded = true
        test()
    }

    func sceneDidEnterBackground(_ scene: UIScene) {
        guard !finished else { return }
        guard stage == "start", readyForSwitch, !away else {
            stop("background before prompt"); return
        }
        do {
            try write("away", ["ok": true, "state": "enteredBackground"])
            away = true
        } catch { stop("background receipt") }
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        guard !finished, away, stage == "start", readyForSwitch else { return }
        readyForSwitch = false
        stage = "return"
        message("Rientro in corso. Attendi il controllo.")
        test()
    }

    private func test() {
        guard let page = page, !finished else { return }
        let previous = ["return": "start", "partial": "return", "complete": "partial"]
        var prior: [String: Any] = [:]
        if let key = previous[stage] {
            do { prior = try read(key) } catch { stop("prior stage"); return }
        }
        let code = """
        if (location.origin !== "https://gis345.invalid" || !isSecureContext || !navigator.locks)
            return {ok:false,reason:"isolated secure origin or Web Locks absent"};
        return await window.iosFieldCheck(stage, prior);
        """
        page.callAsyncJavaScript(code, arguments: ["stage": stage, "prior": prior], in: nil, in: .page) {
            [weak self] result in
            guard let owner = self, !owner.finished else { return }
            switch result {
            case .failure(let error): owner.stop("script \((error as NSError).code)")
            case .success(let value):
                guard let row = value as? [String: Any] else { owner.stop("empty test result"); return }
                guard row["ok"] as? Bool == true else {
                    owner.stop(row["reason"] as? String ?? "test assertion"); return
                }
                owner.accept(row)
            }
        }
    }

    private func accept(_ row: [String: Any]) {
        let interrupted = mode == "recovery" && stage == "return"
        let recording = stage == "start" || interrupted
        guard let rec = row["rec"] as? [String: Any], rec["status"] as? String == (recording ? "recording" : "paused"),
              let samples = rec["points"] as? [Any], samples.count == 2 else { stop("journal status"); return }
        if mode == "recovery" && (stage == "return" || stage == "partial") {
            guard let access = row["access"] as? [String: Any], access["reachable"] as? Bool == true,
                  access["command"] as? String == (interrupted ? "gpsRetry" : "gpsRecover")
            else { stop("unreachable control"); return }
        }
        do { try write(stage, row) } catch { stop("result write"); return }
        if stage == "start" {
            readyForSwitch = true
            message("Passa a un’altra app o blocca lo schermo. Poi riapri questa prova.")
        } else {
            finished = true
            message(stage == "complete" ? "Prova completata. Dati di esempio verificati." :
                    "Chiudi la prova dal selettore delle app e riaprila per continuare.")
        }
    }
}
