import Foundation
import AppKit
import WebKit

let url = URL(string: CommandLine.arguments[1])!
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let preload = """
(()=>{
 let next=0,watches=0,gets=0,last=null;const active=new Map();
 Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok,fail,opts){const id=++next;watches++;last=ok;active.set(id,{ok,fail,opts});return id},clearWatch(id){active.delete(id)},getCurrentPosition(ok,fail){gets++;if(fail)fail({code:2})}}});
 window.__tmarFakeGps={get active(){return active.size},get watches(){return watches},get gets(){return gets},emit(p){for(const a of active.values())a.ok(p)},late(p){if(last)last(p)},deny(){for(const a of active.values())a.fail({code:1})}};
 window.confirm=()=>true;
 window.__qaVisibility=[];document.addEventListener("visibilitychange",()=>window.__qaVisibility.push({state:document.visibilityState,hidden:document.hidden}));window.addEventListener("pagehide",()=>window.__qaVisibility.push({event:"pagehide"}));window.__qaErrors=[];window.addEventListener("error",e=>__qaErrors.push(String(e.message)));window.addEventListener("unhandledrejection",e=>__qaErrors.push(String(e.reason)));window.__qaCompassRequests=0;
 function MockDeviceOrientationEvent(){}
 MockDeviceOrientationEvent.requestPermission=()=>{window.__qaCompassRequests++;return Promise.resolve('granted')};
 Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:MockDeviceOrientationEvent});
})();
"""
config.userContentController.addUserScript(WKUserScript(source:preload,injectionTime:.atDocumentStart,forMainFrameOnly:true))
let view = WKWebView(frame:NSRect(x:0,y:0,width:1440,height:900),configuration:config)
let window = NSWindow(contentRect:NSRect(x:0,y:0,width:1440,height:900),styleMask:[.borderless],backing:.buffered,defer:false)
window.contentView = view
window.orderFrontRegardless()
let source = try! String(contentsOfFile:CommandLine.arguments[2],encoding:.utf8)
var done=false
func finish(_ result: [String:Any],_ code:Int32){
 if done{return};done=true
 let data = try! JSONSerialization.data(withJSONObject:result,options:[.sortedKeys])
 print(String(data:data,encoding:.utf8)!)
 fflush(stdout)
 app.stop(nil)
 exit(code)
}
class Driver: NSObject, WKNavigationDelegate {
 func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
  decisionHandler(action.request.url?.absoluteString == url.absoluteString ? .allow : .cancel)
 }
 func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation:WKNavigation!, withError error:Error){finish(["status":"INCOMPLETE","error":String(describing:error)],2)}
 func webView(_ webView: WKWebView,didFinish navigation:WKNavigation!){
 Task { @MainActor in
  var results = [String]()
  var diagnostics = [[String:Any]]()
  do {
   func run(_ script:String) async throws -> Any? {
    return try await webView.callAsyncJavaScript(script,arguments:[:],in:nil,contentWorld:.page)
   }
   @MainActor func viewport(_ w:CGFloat,_ h:CGFloat) async throws {
    window.setContentSize(NSSize(width:w,height:h))
    window.center()
    window.orderFrontRegardless()
    view.frame = NSRect(x:0,y:0,width:w,height:h)
    try await Task.sleep(nanoseconds:500_000_000)
    _ = try await run("if(document.hidden)throw Error('QA window not visible');return true")
   }
   func tests(_ name:String) async throws {
    let raw = try await run("return await "+name+"()")
    guard let items = raw as? [[String:Any]] else {throw NSError(domain:"QA",code:1,userInfo:[NSLocalizedDescriptionKey:"Unexpected test result "+name])}
    for item in items {
     guard let label=item["name"] as? String, item["pass"] as? Bool == true else {throw NSError(domain:"QA",code:2,userInfo:[NSLocalizedDescriptionKey:"Test failed "+name])}
     results.append(label)
     fputs("PASS "+label+"\n",stderr);fflush(stderr)
    }
   }
   _ = try await run("const end=Date.now()+20000;while(Date.now()<end){if(document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===336&&!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')&&!document.getElementById('gpsArchiveImport').disabled)return true;await new Promise(r=>setTimeout(r,100))}throw Error('boot timeout')")
   _ = try await run("(0,eval)("+String(data:try JSONEncoder().encode(source),encoding:.utf8)!+");return true")
   try await viewport(1440,900);try await tests("runDesktopTests")
   try await viewport(390,844);try await tests("runMobileTests")
   for (w,h):(CGFloat,CGFloat) in [(320,640),(390,844),(768,1024),(844,390)] {
    try await viewport(w,h)
    let d=try await run("return {width:innerWidth,height:innerHeight,hidden:document.hidden,visibility:document.visibilityState,events:window.__qaVisibility,active:window.__tmarFakeGps.active,watches:window.__tmarFakeGps.watches,status:document.getElementById('gpsRecorderStatus').textContent}")
    if let d=d as? [String:Any]{diagnostics.append(d)}
    try await tests("checkHudViewport")
   }
   try await viewport(390,844);try await tests("runFinishHudTests")
   let errors=(try await run("return window.__qaErrors")) as? [String] ?? ["unavailable"]
   let pass=results.count==16&&errors.isEmpty
   finish(["status":pass ? "PASS":"INCOMPLETE","tests":results,"diagnostics":diagnostics,"errors":errors],pass ? 0:2)
  } catch { finish(["status":"INCOMPLETE","tests":results,"diagnostics":diagnostics,"error":String(describing:error)],2) }
 }

 }
}
let driver=Driver()
view.navigationDelegate=driver
view.load(URLRequest(url:url))
DispatchQueue.main.asyncAfter(deadline:.now()+85){finish(["status":"INCOMPLETE","error":"timeout"],2)}
app.run()
