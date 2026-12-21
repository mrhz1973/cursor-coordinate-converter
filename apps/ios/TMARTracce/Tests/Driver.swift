#if TMAR_SIM_QA && targetEnvironment(simulator)
import Foundation
import UIKit
import WebKit

// Compiled only by Tests/check.py for an isolated simulator with synthetic coordinates.
@MainActor
enum Driver {
    static weak var map: GISMap?
    static let dir = URL.documentsDirectory
    static var tileStatus="no call"
    static var backgroundPoints = 0
    static var timer: Timer?
    static func committed(_ n: Int) {
        if UIApplication.shared.applicationState == .background {
            backgroundPoints += n
            write("background", "\(backgroundPoints)")
        }
    }
    static func write(_ name: String, _ s: String) {
        try! Data(s.utf8).write(to: dir.appendingPathComponent(name), options: .atomic)
    }
    static func probe(_ cmd: String) async {
        guard let owner = map, let page = owner.view else { write("ack", "{}"); return }
        var blocked = [[CGFloat]]()
        if #available(iOS 27.1, *), let win = page.window {
            blocked = win.reservedRegions(kind: .occlusion).map {
                let r = page.convert($0.frame, from: win)
                return [r.minX, r.minY, r.maxX, r.maxY]
            }
        }
        let js = """
        window.tmarDebugTiles=true;
        const c = document.querySelector("canvas.tmar-route");
        const root = document.getElementById("miniMap");
        function tappable(el) {
          if(!el) return false;
          const b=el.getBoundingClientRect();
          return b.width>=44 && b.height>=44 && el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
        }
        const toggle=document.querySelector("#gisMapMount > .tmar-rail-toggle");
        const fullButton=document.querySelector("#gisMapMount > .tmar-full-toggle");
        if (cmd==="fullscreen") {
          if (!tappable(fullButton)) throw Error("unreachable fullscreen");
          fullButton.click();
        }
        if (cmd==="rail" || cmd==="layers") {
          const target=cmd==="rail" ? toggle : root.querySelector(".tlayer-btn");
          if(!tappable(target)) throw Error("unreachable "+cmd);
          target.click();
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        }
        if (cmd==="gsat" || cmd==="bsat") {
          root.querySelector('.tlayer-item[data-layer="'+cmd+'"]')?.click();
        }
        if (cmd==="saved") {
          const checkbox=document.getElementById("chkForceOffline");
          checkbox.checked=true;
          checkbox.dispatchEvent(new Event("change",{bubbles:true}));
        }
        if (cmd==="tiles") {
          const raster = document.createElement("canvas");
          raster.width = raster.height = 256;
          const ctx=raster.getContext("2d");
          ctx.fillStyle="#20384d";ctx.fillRect(0,0,256,256);
          ctx.strokeStyle="#37526a";ctx.lineWidth=1;
          for(let i=0;i<256;i+=32){
            ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,256);ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.stroke();
          }
          ctx.fillStyle="#7796af";ctx.font="bold 14px sans-serif";
          ctx.fillText("TEST  ·  GRIGLIA SIMULATA",20,38);
          const blob=await new Promise(done=>raster.toBlob(done,"image/png"));
          const bytes=await blob.arrayBuffer();
          const keys=Array.from(root.querySelectorAll(".tile-wrap[data-tkey]"), e=>e.dataset.tkey);
          await Promise.all(keys.map(k=>idbPut(k,{b:bytes,ct:"image/png"})));
          const anchor=anchorLatLonForTileMapRender();
          renderTileMap(anchor.lat,anchor.lon,state.mapZoom);
          await new Promise(done=>setTimeout(done,500));
        }
        if (cmd === "drag" && c) {
          const layer=c.parentNode;
          for(const [type,x] of [["pointerdown",60],["pointermove",100],["pointerup",100]]){
            layer.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:4,pointerType:"touch",isPrimary:true,clientX:x,clientY:190}));
          }
        }
        if ((cmd === "zoom" || cmd === "minus") && c) {
          const bar=root.querySelector(".tile-ctrls");
          const b=bar.querySelector(cmd==="zoom" ? '[data-zdelta="1"]' : '[data-zdelta="-1"]');
          for(const el of [b]) {
            const r=el.getBoundingClientRect();
            if(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)!==el) throw Error("covered "+el.textContent);
          }
          b.click();
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        }
        const d = document.querySelector("canvas.tmar-route");
        const pixels=d?.getContext("2d").getImageData(0,0,d.width,d.height).data ?? [];
        let cyan=0, blue=0,gray=0;
        for(let i=0;i<pixels.length;i+=4) {
          if(pixels[i+3]<218) continue;
          if(pixels[i]<85 && pixels[i+1]>225 && pixels[i+2]>165)cyan++;
          if(pixels[i]<35 && pixels[i+1]<150 && pixels[i+2]>230)blue++;
          if(pixels[i]===104 && pixels[i+1]===116 && pixels[i+2]===134)gray++;
        }
        const status=window.tmarDisplay?.status();
        const menu=document.getElementById("btnTopbarTools");
        const box=menu?.getBoundingClientRect();
        const toolsEnabled=!!box?.width && menu.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2));
        const trackOpen=document.documentElement.classList.contains("tmar-track-open");
        const mapTop=root?.getBoundingClientRect().top;
        const mapHeight=root?.clientHeight;
        const rail=root.querySelector(".tile-ctrls");
        const railButton=tappable(toggle) && document.querySelectorAll(".tmar-rail-toggle").length===1 &&
          document.getElementById(toggle.getAttribute("aria-controls"))===rail;
        const toggleBox=toggle?.getBoundingClientRect();
        const clearToggle=!!toggleBox && !blocked.some(([x,y,x2,y2])=>
          toggleBox.left<x2 && toggleBox.top<y2 && toggleBox.right>x && toggleBox.bottom>y);
        const fb=fullButton?.getBoundingClientRect();
        const fullControl=tappable(fullButton) && !blocked.some(([x,y,x2,y2])=>
          fb.left<x2 && fb.top<y2 && fb.right>x && fb.bottom>y);
        const fullActive=fullButton?.getAttribute("aria-pressed")==="true";
        const bottomTools=Array.from(root.querySelectorAll(".gis-mobile-hud-row button")).filter(b=>b.offsetWidth).length;
        const mapWidth=root.clientWidth;
        const railVisible=!!rail?.offsetWidth;
        const railMatches=toggle?.getAttribute("aria-expanded")===String(railVisible);
        const layersOpen=!!state.mapBasemapMenuOpen;
        const labels=[...root.querySelectorAll(".tile-ctrls :is(.gis-ctrl-caption,.gis-desktop-caption)")].filter(el=>el.offsetHeight>0).map(el=>el.textContent);
        const tools=[...root.querySelectorAll(".tile-ctrls :is(.tlayer-btn,.tz-btn,.tmeas-btn,.ttrk-btn,.twpt-btn,.ttrk-menu-item,.twpt-menu-item,.tgps-btn)")];
        const zoomButtons=root.querySelectorAll(".tile-ctrls [data-zdelta]").length;
        const compact=tools.filter(el=>el.getClientRects().length).every(el=>el.offsetHeight>=44 && el.offsetWidth>=44);
        const icon=!!rail?.querySelector(".twpt-btn svg");
        const singleZoom=zoomButtons===2 && !root.querySelector(".tmar-navigation button");
        const gps=!!rail?.querySelector("button[data-native-gps]:enabled");
        const label=root?.querySelector(".tmar-navigation>div")?.textContent || "";
        const warning=root?.querySelector(".tmar-navigation>div+div")?.textContent || "";
        const tiles=[...root.querySelectorAll(".tile-wrap.tile-mission img.tile")].filter(img=>img.complete && img.naturalWidth>0);
        const readoutMatch=!status?.follow || !status?.count ||
             (label.includes(status.live ? "GPS · " : "Ultimo · ") && label.includes("31N"));
        const checkGeo=(label.includes("32T") || label.includes("undefined")) ? false : readoutMatch;
        return JSON.stringify({ ...status, bottomTools, fullControl, fullActive, nativeFull, hiddenStatus, mapWidth, windowWidth, clearToggle, toggleTop:toggleBox?.top, blocked, railButton, railVisible, railMatches, layersOpen, trackOpen, toolsEnabled, mapTop, mapHeight, labels, compact, icon, singleZoom, gps, blue, cyan, gray, readout:checkGeo, hasLabel:!!label,
          missing:!!warning, cached:tiles.length,
          nativeResult, jsError:window.tmarTileError, selected:state.mapLayer, autoButton:!!root.querySelector(".tmar-net"),
          savedOnly:document.getElementById("chkForceOffline")?.checked,
          downloaded:[...root.querySelectorAll(".tile-wrap.tile-network img.tile")].filter(i=>i.complete && i.naturalWidth===256).length,
          pending:root.querySelectorAll(".tile-pending").length,
          controls: !!root?.querySelector(".tile-map"), initialized: !!window.tmarDisplay,
          zoom: typeof state==="object"?state.mapZoom:0,
          geoDisabled: !navigator.geolocation, network:performance.getEntriesByType("resource").filter(
             e=>/^https?:/.test(e.name) && !e.name.startsWith("https://gis-ios.tmar.invalid/")).length });
        """
        page.callAsyncJavaScript(js, arguments: ["cmd":cmd,"nativeResult":tileStatus, "blocked":blocked, "windowWidth":page.window?.bounds.width ?? 0, "nativeFull":owner.fullScreen, "hiddenStatus":page.window?.windowScene?.statusBarManager?.isStatusBarHidden ?? false], in: nil, in: .page) { result in
            switch result {
            case .success(let value): write("ack", value as? String ?? "{}")
            case .failure: write("ack", "{\"exception\":true}")
            }
        }
    }
    static func attach(_ r: Recorder) {
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { _ in
            Task { @MainActor in
                guard UIApplication.shared.applicationState == .active else { return }
                let url = dir.appendingPathComponent("step")
                guard let cmd = try? String(contentsOf: url, encoding: .utf8) else { return }
                try! FileManager.default.removeItem(at: url)
                switch cmd {
                case "reload-local":
                    guard let owner = map, let oldID = owner.view.map(ObjectIdentifier.init), owner.ready else {
                        write("ack", "not-ready")
                        return
                    }
                    // The old document owns the Web Lock until its view is released.
                    _ = try? await owner.view?.evaluateJavaScript("location.reload()")
                    for _ in 0..<160 {
                        if let replacement = owner.view, ObjectIdentifier(replacement) != oldID, owner.ready, !owner.failed {
                            write("ack", "reloaded")
                            return
                        }
                        try? await Task.sleep(nanoseconds: 100_000_000)
                    }
                    let writable = try? await owner.view?.evaluateJavaScript("gisProfile.writable()")
                    let replaced = owner.view.map(ObjectIdentifier.init) != oldID
                    write("ack", "reload-failed replaced=\(replaced) ready=\(owner.ready) failed=\(owner.failed) writable=\(writable as? Bool == true)")
                    return
                case "map", "fullscreen", "rail", "layers", "drag", "zoom", "minus", "tiles", "gsat", "bsat", "saved": await probe(cmd); return
                case "shrink", "expand":
                    map?.panelOpen = cmd == "expand"
                    map?.update(r)
                case "center": map?.recenter(r)
                case "locate": r.requestMapPosition()
                case "hide": r.selected = nil
                case "select": r.selected = r.archive.first?.id
                case "start": r.start()
                case "pause": r.end(save: false)
                case "finish": r.end(save: true)
                case "export":
                    let data = try! r.export(r.archive[0], part: 0)
                    try! data.write(to: dir.appendingPathComponent("export.gpx"), options: .atomic)
                case "state": break
                default: fatalError()
                }
                let state = r.running ? "running" : r.waiting ? "waiting" : r.locating ? "locating" : r.current != nil ? "paused" : "idle"
                write("ack", state + (r.error != nil ? "-error" : ""))
            }
        }
    }
}
#endif
