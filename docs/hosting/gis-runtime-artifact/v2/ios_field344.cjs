'use strict';
// Injected by the disposable iOS WebKit host only. No embedded or modified HTML.
function scenario({sensors,draft,area,saveArea},build=344,block='GIS-GPS-ROLLBACK-A'){
  window.violations=0;
  for(const event of ['securitypolicyviolation','error','unhandledrejection'])
    window.addEventListener(event,()=>window.violations++);
  sensors();
  const q=window.fieldSignals;
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const node=id=>document.getElementById(id);
  const anchor=()=>loadStore()?.gpsReopen;
  const expected={lat:0.04,lon:0.02,ts:1700000090000};
  const check=(ok,name)=>{if(!ok)throw Error(name)};
  const until=async(fn,name)=>{
    for(let i=0;i<90;i++){
      if(await fn())return;
      await sleep(120);
    }
    throw Error('timeout: '+name);
  };
  const last=()=>{
    const a=anchor();
    check(a&&a.lat===expected.lat&&a.lon===expected.lon&&a.ts===expected.ts,'last fix');
    check(!localStorage.getItem('coordconv_gps_start_v1'),'no legacy position');
  };
  const offline=()=>check(state.forceOffline&&!isEffectivelyOnline()&&!internetApiFetchAllowed()&&
    !tileFetchAllowed('osm')&&!window.violations,'offline and quiet');
  const point=()=>check(state.mapWaypoints.length===1&&state.mapWaypoints[0].name==='sample'&&
    state.mapWaypoints[0].lat===1&&state.mapWaypoints[0].lon===2,'waypoint');
  // WKWebView passes the previous JSON through an unordered Swift dictionary.
  // Compare every key and every array index, independent of dictionary ordering.
  const same=(x,y)=>{
    if(x===y)return true;
    if(!x||!y||typeof x!=='object'||typeof y!=='object'||Array.isArray(x)!==Array.isArray(y))return false;
    if(Array.isArray(x)&&x.length!==y.length)return false;
    const keys=Object.keys(x);
    return keys.length===Object.keys(y).length&&keys.every(k=>Object.hasOwn(y,k)&&same(x[k],y[k]));
  };
  const coverage=async(n,add=null)=>{
    const item=await area(add);
    check(item.status===['empty','partial','complete'][n]&&item.expected===2&&item.present===n&&
      item.missing===2-n&&item.hashes.length===n,'map coverage '+n);
    return item;
  };
  // Keep the comparison across app process launches outside GIS storage.
  window.iosFieldCheck=async function(step,prior){
    const completed=[],states=[];
    const observe=async()=>{
      const rec=await draft();
      if(states.at(-1)!==(rec?.status||'absent'))states.push(rec?.status||'absent');
      return rec;
    };
    const controls=()=>Object.fromEntries(['gpsRecover','gpsRetry','gpsStart','gpsPause','gpsHudAction']
      .map(id=>{const b=node(id);return [id,b?{hidden:b.hidden,disabled:b.disabled,action:b.dataset.action||''}:null]}));
    const pass=label=>completed.push(label);
    try{
      await until(()=>!document.hidden&&document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&
        !document.body.classList.contains('gis-boot')&&typeof gisProfile!=='undefined'&&gisProfile.writable()&&
        node('gpsArchiveImport')?.disabled===false,'interactive owner');
      check(isSecureContext&&APP_BUILD_NUM===build&&APP_BUILD_ID===block,'context or identity');
      offline();
      const info={width:innerWidth,height:innerHeight,locks:!!navigator.locks};
      if(step!=='return')check(!q.started&&!q.live,'no automatic GPS');
      if(step==='start'){
        check(!state.mapWaypoints.length&&!state.namedAreas?.length&&!(await draft())&&!anchor(),'fresh profile');
        pass('fresh offline profile without a fix or sensor call');
        check(waypointAdd(1,2,'sample',null),'save waypoint');
        point();
        saveArea();
        const zero=await coverage(0);
        const partial=await coverage(1,0);
        check(zero.id===partial.id,'same area');
        pass('waypoint and partial map, zero then one decoded PNG of two');
        node('btnGpsRecorder').click();
        const hud=()=>!node('gpsMobileHud').hidden;
        await until(()=>hud()?!node('gpsHudAction').disabled:
          node('gpsRecorderDialog').open&&!node('gpsStart').disabled,'start control');
        check(!q.started,'no watch until start');
        const surface=hud()?'hud':'dialog';
        node(hud()?'gpsHudAction':'gpsStart').click();
        await until(()=>q.live===1,'watch');
        for(const i of [0,1]){
          q.emit(i);
          await until(async()=>(await draft())?.points.length===i+1,'commit sample '+i);
        }
        const rec=await draft();
        check(rec.status==='recording'&&same(rec.points,[1700000000000,1700000090000]),'recording');
        last();offline();
        pass('explicit start, one synthetic watch, two committed samples and latest fix');
        return {ok:true,info,completed,surface,rec,map:partial};
      }
      if(step==='return'){
        await until(()=>q.hidden>0&&q.cleared===1&&!q.live,'background stop');
        for(let i=0;i<90;i++){
          if((await observe())?.status==='paused')break;
          await sleep(120);
        }
        q.emit(2);await sleep(350);
        check(q.started===1&&!q.live,'no automatic restart');
        pass('app switch stops GPS watch, no automatic restart');
      }
      const paused={...prior.rec,status:'paused'};
      const actual=await observe();
      check(actual?.id===paused.id,'same draft id');
      check(same(actual.points,paused.points),'same ordered draft samples');
      check(same(actual,{...paused,status:actual.status}),'unchanged draft contents');
      // State is graded separately in Python. Never count an unpaused journal as a pass.
      if(actual.status==='paused')pass('journal explicitly paused');
      last();point();
      const stored=await coverage(step==='complete'?2:1);
      check(same(stored,prior.map),'same area and decoded image hashes');
      pass('unchanged waypoint, two draft samples and decoded image bytes');
      if(step==='partial'||step==='complete'){
        await until(()=>state.viewCenter?.lat===expected.lat&&state.viewCenter.lon===expected.lon,'launch center');
        check(!q.started&&!q.live&&!_gisMapGpsFixTransient,'center is not a live measurement');
        pass('cold start at stored fix without restarting location or recording');
      }
      let map=stored;
      if(step==='partial'){
        map=await coverage(2,1);
        check(stored.id===map.id&&map.hashes[0]===stored.hashes[0]&&map.hashes[1]!==map.hashes[0],
          'only the missing PNG is new');
        pass('add the missing tile only and verify complete coverage');
      }
      await sleep(400);offline();last();
      check(!q.live&&q.started===(step==='return'?1:0),'watch unexpectedly running');
      const final=await observe();
      check(final&&same(final.points,actual.points)&&actual.id===final.id,'late sample changed the journal');
      return {ok:true,completed,info,rec:final,map,hidden:q.hidden,cleared:q.cleared,states,controls:controls()};
    }catch(e){
      return {ok:false,completed,states,controls:controls(),reason:String(e.message).slice(0,140),errors:window.violations,
        hidden:q.hidden,cleared:q.cleared,started:q.started,live:!!q.live,
        docHidden:document.hidden,secure:isSecureContext,locks:!!navigator.locks};
    }
  };
}

module.exports=scenario;
if(require.main===module){
  const field=require('./field341.cjs');
  const f={sensors:field.sensors,...field.fixtures};
  const functions=Object.entries(f).map(([k,fn])=>k+':'+fn.toString()).join(',');
  process.stdout.write('('+scenario.toString()+')({'+functions+'});');
}
