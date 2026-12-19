import AppKit
import WebKit

// Exercise the shipped GIS page and bridge in a disposable desktop WebKit.
@MainActor
final class WebMapCheck: NSObject, WKNavigationDelegate {
    private let html: Data
    private let script: String
    private let entry = URL(string: "https://gis-ios.tmar.invalid/gis")!
    private var web: WKWebView?
    var result: Int32?

    init(html: Data, script: String) {
        self.html = html
        self.script = script
    }

    func start() {
        let rules = """
        [{"trigger":{"url-filter":"^https?://","unless-domain":["gis-ios.tmar.invalid"]},"action":{"type":"block"}}]
        """
        WKContentRuleListStore.default().compileContentRuleList(
            forIdentifier: "TMAR-GIS-tests-offline", encodedContentRuleList: rules
        ) { [weak self] list, _ in
            MainActor.assumeIsolated {
                guard let self, let list else { self?.result = 2; return }
                let config = WKWebViewConfiguration()
                config.websiteDataStore = .nonPersistent()
                config.userContentController.add(list)
                config.userContentController.addUserScript(WKUserScript(
                    source: """
                    window.tmarTestOffline=true;
                    Object.defineProperty(navigator,'geolocation',{value:undefined});
                    Object.defineProperty(document,'hidden',{value:false});
                    window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16);
                    window.cancelAnimationFrame = clearTimeout;
                    """,
                    injectionTime: .atDocumentStart, forMainFrameOnly: true
                ))
                config.userContentController.addUserScript(WKUserScript(
                    source: self.script, injectionTime: .atDocumentEnd, forMainFrameOnly: true
                ))
                let page = WKWebView(frame: CGRect(x: 0, y: 0, width: 428, height: 926), configuration: config)
                self.web = page
                page.navigationDelegate = self
                page.load(self.html, mimeType: "text/html", characterEncodingName: "utf-8", baseURL: self.entry)
            }
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url == entry && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let probe = """
        const valid = (width, height) => {
          const map = document.querySelector("#miniMap");
          if (!map || !window.tmarDisplay || !map.querySelector(".tile-ctrls")) return false;
          const ack = window.tmarDisplay.frame({rows:[], edges:{}, reset:true, live:false, panelOpen:false});
          if (!ack?.painted) return false;
          const here = map.querySelectorAll("button[data-quick-waypoint=here]");
          const rb = map.querySelectorAll("button[data-range-bearing]");
          if (here.length !== 1 || rb.length !== 1 || map.clientWidth !== width || map.clientHeight > height) return false;
          const save = map.querySelector("button[data-range-save]");
          if (!save?.matches(".tgps-btn") || !save.hidden || save.getBoundingClientRect().height !== 0) return false;
          save.hidden = false;
          const rect = save.getBoundingClientRect();
          const saveFits = rect.width >= 44 && rect.height >= 44 && rect.right <= width && rect.bottom <= height &&
                           getComputedStyle(save).pointerEvents === "auto" && !!save.getAttribute("aria-label");
          save.hidden = true;
          if (!saveFits) return false;
          if (![here[0],rb[0]].every(button => {
            const bounds = button.getBoundingClientRect();
            return bounds.width >= 44 && bounds.height >= 44 && !button.disabled;
          })) return false;

          const display=window.tmarDisplay;
          const position=[44,10,4,Date.now()];
          const base={edges:{}, live:true, panelOpen:false, pin:position};
          const rows=Array.from({length:2048},(_,i)=>[40+i/8192,8,1]);
          const partial=display.frame({...base, reset:true, rows, more:true, savedTrackFraming:"start"});
          const start=display.frame({...base, rows:[[41,9,1]], savedTrackFraming:"start"});
          if (partial?.framedSavedTrack || !start?.framedSavedTrack || start.follow || start.n!==2049 ||
              Math.abs(state.viewCenter.lat-40)>.05 || Math.abs(state.viewCenter.lon-8)>.05) return false;
          const stable=display.frame({...base, rows:[]});
          if (stable?.follow || Math.abs(state.viewCenter.lat-40)>.05) return false;
          const partialEnd=display.frame({...base, reset:true, rows, more:true, savedTrackFraming:"end"});
          const end=display.frame({...base, rows:[[41,9,2]], savedTrackFraming:"end"});
          if (partialEnd?.framedSavedTrack || !end?.framedSavedTrack || end.follow || end.n!==2049 ||
              Math.abs(state.viewCenter.lat-41)>.05 || Math.abs(state.viewCenter.lon-9)>.05) return false;
          const changedGPS=display.frame({...base, pin:[45,11,4,Date.now()], rows:[]});
          if (changedGPS?.follow || Math.abs(state.viewCenter.lat-41)>.05) return false;

          const following=display.frame({...base, rows:[], center:true});
          if (!following?.follow || Math.abs(state.viewCenter.lat-44)>.05) return false;

          const acrossDateline=[[40,179.75,1],[40,-179.75,1],[40,-179.5,2]];
          const early=display.frame({...base, reset:true, rows:acrossDateline.slice(0,2),
                                    more:true, savedTrackFraming:"entire"});
          const fit=display.frame({...base, rows:acrossDateline.slice(2), savedTrackFraming:"entire"});
          if (early?.framedSavedTrack || !fit?.framedSavedTrack || fit.follow || fit.n!==3 ||
              Math.abs(normalizeLon(state.viewCenter.lon-180))>1 || state.mapZoom<5) return false;
          const {W,H}=gisMapTileMathViewport(map);
          const scale=256*2**state.mapZoom;
          const rail=map.querySelector(".tile-ctrls").getBoundingClientRect();
          const right=rail.width>0 ? rail.left-map.getBoundingClientRect().left : W;
          if (!acrossDateline.every(([lat,lon]) => {
            const x=W/2+normalizeLon(lon-state.viewCenter.lon)*scale/360;
            const y=H/2+(latToTileY(lat,0)-latToTileY(state.viewCenter.lat,0))*scale;
            return x>0 && x<right && y>0 && y<H;
          })) return false;

          const single=display.frame({...base, reset:true, rows:[[42,12,1]], savedTrackFraming:"entire"});
          if (!single?.framedSavedTrack || single.follow || Math.abs(state.viewCenter.lat-42)>=.05) return false;
          const singleEnd=display.frame({...base, rows:[], savedTrackFraming:"end"});
          return !!singleEnd?.framedSavedTrack && !singleEnd.follow && Math.abs(state.viewCenter.lat-42)<.05;
        };
        for (let attempt=0; attempt<25; attempt++) {
          if (valid(width, height)) return true;
          await new Promise(resolve => setTimeout(resolve,80));
        }
        const map = document.querySelector("#miniMap");
        const buttons = [...document.querySelectorAll("[data-quick-waypoint],[data-range-bearing]")];
        return {body:document.body.className, bridge:!!window.tmarDisplay, map:map?.clientWidth,
                height:map?.clientHeight, window:[innerWidth,innerHeight],
                buttons:buttons.map(b=>[b.offsetWidth,b.offsetHeight])};
        """
        verify(probe, width: 428, height: 926, landscape: false)
    }

    private func verify(_ probe: String, width: Int, height: Int, landscape: Bool) {
        guard let web else { result = 3; return }
        web.callAsyncJavaScript(probe, arguments: ["width": width, "height": height],
                                in: nil, in: .page) { [weak self] answer in
            guard let self else { return }
            guard case .success(let value) = answer, value as? Bool == true else {
                print("MAP_WEBKIT_FAIL", landscape ? "landscape" : "portrait", answer)
                self.result = 4
                return
            }
            if landscape {
                self.result = 0
                print("MAP_WEBKIT_PASS portrait landscape")
            } else {
                web.setFrameSize(NSSize(width: 926, height: 428))
                self.verify(probe, width: 926, height: 428, landscape: true)
            }
        }
    }
}

try MainActor.assumeIsolated {
    guard CommandLine.arguments.count == 3 else { exit(1) }
    _ = NSApplication.shared
    let check = WebMapCheck(
        html: try Data(contentsOf: URL(filePath: CommandLine.arguments[1])),
        script: try String(contentsOfFile: CommandLine.arguments[2], encoding: .utf8)
    )
    check.start()
    let deadline = Date().addingTimeInterval(25)
    while check.result == nil && Date() < deadline {
        RunLoop.main.run(until: Date().addingTimeInterval(0.1))
    }
    exit(check.result ?? 5)
}
