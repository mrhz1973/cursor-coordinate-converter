'use strict';
// Simulator-only UI hypothesis. Never emitted as a GIS page or a release binary.
// Reuse the original two buttons, their handlers, translations and disabled state.
function hudTrial(){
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
}
if(require.main===module){
  const {execFileSync}=require('node:child_process');
  const input=execFileSync(process.execPath,[require.resolve('./ios_pause344.cjs')],{encoding:'utf8'});
  const {draft,area}=require('./field341.cjs').fixtures;
  const retry=require('./ios_retry.cjs');
  process.stdout.write(input+'\n('+hudTrial.toString()+')();\n('+retry.toString()+')({draft:'+
    draft.toString()+',area:'+area.toString()+"},'LAB');");
}
