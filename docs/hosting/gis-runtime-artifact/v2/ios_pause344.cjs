'use strict';
// Supplement to the temporary iOS field host. Only the synthetic profile is used.
// Interrupt the first journal pause, then inspect the real, rendered controls.
function interruption({draft,area},build=344,block='GIS-GPS-ROLLBACK-A'){
  const baseline=window.iosFieldCheck;
  const q=window.fieldSignals;
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const el=id=>document.getElementById(id);
  const check=(v,name)=>{if(!v)throw Error(name)};
  const until=async(fn,label)=>{
    for(let i=0;i<100;i++){
      if(await fn())return;
      await sleep(100);
    }
    throw Error('timeout: '+label);
  };
  const fault={targeted:0,aborted:0};
  function interruptOnce(id){
    const p=IDBObjectStore.prototype;
    const put=p.put;
    p.put=function(...args){
      const request=put.apply(this,args);
      const row=args[0],tx=this.transaction;
      if(tx.db.name==='CoordConvGpsJournal'&&this.name==='sessions'&&tx.mode==='readwrite'&&
         row?.id===id&&row.status==='paused'&&q.hidden>0&&!q.live&&q.cleared===1){
        p.put=put;
        fault.targeted++;
        tx.addEventListener('abort',()=>fault.aborted++,{once:true});
        tx.abort();
      }
      return request;
    };
  }
  function seen(id){
    const n=el(id),r=n.getBoundingClientRect(),s=getComputedStyle(n);
    const rendered=!!n.getClientRects().length&&r.width>0&&r.height>0&&
      s.visibility==='visible'&&s.opacity!=='0';
    const x=r.left+r.width/2,y=r.top+r.height/2;
    const hit=rendered&&n.contains(document.elementFromPoint(x,y));
    return {hidden:n.hidden,disabled:n.disabled,rendered,hit};
  }
  async function locate(id){
    if(seen(id).rendered){
      el(id).scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
      await sleep(180);
    }
    const stats=seen(id);
    return stats.hit&&!stats.disabled;
  }
  async function press(id){
    check(await locate(id),'no visible target: '+id);
    el(id).click();
    await sleep(220);
  }
  async function probe(command){
    const stages=[];
    const dialog=el('gpsRecorderDialog');
    const compact=!el('gpsMobileHud').hidden;
    const inspect=async(stage)=>{
      const reachable=await locate(command);
      stages.push({stage,dialogOpen:dialog.open,mainHidden:el('gpsRecorderMain').hidden,
        settingsHidden:el('gpsRecorderSettings').hidden,config:seen('gpsRecorderConfigBtn'),
        target:seen(command),start:seen(compact?'gpsHudAction':'gpsStart')});
      return reachable;
    };
    let reachable=await inspect('recorder');
    if(!reachable&&compact&&!dialog.open&&await locate('gpsHudOptions')){
      await press('gpsHudOptions');
      reachable=await inspect('options');
    }
    if(!reachable&&dialog.open&&el('gpsRecorderMain').hidden&&await locate('gpsRecorderConfigBtn')){
      await press('gpsRecorderConfigBtn');
      reachable=await inspect('main');
    }
    return {command,compact,stages,reachable};
  }
  window.iosFieldCheck=async function(step,prior){
    const completed=[],states=[];
    let access,confirmation;
    try{
      if(step==='start'){
        const result=await baseline(step,prior);
        if(result.ok)interruptOnce(result.rec.id);
        return result;
      }
      await until(()=>!document.hidden&&document.readyState==='complete'&&typeof APP_BUILD_NUM!=='undefined'&&
        !document.body.classList.contains('gis-boot')&&typeof gisProfile!=='undefined'&&gisProfile.writable()&&
        el('gpsArchiveImport')?.disabled===false,'ready');
      check(isSecureContext&&APP_BUILD_NUM===build&&APP_BUILD_ID===block,'context');
      const info={width:innerWidth,height:innerHeight,locks:!!navigator.locks};
      const callCount=step==='return'?1:0;
      const verify=async(status)=>{
        const r=await draft(),a=loadStore()?.gpsReopen;
        states.push(r?.status||'absent');
        check(r?.id===prior.rec.id&&r.status===status&&r.points.length===2&&
          r.points[0]===1700000000000&&r.points[1]===1700000090000,'draft or sequence');
        check(q.started===callCount&&!q.live&&!window.violations&&state.forceOffline&&
          !isEffectivelyOnline()&&!internetApiFetchAllowed()&&!tileFetchAllowed('osm'),'unexpected GPS or network');
        check(a?.lat===0.04&&a.lon===0.02&&a.ts===1700000090000,'last GPS point');
        check(state.mapWaypoints.length===1&&state.mapWaypoints[0].name==='sample'&&
          state.mapWaypoints[0].lat===1&&state.mapWaypoints[0].lon===2,'waypoint');
        return r;
      };
      let expected=prior.rec.status;
      if(step==='return'){
        await until(()=>fault.aborted===1&&q.hidden>0&&q.cleared===1&&!q.live,'interruption');
        check(fault.targeted===1,'only one attempted abort');
        q.emit(2);
        await sleep(420);
        await verify('recording');
        completed.push('one aborted pause, watch stopped, late callback ignored');
        await until(()=>!el('gpsRetry').hidden&&!el('gpsRetry').disabled,'retry offered');
        access=await probe('gpsRetry');
        // Leave it uncommitted on purpose to exercise cold recovery on both layouts.
        completed.push('retry reachability measured, no retry issued');
      }else{
        await until(()=>state.viewCenter?.lat===0.04&&state.viewCenter.lon===0.02,'center');
        check(!_gisMapGpsFixTransient,'no live point');
        await verify(expected);
        completed.push('new process, last point restored without GPS');
        if(step==='partial'){
          check(expected==='recording'&&!el('gpsRecover').hidden&&el('gpsStart').disabled,'interrupted draft');
          await press('btnGpsRecorder');
          access=await probe('gpsRecover');
          if(access.reachable){
            const confirm=window.confirm;
            let calls=0,approve=false;
            window.confirm=message=>{check(typeof message==='string'&&message.length>0,'confirmation');calls++;return approve};
            try{
              await press('gpsRecover');
              check(calls===1,'cancel prompt');
              await verify('recording');
              approve=true;
              await press('gpsRecover');
              check(calls===2,'approval prompt');
              await until(async()=>(await draft())?.status==='paused','explicit recovery');
              check(el('gpsRecover').hidden&&!el('gpsStart').disabled,'resume must be available');
              confirmation={cancelKeptDraft:true,approvedPaused:true,prompts:calls};
              expected='paused';
              completed.push('decline keeps draft, explicit confirmation recovers to pause');
            }finally{window.confirm=confirm}
          }else{
            completed.push('recovery not reached, no hidden control activated');
          }
        }else{
          check(step==='complete'&&el('gpsRecover').hidden===(expected==='paused'),'final UI state');
          completed.push('persistence checked after a second cold launch');
        }
      }
      const map=await area(null);
      check(map.id===prior.map.id&&map.status==='partial'&&map.expected===2&&map.present===1&&
        map.missing===1&&map.hashes.length===1&&map.hashes[0]===prior.map.hashes[0],'same decoded PNG');
      const rec=await verify(expected);
      completed.push('waypoint, saved GPS fix, ordered timestamps and partial map intact');
      return {ok:true,completed,rec,map,info,states,hidden:q.hidden,cleared:q.cleared,
        ...(step==='return'?{interruption:fault}:{}),...(access?{access}:{}),...(confirmation?{confirmation}:{})};
    }catch(e){
      return {ok:false,completed,states,interruption:fault,started:q.started,live:!!q.live,
        errors:window.violations,hidden:q.hidden,cleared:q.cleared,reason:String(e.message).slice(0,130),
        ...(access?{access}:{})};
    }
  };
}
module.exports=interruption;
if(require.main===module){
  const {execFileSync}=require('node:child_process');
  const input=execFileSync(process.execPath,[require.resolve('./ios_field344.cjs')],{encoding:'utf8'});
  const {draft,area}=require('./field341.cjs').fixtures;
  process.stdout.write(input+'\n('+interruption.toString()+')({draft:'+draft.toString()+',area:'+area.toString()+'});');
}
