// Local WKWebView smoke only. Run from the loopback launcher with CSP enforced.
import Foundation
import AppKit
import WebKit

guard CommandLine.arguments.count == 2, let url = URL(string: CommandLine.arguments[1]),
      url.scheme == "http", url.host == "127.0.0.1", url.port != nil,
      url.user == nil, url.password == nil, url.path == "/gis" else { exit(2) }
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let preload = """
(()=>{
  const s=window.gis341={errors:0,csp:0,gps:0,heading:0};
  window.addEventListener('error',()=>s.errors++);
  window.addEventListener('unhandledrejection',()=>s.errors++);
  window.addEventListener('securitypolicyviolation',()=>s.csp++);
  const error=console.error;
  console.error=(...a)=>{s.errors++;error.apply(console,a)};
  Object.defineProperty(navigator,'geolocation',{value:{
    getCurrentPosition(){s.gps++},watchPosition(){s.gps++;return 1},clearWatch(){}
  }});
  function Heading(){}
  Heading.requestPermission=()=>{s.heading++;return Promise.resolve('denied')};
  Object.defineProperty(window,'DeviceOrientationEvent',{value:Heading});
})();
"""
config.userContentController.addUserScript(WKUserScript(source:preload,injectionTime:.atDocumentStart,forMainFrameOnly:true))
let view = WKWebView(frame:NSRect(x:0,y:0,width:1024,height:768),configuration:config)
// Keep WebKit attached to a noninteractive test window for rendering.
let hostWindow = NSWindow(contentRect:view.frame,styleMask:[.borderless],backing:.buffered,defer:false)
hostWindow.ignoresMouseEvents = true
hostWindow.center()
hostWindow.contentView = view
hostWindow.orderFrontRegardless()
var phase = "navigation"
var rows = [[String:Any]]()
func finish(_ status:String, _ reason:String){
    let receipt:[String:Any] = ["status":status,"reason":reason,"tests":rows,"build":341,
      "scope":"macOS WKWebView nonpersistent / loopback / offline CSP"]
    let bytes = try! JSONSerialization.data(withJSONObject:receipt,options:[.sortedKeys])
    print(String(decoding:bytes,as:UTF8.self))
    fflush(stdout)
    exit(status == "PASS_SCOPED" ? 0 : 2)
}
class Driver:NSObject, WKNavigationDelegate {
    let allowedURL:URL
    init(_ allowedURL:URL){self.allowedURL=allowedURL;super.init()}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,
                 decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        decisionHandler(action.request.url == allowedURL ? .allow : .cancel)
    }
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
        finish("INCOMPLETE","navigation")
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        phase = "evaluation"
        let script = """
        ((first)=>{
        const $=id=>document.getElementById(id);
        if(APP_BUILD_NUM!==341||!document.body.classList.contains('gis-mode')||typeof tmarGpsIntegration!=='object')return {error:'boot '+APP_BUILD_NUM+' '+document.visibilityState+' '+document.body.classList.contains('gis-mode')+' errors '+gis341.errors};
        window.dispatchEvent(new Event('online'));
        $('netStatus').click();
        if(!state.forceOffline||isEffectivelyOnline()||internetApiFetchAllowed()||tileFetchAllowed('osm')
           ||$('opsecStrictConfirmDialog').open||!$('chkForceOffline').checked)return {error:'consent'};
        if(state._savedForceOffline!==first||state.opsecStrict===first)return {error:'settings'};
        if(!first&&(state.mapWaypoints.length!==1||state.mapWaypoints[0].name!=='wk341'))return {error:'waypoint'};
        if(first)state.mapWaypoints.push({id:'wk341',name:'wk341',lat:1,lon:2,meta:null});
        if(!saveStore())return {error:'save'};
        const raw=JSON.parse(localStorage.getItem(STORAGE_KEY));
        if(raw.settings.forceOffline!==first||raw.settings.opsecStrict===first)return {error:'roundtrip'};
        if(first){
          raw.settings.forceOffline=false;
          raw.settings.opsecStrict=true;
          localStorage.setItem(STORAGE_KEY,JSON.stringify(raw));
        }
        $('btnGpsRecorder').click();
        return 'opened';
        })(\(rows.isEmpty ? "true" : "false"))
        """
        let inspect = """
        (()=>{
          const $=id=>document.getElementById(id);
          const rec=$('gpsRecorderDialog').open || $('gpsHudOptions').getBoundingClientRect().width>0;
          const s=window.gis341;
          return {fresh:\(rows.isEmpty ? "true" : "false"),offline:state.forceOffline,strict:state.opsecStrict,
            width:innerWidth,visibility:document.visibilityState,rec,revealed:!document.body.classList.contains('gis-boot'),pass:Object.values(s).every(n=>n===0)&&state.forceOffline, ...s};
        })()
        """
        // Use a native clock. Page timers can be suspended in background WebKit.
        DispatchQueue.main.asyncAfter(deadline:.now()+2) {
          webView.evaluateJavaScript(script) { out, error in
            if let err=(out as? [String:Any])?["error"] as? String { finish("FAIL",err);return }
            guard error==nil, (out as? String)=="opened" else {
                finish("INCOMPLETE","evaluation "+String((error as NSError?)?.code ?? -1));return
            }
            phase = "rec"
            DispatchQueue.main.asyncAfter(deadline:.now()+1) {
              webView.evaluateJavaScript(inspect) { v, _ in
                guard let row = v as? [String:Any] else { finish("INCOMPLETE","result");return }
                rows.append(row)
                guard row["pass"] as? Bool == true else {finish("FAIL","browser check");return}
                if rows.count==1 {
                    phase = "reload"
                    hostWindow.setContentSize(NSSize(width:390,height:844))
                    webView.reload()
                } else {
                    let visible = rows.allSatisfy { ($0["visibility"] as? String) == "visible"
                        && ($0["revealed"] as? Bool) == true && ($0["rec"] as? Bool) == true }
                    if !visible { finish("INCOMPLETE","visual check or REC pending");return }
                    finish("PASS_SCOPED","")
                }
              }
            }
          }
        }
    }
}
let driver=Driver(url)
view.navigationDelegate=driver
view.load(URLRequest(url:url))
DispatchQueue.main.asyncAfter(deadline:.now()+45){finish("INCOMPLETE","timeout " + phase)}
app.run()
