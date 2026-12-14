'use strict';
// Simulator-only UI hypothesis. Never emitted as a GIS page or a release binary.
// Reuse the original two buttons, their handlers, translations and disabled state.
function hudTrial({draft,area}){
  if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'||location.pathname!=='/gis'||
     typeof window.iosFieldCheck!=='function'||!window.fieldSignals)throw Error('simulator fixture only');
  const el=id=>document.getElementById(id);
  document.addEventListener('DOMContentLoaded',()=>{
    const hud=el('gpsMobileHud');
    for(const button of [el('gpsRetry'),el('gpsRecover')]){
      const home=document.createComment('lab button home');
      button.before(home);
      const move=()=>{
        if(!hud.hidden&&!button.hidden){
          if(button.parentElement!==hud)hud.insertBefore(button,el('gpsHudHint'));
        }else if(button.parentElement===hud)home.after(button);
      };
      const watch=new MutationObserver(move);
      for(const n of [hud,button])watch.observe(n,{attributes:true,attributeFilter:['hidden']});
      move();
    }
  },{once:true});

  const run=window.iosFieldCheck;
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  async function until(fn,msg){
    for(let j=0;j<100;j++){if(await fn())return;await wait(100)}
    throw Error('timeout: '+msg);
  }
  async function press(id){
    const b=el(id);
    b.scrollIntoView({behavior:'instant',block:'center',inline:'nearest'});
    await wait(230);
    const r=b.getBoundingClientRect();
    check(!b.hidden&&!b.disabled&&r.width>0&&r.height>0&&
      b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),'unreachable '+id);
    b.click();
  }
  window.iosFieldCheck=async function(step,prior){
    const row=await run(step,prior);
    if(!row.ok||step!=='complete')return row;
    const q=window.fieldSignals,rec=row.rec,proto=IDBObjectStore.prototype,put=proto.put;
    let aborted=0;
    try{
      check(rec.status==='paused'&&!q.live&&!q.started,'cold recovery state');
      await press('btnGpsRecorder');
      await until(()=>!el('gpsMobileHud').hidden&&!el('gpsHudAction').disabled,'HUD');
      check(el('gpsRetry').hidden&&el('gpsRecover').hidden,'stale recovery');
      await press('gpsHudAction');
      await until(()=>q.live===1&&el('gpsHudAction').dataset.action==='pause'&&!el('gpsHudAction').disabled,'resume');
      // A second, independent fault now tests the other button in the same profile.
      proto.put=function(...args){
        const request=put.apply(this,args);
        const tx=this.transaction;
        if(tx.db.name==='CoordConvGpsJournal'&&this.name==='sessions'&&tx.mode==='readwrite'&&
           args[0]?.id===rec.id&&args[0].status==='paused'&&!q.live&&q.cleared===1){
          proto.put=put;
          tx.addEventListener('abort',()=>aborted++,{once:true});
          tx.abort();
        }
        return request;
      };
      await press('gpsHudAction');
      await until(()=>aborted===1&&!el('gpsRetry').hidden&&!el('gpsRetry').disabled,'retry enabled');
      check((await draft())?.status==='recording'&&!q.live,'interrupted manual pause');
      check(el('gpsRetry').parentElement===el('gpsMobileHud')&&
        document.querySelectorAll('#gpsRetry').length===1,'single retry');
      await press('gpsRetry');
      await until(async()=>(await draft())?.status==='paused'&&el('gpsRetry').hidden&&
        !el('gpsHudAction').disabled,'retry committed');
      const final=await draft(),map=await area(null),a=loadStore()?.gpsReopen;
      check(final.id===rec.id&&final.points.length===2&&final.points.every((t,i)=>t===rec.points[i])&&
        map.id===row.map.id&&map.hashes.length===1&&map.hashes[0]===row.map.hashes[0]&&
        state.mapWaypoints.length===1&&state.mapWaypoints[0].name==='sample'&&
        state.mapWaypoints[0].lat===1&&state.mapWaypoints[0].lon===2&&
        a?.ts===1700000090000&&a.lat===0.04&&a.lon===0.02,'data changed');
      check(!q.live&&q.started===1&&q.cleared===1&&!window.violations&&state.forceOffline&&
        !isEffectivelyOnline()&&!internetApiFetchAllowed()&&!tileFetchAllowed('osm'),'sensor or network');
      check(['gpsRetry','gpsRecover'].every(id=>el(id).hidden&&el('gpsRecorderMain').contains(el(id))&&
        document.querySelectorAll('#'+id).length===1),'commands not restored');
      row.rec=final;
      row.cleared=q.cleared;
      row.retryCheck={aborted,retried:true,stopped:true};
      row.completed.push('LAB manual pause write interrupted and retried through the visible button');
      return row;
    }catch(e){
      return {ok:false,reason:String(e.message).slice(0,130),aborted,started:q.started,live:!!q.live,
        cleared:q.cleared,errors:window.violations,completed:row.completed};
    }finally{proto.put=put}
  };
}
if(require.main===module){
  const {execFileSync}=require('node:child_process');
  const input=execFileSync(process.execPath,[require.resolve('./ios_pause344.cjs')],{encoding:'utf8'});
  const {draft,area}=require('./field341.cjs').fixtures;
  process.stdout.write(input+'\n('+hudTrial.toString()+')({draft:'+draft.toString()+',area:'+area.toString()+'});');
}
