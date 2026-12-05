import Foundation
import AppKit
import WebKit

let url = URL(string: CommandLine.arguments[1])!
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let config = WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
let preload = """
(()=>{let active=null,watches=0;Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(ok){watches++;active=ok;return 1},clearWatch(){active=null},getCurrentPosition(){throw Error('unexpected geolocation')}}});window.__qaGps={get watches(){return watches},get active(){return !!active},emit(p){active?.(p)}};window.__qaErrors=[];window.addEventListener('error',e=>__qaErrors.push(String(e.message)));window.addEventListener('unhandledrejection',e=>__qaErrors.push(String(e.reason)));})();
"""
config.userContentController.addUserScript(WKUserScript(source:preload,injectionTime:.atDocumentStart,forMainFrameOnly:true))
let view = WKWebView(frame:NSRect(x:0,y:0,width:1024,height:768),configuration:config)
let window = NSWindow(contentRect:NSRect(x:0,y:0,width:1024,height:768),styleMask:[.borderless],backing:.buffered,defer:false)
window.contentView = view
window.orderBack(nil)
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
 let script = """
 const tests=[], check=(name,ok)=>{if(!ok)throw Error(name);tests.push(name)}, wait=async(f)=>{for(let i=0;i<160;i++){if(await f())return;await new Promise(r=>setTimeout(r,100))}throw Error('timeout')};
 try{
 await wait(()=>typeof APP_BUILD_NUM!=='undefined'&&APP_BUILD_NUM===333&&typeof tmarGpsIntegration==='object'&&!document.body.classList.contains('gis-boot')&&!!document.getElementById('gpsArchiveImport'));
 await new Promise(r=>setTimeout(r,500));
 check('boot Build333',APP_BUILD_NUM===333);
 check('no implicit GPS',__qaGps.watches===0);
 const $=id=>document.getElementById(id);
 $('btnGpsRecorder').click();
 check('REC opens nonmodal without implicit GPS',$('gpsRecorderDialog').open&&!$('gpsRecorderDialog').matches(':modal')&&__qaGps.watches===0);
 const lock=typeof navigator.locks?.request==='function';
 if(lock){
 await wait(()=>!$('gpsStart').disabled);
 state.forceOffline=true;state.opsecStrict=true;updateNetStatus();
 $('gpsStart').click();await wait(()=>__qaGps.active);
 check('one explicit watcher',__qaGps.watches===1);
 __qaGps.emit({timestamp:Date.now(),coords:{latitude:.01,longitude:.02,accuracy:4,altitude:12,altitudeAccuracy:2,speed:1,heading:30}});
 const j=createGpsJournal(window);await j.open();
 await wait(async()=> (await j.currentDraft())?.pointCount===1);
 $('gpsRecorderMinBtn').click();await new Promise(r=>setTimeout(r,200));
 check('minimize preserves recording',__qaGps.active&&!$('gpsRecorderDialog').open);
 $('btnGpsRecorder').click();$('gpsPause').click();
 await wait(async()=>!__qaGps.active&&(await j.currentDraft())?.status==='paused');
 check('explicit pause preserves point',true);
 }else{check('unsupported Web Locks fails closed',$('gpsStart').disabled&&$('gpsArchiveImport').disabled&&__qaGps.watches===0)}
 $('gpsRecorderConfigBtn').click();check('gear opens settings',!$('gpsRecorderSettings').hidden);
 $('gpsRecorderConfigBtn').click();check('gear restores main',$('gpsRecorderSettings').hidden);
 $('gpsRecorderMinBtn').click();state.forceOffline=true;state.opsecStrict=true;state.mapLayer='osm';state.viewCenter={lat:0,lon:0};
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#27964e';ctx.fillRect(0,0,256,256);const blob=await new Promise(r=>c.toBlob(r,'image/png'));
 let delayTile=false;getTileBlobByKey=async()=>{if(delayTile)await new Promise(r=>setTimeout(r,1200));return blob};
 renderTileMap(0,0,12);
 await wait(()=>{const a=[...document.querySelectorAll('#miniMap .tile-layer > .tile-wrap > img.tile[data-layer]')];return a.length>0&&a.every(i=>i.complete&&i.naturalWidth>0)});
 delayTile=true;renderTileMap(0,0,13);
 const underlay=document.querySelector('#miniMap .gis-zoom-raster-underlay');
 check('zoom retains decoded prior raster',!!underlay&&underlay.getContext('2d').getImageData(Math.floor(underlay.width/2),Math.floor(underlay.height/2),1,1).data[3]===255);
 await wait(()=>!document.querySelector('#miniMap .gis-zoom-raster-underlay'));
 check('zoom retires temporary raster',true);
 check('no unhandled JS errors',__qaErrors.length===0);
 return {status:'PASS',tests,webLocks:lock};
 }catch(e){return {status:'INCOMPLETE',tests,error:String(e),errors:window.__qaErrors||[]}}
 """
 Task { @MainActor in
  do {
   let v = try await webView.callAsyncJavaScript(script,arguments:[:],in:nil,contentWorld:.page)
   let result=v as? [String:Any] ?? ["status":"INCOMPLETE","error":"unexpected result"]
   finish(result,(result["status"] as? String)=="PASS" ? 0:2)
  } catch { finish(["status":"INCOMPLETE","error":String(describing:error)],2) }
 }
 }
}
let driver=Driver()
view.navigationDelegate=driver
view.load(URLRequest(url:url))
DispatchQueue.main.asyncAfter(deadline:.now()+55){finish(["status":"INCOMPLETE","error":"timeout"],2)}
app.run()
