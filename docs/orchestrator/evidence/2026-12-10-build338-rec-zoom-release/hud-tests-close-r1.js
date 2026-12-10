const H$=id=>document.getElementById(id);
const hc=id=>H$(id).click(),hv=e=>!!e?.getClientRects().length&&getComputedStyle(e).display!=="none";
const hw=async(f,m,ms=12000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await f())return;await new Promise(r=>setTimeout(r,50))}throw Error("TIMEOUT "+m)};
const hs=ms=>new Promise(r=>setTimeout(r,ms));
const ha=(v,m)=>{if(!v)throw Error(m||"assertion")};
const ht=async(name,fn)=>{await fn();console.log("TEST_PASS "+name);return {name,pass:true}};
const hi=()=>!H$("gpsArchiveImport").disabled;
function hudLayout(){
 const h=H$("gpsMobileHud").getBoundingClientRect(),head=document.querySelector("body>header").getBoundingClientRect(),map=H$("miniMap").getBoundingClientRect();
 const cell=H$("gpsHudTime").parentElement.getBoundingClientRect(),v=H$("gpsHudTimeValue").getBoundingClientRect();
 return {viewport:[innerWidth,innerHeight],hud:[h.left,h.top,h.right,h.bottom],headerBottom:head.bottom,map:[map.left,map.top,map.right,map.bottom],cell:[cell.left,cell.right],time:[v.left,v.right],text:H$("gpsHudTimeValue").textContent,timeFont:parseFloat(getComputedStyle(H$("gpsHudTimeValue")).fontSize),speedFont:parseFloat(getComputedStyle(H$("gpsHudSpeed")).fontSize)};
}
async function runDesktopTests(){
 const out=[],f=window.__tmarFakeGps;
 await hw(hi,"boot");
 out.push(await ht("local HUD build; boot never starts GPS or compass",()=>{ha(APP_BUILD_NUM===338&&APP_BUILD_ID==="GPS-REC-HUD-A");ha(f.watches===0&&window.__qaCompassRequests===0);ha(H$("gpsMobileHud").hidden)}));
 state.forceOffline=true;state.opsecStrict=true;state.geocodeEnabled=false;state.geocodeReverseAuto=false;state.geocodeBatchLoc=false;updateNetStatus();
 out.push(await ht("desktop REC and style dialog use shared dark and light palette",()=>{
   hc("btnGpsRecorder");ha(H$("gpsRecorderDialog").open&&!hv(H$("gpsMobileHud")));
   const probe=document.createElement("dialog");probe.className="app-modal";document.body.append(probe);
   try{for(const theme of ["dark","light"]){
     document.documentElement.dataset.theme=theme;
     const ref=getComputedStyle(probe),rec=getComputedStyle(H$("gpsRecorderDialog")),style=getComputedStyle(H$("gpsStyleDialog"));
     ha(rec.backgroundColor===ref.backgroundColor&&rec.color===ref.color,"REC theme "+theme+" "+JSON.stringify([rec.backgroundColor,ref.backgroundColor,rec.color,ref.color]));
     ha(style.backgroundColor===ref.backgroundColor&&style.color===ref.color,"style theme "+theme);
   }}finally{probe.remove();document.documentElement.dataset.theme="dark"}
   hc("btnGpsRecorder");ha(!H$("gpsRecorderDialog").open&&f.active===0);
 }));
 out.push(await ht("non-GIS dialog remains native modal; cancel does not start acquisition",()=>{
   const was=document.body.classList.contains("gis-mode");
   try{document.body.classList.remove("gis-mode");tmarGpsIntegration.open(false);const d=H$("gpsRecorderDialog");ha(d.open&&d.matches(":modal")&&d.getAttribute("aria-modal")==="true");d.dispatchEvent(new Event("cancel",{cancelable:true}));ha(!d.open&&f.active===0)}
   finally{document.body.classList.toggle("gis-mode",was)}
 }));
 return out;
}
async function runMobileTests(){
 const out=[],f=window.__tmarFakeGps,j=createGpsJournal(window);await j.open();
 out.push(await ht("mobile REC replaces title and toolbar; map not covered by modal",async()=>{
   hc("btnGpsRecorder");await hw(()=>hv(H$("gpsMobileHud")),"HUD");await hs(300);
   ha(!H$("gpsRecorderDialog").open&&!hv(document.querySelector("header .header-inner")),"dialog/header");ha(f.watches===0,"implicit GPS");
   const g=hudLayout();ha(g.map[1]>=g.headerBottom-2&&g.map[3]-g.map[1]>=120,"map geometry "+JSON.stringify(g));
   ha(H$("gpsHudMetrics").querySelectorAll("[data-hud-field]").length===6&&H$("gpsHudMetrics").querySelectorAll('[data-hud-field="count"],[data-hud-field="course"]').length===0,"metric scope");
 }));
 out.push(await ht("north is actionable; Auto before Start has feedback without acquiring GPS",()=>{
   hc("gpsHudNorth");ha(f.watches===0&&H$("gpsHudNorth").getAttribute("aria-pressed")==="true");ha(H$("gpsHudHint").textContent.length>0);ha(!H$("gpsHudAuto"));
 }));
 out.push(await ht("true REC clock starts before samples; one explicit watcher",async()=>{
   hc("gpsHudAction");await hw(()=>f.active===1&&hi(),"start");
   await hw(()=>/^00:00:0[1-9]$/.test(H$("gpsHudTimeValue").textContent),"clock");
   ha((await j.currentDraft()).pointCount===0&&H$("gpsHudSampleTime").textContent==="00:00:00","sample timer confused");
   ha(f.watches===1&&state.forceOffline===true&&state.opsecStrict===true);
 }));
 out.push(await ht("six HUD metrics mirror canonical recorder values",async()=>{
   f.emit({timestamp:Date.now(),coords:{latitude:.01,longitude:.02,accuracy:4,altitude:12,altitudeAccuracy:2,speed:1,heading:30}});
   await hw(async()=> (await j.currentDraft())?.pointCount===1&&hi(),"sample");
   for(const [a,b] of [["gpsHudSpeed","gpsStatSpeed"],["gpsHudDistance","gpsStatDistance"],["gpsHudAltitude","gpsStatAltitude"],["gpsHudAccuracy","gpsStatAccuracy"],["gpsHudCompass","gpsStatCompass"]])ha(H$(a).textContent===H$(b).textContent,a);
 }));
 out.push(await ht("autocenter and direction reuse same state; North exits rotation",async()=>{
   if(!H$("gpsFollow").checked)hc("gpsHudFollow");ha(H$("gpsFollow").checked&&H$("gpsHudFollow").getAttribute("aria-pressed")==="true");
   hc("gpsHudNorth");await hw(()=>document.querySelector(".tile-map.gps-nav-rotated"),"direction");
   ha(H$("gpsHudNorth").getAttribute("aria-pressed")==="false");ha(!H$("gpsHudNorth").textContent.startsWith("N "));hc("gpsHudNorth");
   await hw(()=>!document.querySelector(".tile-map.gps-nav-rotated"),"north");
   ha(H$("gpsHudNorth").getAttribute("aria-pressed")==="true"&&f.active===1&&state.forceOffline===true);
 }));
 out.push(await ht("settings field mask and Undo share canonical preferences; return preserves watcher",async()=>{
   hc("gpsHudOptions");ha(H$("gpsRecorderDialog").open&&!H$("gpsRecorderSettings").hidden&&hv(H$("gpsHudDetailsStats")),"settings");
   const a=document.querySelector('#gpsMobileHud [data-hud-field="altitude"]');
   hc("gpsField_altitude");await hw(()=>a.hidden&&hi(),"field setting");
   hc("gpsUndo");await hw(()=>!a.hidden&&hi(),"field undo");
   hc("gpsHudReturn");ha(!H$("gpsRecorderDialog").open&&hv(H$("gpsMobileHud"))&&f.active===1);
 }));
 j.close();return out;
}
async function checkHudViewport(){
 const out=[],f=window.__tmarFakeGps;
 ha(hv(H$("gpsMobileHud"))&&!H$("gpsRecorderDialog").open,"HUD missing");
 if(!window.__hudTestNow){
   window.__hudTestNow=performance.now.bind(performance);
   Object.defineProperty(performance,"now",{configurable:true,value:()=>window.__hudTestNow()+123*3600000});
 }
 await hw(()=>/^123:/.test(H$("gpsHudTimeValue").textContent),"3-digit hours");
 await hs(150);
 out.push(await ht("timer and touch geometry "+innerWidth+"x"+innerHeight,()=>{
   const g=hudLayout();ha(g.time[0]>=g.cell[0]+4&&g.time[1]<=g.cell[1]-4&&g.timeFont<g.speedFont,"timer overflow "+JSON.stringify(g));
   ha(getComputedStyle(H$("gpsHudTimeValue")).whiteSpace==="nowrap"&&H$("gpsHudTimeValue").getClientRects().length===1,"timer wraps");
   ha(g.hud[0]>=0&&g.hud[2]<=innerWidth+1&&g.map[1]>=g.headerBottom-2&&g.map[3]-g.map[1]>=120,"HUD geometry "+JSON.stringify(g));
   for(const b of H$("gpsMobileHud").querySelectorAll("button")){const r=b.getBoundingClientRect();ha(r.height>=43.5&&r.left>=0&&r.right<=innerWidth+1,"button geometry "+b.id);const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);ha(hit&&b.contains(hit),"button occluded "+b.id)}
   ha(f.active===1,"resize changed watcher");
 }));return out;
}
async function runFinishHudTests(){
 const out=[],f=window.__tmarFakeGps,j=createGpsJournal(window);await j.open();
 if(window.__hudTestNow){delete performance.now;delete window.__hudTestNow}
 out.push(await ht("minimize restores header and reopen preserves recording",async()=>{
   const watches=f.watches;hc("gpsHudToggle");await hs(200);ha(H$("gpsMobileHud").hidden&&hv(document.querySelector("header .header-inner"))&&f.active===1);
   hc("btnGpsRecorder");await hw(()=>hv(H$("gpsMobileHud")),"reopen HUD");ha(f.watches===watches&&f.active===1);
 }));
 out.push(await ht("pause/resume uses canonical recording controls",async()=>{
   hc("gpsHudAction");await hw(async()=>f.active===0&&(await j.currentDraft())?.status==="paused"&&hi(),"pause");
   hc("gpsHudAction");await hw(()=>f.active===1&&hi(),"resume");ha(f.watches===2);
 }));
 out.push(await ht("Stop from HUD opens finalization; clock freezes; save retains sample",async()=>{
   hc("gpsHudStop");await hw(async()=> (await j.currentDraft())?.status==="stopped"&&hi(),"stop");
   ha(H$("gpsRecorderDialog").open&&!H$("gpsFinish").hidden&&hv(H$("gpsSave")),"finish missing");
   const t=H$("gpsHudTimeValue").textContent;await hs(1200);ha(t===H$("gpsHudTimeValue").textContent,"clock not frozen");
   const r=await j.currentDraft();hc("gpsSave");await hw(async()=>await j.currentDraft()===null&&hi(),"save");
   ha((await j.snapshot(r.id)).samples.length===1&&f.active===0,"sample lost");
 }));
 j.close();return out;
}

async function runModalReviewCases(){
 const out=[],fake=window.__tmarFakeGps,d=H$("gpsRecorderDialog"),s=H$("gpsStyleDialog");
 out.push(await ht("review: GIS REC and style dialogs non-modal, explicit close and map remains interactive",async()=>{
  ha(document.body.classList.contains("gis-mode")&&!d.open&&!s.open);
  hc("btnGpsRecorder");ha(d.open&&!d.matches(":modal")&&d.getAttribute("aria-modal")==="false");
  hc("gpsRecorderConfigBtn");hc("gpsOpenStyle");ha(s.open&&!s.matches(":modal")&&s.getAttribute("aria-modal")==="false");
  const m=H$("miniMap").getBoundingClientRect();
  ha([.15,.35,.65,.85].some(x=>[.2,.5,.8].some(y=>H$("miniMap").contains(document.elementFromPoint(m.left+m.width*x,m.top+m.height*y)))),"no map hit point");
  hc("gpsCloseStyle");ha(!s.open&&d.open);hc("gpsRecorderConfigBtn");hc("btnGpsRecorder");ha(!d.open&&fake.active===0&&fake.watches===0);
  await hs(100);
 }));
 out.push(await ht("review: non-GIS REC and style modal; ESC closes only active dialog without GPS",async()=>{
  document.body.classList.remove("gis-mode");
  try{
   tmarGpsIntegration.open(false);ha(d.open&&d.matches(":modal")&&d.getAttribute("aria-modal")==="true");
   hc("gpsRecorderConfigBtn");hc("gpsOpenStyle");ha(s.open&&s.matches(":modal")&&s.getAttribute("aria-modal")==="true");
   s.dispatchEvent(new Event("cancel",{cancelable:true}));ha(!s.open&&d.open);
   hc("gpsRecorderConfigBtn");d.dispatchEvent(new Event("cancel",{cancelable:true}));ha(!d.open&&fake.active===0&&fake.watches===0);
  }finally{document.body.classList.add("gis-mode")}
  await hs(100);
 }));
 return out;
}

async function checkMobileUxViewport(){
 const out=[],f=window.__tmarFakeGps,d=H$("gpsRecorderDialog"),body=H$("gpsRecorderBody"),hud=H$("gpsMobileHud");
 const watches=f.watches;
 out.push(await ht("one-line four-button HUD "+innerWidth+"x"+innerHeight,()=>{
   const buttons=[...hud.querySelectorAll(".gps-hud-actions button")];ha(buttons.length===4&&!H$("gpsHudAuto"));
   for(const b of buttons){const r=b.getBoundingClientRect(),c=getComputedStyle(b),range=document.createRange();range.selectNodeContents(b);const t=range.getBoundingClientRect();ha(c.whiteSpace==="nowrap"&&r.height>=43.5&&t.width<=b.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)+1.5&&t.left>=r.left&&t.right<=r.right,"label clipping "+b.id+" "+JSON.stringify({button:r.width,text:t.width,font:c.fontSize}));}
 }));
 out.push(await ht("settings-only layout, X and gear reset scroll "+innerWidth+"x"+innerHeight,async()=>{
   hc("gpsHudOptions");await hs(200);
   ha(d.open&&!H$("gpsRecorderSettings").hidden,"settings open");
   for(const id of ["gpsRecorderConfigBtn","gpsRecorderControlRow","gpsFollowRow","gpsFollowHint","gpsRecorderStatus","gpsFixQuality"])ha(!hv(H$(id)),"duplicate "+id);
   const x=H$("gpsHudReturn"),r=x.getBoundingClientRect(),head=H$("gpsRecorderHead").getBoundingClientRect();
   ha(x.classList.contains("app-modal-close")&&x.type==="button"&&!x.querySelector("svg")&&getComputedStyle(x,"::before").content.includes("\u00d7")&&getComputedStyle(x,"::before").display!=="none","canonical close glyph");
   ha(hv(x)&&x.querySelector("svg")&&x.textContent.trim()===""&&r.height>=43.5&&r.width>=43.5&&r.right<=head.right+1,"close control");
   const select=H$("gpsMode"),lab=H$("gpsSamplingLabel"),sr=select.getBoundingClientRect(),lr=lab.getBoundingClientRect();
   ha(sr.width>=lr.width-2&&sr.left>=lr.left-1&&sr.right<=lr.right+1,"sampling full width");
   const style=getComputedStyle(select),canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
   ctx.font=style.fontSize+" "+style.fontFamily;
   const max=Math.max(...[...select.options].map(o=>ctx.measureText(o.textContent).width));
   ha(max+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+20<=select.clientWidth+1,"sampling labels clip "+JSON.stringify({max,width:select.clientWidth}));
   const dr=d.getBoundingClientRect();ha(dr.left>=-1&&dr.right<=innerWidth+1&&dr.top>=-1&&dr.bottom<=innerHeight+1,"panel bounds");
   body.scrollTop=body.scrollHeight;await hs(30);hc("gpsHudReturn");ha(!d.open&&hv(hud)&&f.watches===watches&&f.active===1,"X stops recording");
   hc("gpsHudOptions");await hs(100);ha(d.open&&body.scrollTop===0,"reopen scroll");
   body.scrollTop=body.scrollHeight;hc("gpsHudOptions");ha(!d.open&&f.active===1,"gear close");
   hc("gpsHudOptions");await hs(100);ha(body.scrollTop===0,"gear reopen scroll");hc("gpsHudReturn");
   ha(!d.open&&f.watches===watches&&f.active===1&&state.forceOffline===true&&state.opsecStrict===true);
 }));
 return out;
}
