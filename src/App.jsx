import { useState, useRef, useEffect, useCallback, useMemo } from "react";

/* ═══ PERSISTENCE HOOK ════════════════════════════════════════════════ */
function useLocalStorage(key,initial){
  const [val,setVal]=useState(()=>{
    try{const s=localStorage.getItem(key);return s?JSON.parse(s):initial;}
    catch{return initial;}
  });
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(val));}catch{}},[key,val]);
  return[val,setVal];
}

const defaultDoc=()=>({
  zones:[],optionals:[],
  client:{name:"",company:"",address:"",email:"",phone:""},
  projectName:"",projectAddress:"",
  docNumber:`IP-${String(Date.now()).slice(-4)}`,
  date:new Date().toISOString().split("T")[0],
  dueDate:new Date(Date.now()+30*864e5).toISOString().split("T")[0],
  discountPct:0,
  notes:"• Quotation valid for 30 days.\n• 50% advance required before commencement.\n• Balance payment before delivery and installation.\n• Warranty: 10 years carcass, 2 years hardware.\n• Site to be ready (flooring, electrical, civil) before installation.",
  paymentTerms:"50% advance · 40% before delivery · 10% on completion",
});

/* ═══ GLOBAL STYLES ═══════════════════════════════════════════════════ */
const GS = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    :root{
      --bg:#f4f1ea;--panel:#fff;--card:#fff;--surf:#ede8df;
      --bdr:#ddd5c8;--muted:#9a8b7b;--text:#26190e;--dark:#1a1007;
      --gold:#b8852a;--gold2:#d4a848;--gold3:#f0c860;
      --teak:#7a4a28;--grn:#2a7848;--red:#b03020;--blue:#2860a0;--lav:#685aa8;
      --fh:'Cormorant Garamond',serif;--fb:'DM Sans',sans-serif;--fm:'DM Mono',monospace;
      --sh:0 1px 4px rgba(26,16,7,.07),0 6px 16px rgba(26,16,7,.05);
      --sh2:0 2px 8px rgba(26,16,7,.1),0 8px 32px rgba(26,16,7,.09);
    }
    .app{font-family:var(--fb);background:var(--bg);color:var(--text);min-height:100vh;font-size:13px;line-height:1.5}
    input,select,textarea{font-family:var(--fb);background:#faf8f4;border:1.5px solid var(--bdr);color:var(--text);border-radius:7px;padding:7px 10px;font-size:12.5px;outline:none;transition:border-color .18s,box-shadow .18s;width:100%}
    input:focus,select:focus,textarea:focus{border-color:var(--gold);box-shadow:0 0 0 3px rgba(184,133,42,.12)}
    input[type=number]{text-align:right;font-family:var(--fm)}
    textarea{resize:vertical}
    button{cursor:pointer;font-family:var(--fb)}
    ::-webkit-scrollbar{width:5px;height:5px}
    ::-webkit-scrollbar-thumb{background:var(--bdr);border-radius:3px}
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    .fu{animation:fadeUp .32s ease both}
    .fi{animation:fadeIn .22s ease both}
    @media print{
      body,html{background:#fff!important;margin:0!important;padding:0!important}
      .app{background:#fff!important}
      .app > *:not(.print-root){display:none!important}
      .np{display:none!important}
      .print-root{position:static!important;background:#fff!important;overflow:visible!important;padding:0!important;width:100%!important;max-width:100%!important;height:auto!important;margin:0!important;z-index:9999!important}
      .print-root > div{width:100%!important;max-width:100%!important}
    }
  `}</style>
);

/* ═══ CONSTANTS & DATA ════════════════════════════════════════════════ */
const MODS = {
  kitchen:   {icon:"🍳",label:"Kitchen",      color:"#b8852a",depthMm:600, unit:"rft", rate:1900},
  wardrobe:  {icon:"🗄", label:"Wardrobe",     color:"#685aa8",depthMm:600, unit:"rft", rate:1700},
  tv_unit:   {icon:"📺",label:"TV Unit",      color:"#2860a0",depthMm:400, unit:"rft", rate:1400},
  foyer:     {icon:"🪑",label:"Foyer Unit",   color:"#b03020",depthMm:350, unit:"rft", rate:1600},
  study:     {icon:"📚",label:"Study Table",  color:"#2a7848",depthMm:550, unit:"rft", rate:2200},
  wall_hung: {icon:"🪧",label:"Wall Hung",    color:"#7a4a28",depthMm:250, unit:"rft", rate:1100},
  shoe_rack: {icon:"👟",label:"Shoe Rack",    color:"#9b5a1a",depthMm:300, unit:"rft", rate:1200},
  utility:   {icon:"🔧",label:"Utility Unit", color:"#3a7858",depthMm:600, unit:"rft", rate:1350},
  janitor:   {icon:"🧹",label:"Janitor Unit", color:"#5a7030",depthMm:600, unit:"unit",rate:8500},
  bathroom:  {icon:"🪥",label:"Bathroom Van.",color:"#2a6888",depthMm:500, unit:"unit",rate:9500},
};
const RATE_DEFAULTS = {
  modules: Object.fromEntries(Object.entries(MODS).map(([id,m])=>[id,m.rate])),
  kitchen: {base:1900,wall:1350,tall:9000,loft:800,drawer:4800},
};
const normalizeRates = next => ({
  modules: {...RATE_DEFAULTS.modules,...(next?.modules||{})},
  kitchen: {...RATE_DEFAULTS.kitchen,...(next?.kitchen||{})},
});
let RATE_OVERRIDES = normalizeRates(RATE_DEFAULTS);
const setRateOverrides = next => { RATE_OVERRIDES = normalizeRates(next); };
const getRate = moduleType => RATE_OVERRIDES.modules[moduleType] ?? MODS[moduleType]?.rate ?? 0;
const getKitchenRate = key => RATE_OVERRIDES.kitchen[key] ?? RATE_DEFAULTS.kitchen[key];
const CARCASS=[
  {id:"bwp",  name:"BWP Plywood 18mm", tag:"BWP", mult:1.00},
  {id:"bwr",  name:"BWR Plywood 18mm", tag:"BWR", mult:0.88},
  {id:"hdhmr",name:"HDHMR Board",      tag:"HMR", mult:0.92},
  {id:"mdf",  name:"MDF 18mm",         tag:"MDF", mult:0.78},
];
const FINISH=[
  {id:"lam",  name:"Laminate (Greenlam)", tag:"LAM", mult:1.00},
  {id:"acr",  name:"Acrylic High Gloss",  tag:"ACR", mult:1.30},
  {id:"pu",   name:"PU Matt/Gloss",       tag:"PU",  mult:1.45},
  {id:"mem",  name:"Membrane / Foil",     tag:"MEM", mult:0.88},
];
const HARDWARE=[
  {id:"hettich",name:"Hettich",    tag:"HET",mult:1.20},
  {id:"hafele", name:"Häfele",     tag:"HAF",mult:1.25},
  {id:"ebco",   name:"Ebco/Local", tag:"ECO",mult:1.00},
];
const CORNER_RATE=6500; // per L-corner cabinet (₹)
const OPTIONALS=[
  {id:"chimney",name:"Chimney / Hood",   cat:"Appliance",rate:13500,unit:"no"},
  {id:"hob3",   name:"3-Burner Hob",     cat:"Appliance",rate:7500, unit:"no"},
  {id:"hob4",   name:"4-Burner Hob",     cat:"Appliance",rate:9500, unit:"no"},
  {id:"sink_s", name:"SS Sink Single",   cat:"Appliance",rate:4500, unit:"no"},
  {id:"sink_d", name:"SS Sink Double",   cat:"Appliance",rate:6500, unit:"no"},
  {id:"corner", name:"Corner Cabinet (L-Shape)",cat:"Cabinetry",rate:CORNER_RATE,unit:"no"},
  {id:"led",    name:"LED Strip Light",  cat:"Lighting", rate:280,  unit:"rft"},
  {id:"tandem", name:"Tandem Drawer",    cat:"Hardware", rate:4200, unit:"no"},
  {id:"pullout",name:"Pull-out Basket",  cat:"Hardware", rate:2800, unit:"no"},
  {id:"mirror", name:"Mirror Panel",     cat:"Accessory",rate:220,  unit:"sqft"},
  {id:"backsp", name:"Tile Backsplash",  cat:"Civil",    rate:90,   unit:"sqft"},
  {id:"elec",   name:"Electrical Point", cat:"Civil",    rate:1800, unit:"point"},
  {id:"plumb",  name:"Plumbing Point",   cat:"Civil",    rate:2500, unit:"point"},
];
const OPTIONAL_ID_SET=new Set(OPTIONALS.map(o=>o.id));
const PLANS=[
  {id:"starter",     name:"Starter",      price:999,  popular:false,tag:"Freelancers",  modules:["kitchen","wardrobe"],     quotes:10},
  {id:"professional",name:"Professional", price:2499, popular:true, tag:"Most Popular", modules:["kitchen","wardrobe","storage"],quotes:50},
  {id:"studio",      name:"Studio",       price:4999, popular:false,tag:"Full Power",   modules:["all"],                    quotes:999},
];
/* ═══ FIXTURES (placed on wall segments in plan view) ════════════════ */
const FIXTURES={
  sink_s:  {label:"Sink — Single Bowl", planW:450, planD:380, color:"#2060b0", sym:"SINK"},
  sink_d:  {label:"Sink — Double Bowl", planW:800, planD:380, color:"#2060b0", sym:"SINK×2"},
  hob3:    {label:"Hob — 3-Burner",     planW:580, planD:350, color:"#b03020", sym:"HOB"},
  hob4:    {label:"Hob — 4-Burner",     planW:600, planD:380, color:"#b03020", sym:"HOB"},
  chimney: {label:"Chimney / Hood",     planW:600, planD:600, color:"#9a5820", sym:"CHM"},
  fridge:  {label:"Refrigerator",       planW:600, planD:580, color:"#685aa8", sym:"REF"},
  wm:      {label:"Washing Machine",    planW:600, planD:550, color:"#2a7848", sym:"WM"},
  basin:   {label:"Wash Basin",         planW:460, planD:360, color:"#2a6888", sym:"WB"},
  wc:      {label:"WC / Toilet",        planW:360, planD:500, color:"#2a6888", sym:"WC"},
};

const PAL=["#b8852a","#2a7848","#b03020","#2860a0","#685aa8","#b06020","#207878","#902870","#5a7830","#2a5880"];
const GST=0.18;
const PX_PER_MM=0.12;  // zoom:1 means 1px = ~8.3mm
const SNAP_MM=100;

/* ═══ HELPERS ═════════════════════════════════════════════════════════ */
const fmt  = n => Math.round(n||0).toLocaleString("en-IN");
const fmtD = d => new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
const uid  = () => Math.random().toString(36).slice(2,8);
const pxToMm=(px,zoom)=>px/(PX_PER_MM*zoom);
const mmToPx=(mm,zoom)=>mm*PX_PER_MM*zoom;
const snapV=(v,snapMm,zoom)=>Math.round(v/(mmToPx(snapMm,zoom)))*mmToPx(snapMm,zoom);
const dist=(x1,y1,x2,y2)=>Math.sqrt((x2-x1)**2+(y2-y1)**2);
const segLen=(s,zoom)=>pxToMm(dist(s.x1,s.y1,s.x2,s.y2),zoom);
const segFt =(s,zoom)=>+(segLen(s,zoom)/304.8).toFixed(2);

function getMult(seg){
  const car=CARCASS.find(x=>x.id===seg.carcass)||CARCASS[0];
  const fin=FINISH.find(x=>x.id===seg.finish)||FINISH[0];
  const hw =HARDWARE.find(x=>x.id===seg.hardware)||HARDWARE[0];
  return{M:car.mult*fin.mult*hw.mult,car,fin,hw};
}
function calcSeg(seg,zoom){
  const mod=MODS[seg.moduleType]||MODS.kitchen;
  const{M,car,fin,hw}=getMult(seg);
  const qty=mod.unit==="unit"?(parseInt(seg.unitCount)||1):segFt(seg,zoom);
  const rate=seg.customRate?parseFloat(seg.customRate):getRate(seg.moduleType);
  return{amount:qty*rate*M,qty,rate,M,car,fin,hw};
}
function calcZone(z){
  const mod=MODS[z.moduleType]||MODS.kitchen;
  const car=CARCASS.find(x=>x.id===z.carcass)||CARCASS[0];
  const fin=FINISH.find(x=>x.id===z.finish)||FINISH[0];
  const hw =HARDWARE.find(x=>x.id===z.hardware)||HARDWARE[0];
  const M=car.mult*fin.mult*hw.mult;
  if(z.moduleType==="kitchen"){
    const baseRate=Number.isFinite(parseFloat(z.customBaseRate))?parseFloat(z.customBaseRate):getKitchenRate("base");
    const wallRate=Number.isFinite(parseFloat(z.customWallRate))?parseFloat(z.customWallRate):getKitchenRate("wall");
    const tallRate=Number.isFinite(parseFloat(z.customTallRate))?parseFloat(z.customTallRate):getKitchenRate("tall");
    const loftRate=Number.isFinite(parseFloat(z.customLoftRate))?parseFloat(z.customLoftRate):getKitchenRate("loft");
    const drawRate=Number.isFinite(parseFloat(z.customDrawRate))?parseFloat(z.customDrawRate):getKitchenRate("drawer");
    const b=(parseFloat(z.baseFt)||0)*baseRate*M;
    const w=(parseFloat(z.wallFt)||0)*wallRate*M;
    const t=(parseInt(z.tallCount)||0)*tallRate*M;
    const l=(parseFloat(z.loftFt)||0)*loftRate*car.mult;
    const d=(parseInt(z.drawerCount)||0)*drawRate*hw.mult;
    return{subtotal:b+w+t+l+d,car,fin,hw,M};
  }
  if(z.moduleType==="wardrobe"){
    const baseRate=getRate("wardrobe");
    const rMap={swing2:baseRate,swing3:baseRate+50,sliding:baseRate+700};
    const r=z.customRate||rMap[z.doorType||"swing2"]||baseRate;
    const body=(parseFloat(z.widthFt)||6)*r*M;
    const loft=z.hasLoft?((parseFloat(z.widthFt)||6)*750*car.mult):0;
    return{subtotal:body+loft,car,fin,hw,M};
  }
  const isUnit=MODS[z.moduleType]?.unit==="unit";
  const qty=isUnit?(parseInt(z.unitCount)||1):(parseFloat(z.widthFt)||0);
  const rate=z.customRate||getRate(z.moduleType)||1500;
  return{subtotal:qty*rate*M,car,fin,hw,M};
}
function calcOpt(item){
  const cat=OPTIONALS.find(x=>x.id===item.catalogId)||OPTIONALS[0];
  const rate=item.customRate!==""?parseFloat(item.customRate)||0:cat.rate;
  return{rate,total:rate*(parseFloat(item.qty)||0),cat};
}

function segToZone(seg,zoom){
  const mod=MODS[seg.moduleType]||MODS.kitchen;
  const ft=Math.max(0.5,segFt(seg,zoom));
  const base={id:seg.id,moduleType:seg.moduleType,location:seg.label||`${mod.label} (${ft.toFixed(1)}ft)`,carcass:seg.carcass,finish:seg.finish,hardware:seg.hardware,customRate:seg.customRate||"",notes:seg.notes||"",expanded:true};
  if(seg.moduleType==="kitchen") return{...base,baseFt:ft,wallFt:ft,tallCount:0,loftFt:0,drawerCount:0,customBaseRate:getKitchenRate("base"),customWallRate:getKitchenRate("wall"),customTallRate:getKitchenRate("tall"),customLoftRate:getKitchenRate("loft"),customDrawRate:getKitchenRate("drawer")};
  if(seg.moduleType==="wardrobe") return{...base,widthFt:ft,doorType:"swing2",height:"7ft",hasLoft:false};
  if(mod.unit==="unit") return{...base,unitCount:1};
  return{...base,widthFt:ft};
}

const mkSeg=(x1,y1,x2,y2,mt="kitchen")=>({
  id:uid(),x1,y1,x2,y2,moduleType:mt,label:"",
  carcass:"bwp",finish:"lam",hardware:"hettich",
  customRate:"",unitCount:1,depthSide:1,notes:"",fixtures:[],
});

/* ═══ ATOMS ═══════════════════════════════════════════════════════════ */
function Btn({children,onClick,v="gold",sm,block,disabled,style:sx={}}){
  const S={
    gold:  {bg:"var(--gold)",  cl:"#fff",     br:"none",   sh:"0 2px 8px rgba(184,133,42,.38)"},
    dark:  {bg:"var(--dark)",  cl:"#fff",     br:"none",   sh:"0 2px 8px rgba(26,16,7,.3)"},
    ghost: {bg:"transparent",  cl:"var(--text)",br:"1.5px solid var(--bdr)",sh:"none"},
    light: {bg:"var(--surf)",  cl:"var(--text)",br:"1.5px solid var(--bdr)",sh:"none"},
    green: {bg:"var(--grn)",   cl:"#fff",     br:"none",   sh:"0 2px 8px rgba(42,120,72,.32)"},
    red:   {bg:"transparent",  cl:"var(--red)",br:"1.5px solid var(--red)",sh:"none"},
    teak:  {bg:"var(--teak)",  cl:"#fff",     br:"none",   sh:"0 2px 8px rgba(122,74,40,.3)"},
    blue:  {bg:"var(--blue)",  cl:"#fff",     br:"none",   sh:"0 2px 8px rgba(40,96,160,.3)"},
    lav:   {bg:"var(--lav)",   cl:"#fff",     br:"none",   sh:"0 2px 8px rgba(104,90,168,.3)"},
    outline:{bg:"transparent", cl:"var(--gold)",br:"1.5px solid var(--gold)",sh:"none"},
  };
  const s=S[v]||S.gold;
  return(
    <button disabled={disabled} onClick={onClick}
      style={{background:s.bg,color:s.cl,border:s.br,boxShadow:disabled?"none":s.sh,
        padding:sm?"5px 13px":"9px 20px",borderRadius:8,fontSize:sm?11:12.5,
        fontWeight:600,letterSpacing:".02em",opacity:disabled?.42:1,
        display:"inline-flex",alignItems:"center",gap:6,transition:"opacity .15s",
        width:block?"100%":"auto",justifyContent:"center",...sx}}
      onMouseEnter={e=>{if(!disabled)e.currentTarget.style.opacity=".82"}}
      onMouseLeave={e=>{e.currentTarget.style.opacity="1"}}>
      {children}
    </button>
  );
}
const Lbl=({c})=><div style={{fontSize:10.5,fontWeight:600,letterSpacing:".07em",textTransform:"uppercase",color:"var(--muted)",marginBottom:4}}>{c}</div>;
const F=({label,children,col,style:sx={}})=><div style={{display:"flex",flexDirection:"column",gridColumn:col?`span ${col}`:undefined,...sx}}>{label&&<Lbl c={label}/>}{children}</div>;
const Card=({children,style:sx={}})=><div style={{background:"var(--card)",border:"1px solid var(--bdr)",borderRadius:10,padding:16,boxShadow:"var(--sh)",...sx}}>{children}</div>;
const Badge=({children,color="var(--gold)"})=><span style={{background:color+"18",color,border:`1px solid ${color}28`,borderRadius:20,padding:"2px 10px",fontSize:10,fontWeight:700,letterSpacing:".04em"}}>{children}</span>;
const Chip=({label,sub,color,accent,mini})=>(
  <div style={{background:accent?color:color+"0d",border:`1px solid ${color}${accent?"22":"22"}`,borderRadius:7,padding:mini?"5px 8px":"9px 12px",flex:1}}>
    <div style={{fontSize:9,color:accent?"rgba(255,255,255,.6)":color,textTransform:"uppercase",letterSpacing:".07em",fontWeight:700}}>{label}</div>
    <div style={{fontFamily:"var(--fh)",fontWeight:700,color:accent?"#fff":color,fontSize:mini?14:18,lineHeight:1.1,marginTop:1}}>{sub}</div>
  </div>
);


/* ═══ DRAWING ENGINE ══════════════════════════════════════════════════ */
// The drawing board uses an SVG canvas with a transform for zoom/pan.
// Segments are stored in world-space coordinates (mm).
// All display is through a viewBox transform.

const INIT_ZOOM=1.4;
const MM_PER_UNIT=1; // 1 world unit = 1mm
const VW=900, VH=560;

function worldToScreen(wx,wy,pan,zoom){
  return{x:wx*zoom+pan.x, y:wy*zoom+pan.y};
}
function screenToWorld(sx,sy,pan,zoom){
  return{x:(sx-pan.x)/zoom, y:(sy-pan.y)/zoom};
}
function snapWorld(v,snapMm){
  return Math.round(v/snapMm)*snapMm;
}
function worldDist(x1,y1,x2,y2){return Math.sqrt((x2-x1)**2+(y2-y1)**2);}
function segLenMm(s){return worldDist(s.x1,s.y1,s.x2,s.y2);}
function segLenFt(s){return+(segLenMm(s)/304.8).toFixed(2);}

function mkWorldSeg(x1,y1,x2,y2,mt="kitchen"){
  return{id:uid(),x1,y1,x2,y2,moduleType:mt,label:"",
    carcass:"bwp",finish:"lam",hardware:"hettich",
    customRate:"",unitCount:1,depthSide:1,notes:"",fixtures:[]};
}

function calcWorldSeg(seg){
  const mod=MODS[seg.moduleType]||MODS.kitchen;
  const{M,car,fin,hw}=getMult(seg);
  const ft=segLenFt(seg);
  if(seg.moduleType==="kitchen"){
    const baseRate=seg.customRate?parseFloat(seg.customRate):getKitchenRate("base");
    const wallRate=seg.customRate?parseFloat(seg.customRate):getKitchenRate("wall");
    const amount=ft*(baseRate+wallRate)*M;
    return{amount,qty:ft,rate:baseRate+wallRate,baseRate,wallRate,M,car,fin,hw,ft};
  }
  const qty=mod.unit==="unit"?(parseInt(seg.unitCount)||1):ft;
  const rate=seg.customRate?parseFloat(seg.customRate):getRate(seg.moduleType);
  return{amount:qty*rate*M,qty,rate,M,car,fin,hw,ft};
}

function worldSegToZone(seg){
  const mod=MODS[seg.moduleType]||MODS.kitchen;
  const ft=Math.max(0.5,segLenFt(seg));
  const base={id:seg.id,moduleType:seg.moduleType,
    location:seg.label||`${mod.label} — ${ft.toFixed(1)}ft`,
    carcass:seg.carcass,finish:seg.finish,hardware:seg.hardware,
    customRate:seg.customRate||"",notes:seg.notes||"",expanded:true};
  if(seg.moduleType==="kitchen"){
    const rate=seg.customRate?parseFloat(seg.customRate):null;
    const baseRate=rate??getKitchenRate("base");
    const wallRate=rate??getKitchenRate("wall");
    return{...base,baseFt:ft,wallFt:ft,tallCount:0,loftFt:0,drawerCount:0,customBaseRate:baseRate,customWallRate:wallRate,customTallRate:getKitchenRate("tall"),customLoftRate:getKitchenRate("loft"),customDrawRate:getKitchenRate("drawer")};
  }
  if(seg.moduleType==="wardrobe") return{...base,widthFt:ft,doorType:"swing2",height:"7ft",hasLoft:false};
  if(mod.unit==="unit") return{...base,unitCount:1};
  return{...base,widthFt:ft};
}

/* ═══ CORNER DETECTION ════════════════════════════════════════════════ */
function findCorners(segs){
  const THRESH=400; // mm - "close enough" to be connected
  const corners=[],seen=new Set();
  const eps=[];
  for(const s of segs){
    if((MODS[s.moduleType]||MODS.kitchen).unit==="unit") continue;
    eps.push({x:s.x1,y:s.y1,seg:s});
    eps.push({x:s.x2,y:s.y2,seg:s});
  }
  for(let i=0;i<eps.length;i++){
    for(let j=i+1;j<eps.length;j++){
      const a=eps[i],b=eps[j];
      if(a.seg.id===b.seg.id) continue;
      if(worldDist(a.x,a.y,b.x,b.y)>THRESH) continue;
      const key=[a.seg.id,b.seg.id].sort().join(':');
      if(seen.has(key)) continue;
      seen.add(key);
      const sa=a.seg,sb=b.seg;
      const la=segLenMm(sa),lb=segLenMm(sb);
      if(la<50||lb<50) continue;
      const dxa=(sa.x2-sa.x1)/la,dya=(sa.y2-sa.y1)/la;
      const dxb=(sb.x2-sb.x1)/lb,dyb=(sb.y2-sb.y1)/lb;
      if(Math.abs(dxa*dxb+dya*dyb)>0.4) continue; // not ~90°
      corners.push({id:key,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,segA:sa,segB:sb,module:sa.moduleType});
    }
  }
  return corners;
}

function buildDrawingOptionals(segs){
  const items=[];
  const grouped=new Map();
  segs.forEach(s=>{
    (s.fixtures||[]).forEach(fx=>{
      if(!OPTIONAL_ID_SET.has(fx.type)) return;
      const key=`${fx.type}|${fx.customRate||""}`;
      const label=FIXTURES[fx.type]?.label||fx.type;
      const entry=grouped.get(key)||{id:uid(),catalogId:fx.type,desc:label,qty:0,customRate:fx.customRate||""};
      entry.qty+=1;
      grouped.set(key,entry);
    });
  });
  grouped.forEach(v=>items.push(v));

  const cornerCount=findCorners(segs).length;
  if(cornerCount>0){
    items.push({id:uid(),catalogId:"corner",desc:"Corner Cabinet (L-Shape)",qty:cornerCount,customRate:""});
  }
  return items;
}

/* ═══ ROOM TEMPLATES ══════════════════════════════════════════════════ */
const TEMPLATES={
  straight:{label:"Straight",icon:"▬",desc:"Single wall run",
    build:(mt)=>{
      const o=200; return [mkSeg(o,o,o+3000,o,mt)];
    }
  },
  lshape:{label:"L-Shape",icon:"⌐",desc:"Two walls at 90°",
    build:(mt)=>{
      const o=200;
      return [mkSeg(o,o,o+3000,o,mt), mkSeg(o+3000,o,o+3000,o+2400,mt)];
    }
  },
  ushape:{label:"U-Shape",icon:"∪",desc:"Three walls forming U",
    build:(mt)=>{
      const o=200;
      return [
        mkSeg(o,o,o+3000,o,mt),
        mkSeg(o+3000,o,o+3000,o+2400,mt),
        mkSeg(o+3000,o+2400,o,o+2400,mt),
      ];
    }
  },
  island:{label:"Island",icon:"▭",desc:"Parallel island layout",
    build:(mt)=>{
      const o=200;
      return [
        mkSeg(o,o,o+3600,o,mt),
        mkSeg(o+600,o+1200,o+3000,o+1200,mt),
      ];
    }
  },
  galley:{label:"Galley",icon:"≡",desc:"Two parallel runs",
    build:(mt)=>{
      const o=200;
      return [
        mkSeg(o,o,o+3600,o,mt),
        mkSeg(o,o+1400,o+3600,o+1400,mt),
      ];
    }
  },
};

/* ═══ DRAWING CANVAS — AutoCAD-style ══════════════════════════════════
   DRAW TOOL  : Click → anchor placed.  Move → live rubber-band.
                Click → wall committed, chain continues from endpoint.
                Esc / Right-click → end chain.
                Shift → ortho lock (H or V).
   SELECT TOOL: Click wall → select (large endpoint handles appear).
                Drag endpoint handle → stretch wall.
                Drag wall body → move whole wall.
   ERASE TOOL : Click any wall → delete.
   NAVIGATE   : Scroll wheel → zoom to cursor.
                Space + drag  → pan.
                Middle-mouse  → pan.
══════════════════════════════════════════════════════════════════════ */
function DrawCanvas({segs,setSegs,selectedId,setSelectedId,activeMod,snapMm,tool,history,pushHistory}){
  const svgRef  = useRef(null);
  const [pan,setPan]         = useState({x:100,y:120});
  const [zoom,setZoom]       = useState(INIT_ZOOM);
  const [cursor,setCursor]   = useState({x:0,y:0});   // resolved world coords
  const [snapType,setSnapType]= useState("grid");      // "grid"|"node"
  const [anchor,setAnchor]   = useState(null);         // {x,y} — chain start point
  const [drag,setDrag]       = useState(null);         // {type,…} active drag operation
  const [panRef,setPanRef]   = useState(null);
  const [ortho,setOrtho]     = useState(false);        // Shift = ortho mode
  const [spaceDown,setSpaceDown] = useState(false);

  /* ─── helpers ─────────────────────────────────────────────────────── */
  const W2S = useCallback((wx,wy)=>worldToScreen(wx,wy,pan,zoom),[pan,zoom]);
  const S2W = useCallback((sx,sy)=>screenToWorld(sx,sy,pan,zoom),[pan,zoom]);

  const svgXY = useCallback(e=>{
    const r=svgRef.current?.getBoundingClientRect();
    return r?{sx:e.clientX-r.left,sy:e.clientY-r.top}:{sx:0,sy:0};
  },[]);

  /* ─── SNAP resolution ─────────────────────────────────────────────── */
  const NODE_R_PX = 16;   // screen px radius for endpoint snap
  const HIT_PX    = 11;   // screen px to hit a wall

  const resolve = useCallback((sx,sy,chainAnchor=null)=>{
    // 1. Endpoint snap — strongest priority
    let bestD=NODE_R_PX, best=null;
    for(const s of segs){
      for(const [wx,wy] of [[s.x1,s.y1],[s.x2,s.y2]]){
        const sp=W2S(wx,wy);
        const d=Math.hypot(sp.x-sx,sp.y-sy);
        if(d<bestD){bestD=d;best={wx,wy};}
      }
    }
    if(best) return{wx:best.wx,wy:best.wy,snap:"node"};

    // 2. Grid snap
    let {x:wx,y:wy}=S2W(sx,sy);
    wx=snapWorld(wx,snapMm); wy=snapWorld(wy,snapMm);

    // 3. Ortho lock from chain anchor
    if(ortho&&chainAnchor){
      const dx=Math.abs(wx-chainAnchor.x), dy=Math.abs(wy-chainAnchor.y);
      if(dx>dy) wy=chainAnchor.y; else wx=chainAnchor.x;
    }
    return{wx,wy,snap:"grid"};
  },[segs,W2S,S2W,snapMm,ortho]);

  /* ─── pick nearest wall (screen-space point→segment distance) ─────── */
  const pickWall = useCallback((sx,sy)=>{
    let best=null,bestD=HIT_PX;
    for(const s of segs){
      const a=W2S(s.x1,s.y1), b=W2S(s.x2,s.y2);
      const abx=b.x-a.x, aby=b.y-a.y, len2=abx*abx+aby*aby;
      if(len2<1) continue;
      const t=Math.max(0,Math.min(1,((sx-a.x)*abx+(sy-a.y)*aby)/len2));
      const d=Math.hypot(sx-a.x-t*abx,sy-a.y-t*aby);
      if(d<bestD){bestD=d;best=s;}
    }
    return best;
  },[segs,W2S]);

  /* ─── Keyboard ────────────────────────────────────────────────────── */
  useEffect(()=>{
    const kd=e=>{
      if(e.key==="Shift")  setOrtho(true);
      if(e.key===" "){e.preventDefault();setSpaceDown(true);}
      if(e.key==="Escape"){ setAnchor(null); setSelectedId(null); }
      if((e.key==="Delete"||e.key==="Backspace")&&selectedId&&document.activeElement.tagName!=="INPUT"){
        pushHistory(segs);
        setSegs(p=>p.filter(s=>s.id!==selectedId));
        setSelectedId(null);
      }
      if((e.metaKey||e.ctrlKey)&&e.key==="z"){ e.preventDefault(); history.undo?.(); }
      if((e.metaKey||e.ctrlKey)&&(e.key==="y"||(e.shiftKey&&e.key==="z"))){ e.preventDefault(); history.redo?.(); }
    };
    const ku=e=>{
      if(e.key==="Shift") setOrtho(false);
      if(e.key===" ") setSpaceDown(false);
    };
    window.addEventListener("keydown",kd);
    window.addEventListener("keyup",ku);
    return()=>{ window.removeEventListener("keydown",kd); window.removeEventListener("keyup",ku); };
  },[selectedId,segs,setSegs,setSelectedId,pushHistory,history]);

  /* ─── Wheel zoom ──────────────────────────────────────────────────── */
  useEffect(()=>{
    const el=svgRef.current; if(!el) return;
    const onWheel=e=>{
      e.preventDefault();
      const r=el.getBoundingClientRect();
      const cx=e.clientX-r.left, cy=e.clientY-r.top;
      if(e.ctrlKey||e.metaKey){
        const factor=e.deltaY<0?1.13:1/1.13;
        setZoom(z=>{
          const nz=Math.max(0.2,Math.min(7,z*factor));
          setPan(p=>({x:cx-(cx-p.x)*(nz/z),y:cy-(cy-p.y)*(nz/z)}));
          return nz;
        });
      }else{
        setPan(p=>({x:p.x-e.deltaX,y:p.y-e.deltaY}));
      }
    };
    el.addEventListener("wheel",onWheel,{passive:false});
    return()=>el.removeEventListener("wheel",onWheel);
  },[]);

  /* ─── Mouse Down ──────────────────────────────────────────────────── */
  const onMouseDown=useCallback(e=>{
    const{sx,sy}=svgXY(e);

    /* PAN — middle button or Space held */
    if(e.button===1||spaceDown){
      e.preventDefault();
      setPanRef({mx:e.clientX,my:e.clientY,px:pan.x,py:pan.y});
      setDrag({type:"pan"}); return;
    }
    if(tool==="pan"&&e.button===0){
      e.preventDefault();
      setPanRef({mx:e.clientX,my:e.clientY,px:pan.x,py:pan.y});
      setDrag({type:"pan"}); return;
    }
    if(e.button!==0) return;

    /* ERASE */
    if(tool==="erase"){
      const hit=pickWall(sx,sy);
      if(hit){ pushHistory(segs); setSegs(p=>p.filter(s=>s.id!==hit.id)); if(selectedId===hit.id)setSelectedId(null); }
      return;
    }

    const{wx,wy,snap}=resolve(sx,sy,anchor);

    /* DRAW — AutoCAD click-anchor-chain */
    if(tool==="draw"){
      if(!anchor){
        setAnchor({x:wx,y:wy});   // first click: place anchor
      } else {
        const lenMm=worldDist(anchor.x,anchor.y,wx,wy);
        if(lenMm>30){              // minimum 30mm to commit
          const s=mkSeg(anchor.x,anchor.y,wx,wy,activeMod);
          pushHistory(segs);
          setSegs(p=>[...p,s]);
          setSelectedId(s.id);
          setAnchor({x:wx,y:wy}); // chain: new anchor = this endpoint
        }
      }
      return;
    }

    /* SELECT / MOVE */
    if(tool==="select"){
      // A) Grab endpoint handle of currently-selected wall
      if(selectedId){
        const sel=segs.find(s=>s.id===selectedId);
        if(sel){
          const a=W2S(sel.x1,sel.y1), b=W2S(sel.x2,sel.y2);
          if(Math.hypot(sx-a.x,sy-a.y)<18){ pushHistory(segs); setDrag({type:"ep",id:selectedId,which:"p1"}); return; }
          if(Math.hypot(sx-b.x,sy-b.y)<18){ pushHistory(segs); setDrag({type:"ep",id:selectedId,which:"p2"}); return; }
        }
      }
      // B) Hit a wall → select + prepare to move
      const hit=pickWall(sx,sy);
      if(hit){
        setSelectedId(hit.id);
        pushHistory(segs);
        setDrag({type:"mv",id:hit.id,ox:wx,oy:wy,ox1:hit.x1,oy1:hit.y1,ox2:hit.x2,oy2:hit.y2});
        return;
      }
      setSelectedId(null);
    }
  },[tool,spaceDown,pan,anchor,resolve,pickWall,segs,selectedId,activeMod,setSegs,setSelectedId,pushHistory,svgXY,W2S]);

  /* ─── Mouse Move ──────────────────────────────────────────────────── */
  const onMouseMove=useCallback(e=>{
    const{sx,sy}=svgXY(e);

    if(drag?.type==="pan"&&panRef){
      setPan({x:panRef.px+(e.clientX-panRef.mx),y:panRef.py+(e.clientY-panRef.my)});
      return;
    }
    if(drag?.type==="ep"){
      const{wx,wy}=resolve(sx,sy,null);
      setSegs(p=>p.map(s=>s.id===drag.id
        ? drag.which==="p1"?{...s,x1:wx,y1:wy}:{...s,x2:wx,y2:wy}
        : s));
      setCursor({x:wx,y:wy}); return;
    }
    if(drag?.type==="mv"){
      const{wx,wy}=resolve(sx,sy,null);
      const dx=wx-drag.ox, dy=wy-drag.oy;
      setSegs(p=>p.map(s=>s.id===drag.id
        ?{...s,x1:snapWorld(drag.ox1+dx,snapMm),y1:snapWorld(drag.oy1+dy,snapMm),
              x2:snapWorld(drag.ox2+dx,snapMm),y2:snapWorld(drag.oy2+dy,snapMm)}
        :s));
      return;
    }

    const{wx,wy,snap}=resolve(sx,sy,anchor);
    setCursor({x:wx,y:wy});
    setSnapType(snap);
  },[drag,panRef,resolve,anchor,setSegs,snapMm,svgXY]);

  /* ─── Mouse Up ────────────────────────────────────────────────────── */
  const onMouseUp=useCallback(e=>{
    if(drag?.type==="pan"){ setDrag(null); setPanRef(null); return; }
    if(drag?.type==="ep"||drag?.type==="mv"){ setDrag(null); return; }
  },[drag]);

  /* ─── Right-click = stop chain ────────────────────────────────────── */
  const onContextMenu=useCallback(e=>{
    e.preventDefault();
    setAnchor(null);
  },[]);

  /* ─── Build grid ──────────────────────────────────────────────────── */
  const grid=useMemo(()=>{
    const els=[]; const step=snapMm; const major=1000;
    const{x:wx0,y:wy0}=S2W(0,0), {x:wx1,y:wy1}=S2W(VW,VH);
    const x0=Math.floor(wx0/step)*step, x1=Math.ceil(wx1/step)*step;
    const y0=Math.floor(wy0/step)*step, y1=Math.ceil(wy1/step)*step;
    for(let x=x0;x<=x1;x+=step){
      const sx=x*zoom+pan.x; if(sx<-1||sx>VW+1) continue;
      const maj=x%major===0;
      els.push(<line key={`gv${x}`} x1={sx} y1={0} x2={sx} y2={VH}
        stroke={maj?"#bfb8a8":"#ddd8ce"} strokeWidth={maj?1:.4}/>);
      if(maj&&sx>24&&sx<VW-24)
        els.push(<text key={`gl${x}`} x={sx+3} y={14} fontSize="8.5" fill="#b8b0a0" fontFamily="monospace">{(x/1000).toFixed(1)}m</text>);
    }
    for(let y=y0;y<=y1;y+=step){
      const sy=y*zoom+pan.y; if(sy<-1||sy>VH+1) continue;
      const maj=y%major===0;
      els.push(<line key={`gh${y}`} x1={0} y1={sy} x2={VW} y2={sy}
        stroke={maj?"#bfb8a8":"#ddd8ce"} strokeWidth={maj?1:.4}/>);
      if(maj&&sy>14&&sy<VH-14)
        els.push(<text key={`gt${y}`} x={4} y={sy-3} fontSize="8.5" fill="#b8b0a0" fontFamily="monospace">{(y/1000).toFixed(1)}m</text>);
    }
    // Snap dot grid — visible when zoomed in
    if(zoom>1.5){
      for(let x=x0;x<=x1;x+=step){
        const sx=x*zoom+pan.x; if(sx<0||sx>VW) continue;
        for(let y=y0;y<=y1;y+=step){
          const sy=y*zoom+pan.y; if(sy<0||sy>VH) continue;
          if(x%major===0&&y%major===0) continue; // major crosses already drawn
          els.push(<circle key={`d${x}_${y}`} cx={sx} cy={sy} r={1.2} fill="#c8c0b0" opacity=".55"/>);
        }
      }
    }
    return els;
  },[pan,zoom,snapMm,S2W]);

  /* ─── Corner fills ─────────────────────────────────────────────────── */
  const cornerRenders=useMemo(()=>findCorners(segs).map(corner=>{
    const{cx,cy,segA,segB,module:mt}=corner;
    const mod=MODS[mt]||MODS.kitchen;
    const la=segLenMm(segA),lb=segLenMm(segB);
    if(la<1||lb<1) return null;
    const dxA=(segA.x2-segA.x1)/la,dyA=(segA.y2-segA.y1)/la;
    const nxA=-dyA*segA.depthSide,nyA=dxA*segA.depthSide;
    const dxB=(segB.x2-segB.x1)/lb,dyB=(segB.y2-segB.y1)/lb;
    const nxB=-dyB*segB.depthSide,nyB=dxB*segB.depthSide;
    const dep=mod.depthMm;
    const pts=[
      {x:cx,y:cy},{x:cx+nxA*dep,y:cy+nyA*dep},
      {x:cx+nxA*dep+nxB*dep,y:cy+nyA*dep+nyB*dep},{x:cx+nxB*dep,y:cy+nyB*dep},
    ].map(p=>W2S(p.x,p.y));
    const poly=pts.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const scx=pts.reduce((s,p)=>s+p.x,0)/4,scy=pts.reduce((s,p)=>s+p.y,0)/4;
    return(
      <g key={corner.id} style={{pointerEvents:"none"}}>
        <polygon points={poly} fill={mod.color} fillOpacity={.45} stroke={mod.color} strokeWidth={2.5}/>
        <text x={scx} y={scy+4} textAnchor="middle" fontSize="9" fill={mod.color} fontWeight="800" fontFamily="monospace">L</text>
      </g>
    );
  }),[segs,pan,zoom]);

  /* ─── Render a wall segment ─────────────────────────────────────────── */
  const renderSeg=useCallback((s,isPrev=false)=>{
    const mod=MODS[s.moduleType]||MODS.kitchen;
    const col=mod.color;
    const isSel=!isPrev&&s.id===selectedId;
    const{x:ax,y:ay}=W2S(s.x1,s.y1), {x:bx,y:by}=W2S(s.x2,s.y2);
    const lenPx=Math.hypot(bx-ax,by-ay);
    if(lenPx<1&&!isPrev) return null;

    const ux=(bx-ax)/(lenPx||1), uy=(by-ay)/(lenPx||1);
    const nx=-uy*s.depthSide, ny=ux*s.depthSide;
    const dep=Math.min(mmToPx(mod.depthMm,zoom),90);
    const mx=(ax+bx)/2, my=(ay+by)/2;
    const lmm=segLenMm(s);
    const dim=lmm>=1000?`${(lmm/1000).toFixed(2)}m`:`${Math.round(lmm)}mm`;

    // Cabinet body polygon
    const poly=[[ax,ay],[bx,by],[bx+nx*dep,by+ny*dep],[ax+nx*dep,ay+ny*dep]]
      .map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

    // Hatch fill
    const hatches=[];
    const hs=Math.max(8,dep/5);
    for(let i=1;i<Math.floor(dep/hs);i++){
      const t=i/Math.floor(dep/hs);
      hatches.push(<line key={i}
        x1={ax+nx*dep*t} y1={ay+ny*dep*t}
        x2={bx+nx*dep*t} y2={by+ny*dep*t}
        stroke={col} strokeWidth=".5" opacity=".18"/>);
    }

    // Door division lines (~600mm spacing)
    const doorLines=[];
    if(!isPrev&&lenPx>48&&dep>14){
      const dpx=600*PX_PER_MM*zoom;
      const n=Math.max(1,Math.round(lenPx/dpx));
      for(let i=1;i<n;i++){
        const t=i/n;
        doorLines.push(<line key={`d${i}`}
          x1={ax+t*(bx-ax)}      y1={ay+t*(by-ay)}
          x2={ax+t*(bx-ax)+nx*dep} y2={ay+t*(by-ay)+ny*dep}
          stroke={col} strokeWidth={.9} strokeOpacity={isSel?.5:.28} strokeDasharray="2,3"/>);
      }
    }

    // Fixtures
    const fxR=[];
    if(!isPrev){
      const dxW=(s.x2-s.x1)/(lmm||1), dyW=(s.y2-s.y1)/(lmm||1);
      const nxW=-dyW*s.depthSide, nyW=dxW*s.depthSide;
      (s.fixtures||[]).forEach((fx,fi)=>{
        const fxd=FIXTURES[fx.type]; if(!fxd) return;
        const pos=Math.max(.05,Math.min(.95,fx.pos||.5));
        const fw=fxd.planW/2, fd=Math.min(fxd.planD,mod.depthMm*.88);
        const pcx=s.x1+pos*(s.x2-s.x1), pcy=s.y1+pos*(s.y2-s.y1);
        const cp=[
          {x:pcx-dxW*fw,y:pcy-dyW*fw},
          {x:pcx+dxW*fw,y:pcy+dyW*fw},
          {x:pcx+dxW*fw+nxW*fd,y:pcy+dyW*fw+nyW*fd},
          {x:pcx-dxW*fw+nxW*fd,y:pcy-dyW*fw+nyW*fd},
        ].map(p=>W2S(p.x,p.y));
        const fxPoly=cp.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
        const fScx=cp.reduce((s,p)=>s+p.x,0)/4, fScy=cp.reduce((s,p)=>s+p.y,0)/4;
        const hw=Math.hypot(cp[1].x-cp[0].x,cp[1].y-cp[0].y)/2;
        const hd=Math.hypot(cp[2].x-cp[1].x,cp[2].y-cp[1].y);
        const ang=Math.atan2(by-ay,bx-ax)*180/Math.PI;
        const fc=fxd.color;
        fxR.push(<g key={`fx${fi}`} style={{pointerEvents:"none"}}>
          <polygon points={fxPoly} fill={fc} fillOpacity={.28} stroke={fc} strokeWidth={1.5}/>
          <g transform={`translate(${fScx},${fScy}) rotate(${ang})`}>
            {fx.type==="sink_s"&&<ellipse rx={hw*.62} ry={hd*.36} fill="none" stroke={fc} strokeWidth={1.3}/>}
            {fx.type==="sink_d"&&<><ellipse cx={-hw*.36} rx={hw*.28} ry={hd*.34} fill="none" stroke={fc} strokeWidth={1.2}/><ellipse cx={hw*.36} rx={hw*.28} ry={hd*.34} fill="none" stroke={fc} strokeWidth={1.2}/></>}
            {fx.type==="hob3"&&[-0.56,0,0.56].map((ox,k)=><circle key={k} cx={ox*hw} r={Math.max(3,hw*.23)} fill="none" stroke={fc} strokeWidth={1.2}/>)}
            {fx.type==="hob4"&&[[-0.45,-0.32],[0.45,-0.32],[-0.45,0.32],[0.45,0.32]].map(([ox,oy],k)=><circle key={k} cx={ox*hw} cy={oy*hd} r={Math.max(3,hw*.22)} fill="none" stroke={fc} strokeWidth={1.2}/>)}
            {["fridge","wm","chimney","basin","wc"].includes(fx.type)&&<rect x={-hw*.82} y={-hd*.38} width={hw*1.64} height={hd*.76} rx="3" fill="none" stroke={fc} strokeWidth={1.1} strokeDasharray="3,2"/>}
            <text y={hd*.6} textAnchor="middle" fontSize="8" fill={fc} fontWeight="700" fontFamily="monospace">{fxd.sym}</text>
          </g>
        </g>);
      });
    }

    return(
      <g key={isPrev?"__prev":s.id}
        style={{cursor:isPrev?"crosshair":tool==="erase"?"cell":tool==="select"?"pointer":"crosshair"}}
        onClick={e=>{
          if(isPrev||tool==="draw") return;
          e.stopPropagation();
          if(tool==="erase"){ pushHistory(segs); setSegs(p=>p.filter(x=>x.id!==s.id)); if(selectedId===s.id)setSelectedId(null); return; }
          setSelectedId(isSel?null:s.id);
        }}>
        {/* Cabinet body */}
        <polygon points={poly} fill={col} fillOpacity={isSel?.24:isPrev?.08:.14}/>
        {hatches}{doorLines}
        <polygon points={poly} fill="none" stroke={col} strokeWidth={isSel?1.8:1}
          strokeOpacity={isSel?1:.5} strokeDasharray={isPrev?"6,4":""}/>
        {/* Face line */}
        <line x1={ax} y1={ay} x2={bx} y2={by} stroke={col}
          strokeWidth={isSel?5:3.5} strokeLinecap="round" strokeOpacity={isPrev?.6:1}/>
        {/* Back line */}
        <line x1={ax+nx*dep} y1={ay+ny*dep} x2={bx+nx*dep} y2={by+ny*dep}
          stroke={col} strokeWidth={isSel?1.6:.8} strokeLinecap="round"
          strokeOpacity={isSel?.55:.28} strokeDasharray="5,3"/>
        {fxR}
        {/* Selection halo */}
        {isSel&&<line x1={ax} y1={ay} x2={bx} y2={by} stroke="white" strokeWidth="9" strokeLinecap="round" strokeOpacity=".12"/>}
        {/* Endpoint handles — big squares when selected so user can grab */}
        {!isPrev&&[{x:ax,y:ay},{x:bx,y:by}].map((pt,i)=>(
          isSel
            ?<rect key={i} x={pt.x-7} y={pt.y-7} width={14} height={14} rx="3"
                fill="white" stroke={col} strokeWidth={2.5}
                style={{cursor:"crosshair",filter:"drop-shadow(0 1px 3px rgba(0,0,0,.25))"}}/>
            :<circle key={i} cx={pt.x} cy={pt.y} r={4.5}
                fill={col} opacity={.8} stroke="white" strokeWidth={1.5}/>
        ))}
        {/* Dimension label */}
        {!isPrev&&lenPx>58&&(
          <g>
            <rect x={mx-34} y={my-11} width={68} height={20} rx="6"
              fill="white" fillOpacity=".95" stroke={col} strokeWidth=".9"/>
            <text x={mx} y={my+5} textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="700" fill={col}>{dim}</text>
          </g>
        )}
        {/* ft readout under mm when selected */}
        {!isPrev&&isSel&&lenPx>68&&(
          <text x={mx} y={my+22} textAnchor="middle" fontSize="8" fill={col} fontFamily="monospace" opacity=".65">
            {segLenFt(s)}ft
          </text>
        )}
        {/* Module icon near midpoint */}
        {!isPrev&&lenPx>36&&(
          <text x={ax+nx*dep*.5} y={ay+ny*dep*.5+4} textAnchor="middle" fontSize="12"
            style={{userSelect:"none",pointerEvents:"none"}}>{mod.icon}</text>
        )}
        {/* Room label */}
        {!isPrev&&s.label&&lenPx>70&&(
          <text x={mx+nx*dep*.55} y={my+ny*dep*.55+4} textAnchor="middle" fontSize="9.5"
            fill={col} fontWeight="600" style={{userSelect:"none",pointerEvents:"none"}}>{s.label}</text>
        )}
      </g>
    );
  },[selectedId,pan,zoom,tool,segs,setSegs,setSelectedId,pushHistory,W2S]);

  /* ─── Preview wall (rubber-band) ─────────────────────────────────── */
  const prevSeg = anchor&&worldDist(anchor.x,anchor.y,cursor.x,cursor.y)>30
    ? renderSeg({...mkSeg(anchor.x,anchor.y,cursor.x,cursor.y,activeMod),depthSide:1},true)
    : null;

  /* ─── Live measurement readout ───────────────────────────────────── */
  const liveMm  = anchor?worldDist(anchor.x,anchor.y,cursor.x,cursor.y):0;
  const liveFt  = (liveMm/304.8).toFixed(2);
  const liveStr = liveMm>=1000?`${(liveMm/1000).toFixed(2)}m`:`${Math.round(liveMm)}mm`;
  const liveAngle = anchor
    ? (() => { let a=Math.atan2(cursor.y-anchor.y,cursor.x-anchor.x)*180/Math.PI; return `${Math.round((a+360)%360)}°`; })()
    : "";

  /* ─── Screen positions ───────────────────────────────────────────── */
  const curScrn  = W2S(cursor.x,cursor.y);
  const anchScrn = anchor?W2S(anchor.x,anchor.y):null;

  const svgCursor = (spaceDown||drag?.type==="pan")?"grabbing"
    :tool==="pan"?"grab"
    :tool==="erase"?"cell"
    :tool==="select"?"default"
    :"crosshair";

  return(
    <div style={{position:"relative",flex:1,overflow:"hidden",userSelect:"none"}}>
      <svg ref={svgRef} width={VW} height={VH}
        style={{display:"block",background:"#f5f2ea",border:"1.5px solid var(--bdr)",
          borderRadius:10,cursor:svgCursor,boxShadow:"0 2px 12px rgba(0,0,0,.08)"}}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onContextMenu={onContextMenu}>

        {/* Grid */}
        {grid}

        {/* Corner cabinet fills */}
        {cornerRenders}

        {/* All placed walls */}
        {segs.map(s=>renderSeg(s))}

        {/* Rubber-band preview */}
        {prevSeg}

        {/* Ortho lock guide lines from anchor */}
        {anchor&&ortho&&tool==="draw"&&(
          <g style={{pointerEvents:"none"}}>
            <line x1={anchScrn.x} y1={0} x2={anchScrn.x} y2={VH}
              stroke="var(--gold)" strokeWidth={1} strokeDasharray="6,4" opacity=".35"/>
            <line x1={0} y1={anchScrn.y} x2={VW} y2={anchScrn.y}
              stroke="var(--gold)" strokeWidth={1} strokeDasharray="6,4" opacity=".35"/>
          </g>
        )}

        {/* Snap indicator */}
        {tool==="draw"&&snapType==="node"&&(
          <g style={{pointerEvents:"none"}}>
            <circle cx={curScrn.x} cy={curScrn.y} r={14}
              fill="none" stroke="#2a9848" strokeWidth={2} strokeDasharray="5,3" opacity={.9}/>
            <circle cx={curScrn.x} cy={curScrn.y} r={4.5} fill="#2a9848" opacity={.9}/>
            {/* "SNAP" label */}
            <rect x={curScrn.x+16} y={curScrn.y-9} width={38} height={16} rx="4"
              fill="#2a9848" opacity=".85"/>
            <text x={curScrn.x+35} y={curScrn.y+3} textAnchor="middle" fontSize="8.5"
              fill="white" fontFamily="monospace" fontWeight="700">SNAP</text>
          </g>
        )}

        {/* Anchor dot */}
        {anchor&&tool==="draw"&&(
          <g style={{pointerEvents:"none"}}>
            <circle cx={anchScrn.x} cy={anchScrn.y} r={14} fill="var(--gold)" opacity=".18"/>
            <circle cx={anchScrn.x} cy={anchScrn.y} r={7}  fill="var(--gold)" opacity=".8"/>
            <circle cx={anchScrn.x} cy={anchScrn.y} r={3}  fill="white"/>
          </g>
        )}

        {/* Crosshair cursor (draw mode only) */}
        {tool==="draw"&&!spaceDown&&(
          <g style={{pointerEvents:"none"}}>
            <line x1={curScrn.x-20} y1={curScrn.y} x2={curScrn.x+20} y2={curScrn.y}
              stroke="var(--gold)" strokeWidth={1.2} opacity=".7"/>
            <line x1={curScrn.x} y1={curScrn.y-20} x2={curScrn.x} y2={curScrn.y+20}
              stroke="var(--gold)" strokeWidth={1.2} opacity=".7"/>
            <circle cx={curScrn.x} cy={curScrn.y} r={3.5}
              fill={anchor?"var(--gold)":"rgba(184,133,42,.5)"}/>
          </g>
        )}

        {/* Live measurement bubble — only while drawing with anchor set */}
        {anchor&&liveMm>60&&(
          <g style={{pointerEvents:"none"}}>
            {/* Thin dashed line anchor→cursor */}
            <line x1={anchScrn.x} y1={anchScrn.y} x2={curScrn.x} y2={curScrn.y}
              stroke="var(--gold)" strokeWidth={.9} strokeDasharray="5,4" opacity=".45"/>
            {/* Bubble */}
            {(()=>{
              const bx=(anchScrn.x+curScrn.x)/2, by=(anchScrn.y+curScrn.y)/2;
              const label=`${liveStr}  ${liveFt}ft  ${liveAngle}`;
              const w=label.length*6.4+18;
              return(<>
                <rect x={bx-w/2} y={by-14} width={w} height={26} rx="8"
                  fill="#1a1007" fillOpacity=".92"/>
                <text x={bx} y={by+5} textAnchor="middle" fontSize="11.5" fontFamily="monospace"
                  fontWeight="600" fill="#f0c860">{label}</text>
              </>);
            })()}
          </g>
        )}

        {/* Scale bar */}
        <g transform={`translate(${VW-190},${VH-40})`} style={{pointerEvents:"none"}}>
          <rect width={180} height={32} rx="8" fill="white" fillOpacity=".92" stroke="#ddd5c5" strokeWidth=".8"/>
          <line x1={10} y1={16} x2={110} y2={16} stroke="#888" strokeWidth="1.8"/>
          <line x1={10} y1={11} x2={10} y2={21} stroke="#888" strokeWidth="1.8"/>
          <line x1={110} y1={11} x2={110} y2={21} stroke="#888" strokeWidth="1.8"/>
          <text x={60} y={13} textAnchor="middle" fontSize="8" fill="#666" fontFamily="monospace" fontWeight="600">
            {`${Math.round(pxToMm(100,zoom))}mm`} = 100px
          </text>
          <text x={125} y={13} fontSize="7.5" fill="#b8a888" fontFamily="monospace">{Math.round(zoom*100)}%</text>
          <text x={60} y={26} textAnchor="middle" fontSize="7.5" fill="#c0b898" fontFamily="monospace">
            Scroll=Pan · Ctrl+Scroll=Zoom · Space+Drag=Pan
          </text>
        </g>

        {/* Empty state hint */}
        {segs.length===0&&!anchor&&(
          <text x={VW/2} y={VH/2} textAnchor="middle" fontSize="14" fill="#b8b0a0"
            fontFamily="var(--fb)" fontWeight="500" style={{pointerEvents:"none"}}>
            Click to place start point, then click again to draw a wall
          </text>
        )}

        {/* Bottom status strip */}
        <g transform={`translate(0,${VH-1})`} style={{pointerEvents:"none"}}>
          <rect x={0} y={-28} width={VW-200} height={28} fill="white" fillOpacity=".9"/>
          <text x={12} y={-9} fontSize="10.5" fontFamily="monospace" fill="#888">
            {tool==="draw"&&!anchor&&"DRAW MODE  ·  Click to place first point"}
            {tool==="draw"&&anchor&&`DRAWING  ·  ${liveStr}  ·  ${liveFt}ft  ·  ${liveAngle}  ·  Shift=Ortho  ·  Esc=Cancel  ·  Right-click=Done`}
            {tool==="pan"&&"PAN  ·  Drag to move canvas  ·  Scroll=Pan  ·  Ctrl+Scroll=Zoom"}
            {tool==="select"&&"SELECT  ·  Click wall to select  ·  Drag squares to resize  ·  Drag body to move  ·  Del=Delete"}
            {tool==="erase"&&"ERASE  ·  Click any wall to delete it"}
          </text>
        </g>
      </svg>
    </div>
  );
}
/* ═══ WALL PROPERTY PANEL ═════════════════════════════════════════════ */
function WallProps({seg,onChange,onDelete}){
  if(!seg) return(
    <div style={{padding:20,textAlign:"center",color:"var(--muted)",lineHeight:2.2}}>
      <div style={{fontSize:28,opacity:.15,marginBottom:8}}>📐</div>
      <div style={{fontSize:12.5,fontWeight:600,color:"var(--text)"}}>Select a cabinet wall</div>
      <div style={{fontSize:11.5}}>Click any drawn wall to assign module, materials, sink, hob and more</div>
    </div>
  );
  const mod=MODS[seg.moduleType]||MODS.kitchen;
  const c=calcWorldSeg(seg);
  const mm=Math.round(segLenMm(seg));

  const addFixture=type=>{
    // spread existing, add new fixture at 50% pos by default
    const fixtures=[...(seg.fixtures||[]),{id:uid(),type,pos:0.5,customRate:""}];
    onChange({...seg,fixtures});
  };
  const updFixture=(id,patch)=>onChange({...seg,fixtures:(seg.fixtures||[]).map(f=>f.id===id?{...f,...patch}:f)});
  const delFixture=id=>onChange({...seg,fixtures:(seg.fixtures||[]).filter(f=>f.id!==id)});

  // Fixture types relevant to current module
  const fxOptions=seg.moduleType==="kitchen"
    ?["sink_s","sink_d","hob3","hob4","chimney","fridge"]
    :seg.moduleType==="bathroom"
    ?["basin","wc"]
    :seg.moduleType==="utility"
    ?["wm","basin"]
    :["fridge","wm"];

  return(
    <div style={{padding:14,overflowY:"auto"}}>
      <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15,marginBottom:10}}>Wall Properties</div>
      <div style={{display:"flex",gap:6,marginBottom:12}}>
        <Chip label="Length" sub={mm>=1000?`${(mm/1000).toFixed(2)}m`:`${mm}mm`} color={mod.color} mini/>
        <Chip label="Running ft" sub={`${c.ft}ft`} color={mod.color} mini/>
        <Chip label="Total" sub={`₹${fmt(c.amount)}`} color={mod.color} accent mini/>
      </div>
      <F label="Module Type" style={{marginBottom:8}}>
        <select value={seg.moduleType} onChange={e=>onChange({...seg,moduleType:e.target.value})}>
          {Object.entries(MODS).map(([id,m])=><option key={id} value={id}>{m.icon} {m.label}</option>)}
        </select>
      </F>
      <F label="Room / Zone Name" style={{marginBottom:8}}>
        <input value={seg.label} onChange={e=>onChange({...seg,label:e.target.value})} placeholder={`e.g. Master ${mod.label}`}/>
      </F>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7,marginBottom:8}}>
        <F label="Carcass">
          <select value={seg.carcass} onChange={e=>onChange({...seg,carcass:e.target.value})}>
            {CARCASS.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </F>
        <F label="Finish">
          <select value={seg.finish} onChange={e=>onChange({...seg,finish:e.target.value})}>
            {FINISH.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </F>
        <F label="Hardware">
          <select value={seg.hardware} onChange={e=>onChange({...seg,hardware:e.target.value})}>
            {HARDWARE.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </F>
        <F label="Cabinet faces">
          <select value={seg.depthSide} onChange={e=>onChange({...seg,depthSide:parseInt(e.target.value)})}>
            <option value={1}>Left side</option>
            <option value={-1}>Right side</option>
          </select>
        </F>
      </div>
      {MODS[seg.moduleType]?.unit==="unit"&&(
        <F label="Unit Count" style={{marginBottom:8}}>
          <input type="number" min="1" value={seg.unitCount} onChange={e=>onChange({...seg,unitCount:e.target.value})}/>
        </F>
      )}
      <F label={`Custom Rate ₹/${MODS[seg.moduleType]?.unit||"rft"}`} style={{marginBottom:8}}>
        <input type="number" value={seg.customRate} onChange={e=>onChange({...seg,customRate:e.target.value})} placeholder={`₹${getRate(seg.moduleType)||1500}`}/>
      </F>
      <F label="Notes" style={{marginBottom:10}}>
        <input value={seg.notes} onChange={e=>onChange({...seg,notes:e.target.value})} placeholder="Finish colour, brand…"/>
      </F>

      {/* ── Fixtures & Appliances ── */}
      <div style={{borderTop:"1px solid var(--bdr)",paddingTop:10,marginBottom:8}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div style={{fontSize:11,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"var(--gold)"}}>
            Fixtures & Appliances
          </div>
        </div>
        {/* Quick-add buttons */}
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:8}}>
          {fxOptions.map(type=>{
            const fxd=FIXTURES[type];
            return(
              <button key={type} onClick={()=>addFixture(type)}
                style={{padding:"3px 9px",borderRadius:14,border:`1.5px solid ${fxd.color}50`,
                  background:`${fxd.color}10`,color:fxd.color,fontSize:10,fontWeight:600,cursor:"pointer"}}>
                + {fxd.sym}
              </button>
            );
          })}
        </div>
        {/* Fixture list */}
        {(seg.fixtures||[]).length===0&&(
          <div style={{fontSize:10.5,color:"var(--muted)",textAlign:"center",padding:"6px 0",lineHeight:1.8}}>
            No fixtures added. Click buttons above<br/>to place sink, hob, fridge on the plan.
          </div>
        )}
        {(seg.fixtures||[]).map(fx=>{
          const fxd=FIXTURES[fx.type]||FIXTURES.sink_s;
          return(
            <div key={fx.id} style={{background:`${fxd.color}08`,border:`1px solid ${fxd.color}22`,borderRadius:7,padding:"8px 10px",marginBottom:6}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <div style={{fontSize:11,fontWeight:700,color:fxd.color}}>{fxd.label}</div>
                <button onClick={()=>delFixture(fx.id)}
                  style={{background:"none",border:"none",color:"var(--red)",cursor:"pointer",fontSize:13,lineHeight:1}}>✕</button>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:5}}>
                <F label="Type">
                  <select value={fx.type} onChange={e=>updFixture(fx.id,{type:e.target.value})}>
                    {fxOptions.map(t=><option key={t} value={t}>{FIXTURES[t].label}</option>)}
                  </select>
                </F>
                <F label="Custom Rate ₹">
                  <input type="number" value={fx.customRate} onChange={e=>updFixture(fx.id,{customRate:e.target.value})}
                    placeholder={`₹${OPTIONALS.find(o=>o.id===fx.type)?.rate||"—"}`}/>
                </F>
              </div>
              <F label={`Position along wall — ${Math.round((fx.pos||0.5)*100)}%`}>
                <input type="range" min="5" max="95" value={Math.round((fx.pos||0.5)*100)}
                  onChange={e=>updFixture(fx.id,{pos:parseInt(e.target.value)/100})}
                  style={{padding:0,border:"none",background:"transparent",height:18,cursor:"pointer"}}/>
              </F>
            </div>
          );
        })}
      </div>

      <div style={{padding:"7px 10px",background:mod.color+"0a",border:`1px solid ${mod.color}22`,borderRadius:7,fontSize:10.5,color:"var(--muted)",marginBottom:10,lineHeight:1.8}}>
        Mult: <strong style={{color:"var(--text)"}}>{c.M.toFixed(3)}×</strong> ({c.car.tag}×{c.fin.tag}×{c.hw.tag})
      </div>
      <Btn v="red" block sm onClick={onDelete}>Delete Wall</Btn>
    </div>
  );
}

/* ═══ LIVE BOQ FROM DRAWING ═══════════════════════════════════════════ */
function DrawingBOQ({segs,onPushToBuilder}){
  if(!segs.length) return(
    <div style={{textAlign:"center",padding:"24px 0",color:"var(--muted)",fontSize:12,lineHeight:2}}>
      <div style={{fontSize:22,opacity:.2}}>📐</div>
      Draw cabinet walls above — BOQ auto-populates
    </div>
  );
  const grouped={};
  segs.forEach(s=>{
    const m=MODS[s.moduleType]||MODS.kitchen;
    if(!grouped[s.moduleType]) grouped[s.moduleType]={mod:m,segs:[],total:0};
    const c=calcWorldSeg(s);
    grouped[s.moduleType].segs.push({s,c});
    grouped[s.moduleType].total+=c.amount;
  });
  const corners=findCorners(segs);
  const cornerTotal=corners.length*CORNER_RATE;
  const grand=Object.values(grouped).reduce((t,g)=>t+g.total,0)+cornerTotal;

  // Count fixtures
  const allFx=segs.flatMap(s=>(s.fixtures||[]).map(f=>({...f,segLabel:s.label,modType:s.moduleType})));

  return(
    <div>
      {Object.entries(grouped).map(([mt,grp])=>(
        <div key={mt} style={{marginBottom:8}}>
          <div style={{display:"flex",alignItems:"center",gap:6,padding:"4px 10px",background:grp.mod.color+"0d",borderLeft:`3px solid ${grp.mod.color}`,borderRadius:"0 6px 6px 0",marginBottom:3}}>
            <span style={{fontSize:11}}>{grp.mod.icon}</span>
            <span style={{fontWeight:700,fontSize:11,color:grp.mod.color}}>{grp.mod.label}</span>
            <span style={{marginLeft:"auto",fontFamily:"var(--fm)",fontWeight:700,color:grp.mod.color,fontSize:11}}>₹{fmt(grp.total)}</span>
          </div>
          {grp.segs.map(({s,c})=>(
            <div key={s.id} style={{display:"grid",gridTemplateColumns:"1fr auto auto",gap:6,padding:"3px 10px",fontSize:11,borderBottom:"1px solid var(--bdr)"}}>
              <span style={{color:"var(--muted)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.label||`${grp.mod.label} ${Math.round(segLenMm(s))}mm`}</span>
              <span style={{fontFamily:"var(--fm)",color:"var(--muted)",fontSize:10}}>{c.ft}ft</span>
              <span style={{fontFamily:"var(--fm)",fontWeight:600,color:"var(--text)"}}>₹{fmt(c.amount)}</span>
            </div>
          ))}
        </div>
      ))}
      {/* Fixtures summary */}
      {allFx.length>0&&(
        <div style={{marginBottom:8}}>
          <div style={{padding:"4px 10px",background:"rgba(40,96,160,.07)",borderLeft:"3px solid #2860a0",borderRadius:"0 6px 6px 0",fontSize:11,fontWeight:700,color:"#2860a0",marginBottom:3}}>
            🔧 Fixtures
          </div>
          {allFx.map((fx,i)=>{
            const fxd=FIXTURES[fx.type]||FIXTURES.sink_s;
            const optRate=OPTIONALS.find(o=>o.id===fx.type)?.rate||0;
            const rate=fx.customRate?parseFloat(fx.customRate):optRate;
            return(
              <div key={i} style={{display:"grid",gridTemplateColumns:"1fr auto",gap:6,padding:"3px 10px",fontSize:11,borderBottom:"1px solid var(--bdr)"}}>
                <span style={{color:"var(--muted)"}}>{fxd.label}{fx.segLabel?` — ${fx.segLabel}`:""}</span>
                <span style={{fontFamily:"var(--fm)",fontWeight:600,color:rate?"var(--text)":"var(--muted)"}}>
                  {rate?`₹${fmt(rate)}`:"rate TBD"}
                </span>
              </div>
            );
          })}
        </div>
      )}
      {/* Corner cabinets */}
      {corners.length>0&&(
        <div style={{marginBottom:8,padding:"6px 10px",background:"rgba(184,133,42,.07)",borderLeft:"3px solid var(--gold)",borderRadius:"0 6px 6px 0"}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:11,fontWeight:700,color:"var(--gold)"}}>
            <span>⬛ Corner Cabinets × {corners.length}</span>
            <span style={{fontFamily:"var(--fm)"}}>₹{fmt(cornerTotal)}</span>
          </div>
          <div style={{fontSize:10,color:"var(--muted)",marginTop:2}}>₹{fmt(CORNER_RATE)} per L-corner · auto-detected</div>
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,padding:"8px 0",borderTop:"2px solid var(--bdr)",marginTop:4}}>
        <Chip label="Drawing Total" sub={`₹${fmt(grand)}`} color="var(--gold)" mini/>
        <Chip label="With GST" sub={`₹${fmt(grand*(1+GST))}`} color="var(--gold)" accent mini/>
      </div>
      <Btn v="gold" block onClick={onPushToBuilder} style={{marginTop:8}}>
        → Push All to Quotation Builder
      </Btn>
    </div>
  );
}

/* ═══ DRAWING BOARD SCREEN ════════════════════════════════════════════ */
function DrawingBoard({segs,setSegs,onApply,initialMod}){
  const [selectedId,setSelectedId]=useState(null);
  const [activeMod,setActiveMod]=useState(initialMod||"kitchen");
  const [snapMm,setSnapMm]=useState(100);
  const [tool,setTool]=useState("draw");
  const [showTemplates,setShowTemplates]=useState(false);

  useEffect(()=>{
    if(initialMod) setActiveMod(initialMod);
  },[initialMod]);

  // ── Undo/redo history ──
  const [undoStack,setUndoStack]=useState([]);
  const [redoStack,setRedoStack]=useState([]);

  const pushHistory=useCallback((snapshot)=>{
    setUndoStack(s=>[...s.slice(-30),snapshot]);
    setRedoStack([]);
  },[]);
  const undo=useCallback(()=>{
    if(!undoStack.length) return;
    const prev=undoStack[undoStack.length-1];
    setRedoStack(s=>[...s,segs]);
    setSegs(prev);
    setUndoStack(s=>s.slice(0,-1));
  },[undoStack,segs,setSegs]);
  const redo=useCallback(()=>{
    if(!redoStack.length) return;
    const next=redoStack[redoStack.length-1];
    setUndoStack(s=>[...s,segs]);
    setSegs(next);
    setRedoStack(s=>s.slice(0,-1));
  },[redoStack,segs,setSegs]);

  const historyApi=useMemo(()=>({undo,redo}),[undo,redo]);

  const selSeg=segs.find(s=>s.id===selectedId)||null;
  const updSeg=s=>setSegs(p=>p.map(x=>x.id===s.id?s:x));
  const delSeg=()=>{
    pushHistory(segs);
    setSegs(p=>p.filter(s=>s.id!==selectedId));
    setSelectedId(null);
  };
  const pushAll=()=>{
    const zones=segs.map(s=>worldSegToZone(s));
    const extras=buildDrawingOptionals(segs);
    onApply(zones,"",extras);
  };
  const corners=findCorners(segs);

  const insertTemplate=(key)=>{
    const tmpl=TEMPLATES[key];
    if(!tmpl) return;
    pushHistory(segs);
    const newSegs=tmpl.build(activeMod);
    setSegs(p=>[...p,...newSegs]);
    setShowTemplates(false);
    setTool("select");
  };

  const flipSelected=()=>{
    if(!selSeg) return;
    pushHistory(segs);
    updSeg({...selSeg,depthSide:selSeg.depthSide*-1});
  };

  const TOOLS=[
    {id:"draw",  icon:"✏️",label:"Draw",  tip:"Click to place points and draw walls"},
    {id:"pan",   icon:"✋",label:"Pan",   tip:"Drag to move the canvas"},
    {id:"select",icon:"↖",label:"Move",  tip:"Click to select · drag to move · drag endpoints to resize"},
    {id:"erase", icon:"✕", label:"Erase", tip:"Click any wall to delete it"},
  ];

  return(
    <div style={{height:"calc(100vh - 52px)",display:"flex",flexDirection:"column",overflow:"hidden"}}>

      {/* ── Top action bar ── */}
      <div style={{padding:"6px 16px",borderBottom:"1px solid var(--bdr)",background:"var(--panel)",display:"flex",alignItems:"center",gap:8,flexShrink:0,flexWrap:"wrap"}}>

        {/* Tool switcher */}
        <div style={{background:"var(--surf)",borderRadius:8,padding:3,display:"flex",gap:1,border:"1px solid var(--bdr)"}}>
          {TOOLS.map(t=>(
            <button key={t.id} title={t.tip} onClick={()=>setTool(t.id)}
              style={{padding:"5px 12px",borderRadius:6,border:"none",background:tool===t.id?"#fff":"transparent",
                color:tool===t.id?"var(--text)":"var(--muted)",fontSize:11.5,fontWeight:tool===t.id?700:400,
                cursor:"pointer",boxShadow:tool===t.id?"var(--sh)":"none",transition:"all .14s",display:"flex",alignItems:"center",gap:5}}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div style={{width:1,height:22,background:"var(--bdr)"}}/>

        {/* Module palette */}
        <div style={{display:"flex",gap:3,flexWrap:"wrap"}}>
          {Object.entries(MODS).map(([id,m])=>(
            <button key={id} onClick={()=>{setActiveMod(id);setTool("draw");}} title={`${m.label} — ₹${getRate(id)}/${m.unit}`}
              style={{padding:"4px 8px",borderRadius:6,border:`1.5px solid ${activeMod===id&&tool==="draw"?m.color:"var(--bdr)"}`,
                background:activeMod===id&&tool==="draw"?m.color+"14":"transparent",
                color:activeMod===id&&tool==="draw"?m.color:"var(--muted)",
                fontSize:13,cursor:"pointer",transition:"all .13s",display:"flex",alignItems:"center",gap:3}}>
              {m.icon}
              <span style={{fontSize:10,fontWeight:activeMod===id&&tool==="draw"?700:400}}>{m.label.split(" ")[0]}</span>
            </button>
          ))}
        </div>

        <div style={{width:1,height:22,background:"var(--bdr)"}}/>

        {/* Snap grid */}
        <div style={{display:"flex",gap:2,alignItems:"center"}}>
          <span style={{fontSize:10,color:"var(--muted)",marginRight:2}}>Grid:</span>
          {[50,100,250,500].map(s=>(
            <button key={s} onClick={()=>setSnapMm(s)}
              style={{padding:"3px 7px",borderRadius:5,
                border:`1.5px solid ${snapMm===s?"var(--gold)":"var(--bdr)"}`,
                background:snapMm===s?"rgba(184,133,42,.1)":"transparent",
                color:snapMm===s?"var(--gold)":"var(--muted)",
                fontSize:10,fontWeight:snapMm===s?700:400,cursor:"pointer"}}>
              {s}mm
            </button>
          ))}
        </div>

        <div style={{width:1,height:22,background:"var(--bdr)"}}/>

        {/* Undo / Redo */}
        <button title="Undo (Ctrl+Z)" onClick={undo} disabled={!undoStack.length}
          style={{padding:"4px 10px",borderRadius:6,border:"1px solid var(--bdr)",background:"transparent",
            color:undoStack.length?"var(--text)":"var(--muted)",cursor:undoStack.length?"pointer":"default",fontSize:13}}>↩</button>
        <button title="Redo (Ctrl+Y)" onClick={redo} disabled={!redoStack.length}
          style={{padding:"4px 10px",borderRadius:6,border:"1px solid var(--bdr)",background:"transparent",
            color:redoStack.length?"var(--text)":"var(--muted)",cursor:redoStack.length?"pointer":"default",fontSize:13}}>↪</button>

        {/* Templates */}
        <div style={{position:"relative"}}>
          <Btn v="light" sm onClick={()=>setShowTemplates(v=>!v)}>
            🏗 Templates {showTemplates?"▲":"▼"}
          </Btn>
          {showTemplates&&(
            <div style={{position:"absolute",top:"calc(100% + 6px)",left:0,background:"var(--panel)",border:"1.5px solid var(--bdr)",borderRadius:10,padding:10,zIndex:100,boxShadow:"var(--sh2)",display:"flex",gap:6,width:340,flexWrap:"wrap"}}>
              <div style={{width:"100%",fontSize:10.5,color:"var(--muted)",marginBottom:4,fontWeight:600}}>
                Insert a pre-built layout using <span style={{color:MODS[activeMod].color,fontWeight:700}}>{MODS[activeMod].icon} {MODS[activeMod].label}</span>
              </div>
              {Object.entries(TEMPLATES).map(([key,t])=>(
                <button key={key} onClick={()=>insertTemplate(key)}
                  style={{flex:"1 0 calc(33% - 4px)",padding:"8px 6px",borderRadius:8,border:`1.5px solid ${MODS[activeMod].color}30`,
                    background:MODS[activeMod].color+"08",cursor:"pointer",textAlign:"center"}}>
                  <div style={{fontSize:18,marginBottom:3}}>{t.icon}</div>
                  <div style={{fontSize:11,fontWeight:700,color:MODS[activeMod].color}}>{t.label}</div>
                  <div style={{fontSize:9.5,color:"var(--muted)",marginTop:1}}>{t.desc}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Corner badge */}
        {corners.length>0&&(
          <div style={{background:"rgba(184,133,42,.1)",border:"1px solid rgba(184,133,42,.28)",borderRadius:20,padding:"3px 10px",fontSize:10.5,color:"var(--gold)",fontWeight:700}}>
            ⬛ {corners.length} corner{corners.length>1?"s":""}
          </div>
        )}

        <div style={{marginLeft:"auto",display:"flex",gap:6}}>
          {selSeg&&(
            <Btn v="light" sm onClick={flipSelected} title="Flip which side cabinets face">⇄ Flip Side</Btn>
          )}
          {selSeg&&<Btn v="red" sm onClick={delSeg}>Delete Selected</Btn>}
          <Btn v="ghost" sm onClick={()=>{pushHistory(segs);setSegs([]);setSelectedId(null);}}>Clear</Btn>
          {segs.length>0&&<Btn v="gold" sm onClick={pushAll}>→ Push {segs.length} Wall{segs.length>1?"s":""} to BOQ</Btn>}
        </div>
      </div>

      {/* ── Active module + tip strip ── */}
      <div style={{padding:"5px 16px",background:"var(--surf)",borderBottom:"1px solid var(--bdr)",display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:6,background:MODS[activeMod].color+"12",
          border:`1px solid ${MODS[activeMod].color}25`,borderRadius:20,padding:"3px 12px",
          color:MODS[activeMod].color,fontWeight:700,fontSize:11.5}}>
          {MODS[activeMod].icon} {MODS[activeMod].label}
          <span style={{fontWeight:400,color:MODS[activeMod].color,opacity:.7}}>₹{getRate(activeMod)}/{MODS[activeMod].unit}</span>
        </div>
        <div style={{fontSize:11,color:"var(--muted)"}}>
          {tool==="draw"  &&"Click to place points · Shift = lock horizontal/vertical · Green circle = snap to corner"}
          {tool==="pan"   &&"Drag to move the canvas · Scroll to pan · Ctrl+Scroll to zoom"}
          {tool==="select"&&"Click wall to select · Drag white endpoints to resize · Drag wall body to move · Del to delete"}
          {tool==="erase" &&"Click any wall to delete it instantly"}
        </div>
      </div>

      {/* ── Main body ── */}
      <div style={{flex:1,overflow:"hidden",display:"flex"}}>
        <div style={{flex:1,display:"flex",overflow:"hidden"}}>

          {/* Canvas area */}
          <div style={{flex:1,display:"flex",alignItems:"flex-start",padding:"12px 0 12px 14px",overflow:"hidden"}}>
            <DrawCanvas
              segs={segs} setSegs={setSegs}
              selectedId={selectedId} setSelectedId={setSelectedId}
              activeMod={activeMod} snapMm={snapMm}
              tool={tool} setTool={setTool}
              history={historyApi} pushHistory={pushHistory}
            />
          </div>

          {/* Right panel */}
          <div style={{width:268,borderLeft:"1px solid var(--bdr)",background:"var(--card)",display:"flex",flexDirection:"column",flexShrink:0,overflow:"hidden"}}>
            <div style={{flex:"0 0 auto",borderBottom:"1px solid var(--bdr)",overflowY:"auto",maxHeight:"58%"}}>
              <WallProps seg={selSeg} onChange={updSeg} onDelete={delSeg}/>
            </div>
            <div style={{flex:1,overflowY:"auto",padding:12}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:14,marginBottom:8}}>Live BOQ</div>
              <DrawingBOQ segs={segs} onPushToBuilder={pushAll}/>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══ ZONE BUILDER CARD ═══════════════════════════════════════════════ */
function ZoneCard({zone,idx,onChange,onRemove}){
  const mod=MODS[zone.moduleType]||MODS.kitchen;
  const color=PAL[idx%PAL.length];
  const c=calcZone(zone);
  const [open,setOpen]=useState(zone.expanded!==false);
  const isFromDrawing=zone.fromDrawing===true;

  return(
    <div className="fu" style={{background:"var(--card)",border:isFromDrawing?"1.5px solid rgba(184,133,42,.4)":"1px solid var(--bdr)",borderLeft:`3.5px solid ${color}`,borderRadius:10,marginBottom:9,overflow:"hidden",boxShadow:isFromDrawing?"0 0 0 1.5px rgba(184,133,42,.15)":"var(--sh)"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",cursor:"pointer",background:"rgba(0,0,0,.015)",borderBottom:open?"1px solid var(--bdr)":"none"}} onClick={()=>setOpen(!open)}>
        <span style={{fontSize:16}}>{mod.icon}</span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
            <span style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:14}}>{zone.location||`${mod.label} ${idx+1}`}</span>
            <Badge color={color}>{mod.label}</Badge>
            {isFromDrawing&&<Badge color="var(--gold)">📐 From Drawing</Badge>}
          </div>
          <div style={{fontSize:10,color:"var(--muted)",marginTop:1}}>{CARCASS.find(x=>x.id===zone.carcass)?.tag} · {FINISH.find(x=>x.id===zone.finish)?.tag} · {HARDWARE.find(x=>x.id===zone.hardware)?.tag}</div>
        </div>
        <div style={{textAlign:"right",marginRight:8,flexShrink:0}}>
          <div style={{fontFamily:"var(--fh)",fontWeight:700,color,fontSize:16}}>₹{fmt(c.subtotal)}</div>
          <div style={{fontSize:9.5,color:"var(--muted)"}}>excl. GST</div>
        </div>
        <button onClick={e=>{e.stopPropagation();onRemove();}} disabled={isFromDrawing} title={isFromDrawing?"Remove from drawing board to delete this zone":"Click to remove"} style={{background:"none",border:`1px solid ${isFromDrawing?"var(--bdr)":"var(--red)"}`,color:isFromDrawing?"var(--muted)":"var(--red)",borderRadius:6,padding:"3px 9px",fontSize:11,flexShrink:0,cursor:isFromDrawing?"not-allowed":"pointer",opacity:isFromDrawing?0.42:1}}>✕</button>
        <span style={{color:"var(--muted)",fontSize:11,flexShrink:0}}>{open?"▲":"▼"}</span>
      </div>
      {open&&(
        <div style={{padding:14}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9,marginBottom:10}}>
            <F label="Zone Name" style={{gridColumn:"span 2"}}>
              <input value={zone.location} onChange={e=>onChange({...zone,location:e.target.value})} placeholder={`${mod.label} — Room name`}/>
            </F>
            <F label="Carcass"><select value={zone.carcass} onChange={e=>onChange({...zone,carcass:e.target.value})}>{CARCASS.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></F>
            <F label="Finish"><select value={zone.finish} onChange={e=>onChange({...zone,finish:e.target.value})}>{FINISH.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></F>
            <F label="Hardware"><select value={zone.hardware} onChange={e=>onChange({...zone,hardware:e.target.value})}>{HARDWARE.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></F>
            {zone.moduleType==="kitchen"&&<>
              <F label="Base (ft)"><input type="number" min="0" step=".5" value={zone.baseFt||0} onChange={e=>onChange({...zone,baseFt:e.target.value})}/></F>
              <F label="Wall (ft)"><input type="number" min="0" step=".5" value={zone.wallFt||0} onChange={e=>onChange({...zone,wallFt:e.target.value})}/></F>
              <F label="Tall units"><input type="number" min="0" value={zone.tallCount||0} onChange={e=>onChange({...zone,tallCount:e.target.value})}/></F>
              <F label="Loft (ft)"><input type="number" min="0" step=".5" value={zone.loftFt||0} onChange={e=>onChange({...zone,loftFt:e.target.value})}/></F>
            </>}
            {zone.moduleType==="wardrobe"&&<>
              <F label="Width (ft)"><input type="number" min="0" step=".5" value={zone.widthFt||0} onChange={e=>onChange({...zone,widthFt:e.target.value})}/></F>
              <F label="Door type"><select value={zone.doorType||"swing2"} onChange={e=>onChange({...zone,doorType:e.target.value})}><option value="swing2">2-Door Swing</option><option value="swing3">3-Door Swing</option><option value="sliding">Sliding</option></select></F>
            </>}
            {!["kitchen","wardrobe"].includes(zone.moduleType)&&(
              mod.unit==="unit"
                ?<F label="Unit count"><input type="number" min="1" value={zone.unitCount||1} onChange={e=>onChange({...zone,unitCount:e.target.value})}/></F>
                :<F label="Length (ft)"><input type="number" min="0" step=".5" value={zone.widthFt||0} onChange={e=>onChange({...zone,widthFt:e.target.value})}/></F>
            )}
            <F label={`Rate ₹/${mod.unit} (optional)`}>
              <input type="number" value={zone.customRate||""} onChange={e=>onChange({...zone,customRate:e.target.value})} placeholder={`₹${getRate(zone.moduleType)}`}/>
            </F>
          </div>
          <div style={{display:"flex",gap:7,padding:"9px 12px",background:color+"08",borderRadius:8,border:`1px solid ${color}20`}}>
            <Chip label="Material ×" sub={c.M.toFixed(3)} color={color} mini/>
            <Chip label="Zone Total" sub={`₹${fmt(c.subtotal)}`} color={color} accent mini/>
          </div>
          {isFromDrawing&&(
            <div style={{marginTop:12,padding:"10px 12px",background:"rgba(184,133,42,.08)",borderRadius:8,border:"1px solid rgba(184,133,42,.2)",fontSize:11,color:"var(--gold)",display:"flex",alignItems:"center",gap:6}}>
              <span>📐</span>
              <span><strong>Linked to Drawing Board</strong> — Modify materials/rates here. To remove, delete the wall segment in the Drawing Board.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══ OPTIONALS PANEL ═════════════════════════════════════════════════ */
function OptionalsPanel({items,onChange}){
  const [cat,setCat]=useState("Appliance");
  const cats=[...new Set(OPTIONALS.map(x=>x.cat))];
  const upd=(id,d)=>onChange(items.map(x=>x.id===id?d:x));
  const del=id=>onChange(items.filter(x=>x.id!==id));
  return(
    <Card style={{marginBottom:12}}>
      <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:16,marginBottom:4}}>Optional Items</div>
      <div style={{fontSize:12,color:"var(--muted)",marginBottom:10}}>Chimney · Hob · Sink · LED · Tandem Drawers · Mirrors · Civil Works</div>
      <div style={{display:"flex",gap:8,alignItems:"flex-end",padding:"10px 12px",background:"var(--surf)",borderRadius:8,marginBottom:10}}>
        <F label="Category" style={{flex:"0 0 120px"}}>
          <select value={cat} onChange={e=>setCat(e.target.value)}>{cats.map(c=><option key={c} value={c}>{c}</option>)}</select>
        </F>
        <F label="Item" style={{flex:1}}>
          <select id="osel">{OPTIONALS.filter(o=>o.cat===cat).map(o=><option key={o.id} value={o.id}>{o.name} — ₹{fmt(o.rate)}/{o.unit}</option>)}</select>
        </F>
        <Btn v="gold" sm onClick={()=>{const s=document.getElementById("osel");if(s)onChange([...items,{id:uid(),catalogId:s.value,desc:"",qty:1,customRate:""}]);}}>+ Add</Btn>
      </div>
      {items.length===0?<div style={{border:"2px dashed var(--bdr)",borderRadius:7,padding:14,textAlign:"center",color:"var(--muted)",fontSize:12}}>No optional items yet</div>:
        cats.map(oc=>{
          const grp=items.filter(x=>OPTIONALS.find(o=>o.id===x.catalogId)?.cat===oc);
          if(!grp.length) return null;
          return <div key={oc} style={{marginBottom:8}}>
            <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".07em",color:"var(--muted)",marginBottom:5,paddingBottom:4,borderBottom:"1px solid var(--bdr)"}}>{oc}</div>
            {grp.map(item=>{const c=calcOpt(item);return(
              <div key={item.id} style={{display:"grid",gridTemplateColumns:"1.4fr 1fr 60px 70px 80px 26px",gap:7,padding:"6px 0",borderBottom:"1px solid var(--bdr)",alignItems:"end"}}>
                <F label="Description"><input value={item.desc} onChange={e=>upd(item.id,{...item,desc:e.target.value})} placeholder={c.cat.name}/></F>
                <F label="Type"><select value={item.catalogId} onChange={e=>upd(item.id,{...item,catalogId:e.target.value,customRate:""})}>{OPTIONALS.filter(o=>o.cat===c.cat.cat).map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></F>
                <F label={`Qty`}><input type="number" min="0" value={item.qty} onChange={e=>upd(item.id,{...item,qty:e.target.value})}/></F>
                <F label="Rate ₹"><input type="number" value={item.customRate} onChange={e=>upd(item.id,{...item,customRate:e.target.value})} placeholder={String(c.cat.rate)}/></F>
                <div style={{padding:"7px 10px",background:"var(--surf)",borderRadius:6,fontSize:12,fontWeight:700,textAlign:"right",border:"1px solid var(--bdr)"}}>₹{fmt(c.total)}</div>
                <button onClick={()=>del(item.id)} style={{background:"none",border:"1px solid var(--bdr)",color:"var(--red)",borderRadius:5,padding:"4px",height:30}}>✕</button>
              </div>
            );})}
          </div>;
        })
      }
    </Card>
  );
}

/* ═══ PRINT DOC ═══════════════════════════════════════════════════════ */
function PrintDoc({doc,company,onClose}){
  const{zones,optionals,client,projectName,projectAddress,docNumber,date,dueDate,discountPct,notes,isInvoice,paymentTerms}=doc;
  const zT=zones.reduce((s,z)=>s+calcZone(z).subtotal,0);
  const oT=optionals.reduce((s,o)=>s+calcOpt(o).total,0);
  const sub=zT+oT,disc=sub*(discountPct/100),after=sub-disc,gst=after*GST,total=after+gst;
  const byLabel={};
  zones.forEach(z=>{const m=MODS[z.moduleType]||MODS.kitchen;const lb=m.label+" Works";if(!byLabel[lb])byLabel[lb]={col:m.color,icon:m.icon,rows:[],sub:0};const c=calcZone(z);byLabel[lb].rows.push({z,c});byLabel[lb].sub+=c.subtotal;});

  return(
    <div className="print-root" style={{position:"fixed",inset:0,background:"rgba(26,16,7,.95)",zIndex:9999,overflow:"auto",display:"flex",justifyContent:"center",padding:"24px 16px"}}>
      <div style={{width:"100%",maxWidth:940}}>
        <div className="np" style={{display:"flex",gap:10,marginBottom:16}}>
          <Btn v="green" onClick={()=>window.print()}>🖨 Print / Save PDF</Btn>
          <Btn v="ghost" onClick={onClose} style={{color:"rgba(255,255,255,.6)",border:"1px solid rgba(255,255,255,.15)"}}>← Back</Btn>
        </div>
        <div style={{background:"#fff",color:"#26190e",borderRadius:12,overflow:"hidden",fontFamily:"'DM Sans',sans-serif",fontSize:12,pageBreakInside:"avoid"}}>
          {/* Header */}
          <div style={{background:"#1a1007",padding:"26px 42px",display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:28,fontWeight:700,color:"#d4a848"}}>{company.name||"Interior Studio"}</div>
              <div style={{fontSize:10.5,color:"rgba(255,255,255,.4)",marginTop:6,lineHeight:2.1}}>
                {[company.address,company.phone&&`T: ${company.phone}`,company.email&&`E: ${company.email}`,company.gstin&&`GSTIN: ${company.gstin}`].filter(Boolean).map((l,i)=><div key={i}>{l}</div>)}
              </div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:30,fontWeight:600,color:"#d4a848",fontStyle:"italic"}}>{isInvoice?"Invoice":"Quotation"}</div>
              <div style={{fontSize:16,fontWeight:600,color:"rgba(255,255,255,.5)",marginTop:3}}>#{docNumber}</div>
              <div style={{fontSize:10.5,color:"rgba(255,255,255,.35)",marginTop:7,lineHeight:2.1}}><div>Date: {fmtD(date)}</div><div>{isInvoice?"Due":"Valid"}: {fmtD(dueDate)}</div></div>
            </div>
          </div>
          {/* Client / Project */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",padding:"18px 42px",borderBottom:"2px solid #f0e8de"}}>
            <div><div style={{fontSize:9,fontWeight:700,letterSpacing:".12em",color:"#9b7040",textTransform:"uppercase",marginBottom:6}}>{isInvoice?"Invoice To":"Prepared For"}</div><div style={{fontFamily:"'Cormorant Garamond',serif",fontWeight:700,fontSize:16}}>{client.name||"—"}</div>{[client.company,client.address,client.email,client.phone].filter(Boolean).map((l,i)=><div key={i} style={{fontSize:11,color:"#666",marginTop:2}}>{l}</div>)}</div>
            <div><div style={{fontSize:9,fontWeight:700,letterSpacing:".12em",color:"#9b7040",textTransform:"uppercase",marginBottom:6}}>Project</div><div style={{fontFamily:"'Cormorant Garamond',serif",fontWeight:700,fontSize:16}}>{projectName||"—"}</div>{projectAddress&&<div style={{fontSize:11,color:"#666",marginTop:2}}>📍 {projectAddress}</div>}</div>
          </div>
          {/* BOQ */}
          <div style={{padding:"18px 42px"}}>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:700,marginBottom:14}}>Bill of Quantities</div>
            {Object.entries(byLabel).map(([label,grp])=>(
              <div key={label} style={{marginBottom:14,pageBreakInside:"avoid"}}>
                <div style={{fontSize:10,fontWeight:700,letterSpacing:".09em",textTransform:"uppercase",color:grp.col,padding:"6px 10px",background:grp.col+"0b",borderRadius:"4px 4px 0 0",borderBottom:`2px solid ${grp.col}40`}}>{grp.icon} {label}</div>
                <div style={{display:"grid",gridTemplateColumns:"24px 2fr 1.5fr 1fr 90px",gap:2,background:"#26190e",color:"#d4a848",padding:"7px 10px",fontSize:8.5,fontWeight:700,letterSpacing:".07em",textTransform:"uppercase"}}>
                  {["#","Location / Zone","Module","Dimensions","Total"].map((h,i)=><div key={i}>{h}</div>)}
                </div>
                {grp.rows.map(({z,c},i)=>{
                  const mod=MODS[z.moduleType]||MODS.kitchen;
                  const dim=z.moduleType==="kitchen"?`Base:${z.baseFt||0}ft Wall:${z.wallFt||0}ft T:${z.tallCount||0}`:z.moduleType==="wardrobe"?`${z.widthFt||0}ft × ${z.height||"7ft"}`:mod.unit==="unit"?`${z.unitCount||1} unit(s)`:`${z.widthFt||0}ft`;
                  return(
                    <div key={z.id} style={{display:"grid",gridTemplateColumns:"24px 2fr 1.5fr 1fr 90px",gap:2,padding:"8px 10px",borderBottom:"1px solid #f0e8de",fontSize:10.5,background:i%2===0?"#fff":"#faf6ef"}}>
                      <div style={{color:"#c8a030",fontWeight:700,fontSize:9}}>{String(i+1).padStart(2,"0")}</div>
                      <div style={{fontWeight:600}}>{z.location||`${mod.label} ${i+1}`}</div>
                      <div style={{fontSize:10,color:"#888"}}>{mod.icon} {mod.label}</div>
                      <div style={{fontSize:10,color:"#666",fontFamily:"monospace"}}>{dim}</div>
                      <div style={{textAlign:"right",fontWeight:700}}>₹{fmt(c.subtotal)}</div>
                    </div>
                  );
                })}
                <div style={{display:"flex",justifyContent:"flex-end",padding:"6px 10px",background:"#f0e8de",fontSize:12}}><span style={{color:"#888",marginRight:14}}>Subtotal</span><strong>₹{fmt(grp.sub)}</strong></div>
              </div>
            ))}
            {optionals.length>0&&(
              <div style={{marginBottom:14,pageBreakInside:"avoid"}}>
                <div style={{fontSize:10,fontWeight:700,letterSpacing:".09em",textTransform:"uppercase",color:"#7a4a28",padding:"6px 10px",background:"rgba(122,74,40,.07)",borderRadius:"4px 4px 0 0",borderBottom:"2px solid rgba(122,74,40,.3)"}}>🔧 Optional Items & Accessories</div>
                {optionals.map((o,i)=>{const c=calcOpt(o);return(<div key={o.id} style={{display:"grid",gridTemplateColumns:"24px 2.5fr 1fr 1fr 90px",gap:2,padding:"7px 10px",borderBottom:"1px solid #f0e8de",fontSize:10.5,background:i%2===0?"#fff":"#faf6ef"}}><div style={{color:"#c8a030"}}>+</div><div>{o.desc||c.cat.name}</div><div>{o.qty} {c.cat.unit}</div><div>₹{fmt(c.rate)}</div><div style={{textAlign:"right",fontWeight:700}}>₹{fmt(c.total)}</div></div>);})}
              </div>
            )}
            {/* Totals */}
            <div style={{display:"flex",justifyContent:"flex-end",marginTop:20}}>
              <div style={{width:330}}>
                {[["Works Total",zT],["Optional Items",oT],["Subtotal",sub],discountPct>0?[`Discount (${discountPct}%)`,disc,true]:null,["GST @ 18%",gst]].filter(Boolean).map(([l,v,neg])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",fontSize:12.5,borderBottom:"1px solid #f0e8de",color:neg?"#b03020":"#333"}}><span style={{color:"#888"}}>{l}</span><span style={{fontWeight:600}}>{neg?"-":""}₹{fmt(Math.abs(v))}</span></div>
                ))}
                <div style={{display:"flex",justifyContent:"space-between",padding:"14px 18px",marginTop:10,background:"#1a1007",color:"#fff",borderRadius:8,fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:700}}>
                  <span>TOTAL</span><span style={{color:"#d4a848"}}>₹{fmt(total)}</span>
                </div>
                {isInvoice&&<div style={{marginTop:10,padding:"10px 13px",background:"#f0faf5",border:"1px solid #2a7848",borderRadius:7,fontSize:11.5,color:"#1a4a30"}}>Payment: {paymentTerms}</div>}
              </div>
            </div>
            {notes&&<div style={{marginTop:20,padding:15,background:"#fffaf0",borderLeft:"4px solid #b8852a",borderRadius:"0 6px 6px 0"}}><div style={{fontSize:9,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"#9b7040",marginBottom:5}}>Notes & Terms</div><div style={{fontSize:11.5,color:"#555",lineHeight:2.1,whiteSpace:"pre-line"}}>{notes}</div></div>}
          </div>
          <div style={{background:"#f4efe6",padding:"12px 42px",display:"flex",justifyContent:"space-between",borderTop:"2px solid #e8dece"}}>
            <div style={{fontSize:11,color:"#b8852a",fontFamily:"'Cormorant Garamond',serif"}}>{company.name||"InteriorPro"}</div>
            <div style={{fontSize:9.5,color:"#9a8b7b"}}>Generated {new Date().toLocaleString("en-IN")}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══ AUTH SCREEN ══════════════════════════════════════════════════════ */
function AuthScreen({onLogin}){
  const [mode,setMode]=useState("login"); // login | signup
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [firm,setFirm]=useState("");
  const [err,setErr]=useState("");

  const submit=()=>{
    if(!email.trim()||!email.includes("@")){setErr("Please enter a valid email.");return;}
    if(mode==="signup"&&!name.trim()){setErr("Please enter your name.");return;}
    setErr("");
    onLogin({
      name:name.trim()||email.split("@")[0],
      email:email.trim().toLowerCase(),
      firm:firm.trim(),
      joinedAt:new Date().toISOString(),
    });
  };

  return(
    <div className="app" style={{minHeight:"100vh",display:"flex",background:"#f4f1ea"}}>
      <GS/>
      {/* Left brand panel */}
      <div style={{width:"45%",background:"#1a1007",display:"flex",flexDirection:"column",justifyContent:"space-between",padding:"48px 52px",flexShrink:0}}>
        <div>
          <div style={{fontFamily:"var(--fh)",fontSize:28,fontWeight:700,color:"var(--gold3)",letterSpacing:"-.01em"}}>InteriorPro</div>
          <div style={{fontSize:10,color:"rgba(255,255,255,.25)",letterSpacing:".1em",marginTop:2}}>QUOTATION STUDIO</div>
        </div>
        <div>
          <div style={{fontFamily:"var(--fh)",fontSize:42,fontWeight:700,color:"#fff",lineHeight:1.12,marginBottom:20}}>
            Design. Quote.<br/><span style={{color:"var(--gold3)",fontStyle:"italic"}}>Win every project.</span>
          </div>
          <div style={{fontSize:13,color:"rgba(255,255,255,.45)",lineHeight:2.1,marginBottom:36}}>
            Draw floor layouts on a precision mm-grid, assign kitchen & wardrobe modules, auto-detect corners, place fixtures — and generate print-ready quotations in seconds.
          </div>
          {[["✏️","CAD-grade drawing board with snap grid"],["📐","Auto L-corner detection & costing"],["🚰","Place sinks, hobs & appliances on plan"],["📋","Live BOQ → print-ready quotation & invoice"]].map(([ic,t])=>(
            <div key={t} style={{display:"flex",gap:12,alignItems:"center",marginBottom:12}}>
              <span style={{fontSize:16}}>{ic}</span>
              <span style={{fontSize:12.5,color:"rgba(255,255,255,.55)"}}>{t}</span>
            </div>
          ))}
        </div>
        <div style={{fontSize:11,color:"rgba(255,255,255,.18)"}}>© 2025 InteriorPro · Made for interior designers</div>
      </div>

      {/* Right form panel */}
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:"40px 32px"}}>
        <div style={{width:"100%",maxWidth:400}} className="fu">
          <div style={{fontFamily:"var(--fh)",fontSize:32,fontWeight:700,marginBottom:4,color:"var(--dark)"}}>
            {mode==="login"?"Welcome back":"Create account"}
          </div>
          <div style={{fontSize:13,color:"var(--muted)",marginBottom:32}}>
            {mode==="login"
              ?"Sign in to your InteriorPro workspace"
              :"Start your 14-day free trial · No card required"}
          </div>

          {mode==="signup"&&(
            <F label="Your Full Name" style={{marginBottom:14}}>
              <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Ravi Kumar"/>
            </F>
          )}
          <F label="Work Email" style={{marginBottom:14}}>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@studio.in"
              onKeyDown={e=>e.key==="Enter"&&submit()}/>
          </F>
          {mode==="signup"&&(
            <F label="Firm / Studio Name (optional)" style={{marginBottom:14}}>
              <input value={firm} onChange={e=>setFirm(e.target.value)} placeholder="e.g. Artisan Interiors"/>
            </F>
          )}
          {err&&<div style={{background:"rgba(176,48,32,.07)",border:"1px solid rgba(176,48,32,.25)",borderRadius:7,padding:"8px 12px",fontSize:12,color:"var(--red)",marginBottom:12}}>{err}</div>}

          <Btn v="gold" block onClick={submit} style={{marginBottom:14,padding:"13px 20px",fontSize:13.5}}>
            {mode==="login"?"Sign In →":"Create Free Account →"}
          </Btn>
          <div style={{textAlign:"center",fontSize:12.5,color:"var(--muted)"}}>
            {mode==="login"?"Don't have an account? ":"Already have an account? "}
            <span onClick={()=>{setMode(mode==="login"?"signup":"login");setErr("");}}
              style={{color:"var(--gold)",fontWeight:600,cursor:"pointer"}}>
              {mode==="login"?"Sign up free":"Sign in"}
            </span>
          </div>
          <div style={{marginTop:28,paddingTop:20,borderTop:"1px solid var(--bdr)",fontSize:11,color:"var(--muted)",textAlign:"center",lineHeight:2}}>
            No password required for this demo · Data saved in your browser
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══ PROJECT DASHBOARD ════════════════════════════════════════════════ */
function ProjectsScreen({user,projects,onOpen,onCreate,onDelete,onRename,onLogout,plan,setScreenPricing}){
  const [renaming,setRenaming]=useState(null); // project id being renamed
  const [renameVal,setRenameVal]=useState("");
  const [search,setSearch]=useState("");

  const filtered=projects.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())||
    (p.doc?.client?.name||"").toLowerCase().includes(search.toLowerCase()));

  const startRename=(p)=>{setRenaming(p.id);setRenameVal(p.name);};
  const commitRename=(id)=>{if(renameVal.trim())onRename(id,renameVal.trim());setRenaming(null);};

  const planObj=PLANS.find(x=>x.id===plan)||PLANS[0];

  return(
    <div className="app" style={{minHeight:"100vh",background:"var(--bg)"}}>
      <GS/>
      {/* Top nav */}
      <div style={{background:"#1a1007",borderBottom:"1px solid rgba(255,255,255,.07)",padding:"0 28px",height:56,display:"flex",alignItems:"center",gap:14,position:"sticky",top:0,zIndex:50}}>
        <div style={{fontFamily:"var(--fh)",fontSize:20,fontWeight:700,color:"var(--gold3)"}}>InteriorPro</div>
        <div style={{flex:1}}/>
        <div style={{fontSize:12,color:"rgba(255,255,255,.35)"}}>{user.email}</div>
        <div style={{background:"rgba(184,133,42,.18)",border:"1px solid rgba(184,133,42,.28)",borderRadius:6,padding:"3px 10px",fontSize:11,color:"var(--gold3)",fontWeight:600,cursor:"pointer"}} onClick={setScreenPricing}>{planObj.name} Plan</div>
        <button onClick={onLogout} style={{background:"transparent",border:"1px solid rgba(255,255,255,.12)",color:"rgba(255,255,255,.4)",borderRadius:7,padding:"5px 12px",fontSize:12,cursor:"pointer"}}>Sign out</button>
      </div>

      <div style={{maxWidth:1100,margin:"0 auto",padding:"36px 28px"}}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:28}}>
          <div>
            <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:34,letterSpacing:"-.02em"}}>
              Good day, <span style={{color:"var(--gold)",fontStyle:"italic"}}>{user.name}</span> 👋
            </div>
            <div style={{fontSize:13.5,color:"var(--muted)",marginTop:4}}>
              {projects.length===0?"Start your first project below.":
               `${projects.length} project${projects.length!==1?"s":""} · ${projects.filter(p=>p.doc?.zones?.length>0).length} with layouts drawn`}
            </div>
          </div>
          <Btn v="gold" onClick={onCreate} style={{flexShrink:0}}>+ New Project</Btn>
        </div>

        {/* Search */}
        {projects.length>2&&(
          <div style={{maxWidth:320,marginBottom:20}}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search projects…" style={{padding:"8px 14px"}}/>
          </div>
        )}

        {/* Empty state */}
        {projects.length===0&&(
          <div style={{border:"2.5px dashed var(--bdr)",borderRadius:16,padding:"64px 40px",textAlign:"center"}} className="fu">
            <div style={{fontSize:52,marginBottom:16,opacity:.2}}>🏗</div>
            <div style={{fontFamily:"var(--fh)",fontSize:26,fontWeight:700,marginBottom:8}}>No projects yet</div>
            <div style={{color:"var(--muted)",fontSize:13.5,lineHeight:2,marginBottom:24}}>Create your first project to start drawing floor layouts<br/>and generating professional quotations.</div>
            <Btn v="gold" onClick={onCreate}>+ Create First Project</Btn>
          </div>
        )}

        {/* Project grid */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(300px,1fr))",gap:16}}>
          {filtered.map((p,pi)=>{
            const zoneCount=p.doc?.zones?.length||0;
            const segCount=p.segs?.length||0;
            const total=(p.doc?.zones||[]).reduce((s,z)=>s+calcZone(z).subtotal,0)+
                        (p.doc?.optionals||[]).reduce((s,o)=>s+calcOpt(o).total,0);
            const totalGst=total*(1+GST);
            const updated=p.updatedAt?new Date(p.updatedAt).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";
            const clientName=p.doc?.client?.name||p.doc?.projectName||"";
            return(
              <div key={p.id} className="fu" style={{background:"var(--card)",border:"1.5px solid var(--bdr)",borderRadius:14,overflow:"hidden",boxShadow:"var(--sh)",animationDelay:`${pi*.05}s`,opacity:0,display:"flex",flexDirection:"column"}}>
                {/* Colour strip */}
                <div style={{height:5,background:`linear-gradient(90deg,${PAL[pi%PAL.length]},${PAL[(pi+2)%PAL.length]})`}}/>
                <div style={{padding:"18px 18px 14px",flex:1}}>
                  {/* Name row */}
                  {renaming===p.id?(
                    <input autoFocus value={renameVal} onChange={e=>setRenameVal(e.target.value)}
                      onBlur={()=>commitRename(p.id)} onKeyDown={e=>{if(e.key==="Enter")commitRename(p.id);if(e.key==="Escape")setRenaming(null);}}
                      style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:16,marginBottom:6,padding:"4px 8px"}}/>
                  ):(
                    <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:4,cursor:"pointer",lineHeight:1.2}} onDoubleClick={()=>startRename(p)}>
                      {p.name||"Untitled Project"}
                    </div>
                  )}
                  {clientName&&<div style={{fontSize:11.5,color:"var(--muted)",marginBottom:8}}>Client: {clientName}</div>}
                  {/* Stats row */}
                  <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
                    {[
                      [segCount>0?`${segCount} walls drawn`:"No walls yet","var(--gold)"],
                      [zoneCount>0?`${zoneCount} zones`:"No zones","var(--blue)"],
                      totalGst>0?[`₹${fmt(Math.round(totalGst))}`,"var(--grn)"]:null,
                    ].filter(Boolean).map(([label,col])=>(
                      <span key={label} style={{background:col+"12",color:col,border:`1px solid ${col}22`,borderRadius:14,padding:"2px 9px",fontSize:10.5,fontWeight:600}}>{label}</span>
                    ))}
                  </div>
                  <div style={{fontSize:10.5,color:"var(--muted)"}}>
                    Updated {updated} · Created {p.createdAt||"—"}
                  </div>
                </div>
                {/* Actions */}
                <div style={{display:"flex",gap:6,padding:"12px 18px",borderTop:"1px solid var(--bdr)",background:"var(--surf)"}}>
                  <Btn v="gold" sm onClick={()=>onOpen(p)} style={{flex:1}}>Open →</Btn>
                  <button onClick={()=>startRename(p)}
                    style={{background:"transparent",border:"1px solid var(--bdr)",borderRadius:7,padding:"5px 10px",fontSize:12,color:"var(--muted)",cursor:"pointer"}}>✏</button>
                  <button onClick={()=>{if(window.confirm(`Delete "${p.name}"? This cannot be undone.`))onDelete(p.id);}}
                    style={{background:"transparent",border:"1px solid rgba(176,48,32,.25)",borderRadius:7,padding:"5px 10px",fontSize:12,color:"var(--red)",cursor:"pointer"}}>🗑</button>
                </div>
              </div>
            );
          })}
          {/* New project card */}
          <div onClick={onCreate} className="fu" style={{border:"2px dashed var(--bdr)",borderRadius:14,padding:"32px 24px",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",cursor:"pointer",minHeight:160,color:"var(--muted)",transition:"all .15s",animationDelay:`${filtered.length*.05}s`,opacity:0}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor="var(--gold)";e.currentTarget.style.color="var(--gold)";}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor="var(--bdr)";e.currentTarget.style.color="var(--muted)";}}>
            <div style={{fontSize:28,marginBottom:8,opacity:.5}}>＋</div>
            <div style={{fontWeight:600,fontSize:13}}>New Project</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══ PRICING SCREEN ══════════════════════════════════════════════════ */
function PricingScreen({current,onSelect,onBack}){
  const[bill,setBill]=useState("monthly");
  return(
    <div className="fi" style={{minHeight:"100vh",background:var_("--dark"),display:"flex",flexDirection:"column",alignItems:"center",padding:"40px 24px 60px"}}>
      {onBack&&<div style={{width:"100%",maxWidth:1080,marginBottom:20}}><Btn v="ghost" sm onClick={onBack} style={{color:"rgba(255,255,255,.5)",border:"1px solid rgba(255,255,255,.14)"}}>← Back to App</Btn></div>}
      <div style={{textAlign:"center",marginBottom:50}}>
        <div style={{display:"inline-block",background:"rgba(184,133,42,.15)",border:"1px solid rgba(184,133,42,.3)",borderRadius:20,padding:"4px 16px",fontSize:11,color:"var(--gold3)",letterSpacing:".07em",marginBottom:18}}>CHOOSE YOUR PLAN</div>
        <div style={{fontFamily:"var(--fh)",fontSize:48,fontWeight:700,color:"#fff",lineHeight:1.08,marginBottom:14}}>The right studio plan<br/><span style={{color:"var(--gold3)",fontStyle:"italic"}}>for your business</span></div>
        <div style={{display:"flex",gap:8,justifyContent:"center",marginTop:16}}>
          {["monthly","annual"].map(b=>(
            <button key={b} onClick={()=>setBill(b)} style={{background:bill===b?"var(--gold)":"transparent",color:bill===b?"#1a1007":"rgba(255,255,255,.42)",border:"1px solid rgba(255,255,255,.18)",borderRadius:20,padding:"6px 18px",fontSize:12,fontWeight:600,cursor:"pointer",transition:"all .2s"}}>
              {b==="monthly"?"Monthly":"Annual — save 20%"}
            </button>
          ))}
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:20,maxWidth:1080,width:"100%"}}>
        {PLANS.map((p,pi)=>{
          const price=bill==="annual"?Math.round(p.price*.8):p.price;
          const isCurr=p.id===current;
          return(
            <div key={p.id} className="fu" style={{background:p.popular?"linear-gradient(160deg,#2a1f08,#3e2c0e)":"rgba(255,255,255,.04)",border:`1.5px solid ${p.popular?"rgba(184,133,42,.55)":"rgba(255,255,255,.1)"}`,borderRadius:14,padding:"28px 24px",position:"relative",boxShadow:p.popular?"0 10px 48px rgba(184,133,42,.28)":"none",animationDelay:`${pi*.07}s`,opacity:0}}>
              {p.popular&&<div style={{position:"absolute",top:-13,left:"50%",transform:"translateX(-50%)",background:"var(--gold)",color:"#1a1007",fontSize:11,fontWeight:700,padding:"4px 16px",borderRadius:20,letterSpacing:".04em"}}>MOST POPULAR</div>}
              {isCurr&&<div style={{position:"absolute",top:-13,right:20,background:"var(--grn)",color:"#fff",fontSize:10.5,fontWeight:700,padding:"4px 12px",borderRadius:20}}>CURRENT</div>}
              <div style={{fontSize:10.5,color:"rgba(255,255,255,.38)",letterSpacing:".08em",textTransform:"uppercase",marginBottom:5}}>{p.tag}</div>
              <div style={{fontFamily:"var(--fh)",fontSize:28,fontWeight:700,color:"#fff"}}>{p.name}</div>
              <div style={{margin:"16px 0 12px",paddingTop:16,borderTop:"1px solid rgba(255,255,255,.07)"}}>
                <span style={{fontFamily:"var(--fm)",fontSize:40,fontWeight:500,color:p.popular?"var(--gold3)":"#fff"}}>₹{fmt(price)}</span>
                <span style={{fontSize:12,color:"rgba(255,255,255,.35)",marginLeft:5}}>/month</span>
              </div>
              <div style={{fontSize:12,color:"rgba(255,255,255,.4)",marginBottom:18}}>{p.quotes===999?"Unlimited":p.quotes} quotes · {p.id!=="starter"?"All 10 modules":"Kitchen & Wardrobe"}</div>
              <div style={{borderTop:"1px solid rgba(255,255,255,.07)",paddingTop:16,marginBottom:20}}>
                {[
                  `${p.quotes===999?"Unlimited":p.quotes} quotations/month`,
                  p.id!=="starter"?"All 10 module types":"Kitchen & Wardrobe modules",
                  "All 10 module types (Pro+)",
                  "Print-ready PDF quotation & invoice",
                  p.id!=="starter"?"Team access":"1 user",
                  p.id==="studio"?"Custom branding":"",
                ].filter(Boolean).map(f=>(
                  <div key={f} style={{display:"flex",gap:8,marginBottom:8,fontSize:12.5,color:"rgba(255,255,255,.75)"}}>
                    <span style={{color:"var(--gold3)",flexShrink:0}}>✓</span>{f}
                  </div>
                ))}
              </div>
              <button onClick={()=>onSelect(p.id)} style={{width:"100%",padding:"13px",borderRadius:9,fontSize:13,fontWeight:700,background:isCurr?"transparent":p.popular?"var(--gold)":"rgba(255,255,255,.1)",color:isCurr?"rgba(255,255,255,.35)":p.popular?"#1a1007":"#fff",border:isCurr?"1px solid rgba(255,255,255,.12)":"none",cursor:isCurr?"default":"pointer",transition:"opacity .15s"}}
                onMouseEnter={e=>{if(!isCurr)e.currentTarget.style.opacity=".82"}}
                onMouseLeave={e=>{e.currentTarget.style.opacity="1"}}>
                {isCurr?"Current Plan":`Get ${p.name}`}
              </button>
            </div>
          );
        })}
      </div>
      <div style={{marginTop:40,fontSize:12,color:"rgba(255,255,255,.22)",textAlign:"center",lineHeight:2.2}}>
        All prices excl. GST · Cancel anytime · India data residency<br/>
        <span style={{color:"var(--gold3)",opacity:.6}}>Custom team pricing? </span>
        <span style={{color:"rgba(255,255,255,.4)"}}>Write to enterprise@interiorpro.in</span>
      </div>
    </div>
  );
}

const var_=v=>`var(${v})`;

/* ═══ SIDEBAR ═════════════════════════════════════════════════════════ */
function Sidebar({nav,setNav,plan,setScreen,onSelectModule}){
  const p=PLANS.find(x=>x.id===plan)||PLANS[0];
  const NAV=[
    {id:"dashboard",icon:"◈", label:"Dashboard"},
    {id:"drawing",  icon:"✏️",label:"Drawing Board", sub:"Draw / Upload AI"},
    {id:"builder",  icon:"⬡", label:"BOQ Builder"},
    {id:"history",  icon:"⊞", label:"Quotations"},
    {id:"settings", icon:"⚙", label:"Settings"},
  ];
  return(
    <div style={{width:220,background:"#1a1007",height:"100vh",position:"fixed",top:0,left:0,display:"flex",flexDirection:"column",zIndex:50}}>
      <div style={{padding:"22px 18px 16px",borderBottom:"1px solid rgba(255,255,255,.07)"}}>
        <div style={{fontFamily:"var(--fh)",fontSize:21,fontWeight:700,color:"var(--gold3)",lineHeight:1.1}}>InteriorPro</div>
        <div style={{fontSize:9.5,color:"rgba(255,255,255,.28)",marginTop:3,letterSpacing:".06em"}}>QUOTATION STUDIO v5</div>
      </div>
      <nav style={{flex:1,padding:"12px 10px",overflowY:"auto"}}>
        {NAV.map(item=>(
          <button key={item.id} onClick={()=>setNav(item.id)} style={{width:"100%",textAlign:"left",background:nav===item.id?"rgba(184,133,42,.18)":"transparent",color:nav===item.id?"var(--gold3)":"rgba(255,255,255,.45)",border:nav===item.id?"1px solid rgba(184,133,42,.28)":"1px solid transparent",borderRadius:8,padding:"8px 12px",fontSize:12.5,fontFamily:"'DM Sans',sans-serif",fontWeight:nav===item.id?700:400,cursor:"pointer",display:"flex",alignItems:"center",gap:9,marginBottom:2,transition:"all .14s"}}>
            <span style={{fontSize:13,opacity:.8}}>{item.icon}</span>
            <div>
              {item.label}
              {item.sub&&<div style={{fontSize:9,color:nav===item.id?"var(--gold2)":"rgba(255,255,255,.25)",marginTop:1,fontWeight:400}}>{item.sub}</div>}
            </div>
            {item.id==="drawing"&&<span style={{marginLeft:"auto",fontSize:8.5,background:"rgba(184,133,42,.35)",color:"var(--gold3)",borderRadius:3,padding:"1px 5px",fontWeight:700,flexShrink:0}}>NEW</span>}
          </button>
        ))}
        <div style={{height:1,background:"rgba(255,255,255,.07)",margin:"10px 0"}}/>
        <div style={{fontSize:9,color:"rgba(255,255,255,.2)",letterSpacing:".07em",textTransform:"uppercase",padding:"0 12px",marginBottom:6}}>Modules</div>
        {Object.entries(MODS).map(([id,m])=>(
          <button key={id} onClick={()=>onSelectModule?onSelectModule(id):setNav("drawing")}
            style={{display:"flex",alignItems:"center",gap:7,padding:"5px 12px",borderRadius:5,fontSize:11,
              background:"transparent",border:"1px solid transparent",color:"rgba(255,255,255,.55)",
              textAlign:"left",cursor:"pointer",width:"100%"}}
            onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,.06)";}}
            onMouseLeave={e=>{e.currentTarget.style.background="transparent";}}>
            <span style={{fontSize:10}}>{m.icon}</span>
            <span style={{color:"rgba(255,255,255,.32)"}}>{m.label}</span>
          </button>
        ))}
      </nav>
      <div style={{padding:"12px 14px",borderTop:"1px solid rgba(255,255,255,.07)"}}>
        <div style={{background:"rgba(184,133,42,.13)",border:"1px solid rgba(184,133,42,.22)",borderRadius:9,padding:"10px 12px",cursor:"pointer"}} onClick={()=>setScreen("pricing")}>
          <div style={{fontSize:9.5,color:"rgba(255,255,255,.32)",letterSpacing:".06em",textTransform:"uppercase"}}>Plan</div>
          <div style={{fontSize:14,fontWeight:700,color:"var(--gold3)",marginTop:1}}>{p.name}</div>
          <div style={{fontSize:9.5,color:"rgba(255,255,255,.28)",marginTop:1}}>₹{fmt(p.price)}/month</div>
          <div style={{height:3,background:"rgba(255,255,255,.08)",borderRadius:2,marginTop:8}}><div style={{height:"100%",width:p.id==="starter"?"28%":p.id==="professional"?"60%":"100%",background:"var(--gold2)",borderRadius:2}}/></div>
          <div style={{fontSize:10,color:"var(--gold3)",marginTop:6,fontWeight:500}}>⬆ Upgrade Plan</div>
        </div>
      </div>
    </div>
  );
}

/* ═══ ROOT APP ════════════════════════════════════════════════════════ */
export default function App(){
  /* ── Persisted state ── */
  const [user,setUser]       =useLocalStorage("ip_user",null);
  const [projects,setProjects]=useLocalStorage("ip_projects",[]);
  const [company,setCompany] =useLocalStorage("ip_company",{name:"Artisan Interiors Studio",address:"14 Design Avenue, Bengaluru 560001",phone:"+91 98765 43210",email:"info@artisaninteriors.in",gstin:"29AABCA1234F1Z5"});
  const [rateConfig,setRateConfig]=useLocalStorage("ip_rates",RATE_DEFAULTS);
  const rates=useMemo(()=>normalizeRates(rateConfig),[rateConfig]);

  /* ── Session state ── */
  const [screen,setScreen]   =useState(user?"projects":"auth");
  const [currentPid,setPid]  =useState(null);
  const [nav,setNav]         =useState("dashboard");
  const [drawingMod,setDrawingMod]=useState("kitchen");
  const [preview,setPreview] =useState(null);
  const [plan,setPlan]       =useState(user?.plan||"starter");

  /* ── Working state (lifted so save/load per project works) ── */
  const [segs,setSegs]       =useState([]);
  const [doc,setDoc]         =useState(defaultDoc());
  const [quotations,setQuots]=useState([]);


  const ud =p=>setDoc(d=>({...d,...p}));
  const uc =p=>ud({client:{...doc.client,...p}});
  const chZone=(id,z)=>ud({zones:doc.zones.map(x=>x.id===id?z:x)});
  const rmZone=id=>ud({zones:doc.zones.filter(z=>z.id!==id)});
  const setModuleRate=(id,value)=>{
    const num=parseFloat(value);
    if(!Number.isFinite(num)) return;
    setRateConfig(prev=>{
      const next=normalizeRates(prev);
      next.modules[id]=num;
      return next;
    });
  };
  const setKitchenRateValue=(key,value)=>{
    const num=parseFloat(value);
    if(!Number.isFinite(num)) return;
    setRateConfig(prev=>{
      const next=normalizeRates(prev);
      next.kitchen[key]=num;
      return next;
    });
  };
  const resetRates=()=>setRateConfig(RATE_DEFAULTS);

  /* ── Project helpers ── */
  const openProject=p=>{
    setPid(p.id);
    setSegs(p.segs||[]);
    setDoc(p.doc||defaultDoc());
    setQuots(p.quotations||[]);
    setPlan(user?.plan||"starter");
    setNav("dashboard");
    setScreen("app");
  };

  const saveToProject=(extraQuots)=>{
    const q=extraQuots||quotations;
    setProjects(prev=>prev.map(p=>p.id===currentPid
      ?{...p,segs,doc,quotations:q,name:doc.projectName||p.name,updatedAt:new Date().toISOString()}
      :p
    ));
  };

  useEffect(()=>{if(screen==="app"&&currentPid)saveToProject();},[segs,doc,quotations]);

  const createProject=()=>{
    const p={id:uid(),name:"New Project",createdAt:new Date().toISOString().split("T")[0],updatedAt:new Date().toISOString(),segs:[],doc:defaultDoc(),quotations:[]};
    setProjects(prev=>[p,...prev]);
    openProject(p);
  };

  const deleteProject=id=>{
    setProjects(prev=>prev.filter(p=>p.id!==id));
    if(currentPid===id){setPid(null);setScreen("projects");}
  };

  const renameProject=(id,name)=>setProjects(prev=>prev.map(p=>p.id===id?{...p,name}:p));
  const logout=()=>{setUser(null);setPid(null);setScreen("auth");};

  const applyZones=(zones,name,extras=[])=>{
    // Tag zones from drawing board so they stay synchronized
    const taggedZones=zones.map(z=>({...z,fromDrawing:true,linkedSegments:segs.map(s=>s.id)}));
    // Keep non-drawing zones
    const existingNonDrawing=doc.zones.filter(z=>!z.fromDrawing);
    ud({
      zones:[...existingNonDrawing,...taggedZones],
      optionals:[...doc.optionals,...extras],
      projectName:name||doc.projectName,
    });
    setNav("builder");
  };

  // Sync drawing board with BOQ: when segments change, update linked zones
  useEffect(()=>{
    if(screen!=="app"||!currentPid) return;
    // Get segment IDs currently on canvas
    const currentSegIds=new Set(segs.map(s=>s.id));
    // Get zone IDs linked to drawing
    const drawingZones=doc.zones.filter(z=>z.fromDrawing);
    
    // Remove zones whose linked segments were deleted
    const zonesToKeep=drawingZones.filter(z=>{
      if(!z.linkedSegments) return true; // legacy, keep it
      return z.linkedSegments.some(sid=>currentSegIds.has(sid));
    });
    
    // If any zones were removed, update doc
    if(zonesToKeep.length<drawingZones.length){
      const nonDrawingZones=doc.zones.filter(z=>!z.fromDrawing);
      ud({zones:[...nonDrawingZones,...zonesToKeep]});
    }
  },[segs]);

  const saveQuotation=()=>{
    const q={...doc,id:uid(),savedAt:new Date().toISOString()};
    const newQ=[q,...quotations];
    setQuots(newQ);
    saveToProject(newQ);
  };

  setRateOverrides(rates);

  /* ── Derived totals ── */
  const zT=doc.zones.reduce((s,z)=>s+calcZone(z).subtotal,0);
  const oT=doc.optionals.reduce((s,o)=>s+calcOpt(o).total,0);
  const sub=zT+oT,disc=sub*(doc.discountPct/100),after=sub-disc,gst=after*GST,total=after+gst;
  const planObj=PLANS.find(x=>x.id===plan)||PLANS[0];
  const currentProject=projects.find(p=>p.id===currentPid);

  /* ── Screen routing ── */
  if(screen==="auth") return <AuthScreen onLogin={u=>{setUser(u);setScreen("projects");}}/>;

  if(screen==="projects") return(
    <ProjectsScreen
      user={user} projects={projects} plan={plan}
      onOpen={openProject} onCreate={createProject}
      onDelete={deleteProject} onRename={renameProject}
      onLogout={logout}
      setScreenPricing={()=>setScreen("pricing")}
    />
  );

  if(screen==="pricing") return(
    <div className="app"><GS/>
      <PricingScreen current={plan}
        onSelect={id=>{setPlan(id);setUser(u=>u?{...u,plan:id}:u);setScreen(currentPid?"app":"projects");}}
        onBack={()=>setScreen(currentPid?"app":"projects")}/>
    </div>
  );

  const PAGETITLE={dashboard:"Dashboard",drawing:"Drawing Board",builder:"BOQ Builder",history:"Saved Quotations",settings:"Settings"};

  return(
    <div className="app" style={{display:"flex"}}>
      <GS/>
      <Sidebar
        nav={nav}
        setNav={setNav}
        plan={plan}
        setScreen={setScreen}
        onSelectModule={id=>{setDrawingMod(id);setNav("drawing");}}
      />
      <main style={{marginLeft:220,flex:1,minHeight:"100vh",background:"var(--bg)"}}>
        {/* ── Top bar ── */}
        <div style={{background:"var(--panel)",borderBottom:"1px solid var(--bdr)",padding:"0 24px",height:52,display:"flex",alignItems:"center",gap:10,position:"sticky",top:0,zIndex:40,boxShadow:"var(--sh)"}}>
          <button onClick={()=>setScreen("projects")} style={{background:"transparent",border:"1px solid var(--bdr)",borderRadius:7,padding:"4px 12px",fontSize:11.5,color:"var(--muted)",cursor:"pointer",flexShrink:0}}>
            ← Projects
          </button>
          <div style={{fontSize:10,color:"var(--muted)",opacity:.4}}>/</div>
          <div style={{flex:1,fontFamily:"var(--fh)",fontSize:15,fontWeight:600,opacity:.8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
            {currentProject?.name||"Untitled"} · {PAGETITLE[nav]||""}
          </div>
          {nav==="builder"&&<>
            <Btn v="ghost" sm onClick={()=>setPreview({...doc,isInvoice:false})}>📄 Preview Quote</Btn>
            <Btn v="teak"  sm onClick={()=>setPreview({...doc,isInvoice:true})}>🧾 Invoice</Btn>
            <Btn v="gold"  sm onClick={saveQuotation}>💾 Save</Btn>
          </>}
          {nav==="drawing"&&<Btn v="ghost" sm onClick={()=>setNav("builder")}>→ BOQ Builder</Btn>}
          <div style={{width:30,height:30,borderRadius:"50%",background:"var(--gold)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:"#1a1007",fontWeight:800,cursor:"pointer",flexShrink:0}} onClick={()=>setNav("settings")}>
            {(user?.name||"A")[0].toUpperCase()}
          </div>
        </div>

        {/* ── DASHBOARD ── */}
        {nav==="dashboard"&&(
          <div style={{padding:"28px 28px"}} className="fu">
            <div style={{marginBottom:24}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:30,letterSpacing:"-.02em"}}>
                {currentProject?.name||"New Project"} <span style={{fontStyle:"italic",color:"var(--gold)",fontSize:24}}>Overview</span>
              </div>
              <div style={{fontSize:13,color:"var(--muted)",marginTop:4}}>Draw your floor layout and generate accurate quotations instantly.</div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:24}}>
              {[["Quote Total",`₹${fmt(total)}`,"incl. GST","var(--gold)"],["Zones",doc.zones.length,`${doc.optionals.length} extras`,"var(--blue)"],["Walls Drawn",segs.length,"on canvas","var(--grn)"],["Saved Quotes",quotations.length,"this project","var(--lav)"]].map(([l,v,s,c])=>(
                <Card key={l} style={{padding:18}}>
                  <div style={{fontSize:10,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:6}}>{l}</div>
                  <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:26,color:c,lineHeight:1}}>{v}</div>
                  <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{s}</div>
                </Card>
              ))}
            </div>
            <Card style={{marginBottom:24,background:"linear-gradient(135deg,#1a1007,#2e1e08)",border:"1.5px solid rgba(184,133,42,.35)",padding:28}}>
              <div style={{display:"flex",alignItems:"center",gap:28}}>
                <div style={{fontSize:52,flexShrink:0}}>✏️</div>
                <div style={{flex:1}}>
                  <div style={{fontFamily:"var(--fh)",fontSize:24,fontWeight:700,color:"var(--gold3)",marginBottom:6}}>Draw Your Floor Layout</div>
                  <div style={{fontSize:13,color:"rgba(255,255,255,.55)",lineHeight:1.8}}>
                    Sketch walls on a mm-accurate grid. Assign modules, place fixtures (sink, hob, fridge), auto-detect L-corners. Live BOQ updates as you draw — push to Quotation Builder in one click.
                  </div>
                  <div style={{display:"flex",gap:10,marginTop:14,flexWrap:"wrap"}}>
                    <Btn v="gold" onClick={()=>setNav("drawing")}>Open Drawing Board →</Btn>
                    <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                      {["Snap Grid","Node Snap","L-Corner Auto","Fixtures","Live BOQ"].map(f=>(
                        <span key={f} style={{background:"rgba(184,133,42,.18)",color:"var(--gold3)",border:"1px solid rgba(184,133,42,.3)",borderRadius:14,padding:"3px 10px",fontSize:10.5,fontWeight:600}}>{f}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
            <Card>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:6}}>10 Module Types</div>
              <div style={{fontSize:11.5,color:"var(--muted)",marginBottom:12}}>Click any module to start drawing with it.</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8}}>
                {Object.entries(MODS).map(([id,m])=>{
                  const rateLabel=`₹${fmt(getRate(id))}/${m.unit}`;
                  return(
                    <button
                      key={id}
                      type="button"
                      onClick={()=>{setDrawingMod(id);setNav("drawing");}}
                      title={`Open Drawing Board — ${m.label} (${rateLabel})`}
                      style={{background:m.color+"08",border:`1px solid ${m.color}20`,borderRadius:9,padding:"12px 10px",textAlign:"center",cursor:"pointer",transition:"all .15s",width:"100%"}}
                      onMouseEnter={e=>{e.currentTarget.style.background=m.color+"18";}}
                      onMouseLeave={e=>{e.currentTarget.style.background=m.color+"08";}}>
                      <div style={{fontSize:22,marginBottom:6}}>{m.icon}</div>
                      <div style={{fontSize:11,fontWeight:700,color:m.color,marginBottom:2}}>{m.label}</div>
                      <div style={{fontSize:10,color:"var(--muted)",fontFamily:"var(--fm)"}}>{rateLabel}</div>
                      <div style={{fontSize:9.5,color:"var(--muted)",marginTop:6}}>Tap to draw →</div>
                    </button>
                  );
                })}
              </div>
              <div style={{display:"flex",justifyContent:"flex-end",marginTop:12}}>
                <Btn v="gold" sm onClick={()=>setNav("drawing")}>Open Drawing Board →</Btn>
              </div>
            </Card>
          </div>
        )}

        {/* ── DRAWING ── */}
        {nav==="drawing"&&(
          <DrawingBoard segs={segs} setSegs={setSegs} onApply={applyZones} initialMod={drawingMod}/>
        )}

        {/* ── BUILDER ── */}
        {nav==="builder"&&(
          <div style={{padding:"24px 28px",maxWidth:1000}} className="fu">
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:10}}>Client Details</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <F label="Client Name" style={{gridColumn:"span 2"}}><input value={doc.client.name} onChange={e=>uc({name:e.target.value})}/></F>
                  <F label="Company"><input value={doc.client.company} onChange={e=>uc({company:e.target.value})}/></F>
                  <F label="Phone"><input value={doc.client.phone} onChange={e=>uc({phone:e.target.value})}/></F>
                  <F label="Email" style={{gridColumn:"span 2"}}><input value={doc.client.email} onChange={e=>uc({email:e.target.value})}/></F>
                  <F label="Address" style={{gridColumn:"span 2"}}><input value={doc.client.address} onChange={e=>uc({address:e.target.value})}/></F>
                </div>
              </Card>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:10}}>Project & Document</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <F label="Project Name" style={{gridColumn:"span 2"}}><input value={doc.projectName} onChange={e=>ud({projectName:e.target.value})}/></F>
                  <F label="Project Address" style={{gridColumn:"span 2"}}><input value={doc.projectAddress} onChange={e=>ud({projectAddress:e.target.value})}/></F>
                  <F label="Doc Number"><input value={doc.docNumber} onChange={e=>ud({docNumber:e.target.value})}/></F>
                  <F label="Discount %"><input type="number" value={doc.discountPct} onChange={e=>ud({discountPct:e.target.value})}/></F>
                  <F label="Date"><input type="date" value={doc.date} onChange={e=>ud({date:e.target.value})}/></F>
                  <F label="Valid Until"><input type="date" value={doc.dueDate} onChange={e=>ud({dueDate:e.target.value})}/></F>
                </div>
              </Card>
            </div>
            <Card style={{marginBottom:12}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                <div>
                  <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17}}>Zones & Modules <Badge>{doc.zones.length}</Badge></div>
                  <div style={{fontSize:11.5,color:"var(--muted)",marginTop:2}}>Auto-synced from drawing board</div>
                </div>
                <div style={{display:"flex",gap:7,alignItems:"center"}}>
                  <Btn v="outline" sm onClick={()=>setNav("drawing")}>✏️ Drawing Board</Btn>
                </div>
              </div>
              {doc.zones.length===0?(
                <div style={{border:"2.5px dashed var(--bdr)",borderRadius:10,padding:"36px 24px",textAlign:"center",color:"var(--muted)",lineHeight:2.8}}>
                  <div style={{fontSize:32,opacity:.15,marginBottom:4}}>⬡</div>
                  <div style={{fontSize:14,fontWeight:600,color:"var(--text)",marginBottom:4}}>No zones yet</div>
                  <div style={{fontSize:12.5}}>Use the <strong style={{color:"var(--gold)"}}>Drawing Board</strong> to draw your layout and auto-generate BOQ</div>
                  <div style={{marginTop:16}}><Btn v="gold" onClick={()=>setNav("drawing")}>✏️ Open Drawing Board</Btn></div>
                </div>
              ):doc.zones.map((zone,i)=>(
                <ZoneCard key={zone.id} zone={zone} idx={i} onChange={z=>chZone(zone.id,z)} onRemove={()=>rmZone(zone.id)}/>
              ))}
            </Card>
            <OptionalsPanel items={doc.optionals} onChange={items=>ud({optionals:items})}/>
            <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:12}}>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:600,fontSize:13,color:"var(--muted)",marginBottom:8}}>Notes & Terms</div>
                <textarea value={doc.notes} onChange={e=>ud({notes:e.target.value})} rows={5}/>
                <div style={{marginTop:10}}><F label="Payment Terms"><input value={doc.paymentTerms} onChange={e=>ud({paymentTerms:e.target.value})}/></F></div>
              </Card>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15,color:"var(--gold)",marginBottom:12}}>Summary</div>
                {[["Zone Works",zT],["Optional Items",oT],["Subtotal",sub],doc.discountPct>0?[`Discount (${doc.discountPct}%)`,disc,true]:null,["GST @ 18%",gst]].filter(Boolean).map(([l,v,neg])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid var(--bdr)",fontSize:12}}><span style={{color:"var(--muted)"}}>{l}</span><span style={{color:neg?"var(--red)":"var(--text)",fontWeight:600}}>{neg?"-":""}₹{fmt(Math.abs(v))}</span></div>
                ))}
                <div style={{display:"flex",justifyContent:"space-between",padding:"12px 0 4px",fontFamily:"var(--fh)",fontWeight:700,fontSize:22,color:"var(--gold)"}}>
                  <span>TOTAL</span><span>₹{fmt(total)}</span>
                </div>
                <div style={{fontSize:9.5,color:"var(--muted)",marginBottom:14}}>inclusive of GST @ 18%</div>
                <Btn v="ghost" block onClick={()=>setPreview({...doc,isInvoice:false})} style={{marginBottom:8}}>📄 Preview Quotation</Btn>
                <Btn v="teak"  block onClick={()=>setPreview({...doc,isInvoice:true})}>🧾 Preview Invoice</Btn>
              </Card>
            </div>
          </div>
        )}

        {/* ── HISTORY ── */}
        {nav==="history"&&(
          <div style={{padding:"26px 28px"}} className="fu">
            <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:28,marginBottom:4}}>Saved Quotations</div>
            <div style={{fontSize:13,color:"var(--muted)",marginBottom:18}}>All quotations saved for this project</div>
            {quotations.length===0
              ?<Card><div style={{textAlign:"center",padding:52,color:"var(--muted)",fontSize:13}}>No quotations saved yet. Build a quote and click Save.</div></Card>
              :quotations.map(q=>{
                const qt=q.zones.reduce((s,z)=>s+calcZone(z).subtotal,0)+q.optionals.reduce((s,o)=>s+calcOpt(o).total,0);
                const tot=qt*(1-(q.discountPct||0)/100)*(1+GST);
                return(
                  <Card key={q.id} style={{marginBottom:9,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div>
                      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}><Badge>{q.docNumber}</Badge><span style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15}}>{q.projectName||"Untitled"}</span><span style={{fontSize:12,color:"var(--muted)"}}>{q.client?.name||"—"}</span></div>
                      <div style={{fontSize:11,color:"var(--muted)"}}>{q.zones?.length||0} zones · {q.optionals?.length||0} extras · {fmtD(q.savedAt)}</div>
                    </div>
                    <div style={{display:"flex",gap:12,alignItems:"center"}}>
                      <span style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:20,color:"var(--gold)"}}>₹{fmt(tot)}</span>
                      <Btn v="ghost" sm onClick={()=>setPreview({...q,isInvoice:false})}>View</Btn>
                    </div>
                  </Card>
                );
              })
            }
          </div>
        )}

        {/* ── SETTINGS ── */}
        {nav==="settings"&&(
          <div style={{padding:"26px 28px",maxWidth:"100%"}} className="fu">
            <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:28,marginBottom:16}}>Settings</div>
            <Card style={{marginBottom:12}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:12}}>Account</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
                <F label="Name"><input defaultValue={user?.name} onBlur={e=>setUser(u=>({...u,name:e.target.value}))}/></F>
                <F label="Email"><input defaultValue={user?.email} disabled style={{opacity:.55}}/></F>
                <F label="Firm / Studio"><input defaultValue={user?.firm||""} onBlur={e=>setUser(u=>({...u,firm:e.target.value}))}/></F>
              </div>
              <Btn v="red" sm onClick={logout}>Sign Out</Btn>
            </Card>
            <Card style={{marginBottom:12}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:12}}>Company Details</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <F label="Company Name" style={{gridColumn:"span 2"}}><input value={company.name} onChange={e=>setCompany({...company,name:e.target.value})}/></F>
                <F label="Address" style={{gridColumn:"span 2"}}><input value={company.address} onChange={e=>setCompany({...company,address:e.target.value})}/></F>
                <F label="Phone"><input value={company.phone} onChange={e=>setCompany({...company,phone:e.target.value})}/></F>
                <F label="Email"><input value={company.email} onChange={e=>setCompany({...company,email:e.target.value})}/></F>
                <F label="GSTIN"><input value={company.gstin} onChange={e=>setCompany({...company,gstin:e.target.value})}/></F>
                <F label="PAN"><input placeholder="AABCA1234F"/></F>
              </div>
              <div style={{marginTop:14}}><Btn v="gold">✓ Save Changes</Btn></div>
            </Card>
            <Card style={{marginBottom:12}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:8}}>Rate Card</div>
              <div style={{fontSize:11.5,color:"var(--muted)",marginBottom:12}}>Set default rates used for new walls and zones.</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
                {Object.entries(MODS).map(([id,m])=>{
                  const rateVal=rates.modules[id]??getRate(id);
                  return(
                    <F key={id} label={`${m.label} (₹/${m.unit})`}>
                      <input type="number" min="0" value={rateVal} onChange={e=>setModuleRate(id,e.target.value)}/>
                    </F>
                  );
                })}
              </div>
              <div style={{fontSize:12,fontWeight:700,marginBottom:8}}>Kitchen Components</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <F label="Base (₹/rft)"><input type="number" min="0" value={rates.kitchen.base} onChange={e=>setKitchenRateValue("base",e.target.value)}/></F>
                <F label="Wall (₹/rft)"><input type="number" min="0" value={rates.kitchen.wall} onChange={e=>setKitchenRateValue("wall",e.target.value)}/></F>
                <F label="Tall (₹/unit)"><input type="number" min="0" value={rates.kitchen.tall} onChange={e=>setKitchenRateValue("tall",e.target.value)}/></F>
                <F label="Loft (₹/rft)"><input type="number" min="0" value={rates.kitchen.loft} onChange={e=>setKitchenRateValue("loft",e.target.value)}/></F>
                <F label="Drawer (₹/unit)"><input type="number" min="0" value={rates.kitchen.drawer} onChange={e=>setKitchenRateValue("drawer",e.target.value)}/></F>
              </div>
              <div style={{marginTop:12}}><Btn v="ghost" sm onClick={resetRates}>Reset Defaults</Btn></div>
            </Card>
            <Card>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:12}}>Subscription</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",background:"var(--surf)",borderRadius:9,border:"1px solid var(--bdr)"}}>
                <div>
                  <div style={{fontWeight:700,fontSize:14}}>{planObj.name} Plan</div>
                  <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>₹{fmt(planObj.price)}/mo · {planObj.quotes===999?"Unlimited":planObj.quotes} quotes</div>
                </div>
                <Btn v="gold" onClick={()=>setScreen("pricing")}>Manage Plan</Btn>
              </div>
            </Card>
          </div>
        )}
      </main>
      {preview&&<PrintDoc doc={preview} company={company} onClose={()=>setPreview(null)}/>}
    </div>
  );
}
