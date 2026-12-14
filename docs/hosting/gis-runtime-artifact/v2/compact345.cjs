'use strict';
// One document, one synthetic recording. No script relocates UI elements.
const assert=require('node:assert/strict');
const {fixtures:{draft}}=require('./field341.cjs');
exports.run=async({open,call,evaluate,delay,result,stage})=>{
  const wait=async fn=>{
    for(let i=0;i<90;i++){if(await fn())return;await delay(100)}
    throw Error('timeout');
  };
  const ready=expr=>wait(()=>evaluate(expr));
  const note=s=>result.tests.push(s);
  const view=async(width,height)=>{
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:2});
    await delay(500);
  };
  const read=()=>evaluate('('+draft.toString()+')()');
  const target=async id=>{
    const b='document.getElementById('+JSON.stringify(id)+')';
    await evaluate(b+'.scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
    await delay(280);
    const p=await evaluate('(()=>{const n='+b+',r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;'+
      'return {x,y,height:r.height,hit:n.contains(document.elementFromPoint(x,y)),disabled:n.disabled}})()');
    assert.ok(p.hit&&!p.disabled&&p.height>0,id+' target');
    return p;
  };
  const click=async id=>{
    const {x,y}=await target(id);
    for(const type of ['mousePressed','mouseReleased'])
      await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
  };
  stage('explicit mobile recording');
  await view(393,793);await open();
  await ready('!document.getElementById("gpsArchiveImport").disabled');
  await click('btnGpsRecorder');
  await ready('!document.getElementById("gpsHudAction").disabled');
  await click('gpsHudAction');await ready('fieldSignals.live===1');
  for(const i of [0,1]){
    await evaluate('fieldSignals.emit('+i+')');
    await wait(async()=>(await read())?.points.length===i+1);
  }
  const initial=await read();
  assert.deepEqual(initial.points,[1700000000000,1700000090000]);
  note('one explicit watch and two committed samples');
  stage('interrupt first pause');
  await evaluate('('+function inject(id){
    const p=IDBObjectStore.prototype,put=p.put;
    window.testAborts=0;
    p.put=function(...args){
      const req=put.apply(this,args),tx=this.transaction;
      if(tx.db.name==='CoordConvGpsJournal'&&this.name==='sessions'&&args[0]?.id===id&&
         args[0].status==='paused'&&!fieldSignals.live&&fieldSignals.cleared===1){
        p.put=put;tx.addEventListener('abort',()=>testAborts++,{once:true});tx.abort();
      }
      return req;
    };
  }.toString()+')('+JSON.stringify(initial.id)+')');
  await click('gpsHudAction');
  await ready('testAborts===1&&!document.getElementById("gpsRetry").disabled&&!document.getElementById("gpsRetry").hidden');
  assert.deepEqual(await read(),initial);
  note('pause interrupted, location stopped, draft unchanged');
  result.viewports=[];
  for(const [width,height,compact] of [[393,793,true],[844,390,true],[1024,768,false],[320,640,true]]){
    stage('retry '+width+'x'+height);
    await view(width,height);
    const b=await target('gpsRetry');
    const placement=await evaluate('(()=>{const el=i=>document.getElementById(i);return {'+
      'unique:document.querySelectorAll("#gpsRetry").length===1&&document.querySelectorAll("#gpsRecover").length===1,'+
      'compact:el("gpsMobileHud").contains(el("gpsRetry")),dialog:el("gpsJournalActions").contains(el("gpsRetry")),'+
      'hidden:el("gpsRecover").hidden,recording:!!fieldSignals.live,width:innerWidth,height:innerHeight}})()');
    assert.deepEqual(placement,{unique:true,compact,dialog:!compact,hidden:true,recording:false,width,height});
    if(compact)assert.ok(b.height>=44);
    result.viewports.push({width,height,compact,retryHeight:b.height,hit:b.hit});
    assert.deepEqual(await read(),initial);
    note('retry reachable and unique at '+width+'x'+height);
  }
  stage('page zoom and return to normal');
  await call('Emulation.setPageScaleFactor',{pageScaleFactor:1.5});
  await delay(300);
  assert.ok(await evaluate('visualViewport.scale>1.45&&document.querySelectorAll("#gpsMobileHud #gpsRetry").length===1'));
  await call('Emulation.setPageScaleFactor',{pageScaleFactor:1});
  await delay(350);
  note('single retry at 150 percent zoom');
  stage('commit retry');
  await click('gpsRetry');
  await wait(async()=>(await read())?.status==='paused');
  assert.deepEqual(await read(),{...initial,status:'paused'});
  await ready('!document.getElementById("gpsHudAction").disabled');
  assert.ok(await evaluate('["gpsRetry","gpsRecover"].every(id=>document.getElementById(id).hidden&&'+
    'document.getElementById("gpsJournalActions").contains(document.getElementById(id)))&&'+
    '!violations&&fieldSignals.started===1&&fieldSignals.cleared===1&&!fieldSignals.live&&testAborts===1&&'+
    'state.forceOffline&&!isEffectivelyOnline()&&loadStore().gpsReopen.ts===1700000090000'));
  note('visible retry saves pause, no further location requests, last fix intact');
};
