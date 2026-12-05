'use strict';
/* Lossless point-level GPX/KML import. No network, no implicit write. */
function createSpatialTrackCodec(env=globalThis){
  const GPX=new Set(['http://www.topografix.com/GPX/1/0','http://www.topografix.com/GPX/1/1']);
  const KML='http://www.opengis.net/kml/2.2',GX='http://www.google.com/kml/ext/2.2';
  const POINT_CAP=50000,FILE_CAP=250000;
  const fail=code=>{const e=new Error(code);e.code=code;throw e};
  const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const keys=(v,a)=>{if(!obj(v)||Object.keys(v).some(k=>!a.includes(k)))fail('INVALID_SPATIAL_TRACK')};
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
  const text=(v,max)=>{if(typeof v!=='string'||v.length>max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/.test(v))fail('INVALID_TEXT');return v};
  const stamp=v=>{if(v==null)return null;if(typeof v!=='string'||v.length>80||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(v)||!Number.isFinite(Date.parse(v)))fail('INVALID_TIMESTAMP');return v};
  const num=v=>{if(typeof v!=='string'||!v.trim()||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(v.trim()))fail('INVALID_COORDINATE');const n=Number(v);if(!finite(n))fail('INVALID_COORDINATE');return n};
  const point=(lat,lon,altitude,time)=>{if(!finite(lat)||lat<-90||lat>90||!finite(lon)||lon<-180||lon>180||altitude!==null&&!finite(altitude))fail('INVALID_COORDINATE');return {lat,lon,altitude,time:stamp(time)}};
  const mode=v=>v==null?null:text(v,80);
  const kids=(n,ns,name)=>Array.from(n.children||[]).filter(x=>x.namespaceURI===ns&&x.localName===name);
  const one=(n,ns,name)=>kids(n,ns,name)[0]||null;
  const val=(n,ns,name)=>{const q=one(n,ns,name);return q?q.textContent.trim():null};
  const tag=(n,ns,name)=>n.namespaceURI===ns&&n.localName===name;
  const styleDefault=()=>({color:'#ef4444',lineStyle:'solid',width:3,opacity:0.9});
  function style(v){keys(v,['color','lineStyle','width','opacity']);if(typeof v.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(v.color)||!['solid','dashed','dotted'].includes(v.lineStyle)||!finite(v.width)||v.width<1||v.width>10||!finite(v.opacity)||v.opacity<0.1||v.opacity>1)fail('INVALID_STYLE');return {...v}}
  function validate(raw){
    keys(raw,['kind','schema','id','name','sourceFormat','aliases','style','segments']);
    if(raw.kind!=='tmar-gis-spatial-track'||raw.schema!==1||!uuid(raw.id)||!['gpx','kml','kmz'].includes(raw.sourceFormat)||!Array.isArray(raw.segments)||!raw.segments.length||raw.segments.length>POINT_CAP||!Array.isArray(raw.aliases)||raw.aliases.length>POINT_CAP)fail('INVALID_SPATIAL_TRACK');
    const name=text(raw.name,1024);if(!name.trim())fail('INVALID_NAME');let count=0;
    const segments=raw.segments.map(s=>{keys(s,['geometry','altitudeMode','points']);if(!['trkseg','rte','LineString','gx:Track'].includes(s.geometry)||!Array.isArray(s.points)||!s.points.length)fail('INVALID_SEGMENT');count+=s.points.length;if(count>POINT_CAP)fail('TRACK_POINTS_CAP');return {geometry:s.geometry,altitudeMode:mode(s.altitudeMode),points:s.points.map(p=>{keys(p,['lat','lon','altitude','time']);return point(p.lat,p.lon,p.altitude,p.time)})}});
    const aliases=raw.aliases.map(a=>{keys(a,['name','geometry','altitudeMode']);if(a.geometry!=='LineString')fail('INVALID_ALIAS');return {name:text(a.name,1024),geometry:a.geometry,altitudeMode:mode(a.altitudeMode)}});
    return {kind:raw.kind,schema:1,id:raw.id,name,sourceFormat:raw.sourceFormat,aliases,style:style(raw.style),segments};
  }
  const count=d=>d.segments.reduce((n,s)=>n+s.points.length,0);
  function parse(xml,format){
    if(typeof xml!=='string'||!xml.length||xml.length>64*1024*1024||/<!DOCTYPE|<!ENTITY/i.test(xml))fail('UNSAFE_OR_OVERSIZE_XML');
    const doc=new env.DOMParser().parseFromString(xml,'application/xml');
    if(doc.getElementsByTagName('parsererror').length)fail('INVALID_XML');
    const root=doc.documentElement, tracks=[],unsupported=[];let duplicatePoints=0,duplicateRepresentations=0;
    const make=(name,segments,aliases=[])=>validate({kind:'tmar-gis-spatial-track',schema:1,id:env.crypto.randomUUID(),name:name||('Track '+(tracks.length+1)),sourceFormat:format,aliases,style:styleDefault(),segments});
    if(format==='gpx'){
      const ns=root.namespaceURI;if(!GPX.has(ns)||root.localName!=='gpx')fail('UNSUPPORTED_GPX');
      function read(n){const alt=val(n,ns,'ele');return point(num(n.getAttribute('lat')),num(n.getAttribute('lon')),alt===null?null:num(alt),val(n,ns,'time'))}
      for(const t of kids(root,ns,'trk')){const segs=kids(t,ns,'trkseg').map(s=>({geometry:'trkseg',altitudeMode:null,points:kids(s,ns,'trkpt').map(read)})).filter(s=>s.points.length);if(!segs.length){unsupported.push('empty-track');continue}tracks.push(make(val(t,ns,'name'),segs))}
      for(const r of kids(root,ns,'rte')){const pts=kids(r,ns,'rtept').map(read);if(pts.length)tracks.push(make(val(r,ns,'name'),[{geometry:'rte',altitudeMode:null,points:pts}]));else unsupported.push('empty-route')}
      for(const w of kids(root,ns,'wpt'))unsupported.push('waypoint');
    }else if(format==='kml'||format==='kmz'){
      if(!tag(root,KML,'kml'))fail('UNSUPPORTED_KML');
      const lines=[],timed=[];
      function am(n){return val(n,KML,'altitudeMode')??val(n,GX,'altitudeMode')}
      function xyz(raw,comma,time){const v=raw.trim().split(comma?',':/\s+/);if(v.length!==2&&v.length!==3)fail('INVALID_KML_COORDINATE');return point(num(v[1]),num(v[0]),v.length===3?num(v[2]):null,time)}
      function walk(n,parts){
        if(tag(n,KML,'LineString')){const raw=val(n,KML,'coordinates');if(!raw)fail('EMPTY_LINESTRING');parts.lines.push({geometry:'LineString',altitudeMode:am(n),points:raw.split(/\s+/).map(v=>xyz(v,true,null))});return}
        if(tag(n,GX,'Track')){const c=kids(n,GX,'coord'),t=kids(n,KML,'when');if(!c.length||c.length!==t.length)fail('KML_TRACK_TIME_COUNT');parts.timed.push({geometry:'gx:Track',altitudeMode:am(n),points:c.map((p,i)=>xyz(p.textContent,false,t[i].textContent.trim()))});return}
        if(tag(n,KML,'Point')||tag(n,KML,'Polygon')||tag(n,KML,'Model')||tag(n,KML,'LinearRing')){unsupported.push(n.localName);return}
        if(tag(n,KML,'MultiGeometry')||tag(n,GX,'MultiTrack'))for(const c of n.children||[])walk(c,parts);
      }
      for(const pm of root.getElementsByTagNameNS(KML,'Placemark')){const parts={lines:[],timed:[]},name=val(pm,KML,'name')||'';for(const c of pm.children||[])walk(c,parts);if(parts.lines.length)lines.push({name,segments:parts.lines});if(parts.timed.length)timed.push({name,segments:parts.timed});}
      const same=(a,b)=>a.segments.length===b.segments.length&&a.segments.every((s,i)=>s.points.length===b.segments[i].points.length&&s.points.every((p,j)=>{const q=b.segments[i].points[j];return p.lat===q.lat&&p.lon===q.lon&&p.altitude===q.altitude}));
      const paired=new Set();
      for(const t of timed){const matches=lines.map((x,i)=>same(x,t)?i:-1).filter(i=>i>=0),aliases=[];
        if(matches.length===1&&timed.filter(x=>same(lines[matches[0]],x)).length===1){const i=matches[0];paired.add(i);duplicateRepresentations++;duplicatePoints+=lines[i].segments.reduce((n,s)=>n+s.points.length,0);for(const s of lines[i].segments)aliases.push({name:lines[i].name,geometry:'LineString',altitudeMode:s.altitudeMode})}
        tracks.push(make(t.name,t.segments,aliases));
      }
      lines.forEach((l,i)=>{if(!paired.has(i))tracks.push(make(l.name,l.segments))});
    }else fail('FORMAT_NOT_QUALIFIED');
    let total=0;for(const t of tracks){total+=count(t);if(total>FILE_CAP)fail('FILE_POINTS_CAP')}
    return {tracks,pointCount:total,duplicatePoints,duplicateRepresentations,unsupported};
  }
  function exportTrack(raw,format){
    const t=validate(raw),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
    const base=t.name.replace(/[^a-zA-Z0-9_.-]+/g,'_').slice(0,80).replace(/^\.+$/,'')||'track';
    if(format==='json')return {filename:base+'.tmar-track.json',mime:'application/json',text:JSON.stringify(t),coverage:'lossless-point-data-and-import-metadata'};
    if(format==='gpx')return {filename:base+'.gpx',mime:'application/gpx+xml',text:'<?xml version="1.0" encoding="UTF-8"?><gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="TMAR GIS Tool"><trk><name>'+esc(t.name)+'</name>'+t.segments.map(s=>'<trkseg>'+s.points.map(p=>'<trkpt lat="'+p.lat+'" lon="'+p.lon+'">'+(p.altitude===null?'':'<ele>'+p.altitude+'</ele>')+(p.time===null?'':'<time>'+esc(p.time)+'</time>')+'</trkpt>').join('')+'</trkseg>').join('')+'</trk></gpx>',coverage:'geometry-altitude-time-segments; KML altitude modes and aliases not retained'};
    if(format==='geojson')return {filename:base+'.geojson',mime:'application/geo+json',text:JSON.stringify({type:'FeatureCollection',features:t.segments.map((s,i)=>({type:'Feature',properties:{name:t.name,segment:i,geometrySource:s.geometry,altitudeMode:s.altitudeMode,times:s.points.map(p=>p.time),altitudes:s.points.map(p=>p.altitude)},geometry:{type:s.points.length===1?'Point':'LineString',coordinates:s.points.length===1?[s.points[0].lon,s.points[0].lat]:s.points.map(p=>[p.lon,p.lat])}}))}),coverage:'2D geometry and source altitudes/times in properties'};
    throw Error('FORMAT_NOT_QUALIFIED');
  }
  return {parse,validate,count,exportTrack,limits:{pointsPerTrack:POINT_CAP,pointsPerFile:FILE_CAP}};
}
