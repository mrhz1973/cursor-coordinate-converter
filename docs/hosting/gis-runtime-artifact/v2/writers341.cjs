'use strict';
// Local-only comparison against exact, immutable 337 and 341 inputs. The lock
// trial is opt-in and produces no distributable runtime or release record.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {Script}=require('node:vm');
const {inspect,changeTheme}=require('./handover341.cjs');
const base=[['alpha',1,2]],both=[...base,['beta',3,4]];
const addFirst='waypointAdd(1,2,"alpha",null)';
const addSecond='waypointAdd(3,4,"beta",null)';

exports.run=async ctx=>{
  const {scenario,tabs,result,read,go,until,evaluate,pass,stage,source,git,switchTo}=ctx;
  assert.ok(['--writers-337','--writers-341','--lock-lab'].includes(scenario));
  result.inputMain=git('rev-parse','HEAD').toString().trim();
  assert.equal(git('rev-parse','origin/main').toString().trim(),result.inputMain);
  assert.equal(git('rev-parse','HEAD:coordinate_converter Claude.html').toString().trim(),
               git('rev-parse',source+':coordinate_converter Claude.html').toString().trim());
  const build=result.build=scenario==='--writers-337'?337:341;
  result.scope='Same build in two tabs / synthetic HTTPS / fully intercepted responses';
  if(build===341)switchTo(build);
  if(scenario==='--lock-lab')return lockTrial(ctx);
  result.experimental=false;
  const old=tabs.current();
  stage('first tab '+build);
  tabs.mark(build);await go(build);
  assert.equal(await evaluate(addFirst),true);
  assert.deepEqual((await read(inspect)).stored,base);
  stage('second tab '+build);
  const recent=await tabs.second();
  tabs.mark(build);await go(build);
  assert.deepEqual((await read(inspect)).active,base);
  assert.equal(await evaluate(addSecond),true);
  assert.deepEqual((await read(inspect)).stored,both);
  pass('second tab opened with alpha and persisted beta');
  stage('first tab theme change '+build);
  await tabs.select(old);
  await until('document.visibilityState==="visible"&&loadStore().mapWaypoints.length===2');
  const before=await read(inspect);
  assert.deepEqual(before.active,base);
  assert.deepEqual(before.stored,both);
  const theme=await read(changeTheme);
  const after=await read(inspect);
  assert.notEqual(theme,before.theme);assert.equal(after.savedTheme,theme);
  assert.deepEqual(after.stored,after.stored.length===1?base:both);
  await tabs.select(recent);
  await until('loadStore().settings.theme==='+JSON.stringify(theme));
  const last=await read(inspect);
  assert.deepEqual(last.stored,after.stored);
  assert.deepEqual(last.active,both);
  for(const x of [before,after,last]){
    assert.equal(x.build,build);assert.equal(x.started,0);assert.equal(x.violation,0);
  }
  assert.equal(result.documents,2);
  result.beforeOldWrite=before.stored.length;
  result.afterOldWrite=last.stored.length;
  result.liveTabPoints=last.active.length;
  pass('compared both tabs and persisted points after real change handler');
  if(last.stored.length===1)result.finding='Same-build stale theme change overwrote beta';
};

// In-memory delta: one writer per shared origin before init() reads the
// profile. Neither a hidden tab nor a user switching apps yields the lock.
// This cannot keep a non-participating legacy document from writing.
function bootTrial(){
  const gate=document.createElement('section');
  gate.id='profileGateTrial';
  const title=document.createElement('h2');
  title.id='profileGateTitle';
  gate.setAttribute('aria-labelledby',title.id);
  const detail=document.createElement('p');
  const retry=document.createElement('button');
  retry.type='button';retry.textContent='Riprova';
  gate.append(title,detail,retry);
  gate.setAttribute('role','alert');
  gate.style.cssText='position:fixed;inset:0;z-index:2147483647;padding:8vh 6vw;background:#f4f7fb;color:#12283a;overflow:auto';
  retry.style.cssText='padding:12px 20px;background:#174866;color:#fff;border:0;border-radius:6px';
  retry.addEventListener('click',()=>location.reload());
  document.body.appendChild(gate);
  function denied(reason){
    title.textContent=reason==='busy'?'GIS è già aperto':'Impossibile aprire GIS in sicurezza';
    detail.textContent=reason==='busy'
      ?'Continua nella prima scheda. Per usare questa, termina il lavoro e chiudi prima l’altra scheda.'
      :'Il browser non ha potuto riservare l’archivio per questa scheda.';
    gate.dataset.reason=reason;
    // A blocked page has no usable application behind the notice. An
    // existing keyboard shortcut can dismiss a dialog, not this document.
    for(const el of document.body.children)if(el!==gate){
      el.inert=true;
      el.style.setProperty('display','none','important');
    }
    document.body.inert=false;
    retry.disabled=false;
    retry.focus();
  }
  retry.disabled=true;
  title.textContent='Verifica dell’archivio';

  async function start(){
    try{
      if(typeof navigator.locks?.request!=='function')return denied('unsupported');
      await navigator.locks.request('tmar-gis-profile-writer-v1',
        {mode:'exclusive',ifAvailable:true},async lock=>{
          if(!lock)return denied('busy');
          profileTrialOwner=true;
          try{
            init();
            void tmarGpsIntegration.boot();
            gate.remove();
            document.body.inert=false;
          }catch(_){
            profileTrialOwner=false;
            denied('failed');
            return;
          }
          // No manual takeover or release on visibility change. The browser
          // disposes of this request with the document.
          await new Promise(()=>{});
        });
    }catch(_){
      profileTrialOwner=false;
      denied('unavailable');
    }
  }
  void start();
}

exports.patch=(input,result)=>{
  assert.equal(result.experimental,true);
  const raw=input.toString('utf8');
  assert.ok(Buffer.from(raw).equals(input));
  const before='document.addEventListener("DOMContentLoaded", init);\n'+
    'document.addEventListener("DOMContentLoaded",()=>{void tmarGpsIntegration.boot();});';
  const changes=[
    ['<body class="gis-boot">','<body class="gis-boot" inert>'],
    ['function loadStore(){','let profileTrialOwner=false;\nfunction loadStore(){'],
    ['function saveStore(){','function saveStore(){\n  if(!profileTrialOwner)return false;'],
    [before,'document.addEventListener("DOMContentLoaded",'+bootTrial.toString()+',{once:true});']
  ];
  let html=raw;
  for(const [a,b] of changes){
    assert.equal(html.split(a).length,2);
    html=html.replace(a,()=>b);
  }
  const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g));
  assert.equal(scripts.length,2);
  for(const s of scripts)new Script(s[1]);
  let reverse=html;
  for(const [a,b] of changes.slice().reverse())reverse=reverse.replace(b,()=>a);
  assert.equal(reverse===raw,true);
  const digest=createHash('sha256').update(html).digest('hex');
  if(result.experimentSha256)assert.equal(result.experimentSha256,digest);
  result.experimentSha256=digest;
  return Buffer.from(html);
};

function watchWrites(){
  const log=window.profileWrites={storage:0,db:0};
  for(const [proto,kind,names] of [
    [Storage.prototype,'storage',['setItem','removeItem','clear']],
    [IDBObjectStore.prototype,'db',['add','put','delete','clear']]
  ]){
    for(const name of names){
      const original=proto[name];
      proto[name]=function(...args){
        if(kind==='db'||this===localStorage)log[kind]++;
        return Reflect.apply(original,this,args);
      };
    }
  }
}

exports.watchWrites=watchWrites;

async function lockTrial(ctx){
  const {tabs,result,read,go,until,evaluate,pass,stage,call}=ctx;
  result.scope='In-memory 341 writer experiment / synthetic HTTPS / same profile';
  result.experimental=true;
  result.installAuthorized=false;
  const receiver='https://tmar-handover.invalid/gis';
  const owner=tabs.current();
  const gate='document.getElementById("profileGateTrial")';
  const blocked='(()=>{const g='+gate+';return !!g&&g.isConnected&&'+
    'g.getBoundingClientRect().height>0&&g.contains(document.activeElement)&&'+
    '[...document.body.children].every(e=>e===g||e.inert&&getComputedStyle(e).display==="none")})()';
  const ready='document.readyState==="complete"&&typeof profileTrialOwner==="boolean"&&profileTrialOwner&&'+
    '!document.body.classList.contains("gis-boot")&&document.getElementById("gpsArchiveImport")?.disabled===false';
  const idle=async()=>{
    assert.deepEqual(await evaluate('[fieldSignals.started,violations,isSecureContext]'),[0,0,true]);
    assert.equal(result.errors,0);assert.equal(result.refused,0);
  };
  const observe=async(extra='')=>{
    await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+watchWrites.toString()+')();'+extra});
  };
  const exclude=async(reason,extra='')=>{
    const tab=await tabs.second();
    tabs.mark(341);
    await observe(extra);
    const nav=await call('Page.navigate',{url:receiver});
    assert.ok(!nav.errorText);
    await until('document.readyState==="complete"&&'+gate+'?.dataset.reason==='+JSON.stringify(reason));
    stage('warning focus '+reason);
    assert.ok(await evaluate(blocked));
    assert.equal(await evaluate('profileTrialOwner'),false);
    stage('no write '+reason);
    assert.equal(await evaluate('saveStore()'),false);
    assert.deepEqual(await evaluate('profileWrites'),{storage:0,db:0});
    stage('passive '+reason);
    await idle();
    return tab;
  };
  stage('first active writer');
  tabs.mark(341);
  await observe();
  await go(341);
  await until(ready);
  assert.equal(await evaluate(addFirst),true);
  assert.deepEqual((await read(inspect)).stored,base);
  assert.ok(await evaluate('profileWrites.storage>0&&state.forceOffline&&!internetApiFetchAllowed()'));
  pass('active page may write, offline defaults retained');
  stage('refuse second active writer');
  const held=await exclude('busy');
  stage('Escape leaves warning intact');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await new Promise(done=>setTimeout(done,180));
  assert.ok(await evaluate(blocked));
  await read(changeTheme);
  assert.deepEqual(await evaluate('profileWrites'),{storage:0,db:0});
  assert.deepEqual((await read(inspect)).stored,base);
  pass('second tab refused before boot, Escape and theme event unable to write');
  stage('owner resumes after hidden');
  await tabs.select(owner);
  await until('document.visibilityState==="visible"&&fieldSignals.hidden>=1');
  assert.equal(await evaluate(addSecond),true);
  const current=await read(inspect);
  assert.deepEqual(current.stored,both);
  await idle();
  pass('hidden owner retained lock and could save beta on return');
  stage('blocked tab cannot overwrite beta');
  await tabs.select(held);
  await until('loadStore().mapWaypoints.length===2');
  await read(changeTheme);
  assert.equal(await evaluate('saveStore()'),false);
  assert.deepEqual((await read(inspect)).stored,both);
  assert.deepEqual(await evaluate('profileWrites'),{storage:0,db:0});
  await idle();
  pass('stale preference and save attempts left both waypoints intact');
  stage('manual reload of blocked tab after closing owner');
  await tabs.close(owner);
  await until('navigator.locks.query().then(q=>!q.held.some(l=>l.name==="tmar-gis-profile-writer-v1"))');
  assert.ok(await evaluate(blocked));
  assert.deepEqual(await evaluate('profileWrites'),{storage:0,db:0});
  await evaluate(gate+'.querySelector("button").click();true');
  await until(ready);
  const refreshed=await read(inspect);
  assert.deepEqual(refreshed.active,both);
  assert.deepEqual(refreshed.ids,current.ids);
  await read(changeTheme);
  assert.deepEqual((await read(inspect)).stored,both);
  await idle();
  pass('manual retry after close loaded current data and retained both original IDs');
  stage('no locks API');
  const without=await exclude('unsupported','Object.defineProperty(navigator,"locks",{value:undefined})');
  await tabs.select(held);
  await tabs.close(without);
  pass('missing API refused with no local or IndexedDB writes');
  stage('lock request rejected');
  const rejected=await exclude('unavailable',
    'Object.defineProperty(navigator,"locks",{value:{request:()=>Promise.reject(Error("fixture"))}})');
  await tabs.select(held);
  await tabs.close(rejected);
  assert.deepEqual((await read(inspect)).stored,both);
  await idle();
  pass('rejected lock request refused with no local or IndexedDB writes');
  assert.equal(result.documents,5);
  result.afterOldWrite=2;
  result.blockedWriterStorageCalls=0;
  result.blockedWriterDBCalls=0;
  result.legacyPagesCovered=false;
}
