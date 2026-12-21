import AppKit
import WebKit

// Exercise the shipped GIS page and bridge in a disposable desktop WebKit.
@MainActor
final class WebMapCheck: NSObject, WKNavigationDelegate {
    private let html: Data
    private let script: String
    private let previousScript: String
    private let store = WKWebsiteDataStore.nonPersistent()
    private var rules: WKContentRuleList?
    private var previousWaypoints: String?
    private var savedWaypoints: String?
    private var clearedFixTime: Double?
    private let entry = URL(string: "https://gis-ios.tmar.invalid/gis")!
    private var web: WKWebView?
    var result: Int32?

    init(html: Data, script: String, previousScript: String) {
        self.html = html
        self.script = script
        self.previousScript = previousScript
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
                self.rules = list
                self.open(legacy: true)
            }
        }
    }

    private func open(legacy: Bool) {
        guard let rules else { result = 2; return }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = store
        config.userContentController.add(rules)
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
        let source = legacy
            ? previousScript.replacingOccurrences(of: "\n})();", with: """
                \nwindow.tmarProbeSeedWaypoints = () => {
                  const gps=saveQuickWaypoint({lat:44.01,lon:10.01},"GPS prova","ios-gps");
                  const rb=saveQuickWaypoint({lat:44.02,lon:10.02},"R/B prova","ios-gps-rb");
                  const saved=JSON.parse(localStorage.getItem(STORAGE_KEY))?.mapWaypoints;
                  return !gps && !rb && saved?.length===2 ? JSON.stringify(saved) : null;
                };
                })();
                """)
            : script.replacingOccurrences(of: "\n})();",
                with: "\nwindow.tmarProbeSetRangeTarget=selectRangeTarget;\n})();")
        config.userContentController.addUserScript(WKUserScript(
            source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: true
        ))
        let page = WKWebView(frame: CGRect(x: 0, y: 0, width: 428, height: 926), configuration: config)
        web?.navigationDelegate = nil
        web = page
        page.navigationDelegate = self
        page.load(html, mimeType: "text/html", characterEncodingName: "utf-8", baseURL: entry)
    }

    private func seedWaypoints(on page: WKWebView) {
        let probe = """
        for (let attempt=0; attempt<25; attempt++) {
          const ack=window.tmarDisplay?.frame({rows:[],edges:{},reset:true,panelOpen:false});
          if (ack?.painted) return window.tmarProbeSeedWaypoints();
          await new Promise(resolve=>setTimeout(resolve,80));
        }
        return null;
        """
        page.callAsyncJavaScript(probe, arguments: [:], in: nil, in: .page) { [weak self] answer in
            guard let self else { return }
            guard case .success(let value) = answer, let previousWaypoints = value as? String else {
                print("MAP_WEBKIT_FAIL legacy waypoint fixture")
                self.result = 4
                return
            }
            self.previousWaypoints = previousWaypoints
            self.open(legacy: false)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url == entry && action.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let previousWaypoints else { seedWaypoints(on: webView); return }
        if let savedWaypoints {
            if let clearedFixTime {
                verifyAfterClear(on: webView, time: clearedFixTime, waypoints: savedWaypoints)
            } else {
                verifyReopening(on: webView, waypoints: savedWaypoints)
            }
            return
        }
        let probe = """
        const valid = (width, height) => {
          const map = document.querySelector("#miniMap");
          if (!map || !window.tmarDisplay || !map.querySelector(".tile-ctrls")) return false;
          const ack = window.tmarDisplay.frame({rows:[], edges:{}, reset:true, live:false, panelOpen:false});
          if (!ack?.painted) return false;
          const saved=JSON.parse(localStorage.getItem(STORAGE_KEY))?.mapWaypoints;
          if (JSON.stringify(saved)!==previousWaypoints ||
              JSON.stringify(state.mapWaypoints)!==previousWaypoints) return false;
          const railGPS=map.querySelector("button[data-native-gps]");
          const measure=map.querySelector(".tile-ctrls .tmeas-btn");
          if (!railGPS || !measure || map.clientWidth !== width || map.clientHeight > height ||
              map.querySelector("[data-quick-waypoint],[data-range-bearing],[data-range-save]")) return false;
          if (railGPS.getBoundingClientRect().height<44) return false;

          const display=window.tmarDisplay;
          const shortcuts=map.querySelectorAll('.tile-ctrls :is([data-role="track-map-rangerings"],[data-role="waypoint-map-menu-toggle"],[data-role="waypoint-map-pick"],[data-role="waypoint-map-recenter"])');
          if ([...shortcuts].some(el=>el.getClientRects().length) ||
              !map.querySelector(".tile-ctrls .twpt-btn")?.offsetHeight) return false;
          const pick=id=>display.frame({rows:[],edges:{},live:false,panelOpen:true,trackActions:[{id,kind:"pick"}]});
          const armedPoint=pick(width-6);
          if (!armedPoint?.pointPicking || !map.classList.contains("map-pick-mode") ||
              armedPoint.locate || armedPoint.waypointLocate || armedPoint.rangeLocate) return false;
          if (!pick(width-6).pointPicking || pick(width-5).pointPicking || state.mapPickMode) return false;
          if (!pick(width-4).pointPicking) return false;
          measure.click();
          if (state.mapPickMode || map.classList.contains("map-pick-mode") || !state.mapMeasureMode) return false;
          if (pick(width-2).pointPicking || !state.mapMeasureMode) return false;
          closeMeasureFloatingPanelGis();
          const rangePin=[44,10,4,Date.now()];
          const rangeFrame={rows:[],edges:{},live:true,panelOpen:false,pin:rangePin};
          const before=state.mapMeasurePts;
          const armed=display.frame({...rangeFrame,trackActions:[{id:width,kind:"range"}]});
          if (!armed?.rangeActive) return false;
          window.tmarProbeSetRangeTarget({lat:44.005,lon:10.006});
          const target=display.frame(rangeFrame);
          const overlay=map.querySelector(".tmar-range-measure");
          if (!target?.rangeHasTarget || overlay?.querySelectorAll(".mm-handle").length!==2 ||
              overlay?.querySelector("line")?.getAttribute("marker-end")!=="url(#mmArrow)" ||
              state.mapMeasureMode || state.mapMeasurePts!==before) return false;
          const datelinePin=[44,179.9999,4,Date.now()];
          display.frame({...rangeFrame,pin:datelinePin,center:true});
          window.tmarProbeSetRangeTarget({lat:44,lon:-179.9999});
          display.frame({...rangeFrame,pin:datelinePin});
          const datelineLine=map.querySelector(".tmar-range-measure line");
          const lineWidth=Math.abs(Number(datelineLine?.getAttribute("x1"))-Number(datelineLine?.getAttribute("x2")));
          if (!(lineWidth>0 && lineWidth<130) || !datelineLine ||
              getComputedStyle(datelineLine.closest("svg").querySelector("circle")).pointerEvents!=="none") return false;
          display.frame({...rangeFrame,trackActions:[{id:width+1,kind:"range"}]});
          if (map.querySelector(".tmar-range-measure")) return false;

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
        verify(probe, previousWaypoints: previousWaypoints, width: 428, height: 926, landscape: false)
    }

    private func verify(_ probe: String, previousWaypoints: String, width: Int, height: Int, landscape: Bool) {
        guard let web else { result = 3; return }
        web.callAsyncJavaScript(probe, arguments: ["width": width, "height": height, "previousWaypoints": previousWaypoints],
                                in: nil, in: .page) { [weak self] answer in
            guard let self else { return }
            guard case .success(let value) = answer, value as? Bool == true else {
                print("MAP_WEBKIT_FAIL", landscape ? "landscape" : "portrait", answer)
                self.result = 4
                return
            }
            if landscape {
                self.verifyPausedWaypoint(on: web, previousWaypoints: previousWaypoints)
            } else {
                web.setFrameSize(NSSize(width: 926, height: 428))
                self.verify(probe, previousWaypoints: previousWaypoints, width: 926, height: 428, landscape: true)
            }
        }
    }
    private func verifyPausedWaypoint(on page: WKWebView, previousWaypoints: String) {
        let probe = """
        const read = () => JSON.parse(localStorage.getItem(STORAGE_KEY))?.mapWaypoints;
        const display = window.tmarDisplay;
        const base = {edges:{}, panelOpen:true, paused:true, recording:false};
        const action = {id:10000, kind:"waypoint", at:Date.now()};
        const stale = [44.03,10.03,4,Date.now()-20000];
        const waiting = display.frame({...base, reset:true, rows:[[44.01,10.01,1],[44.02,10.02,1]],
                                       pin:stale, live:true, trackActions:[action]});
        if (waiting?.n!==2 || !waiting.waypointPending || !waiting.waypointLocate ||
            waiting.trackAction!==action.id || JSON.stringify(read())!==previousWaypoints) return false;

        await new Promise(resolve=>setTimeout(resolve,10));
        const fix = [44.03,10.03,4,Date.now()];
        const saved = display.frame({...base, rows:[], pin:fix, live:true});
        const points = read();
        const point = points?.at(-1);
        if (saved?.n!==2 || saved.waypointPending || saved.trackToolStatus!=="Waypoint GPS salvato" ||
            points?.length!==3 || JSON.stringify(points.slice(0,2))!==previousWaypoints ||
            point?.lat!==fix[0] || point.lon!==fix[1] || point.meta?.from!=="ios-gps") return false;

        const retry = display.frame({...base, rows:[], pin:fix, live:true, trackActions:[action]});
        if (retry?.n!==2 || retry.waypointPending || JSON.stringify(read())!==JSON.stringify(points)) return null;
        // Reopen after a fresh native fix, then manual framing and stale samples.
        const anchor=()=>JSON.parse(localStorage.getItem(STORAGE_KEY))?.gpsReopen;
        if (anchor()?.lat!==fix[0] || anchor()?.lon!==fix[1] || anchor()?.ts!==fix[3]) return null;
        const savedAnchor=JSON.stringify(anchor());
        display.frame({...base, reset:true, rows:[[32,9,1]], savedTrackFraming:"end", live:false});
        display.frame({...base, rows:[], pin:stale, live:true});
        display.frame({...base, rows:[], pin:[32,8,5,Date.now()+60000], live:true});
        display.frame({...base, rows:[], pin:[32,8,5,Date.now()], live:false});
        if (JSON.stringify(anchor())!==savedAnchor) return null;
        return JSON.stringify(read());
        """
        page.callAsyncJavaScript(probe, arguments: ["previousWaypoints": previousWaypoints],
                                 in: nil, in: .page) { [weak self] answer in
            guard let self else { return }
            if case .success(let value) = answer, let points = value as? String {
                self.savedWaypoints = points
                self.open(legacy: false)
            } else {
                print("MAP_WEBKIT_FAIL paused waypoint or GPS anchor after upgrade")
                self.result = 4
            }
        }
    }

    private func verifyReopening(on page: WKWebView, waypoints: String) {
        let probe = """
        const idle = {edges:{}, rows:[], live:false, panelOpen:false};
        const read = () => JSON.parse(localStorage.getItem(STORAGE_KEY));
        for (let i=0; i<25; i++) {
          const ack=window.tmarDisplay?.frame(idle);
          if (!ack?.painted) { await new Promise(resolve=>setTimeout(resolve,80)); continue; }
          if (Math.abs(state.viewCenter.lat-44.03)>.00001 || Math.abs(state.viewCenter.lon-10.03)>.00001 ||
              window.tmarDisplay.status().live || ack.locate || ack.rangeLocate || ack.waypointLocate) return "center";
          if (JSON.stringify(read()?.mapWaypoints)!==waypoints || JSON.stringify(state.mapWaypoints)!==waypoints)
            return "waypoints";
          const origin=state.lastPoint || gisGpsStart.center();
          state.viewCenter={lat:1,lon:1};
          const centered=window.tmarDisplay.frame({...idle,trackActions:[{id:1,kind:"recenter"}]});
          if (centered.locate || centered.waypointLocate || centered.rangeLocate ||
              Math.abs(state.viewCenter.lat-origin.lat)>.2 || Math.abs(state.viewCenter.lon-origin.lon)>.2)
            return "recenter";
          const toggle=document.getElementById("gpsStartToggle");
          if (!toggle.checked || toggle.disabled || getComputedStyle(toggle).display==="none") return "settings";
          await new Promise(resolve=>setTimeout(resolve,10));
          const fix={...idle,live:true,pin:[45,11,3,Date.now()]};
          window.tmarDisplay.frame(fix);
          if (read()?.gpsReopen?.lat!==45) return "new fix";
          toggle.click();
          window.tmarDisplay.frame(fix);
          if (toggle.checked || read()?.gpsReopen || gisGpsStart.center()) return "disabled";
          toggle.click();
          window.tmarDisplay.frame(fix);
          if (!toggle.checked || read()?.gpsReopen) return "replay";
          await new Promise(resolve=>setTimeout(resolve,10));
          const next={...idle,live:true,pin:[46,12,3,Date.now()]};
          window.tmarDisplay.frame(next);
          if (read()?.gpsReopen?.lat!==46) return "newer";
          const delayed=Date.now();
          document.getElementById("btnHistoryClear").click();
          window.tmarDisplay.frame(next);
          window.tmarDisplay.frame({...idle,live:true,pin:[44,8,3,delayed]});
          if (read()?.gpsReopen || gisGpsStart.center() || JSON.stringify(read()?.mapWaypoints)!==waypoints)
            return "clear";
          const persist=document.getElementById("persistToggle");
          persist.click();
          if (state.persist || !toggle.disabled) return "history off";
          await new Promise(resolve=>setTimeout(resolve,10));
          const cached=Date.now();
          persist.click();
          window.tmarDisplay.frame({...idle,live:true,pin:[43,8,3,cached]});
          if (!state.persist || read()?.gpsReopen) return "history on";
          state.mapLayer="osmStandard";
          renderTileMap(44,10,13.09166);
          window.tmarDisplay.frame(idle);
          const level=document.querySelector("#miniMap .tile-ctrls .tz-level");
          const expected=state.lang==="en" ? "z13.1" : "z13,1";
          if (level?.firstChild?.data!==expected || !level.title.endsWith(expected) ||
              level.getAttribute("aria-label")!==level.title || Math.abs(state.mapZoom-13.09166)>.000001) return "zoom";
          return cached;
        }
        return "timeout";
        """
        page.callAsyncJavaScript(probe, arguments: ["waypoints": waypoints], in: nil, in: .page) { [weak self] answer in
            guard let self else { return }
            guard case .success(let value) = answer, let timestamp = value as? NSNumber else {
                print("MAP_WEBKIT_FAIL reopening", answer)
                self.result = 4
                return
            }
            self.clearedFixTime = timestamp.doubleValue
            self.open(legacy: false)
        }
    }

    private func verifyAfterClear(on page: WKWebView, time: Double, waypoints: String) {
        let probe = """
        for (let i=0; i<25; i++) {
          const frame=window.tmarDisplay?.frame({rows:[],edges:{},panelOpen:false,live:true,pin:[43,8,3,time]});
          if (!frame?.painted) { await new Promise(resolve=>setTimeout(resolve,80)); continue; }
          const stored=JSON.parse(localStorage.getItem(STORAGE_KEY));
          return !stored?.gpsReopen && !gisGpsStart.center() &&
            JSON.stringify(stored?.mapWaypoints)===waypoints && JSON.stringify(state.mapWaypoints)===waypoints;
        }
        return false;
        """
        page.callAsyncJavaScript(probe, arguments: ["time": time, "waypoints": waypoints],
                                 in: nil, in: .page) { [weak self] answer in
            guard let self else { return }
            guard case .success(let value) = answer, value as? Bool == true else {
                print("MAP_WEBKIT_FAIL old fix after clear")
                self.result = 4
                return
            }
            self.result = 0
            print("MAP_WEBKIT_PASS portrait landscape legacy-waypoints paused-waypoint reopen clear zoom")
        }
    }

}

try MainActor.assumeIsolated {
    guard CommandLine.arguments.count == 4 else { exit(1) }
    _ = NSApplication.shared
    let check = WebMapCheck(
        html: try Data(contentsOf: URL(filePath: CommandLine.arguments[1])),
        script: try String(contentsOfFile: CommandLine.arguments[2], encoding: .utf8),
        previousScript: try String(contentsOfFile: CommandLine.arguments[3], encoding: .utf8)
    )
    check.start()
    let deadline = Date().addingTimeInterval(32)
    while check.result == nil && Date() < deadline {
        RunLoop.main.run(until: Date().addingTimeInterval(0.1))
    }
    exit(check.result ?? 5)
}
