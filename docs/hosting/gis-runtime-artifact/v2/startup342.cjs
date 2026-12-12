'use strict';
// Diagnostic only: no live requests, no GPS, fresh temporary Edge profile.
// Observe a frame with a visible map mount. Do not equate it with tiles ready.
const assert=require('node:assert/strict');
const {source,sha,pin}=require('./profile342.cjs');
Object.assign(exports,{source,sha,pin});

function observe(){
  addEventListener('DOMContentLoaded',()=>{
    function frame(){
      const b=document.body,m=document.getElementById('gisMapMount');
      if(document.hidden||!b.classList.contains('gis-mode')||b.classList.contains('gis-boot')||
          !m||m.hidden||!m.clientWidth||!m.clientHeight||getComputedStyle(m).visibility==='hidden'){
        requestAnimationFrame(frame);return;
      }
      requestAnimationFrame(()=>{
        const nav=performance.getEntriesByType('navigation')[0];
        const shown=performance.now();
        window.mapStartup={
          build:APP_BUILD_NUM,interactiveMs:Math.round(nav.domInteractive),
          responseEndMs:Math.round(nav.responseEnd),mapFrameMs:Math.round(shown),
          afterResponseMs:Math.round(shown-nav.responseEnd),
          width:m.clientWidth,height:m.clientHeight,visible:!document.hidden,
          gps:fieldSignals.started,violations:window.violations
        };
      });
    }
    requestAnimationFrame(frame);
  },{once:true});
}

exports.run=async({tabs,go,leave,call,evaluate,until,pass,result,switchTo,stage})=>{
  result.scope='Headless Edge, intercepted local responses, no remote providers, navigation to map frame only';
  result.candidateSha256=sha;
  result.samples=[];
  await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe.toString()+')()'});
  for(const build of [337,342]){
    if(build===342)switchTo(build);
    tabs.mark(build);
    for(let run=1;run<=3;run++){
      stage('map startup '+build+' '+run);
      await go(build);
      await until('!!window.mapStartup');
      const sample=await evaluate('window.mapStartup');
      assert.equal(sample.build,build);
      assert.ok(sample.visible&&sample.height>0&&sample.width>0&&sample.gps===0&&!sample.violations);
      result.samples.push({...sample,run});
      await leave();
    }
    pass('three observed map frames '+build);
  }
  assert.equal(result.documents,6);
};
