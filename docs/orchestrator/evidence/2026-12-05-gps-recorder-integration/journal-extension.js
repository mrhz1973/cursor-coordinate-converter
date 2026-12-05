
  async function readPreferences(){
    return tx('readonly',async(s,p,c)=>{const r=await req(c.get('recorder-prefs'));return r?config(r.value):null});
  }
  async function writePreferences(raw){
    const value=config(raw);
    return tx('readwrite',async(s,p,c)=>{await req(c.put({key:'recorder-prefs',value}));return value});
  }
  async function updateSavedConfig(id,rev,raw){
    const cfg=config(raw);
    return tx('readwrite',async(s)=>{const r=await row(s,id,rev);if(r.status!=='saved'||r.kind==='spatial-track')fail('SAVED_GPS_REQUIRED');r.config=cfg;bump(r);await req(s.put(r));return publicRow(r)});
  }
  async function removeSaved(id,rev,confirmation){
    if(confirmation!==id)fail('DISCARD_CONFIRMATION_REQUIRED');
    return tx('readwrite',async(s,p)=>{const r=await row(s,id,rev);if(r.status!=='saved')fail('SAVED_RECORDING_REQUIRED');await req(p.delete(sampleRange(id)));await req(s.delete(id));return {discarded:id}});
  }
  function gpsSnapshotFromRows(r,samples){
    if(samples.length!==r.pointCount||(samples.at(-1)?.fix?.ts??null)!==r.lastTimestamp||samples.some(x=>x.id!==r.id))fail('JOURNAL_INCONSISTENT');
    return portable({kind:'tmar-gis-gps-recording',schema:SCHEMA,id:r.id,createdAt:r.createdAt,config:r.config,segmentCount:r.segmentCount,samples:samples.map(({id,...x})=>x)});
  }
  async function archiveBackup(){
    return tx('readonly',async(s,p,c)=>{
      const rows=await req(s.getAll());
      if(rows.reduce((n,r)=>n+r.pointCount,0)>500000)fail('BACKUP_LIMIT');
      const entries=[];
      for(const r of rows){
        const samples=await req(p.getAll(sampleRange(r.id)));
        const document=r.kind==='spatial-track'?importedSnapshot(r,samples):gpsSnapshotFromRows(r,samples);
        entries.push({status:r.status==='saved'?'saved':'draft',visible:r.status==='saved'&&r.visible===true,document});
      }
      return {kind:'tmar-gis-gps-archive',schema:1,entries};
    });
  }
  async function restoreArchive(raw){
    checkKeys(raw,['kind','schema','entries']);
    if(raw.kind!=='tmar-gis-gps-archive'||raw.schema!==1||!Array.isArray(raw.entries)||raw.entries.length>10000)fail('INVALID_ARCHIVE');
    let drafts=0,total=0;
    const entries=raw.entries.map(e=>{
      checkKeys(e,['status','visible','document']);
      if(!['draft','saved'].includes(e.status)||typeof e.visible!=='boolean'||e.status==='draft'&&e.visible)fail('INVALID_ARCHIVE');
      const spatial=e.document?.kind==='tmar-gis-spatial-track';
      const doc=spatial?spatialCodec.validate(e.document):portable(e.document);
      if(e.status==='draft'){if(spatial||++drafts>1)fail('INVALID_ARCHIVE')}
      if(!spatial&&e.status==='saved'&&!doc.samples.length)fail('EMPTY_RECORDING');
      total+=spatial?spatialCodec.count(doc):doc.samples.length;
      if(total>500000)fail('BACKUP_LIMIT');
      return {status:e.status,visible:e.visible,doc,spatial};
    });
    if(new Set(entries.map(e=>e.doc.id)).size!==entries.length)fail('DUPLICATE_RECORDING');
    return tx('readwrite',async(s,p,c)=>{
      if(drafts&&await req(c.get('active')))fail('DRAFT_ALREADY_EXISTS');
      for(const e of entries)if(await req(s.get(e.doc.id)))fail('DUPLICATE_RECORDING');
      const rows=[];
      for(const e of entries){
        const d=e.doc;
        if(e.spatial){
          const r=importedRow(d,e.visible);
          await req(s.add(r));addImportedPoints(p,d);rows.push(publicRow(r));
        }else{
          const draft=e.status==='draft';
          const r={id:d.id,createdAt:d.createdAt,config:d.config,segmentCount:d.segmentCount,pointCount:d.samples.length,lastTimestamp:d.samples.at(-1)?.fix.ts??null,status:draft?'paused':'saved',visible:!draft&&e.visible,owner:null,rev:0};
          await req(s.add(r));for(const x of d.samples)p.add({id:d.id,...x});
          if(draft)await req(c.add({key:'active',id:d.id}));
          rows.push(publicRow(r));
        }
      }
      return rows;
    });
  }
  async function clearJournalForFullReset(){
    return tx('readwrite',async(s,p,c)=>{
      const rows=await req(s.getAll());
      if(rows.some(r=>r.status==='recording'))fail('ACTIVE_RECORDING');
      await req(p.clear());await req(s.clear());await req(c.clear());return true;
    });
  }