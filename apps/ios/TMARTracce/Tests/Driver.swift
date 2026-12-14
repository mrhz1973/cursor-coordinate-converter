#if TMAR_SIM_QA && targetEnvironment(simulator)
import Foundation
import UIKit
import WebKit

// Compiled only by Tests/check.py for an isolated simulator with synthetic coordinates.
@MainActor
enum Driver {
    static weak var map: GISMap?
    static let dir = URL.documentsDirectory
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
        let js = """
        const c = document.querySelector("canvas.tmar-route");
        const root = document.getElementById("miniMap");
        if (cmd === "tiles") {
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
            layer.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:4,clientX:x,clientY:190}));
          }
        }
        if (cmd === "zoom" && c) {
          const anchor = anchorLatLonForTileMapRender();
          renderTileMap(anchor.lat,anchor.lon,Math.min(18,state.mapZoom+1));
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
        const label=root?.querySelector(".tmar-navigation>div")?.textContent || "";
        const warning=root?.querySelector(".tmar-navigation>div+div")?.textContent || "";
        const tiles=[...root.querySelectorAll(".tile-wrap.tile-mission img.tile")].filter(img=>img.complete && img.naturalWidth>0);
        const readoutMatch=!status?.follow || !status?.count ||
             (label.includes(status.live ? "GPS · " : "Ultimo · ") && label.includes("31N"));
        const checkGeo=(label.includes("32T") || label.includes("undefined")) ? false : readoutMatch;
        return JSON.stringify({ ...status, blue, cyan, gray, readout:checkGeo, hasLabel:!!label,
          missing:!!warning, cached:tiles.length,
          controls: !!root?.querySelector(".tile-map"), initialized: !!window.tmarDisplay,
          zoom: typeof state==="object"?state.mapZoom:0,
          geoDisabled: !navigator.geolocation, network:performance.getEntriesByType("resource").filter(
             e=>/^https?:/.test(e.name) && !e.name.startsWith("https://gis-ios.tmar.invalid/")).length });
        """
        page.callAsyncJavaScript(js, arguments: ["cmd":cmd], in: nil, in: .page) { result in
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
                case "map", "drag", "zoom", "tiles": await probe(cmd); return
                case "center": map?.recenter(r)
                case "locate": r.start(locateOnly: true)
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
