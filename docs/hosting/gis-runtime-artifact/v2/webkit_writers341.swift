// Concurrency test only. Both views share one nonpersistent store.
import Foundation
import AppKit
import WebKit

let visible = CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--visible-342"
let lab = CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--lab-recovery-data"
let emergency = CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--emergency-345"
let compact = emergency || (CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--restore-345")
let exact = compact || lab || (CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--restore-344")
let rollback = exact || (CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--gps-rollback-343")
let gpsStart = rollback || (CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--gps-start-343")
let writer = visible || gpsStart || (CommandLine.arguments.count == 3 && CommandLine.arguments[2]=="--profile-342")
guard CommandLine.arguments.count == 2 || writer, let url=URL(string:CommandLine.arguments[1]),
      url.scheme=="http", url.host=="127.0.0.1", url.port != nil, url.path=="/gis",
      url.user==nil, url.password==nil, url.query==nil, url.fragment==nil else { exit(2) }
let app=NSApplication.shared
app.setActivationPolicy(.accessory)
if visible { app.finishLaunching() }
let config=WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let checks="""
(()=>{
  const qa=window.trialQA={errors:0,gps:0,storage:0,db:0};
  for(const name of ['error','unhandledrejection','securitypolicyviolation'])
    window.addEventListener(name,()=>qa.errors++);
  Object.defineProperty(navigator,'geolocation',{value:{
    getCurrentPosition(ok){qa.gps++;qa.fix=ok},watchPosition(){qa.gps++;return 1},clearWatch(){}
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
// Optional noninteractive rendering check. Never make this app key.
let host:NSWindow? = visible ? NSWindow(contentRect:NSRect(x:0,y:0,width:390,height:720),
    styleMask:[.borderless],backing:.buffered,defer:false) : nil
host?.ignoresMouseEvents=true
func render(_ view:WKWebView){
    if let window=host {
        window.setContentSize(view.frame.size)
        window.contentView=view
        window.center()
        window.orderFrontRegardless()
        window.displayIfNeeded()
    }
}
var tests=[String]()
func finish(_ status:String,_ reason:String="")->Never{
    let record:[String:Any]=["status":status,"reason":reason,"tests":tests,
        "scope":"macOS WebKit \(visible ? "visible" : "offscreen"), shared nonpersistent profile, loopback, offline CSP"]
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
func pump(){
    let until=Date(timeIntervalSinceNow:0.05)
    if visible {
        while Date()<until, let event=app.nextEvent(matching:.any,until:until,inMode:.default,dequeue:true) {
            app.sendEvent(event)
        }
        app.updateWindows()
    } else { RunLoop.current.run(until:until) }
}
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
    if visible {
        let hidden=probe(view,"document.hidden")
        let boot=probe(view,"document.body.classList.contains('gis-boot')")
        let occluded=host?.occlusionState.contains(.visible) != true
        finish("INCOMPLETE",step+" hidden=\(hidden) boot=\(boot) occluded=\(occluded)")
    }
    finish("INCOMPLETE",step)
}
func check(_ view:WKWebView,_ expression:String,_ step:String){
    if !probe(view,expression){finish("FAIL",step)}
    tests.append(step)
}
// An offscreen WKWebView may defer the visual reveal until the first frame.
// Require initialization and exclusive ownership. Do not claim a visible UI.
let own = writer ? "(typeof gisProfile!=='undefined'&&APP_BUILD_NUM===\(exact ? (compact ? 345 : 344) : (gpsStart ? 343 : 342))&&gisProfile.writable())"
                 : "(typeof profileTrialOwner==='boolean'&&profileTrialOwner)"
let gate = writer ? "gisProfileGate" : "profileGateTrial"
let ready="""
document.readyState==='complete'&&\(own)&&!document.body.inert&&
(document.hidden||!document.body.classList.contains('gis-boot'))&&
document.getElementById('gpsArchiveImport')?.disabled===false
"""
let quiet="trialQA.errors===0&&trialQA.gps===0"
if gpsStart {
    let view=openTrial(390)
    let idle=quiet+"&&state.forceOffline&&!state.lastResult&&!_gisMapGpsFixTransient"
    let initial="state.viewCenter.lat===44.1027&&state.viewCenter.lon===9.8236"
    func reopen(_ stage:String) {
        _ = probe(view,"window.oldGPSDocument=true;true")
        view.reload()
        waitFor(view,"!window.oldGPSDocument&&"+ready,stage)
    }
    waitFor(view,ready,"first boot")
    check(view,"isSecureContext&&"+initial+"&&"+idle,"offline first boot at default without sensors")
    check(view,"""
      (()=>{
        document.getElementById('btnGisMapMyLocation').click();
        if(trialQA.gps!==1||!trialQA.fix)return false;
        trialQA.fix({timestamp:1700000000000,coords:{latitude:0,longitude:-7.5,accuracy:3,altitude:87}});
        const a=\(rollback ? "loadStore()?.gpsReopen" : "JSON.parse(localStorage.getItem(GPS_START_KEY))");
        state.viewCenter={lat:12,lon:23};
        return a.lat===0&&a.lon===-7.5&&a.ts===1700000000000&&Object.keys(a).length===3&&
          !state.history.length&&waypointAdd(1,2,'synthetic',null)&&trialQA.errors===0;
      })()
    ""","one explicit fix, pan and waypoint save")
    reopen("reload after pan")
    check(view,"state.viewCenter.lat===0&&state.viewCenter.lon===-7.5&&state.mapWaypoints.length===1&&"+idle,
          "reload restores point, no GPS or live quality")
    if rollback {
        check(view,"localStorage.getItem(GPS_START_KEY)===null&&state.mapWaypoints[0].lat===1&&state.mapWaypoints[0].lon===2",
              "coordinates absent from standalone key")
        if lab || emergency {
            check(view,"(()=>{state._savedForceOffline=false;return saveStore()&&loadStore().settings.forceOffline===false&&!!loadStore().gpsReopen})()",
                  "prepare synthetic prior online preference on candidate")
        }
        _ = probe(view,"window.oldGPSDocument=true;true")
        view.reload()
        // The old build can trigger CSP refusals. Keep GPS and data checks
        // independent, and do not treat 337 as passing a network safety test.
        waitFor(view,"""
            !window.oldGPSDocument&&document.readyState==='complete'&&
            typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===\(lab ? "'LAB'" : "337")&&
            document.getElementById('gpsArchiveImport')?.disabled===false
            """,emergency ? "337E ready" : (lab ? "laboratory document ready" : "original 337 ready"))
        let intact="state.mapWaypoints.length===1&&state.mapWaypoints[0].lat===1&&state.mapWaypoints[0].lon===2"
        check(view, intact+"&&trialQA.gps===0&&loadStore()?.gpsReopen===undefined&&localStorage.getItem('coordconv_gps_start_v1')===null",
              (lab || emergency) ? "recovery forgets only the launch point" : "337 restart forgets the launch point without clearing history")
        if lab || emergency {
            for _ in 0..<22 { pump() }
            let recoveryID = emergency ? "GIS-EMERGENCY-337E" : "GIS-LAB-RECOVERY-ONLY"
            check(view,quiet+"&&APP_BUILD_ID==='\(recoveryID)'&&state.forceOffline&&!isEffectivelyOnline()&&" +
                  "loadStore().settings.forceOffline===false&&document.getElementById('chkForceOffline').checked&&" +
                  "document.getElementById('netStatus').classList.contains('forced')&&" +
                  "document.querySelector('#netStatus .net-label').textContent===t('net.forced')",
                  "offline recovery despite stored online preference, coherent badge and no CSP violation or GPS")
        }
        reopen(emergency ? "return from 337E" : (lab ? "return from LAB" : "return from 337"))
        if lab || emergency {
            check(view,"loadStore().settings.forceOffline===false&&state.forceOffline&&"+quiet,
                  "candidate stays offline without overwriting the saved choice")
        }
        check(view, initial+"&&"+idle+"&&"+intact+"&&gisGpsStart.center()===null",
              "no point resurrection or GPS restart after rollback")
        check(view,"""
          (()=>{
            document.getElementById('btnGisMapMyLocation').click();
            if(trialQA.gps!==1||!trialQA.fix)return false;
            trialQA.fix({timestamp:1700000000010,coords:{latitude:0,longitude:-4.5,accuracy:3}});
            return loadStore()?.gpsReopen?.lon===-4.5;
          })()
        ""","explicit subsequent GPS works")
    }
    check(view,"""
      (()=>{const box=document.getElementById('gpsStartToggle');
        if(!box.checked||box.disabled)return false;
        box.click();
        return localStorage.getItem(GPS_START_KEY)==='off'&&!box.checked&&
          \(rollback ? "loadStore()?.gpsReopen===undefined" : "true");
      })()
    ""","settings switch forgets anchor")
    reopen("reload after opt out")
    check(view,initial+"&&!document.getElementById('gpsStartToggle').checked&&state.mapWaypoints.length===1&&"+idle,
          "default restored without loss of waypoint")
    finish("PASS_SCOPED")
}
// AppKit can retain the first view until the autorelease pool drains.
// Verify disposal, then independently wait for the browser lock to disappear.
weak var previous:WKWebView?
let second:WKWebView=autoreleasepool {
    let first=openTrial(1024)
    previous=first
    render(first)
    waitFor(first,ready,"first owner boot")
    check(first,"isSecureContext&&state.forceOffline&&waypointAdd(1,2,'alpha',null)&&trialQA.storage>0&&"+quiet,
          "first owner writes alpha offline")
    if visible {
        waitFor(first,"!document.hidden&&!document.body.classList.contains('gis-boot')","map revealed")
        check(first,"innerWidth===1024&&document.body.classList.contains('gis-mode')&&"+quiet,
              "visible 1024 owner revealed")
    }
    let second=openTrial(390)
    render(second)
    waitFor(second,"document.getElementById('\(gate)')?.dataset.reason==='busy'","busy second tab")
    check(second,"!\(own)&&saveStore()===false&&loadStore().mapWaypoints.length===1&&"+quiet,
          "second tab denied on same store")
    if visible {
        waitFor(second,"!document.hidden","second visible")
        check(second,"""
        (()=>{const g=document.getElementById('gisProfileGate'),b=document.getElementById('gisProfileRetry'),
        r=b.getBoundingClientRect();
        return innerWidth===390&&r.height>=44&&r.bottom<=innerHeight&&r.top>=0&&r.left>=0&&r.right<=innerWidth&&
          g.scrollWidth<=g.clientWidth&&getComputedStyle(g).display!=='none'&&b.textContent==='Riprova'&&
          document.getElementById('gisProfileTitle').textContent==='GIS è già aperto'})()
        ""","visible 390 gate, Italian message and reachable retry")
    }
    check(first,"waypointAdd(3,4,'beta',null)&&loadStore().mapWaypoints.length===2&&"+quiet,
          "owner still writes beta")
    waitFor(second,"loadStore().mapWaypoints.length===2","beta visible to peer")
    let stale="""
    (()=>{const el=document.getElementById('themeSelect');el.value='dark';
    el.dispatchEvent(new Event('change',{bubbles:true}));
    return saveStore()===false&&trialQA.storage===0&&trialQA.db===0&&
    loadStore().mapWaypoints.map(p=>p.name).join(',')==='alpha,beta'&&trialQA.errors===0&&trialQA.gps===0})()
    """
    check(second,stale,"no writes or sensor activation from blocked peer")
    return second
}
let deadline=Date(timeIntervalSinceNow:5)
while previous != nil && Date()<deadline { autoreleasepool { pump() } }
if previous != nil { finish("INCOMPLETE","first view retained") }
tests.append("owning WKWebView disposed")
waitFor(second,"""
(()=>{navigator.locks.query().then(r=>{window.available=!r.held.some(l=>l.name==='tmar-gis-profile-writer-v1')});
return window.available===true})()
""","owner released")
_ = probe(second,"document.querySelector('#\(gate) button').click();true")
waitFor(second,ready,"retry after release")
check(second,"state.mapWaypoints.map(p=>p.name).join(',')==='alpha,beta'&&state.forceOffline&&"+quiet,
      "manual retry reads both points offline")
if visible {
    waitFor(second,"!document.hidden&&!document.body.classList.contains('gis-boot')","revealed after retry")
    check(second,"document.getElementById('gisProfileGate').hidden&&innerWidth===390&&"+quiet,
          "visible 390 owner revealed after retry")
}
finish("PASS_SCOPED")
