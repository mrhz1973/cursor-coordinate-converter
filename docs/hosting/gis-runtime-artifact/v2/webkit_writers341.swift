// Concurrency test only. Both offscreen views share one nonpersistent store.
import Foundation
import AppKit
import WebKit

guard CommandLine.arguments.count == 2, let url=URL(string:CommandLine.arguments[1]),
      url.scheme=="http", url.host=="127.0.0.1", url.port != nil, url.path=="/gis",
      url.user==nil, url.password==nil, url.query==nil, url.fragment==nil else { exit(2) }
let app=NSApplication.shared
app.setActivationPolicy(.accessory)
let config=WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let checks="""
(()=>{
  const qa=window.trialQA={errors:0,gps:0,storage:0,db:0};
  for(const name of ['error','unhandledrejection','securitypolicyviolation'])
    window.addEventListener(name,()=>qa.errors++);
  Object.defineProperty(navigator,'geolocation',{value:{
    getCurrentPosition(){qa.gps++},watchPosition(){qa.gps++;return 1},clearWatch(){}
  }});
  Object.defineProperty(window,'DeviceOrientationEvent',{value:undefined});
  Object.defineProperty(window,'DeviceMotionEvent',{value:undefined});
  for(const [proto,kind,names] of [[Storage.prototype,'storage',['setItem','removeItem','clear']],
      [IDBObjectStore.prototype,'db',['put','add','delete','clear']]]){
    for(const name of names){
      const fn=proto[name];
      proto[name]=function(...args){
        if(kind==='db'||this===localStorage)qa[kind]++;
        return Reflect.apply(fn,this,args);
      };
    }
  }
})();
"""
config.userContentController.addUserScript(WKUserScript(source:checks,injectionTime:.atDocumentStart,
                                                        forMainFrameOnly:true))
var tests=[String]()
func finish(_ status:String,_ reason:String="")->Never{
    let record:[String:Any]=["status":status,"reason":reason,"tests":tests,
        "scope":"macOS WebKit offscreen, shared nonpersistent profile, loopback, offline CSP"]
    let bytes=try! JSONSerialization.data(withJSONObject:record,options:[.sortedKeys])
    print(String(decoding:bytes,as:UTF8.self))
    fflush(stdout)
    exit(status=="PASS_SCOPED" ? 0 : 2)
}
class OnlyLocal:NSObject, WKNavigationDelegate {
    let allowed:URL
    init(_ address:URL){allowed=address;super.init()}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,
                 decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        decisionHandler(action.request.url==allowed ? .allow : .cancel)
    }
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,
                 withError error:Error){finish("INCOMPLETE","navigation")}
}
let delegate=OnlyLocal(url)
func openTrial(_ width:Int)->WKWebView{
    let view=WKWebView(frame:NSRect(x:0,y:0,width:width,height:768),configuration:config)
    view.navigationDelegate=delegate
    view.load(URLRequest(url:url))
    return view
}
func pump(){RunLoop.current.run(until:Date(timeIntervalSinceNow:0.05))}
func probe(_ view:WKWebView,_ expression:String)->Bool{
    var answer:Bool?
    view.evaluateJavaScript(expression){value,error in
        answer = (error==nil && (value as? Bool)==true)
    }
    let cutoff=Date(timeIntervalSinceNow:4)
    while answer==nil && Date()<cutoff {pump()}
    return answer==true
}
func waitFor(_ view:WKWebView,_ expression:String,_ step:String){
    let cutoff=Date(timeIntervalSinceNow:12)
    repeat{
        if probe(view,expression){return}
        pump()
    }while Date()<cutoff
    finish("INCOMPLETE",step)
}
func check(_ view:WKWebView,_ expression:String,_ step:String){
    if !probe(view,expression){finish("FAIL",step)}
    tests.append(step)
}
let ready="""
document.readyState==='complete'&&typeof profileTrialOwner==='boolean'&&profileTrialOwner&&
!document.body.classList.contains('gis-boot')&&document.getElementById('gpsArchiveImport')?.disabled===false
"""
let quiet="trialQA.errors===0&&trialQA.gps===0"
var first:WKWebView?=openTrial(1024)
waitFor(first!,ready,"first owner boot")
check(first!,"isSecureContext&&state.forceOffline&&waypointAdd(1,2,'alpha',null)&&trialQA.storage>0&&"+quiet,
      "first owner writes alpha offline")
let second=openTrial(390)
waitFor(second,"document.getElementById('profileGateTrial')?.dataset.reason==='busy'","busy second tab")
check(second,"!profileTrialOwner&&saveStore()===false&&loadStore().mapWaypoints.length===1&&"+quiet,
      "second tab denied on same store")
check(first!,"waypointAdd(3,4,'beta',null)&&loadStore().mapWaypoints.length===2&&"+quiet,
      "owner still writes beta")
waitFor(second,"loadStore().mapWaypoints.length===2","beta visible to peer")
let stale="""
(()=>{const el=document.getElementById('themeSelect');el.value='dark';
el.dispatchEvent(new Event('change',{bubbles:true}));
return saveStore()===false&&trialQA.storage===0&&trialQA.db===0&&
loadStore().mapWaypoints.map(p=>p.name).join(',')==='alpha,beta'&&trialQA.errors===0&&trialQA.gps===0})()
"""
check(second,stale,"no writes or sensor activation from blocked peer")
first=nil
waitFor(second,"""
(()=>{navigator.locks.query().then(r=>{window.available=!r.held.some(l=>l.name==='tmar-gis-profile-writer-v1')});
return window.available===true})()
""","owner released")
_ = probe(second,"document.querySelector('#profileGateTrial button').click();true")
waitFor(second,ready,"retry after release")
check(second,"state.mapWaypoints.map(p=>p.name).join(',')==='alpha,beta'&&state.forceOffline&&"+quiet,
      "manual retry reads both points offline")
finish("PASS_SCOPED")
