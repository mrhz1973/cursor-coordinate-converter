import AppKit
import WebKit

@MainActor
final class CartoReleaseCheck: NSObject, WKNavigationDelegate {
    private let baseline: Data
    private let candidate: Data
    private let origin = URL(string: "https://carto-release.tmar.invalid/gis")!
    private let store = WKWebsiteDataStore.nonPersistent()
    private var rules: WKContentRuleList?
    private var web: WKWebView?
    private var stage = 0
    private var expected = ""
    var result: Int32?

    init(baseline: Data, candidate: Data) {
        self.baseline = baseline
        self.candidate = candidate
    }

    func start() {
        let rule = """
        [{"trigger":{"url-filter":"^https?://","unless-domain":["carto-release.tmar.invalid"]},"action":{"type":"block"}}]
        """
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "TMAR-web-carto-release-test",
                                                               encodedContentRuleList: rule) { [weak self] list, _ in
            MainActor.assumeIsolated {
                guard let self, let list else { self?.result = 2; return }
                self.rules = list
                self.open()
            }
        }
    }

    private func open() {
        guard let rules else { result = 2; return }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = store
        config.userContentController.add(rules)
        config.userContentController.addUserScript(WKUserScript(
            source: """
            Object.defineProperty(navigator,'geolocation',{value:undefined});
            window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()),16);
            window.cancelAnimationFrame = clearTimeout;
            """, injectionTime: .atDocumentStart, forMainFrameOnly: true
        ))
        let page = WKWebView(frame: CGRect(x: 0, y: 0, width: 1280, height: 900), configuration: config)
        web?.navigationDelegate = nil
        web = page
        page.navigationDelegate = self
        page.load(stage % 2 == 0 ? baseline : candidate, mimeType: "text/html",
                  characterEncodingName: "utf-8", baseURL: origin)
    }

    func webView(_ page: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url == origin && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }

    func webView(_ page: WKWebView, didFinish navigation: WKNavigation!) {
        let script = """
        for (let attempt=0; attempt<60; attempt++) {
          const menu=document.getElementById("headerSettingsMenu");
          if (menu?._hdrSettingsBound && (typeof gisProfile === "undefined" || gisProfile.writable())) break;
          if (attempt===59) return {error:"boot"};
          await new Promise(resolve=>setTimeout(resolve,80));
        }
        if (APP_BUILD_NUM !== (stage%2===0 ? 346 : 347)) return {error:"build"};
        const stored = () => {
          const state=JSON.parse(localStorage.getItem(STORAGE_KEY));
          const waypoint=state?.mapWaypoints?.[0], track=state?.savedTracks?.[0];
          if (!waypoint || !track) return null;
          return JSON.stringify([waypoint.id,waypoint.name,waypoint.lat,waypoint.lon,
                                 track.id,track.name,track.points.map(p=>[p.id,p.lat,p.lon])]);
        };
        const keyStorage="tmar.gis.cartoVoyagerKey";
        const synthetic="carto-release-fixture";
        if (stage===0) {
          if (!waypointAdd(44.01,10.01,"Punto di prova")) return {error:"seed waypoint"};
          state.savedTracks=[{id:"fixture-track",name:"Traccia di prova",savedAt:1,visible:true,closed:false,
                              points:[{id:"a",lat:44.01,lon:10.01},{id:"b",lat:44.02,lon:10.02}]}];
          gisGpsStart.remember({coords:{latitude:31.3,longitude:-7.9,accuracy:2},timestamp:1700000000000});
          saveStore();
          return {snapshot:stored()};
        }
        if (state.viewCenter?.lat!==31.3 || state.viewCenter?.lon!==-7.9 ||
            !state.forceOffline || internetApiFetchAllowed() ||
            tileFetchAllowed("osm")!==(stage%2===1&&navigator.onLine)) return {error:"position or network policy"};
        if (stored()!==expected ||
            state.mapWaypoints[0]?.name!=="Punto di prova" ||
            state.savedTracks[0]?.points.length!==2) return {error:"archive persistence"};
        if (stage===1) {
          document.getElementById("btnHeaderSettings").click();
          const input=document.getElementById("gisCartoKey");
          if (input?.type!=="password" || input.value) return {error:"key field"};
          input.value=synthetic;
          input.dispatchEvent(new Event("input",{bubbles:true}));
          document.getElementById("gisSaveCartoKey").click();
          if (readCartoVoyagerKey()!==synthetic || input.value) return {error:"key write"};
        }
        if (stage===3 && readCartoVoyagerKey()!==synthetic) return {error:"key reopening"};
        if (localStorage.getItem(keyStorage)!==synthetic || stored()!==expected ||
            localStorage.getItem(STORAGE_KEY).includes(synthetic) ||
            JSON.stringify(getSessionExportObject()).includes(synthetic)) return {error:"key isolation"};
        return {ok:true};
        """
        page.callAsyncJavaScript(script, arguments: ["stage": stage, "expected": expected],
                                 in: nil, in: .page) { [weak self] response in
            guard let self else { return }
            guard case .success(let value) = response, let reply = value as? [String: Any] else {
                print("FAIL stage", self.stage, response)
                self.result = 3
                return
            }
            if self.stage == 0, let snapshot = reply["snapshot"] as? String {
                self.expected = snapshot
            } else if reply["ok"] as? Bool != true {
                print("FAIL stage", self.stage, reply["error"] ?? "fixture missing")
                self.result = 4
                return
            }
            self.stage += 1
            if self.stage < 4 {
                self.open()
            } else {
                print("CARTO_WEB_QUALIFICATION_PASS 346 347 346 347")
                self.result = 0
            }
        }
    }
}

try MainActor.assumeIsolated {
    guard CommandLine.arguments.count == 3 else { exit(1) }
    _ = NSApplication.shared
    let check = CartoReleaseCheck(
        baseline: try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])),
        candidate: try Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[2]))
    )
    check.start()
    let deadline = Date().addingTimeInterval(38)
    while check.result == nil && Date() < deadline {
        RunLoop.main.run(until: Date().addingTimeInterval(0.1))
    }
    exit(check.result ?? 5)
}
