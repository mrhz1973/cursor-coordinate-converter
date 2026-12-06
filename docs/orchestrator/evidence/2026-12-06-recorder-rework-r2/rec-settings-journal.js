  // Recorder settings history v2. Settings only; never rewinds samples.
  const recorderFields=['speed','distance','elapsed','count','altitude','accuracy','course','compass'];
  function recorderSettingsSnapshot(raw){
    checkKeys(raw,['config','fields','projection','projectionMetres','dock']);
    const cfg=config(raw.config);
    if(!Array.isArray(raw.fields)||raw.fields.length>recorderFields.length||new Set(raw.fields).size!==raw.fields.length||raw.fields.some(x=>!recorderFields.includes(x)))fail('INVALID_FIELDS');
    if(typeof raw.projection!=='boolean'||!num(raw.projectionMetres,10,10000)||!['free','left','right','top'].includes(raw.dock))fail('INVALID_RECORDER_UI');
    return {config:cfg,fields:recorderFields.filter(x=>raw.fields.includes(x)),projection:raw.projection,projectionMetres:raw.projectionMetres,dock:raw.dock};
  }
  function recorderSettingsEnvelope(raw){
    checkKeys(raw,['schema','revision','present','past','future']);
    if(raw.schema!==2||!count(raw.revision,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(raw.past)||raw.past.length>5||!Array.isArray(raw.future)||raw.future.length>5)fail('INVALID_RECORDER_HISTORY');
    return {schema:2,revision:raw.revision,present:recorderSettingsSnapshot(raw.present),past:raw.past.map(recorderSettingsSnapshot),future:raw.future.map(recorderSettingsSnapshot)};
  }
  async function readRecorderSettings(){
    return tx('readonly',async(s,p,c)=>{
      const r=await req(c.get('recorder-ui-v2'));
      return r?recorderSettingsEnvelope(r.value):null;
    });
  }
  async function commitRecorderSettings(raw,expected,draft){
    const v=recorderSettingsEnvelope(raw);
    if(!count(expected,0,Number.MAX_SAFE_INTEGER-1)||v.revision!==expected+1)fail('INVALID_SETTINGS_REVISION');
    return tx('readwrite',async(s,p,c)=>{
      const old=await req(c.get('recorder-ui-v2'));
      if((old?recorderSettingsEnvelope(old.value).revision:0)!==expected)fail('STALE_SETTINGS');
      let r=null;
      if(draft){
        r=await row(s,draft.id,draft.rev);await active(c,r.id);
        if(!['paused','recording','stopped'].includes(r.status)||r.status==='recording'&&r.owner!==actor)fail('NOT_RECORDING_OWNER');
        r.config=config({...v.present.config,name:r.config.name});
        bump(r);await req(s.put(r));
      }
      await req(c.put({key:'recorder-prefs',value:v.present.config}));
      await req(c.put({key:'recorder-ui-v2',value:v}));
      return {envelope:v,draft:r?publicRow(r):null};
    });
  }
