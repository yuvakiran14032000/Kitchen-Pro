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
    @media print{.np{display:none!important}}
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
const OPTIONALS=[
  {id:"chimney",name:"Chimney / Hood",   cat:"Appliance",rate:13500,unit:"no"},
  {id:"hob3",   name:"3-Burner Hob",     cat:"Appliance",rate:7500, unit:"no"},
  {id:"hob4",   name:"4-Burner Hob",     cat:"Appliance",rate:9500, unit:"no"},
  {id:"sink_s", name:"SS Sink Single",   cat:"Appliance",rate:4500, unit:"no"},
  {id:"sink_d", name:"SS Sink Double",   cat:"Appliance",rate:6500, unit:"no"},
  {id:"led",    name:"LED Strip Light",  cat:"Lighting", rate:280,  unit:"rft"},
  {id:"tandem", name:"Tandem Drawer",    cat:"Hardware", rate:4200, unit:"no"},
  {id:"pullout",name:"Pull-out Basket",  cat:"Hardware", rate:2800, unit:"no"},
  {id:"mirror", name:"Mirror Panel",     cat:"Accessory",rate:220,  unit:"sqft"},
  {id:"backsp", name:"Tile Backsplash",  cat:"Civil",    rate:90,   unit:"sqft"},
  {id:"elec",   name:"Electrical Point", cat:"Civil",    rate:1800, unit:"point"},
  {id:"plumb",  name:"Plumbing Point",   cat:"Civil",    rate:2500, unit:"point"},
];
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
const CORNER_RATE=6500; // per L-corner cabinet (₹)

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
  const rate=seg.customRate?parseFloat(seg.customRate):mod.rate;
  return{amount:qty*rate*M,qty,rate,M,car,fin,hw};
}
function calcZone(z){
  const mod=MODS[z.moduleType]||MODS.kitchen;
  const car=CARCASS.find(x=>x.id===z.carcass)||CARCASS[0];
  const fin=FINISH.find(x=>x.id===z.finish)||FINISH[0];
  const hw =HARDWARE.find(x=>x.id===z.hardware)||HARDWARE[0];
  const M=car.mult*fin.mult*hw.mult;
  if(z.moduleType==="kitchen"){
    const b=(parseFloat(z.baseFt)||0)*(z.customBaseRate||1900)*M;
    const w=(parseFloat(z.wallFt)||0)*(z.customWallRate||1350)*M;
    const t=(parseInt(z.tallCount)||0)*(z.customTallRate||9000)*M;
    const l=(parseFloat(z.loftFt)||0)*(z.customLoftRate||800)*car.mult;
    const d=(parseInt(z.drawerCount)||0)*(z.customDrawRate||4800)*hw.mult;
    return{subtotal:b+w+t+l+d,car,fin,hw,M};
  }
  if(z.moduleType==="wardrobe"){
    const rMap={swing2:1700,swing3:1750,sliding:2400};
    const r=z.customRate||rMap[z.doorType||"swing2"]||1700;
    const body=(parseFloat(z.widthFt)||6)*r*M;
    const loft=z.hasLoft?((parseFloat(z.widthFt)||6)*750*car.mult):0;
    return{subtotal:body+loft,car,fin,hw,M};
  }
  const isUnit=MODS[z.moduleType]?.unit==="unit";
  const qty=isUnit?(parseInt(z.unitCount)||1):(parseFloat(z.widthFt)||0);
  const rate=z.customRate||MODS[z.moduleType]?.rate||1500;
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
  if(seg.moduleType==="kitchen") return{...base,baseFt:ft,wallFt:ft,tallCount:0,loftFt:0,drawerCount:0,customBaseRate:1900,customWallRate:1350,customTallRate:9000,customLoftRate:800,customDrawRate:4800};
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
  const qty=mod.unit==="unit"?(parseInt(seg.unitCount)||1):ft;
  const rate=seg.customRate?parseFloat(seg.customRate):mod.rate;
  return{amount:qty*rate*M,qty,rate,M,car,fin,hw,ft};
}

function worldSegToZone(seg){
  const mod=MODS[seg.moduleType]||MODS.kitchen;
  const ft=Math.max(0.5,segLenFt(seg));
  const base={id:seg.id,moduleType:seg.moduleType,
    location:seg.label||`${mod.label} — ${ft.toFixed(1)}ft`,
    carcass:seg.carcass,finish:seg.finish,hardware:seg.hardware,
    customRate:seg.customRate||"",notes:seg.notes||"",expanded:true};
  if(seg.moduleType==="kitchen") return{...base,baseFt:ft,wallFt:ft,tallCount:0,loftFt:0,drawerCount:0,customBaseRate:1900,customWallRate:1350,customTallRate:9000,customLoftRate:800,customDrawRate:4800};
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

/* ═══ DRAWING CANVAS ══════════════════════════════════════════════════ */
function DrawCanvas({segs,setSegs,selectedId,setSelectedId,activeMod,snapMm,tool,setTool}){
  const svgRef=useRef(null);
  const [pan,setPan]=useState({x:60,y:80});
  const [zoom,setZoom]=useState(INIT_ZOOM);
  const [pending,setPending]=useState(null);   // {x,y} in world coords – start of in-progress wall
  const [mouse,setMouse]=useState({x:0,y:0});  // world coords
  const [dragging,setDragging]=useState(null); // {type:"pan"|"node", segId, which:"x1y1"|"x2y2"}
  const [panStart,setPanStart]=useState(null);
  const [shiftDown,setShiftDown]=useState(false);
  const [spaceDown,setSpaceDown]=useState(false);

  // Find closest endpoint within threshold (world units)
  const SNAP_NODE_THRESH=180/zoom; // screen px / zoom → world units
  const nearestNode=useCallback((wx,wy)=>{
    let best=null,bestD=SNAP_NODE_THRESH;
    for(const s of segs){
      for(const [nx,ny,key] of [[s.x1,s.y1,"x1y1"],[s.x2,s.y2,"x2y2"]]){
        const d=worldDist(wx,wy,nx,ny);
        if(d<bestD){bestD=d;best={x:nx,y:ny,segId:s.id,key};}
      }
    }
    return best;
  },[segs,zoom]);

  const getSVGPos=useCallback(e=>{
    const r=svgRef.current?.getBoundingClientRect();
    if(!r) return{x:0,y:0};
    const sx=e.clientX-r.left, sy=e.clientY-r.top;
    let{x:wx,y:wy}=screenToWorld(sx,sy,pan,zoom);
    // Snap to grid
    wx=snapWorld(wx,snapMm); wy=snapWorld(wy,snapMm);
    // Snap to node
    const node=nearestNode(wx,wy);
    if(node) return{x:node.x,y:node.y,node};
    // Shift-lock
    if(shiftDown&&pending){
      const dx=Math.abs(wx-pending.x),dy=Math.abs(wy-pending.y);
      if(dx>dy) wy=pending.y; else wx=pending.x;
    }
    return{x:wx,y:wy};
  },[pan,zoom,snapMm,shiftDown,pending,nearestNode]);

  // Keyboard
  useEffect(()=>{
    const kd=e=>{
      if(e.key==="Escape"){setPending(null);setSelectedId(null);}
      if((e.key==="Delete"||e.key==="Backspace")&&selectedId&&document.activeElement.tagName!=="INPUT"){
        setSegs(p=>p.filter(s=>s.id!==selectedId));setSelectedId(null);}
      if(e.key==="Shift") setShiftDown(true);
      if(e.key===" "){e.preventDefault();setSpaceDown(true);}
    };
    const ku=e=>{if(e.key==="Shift") setShiftDown(false);if(e.key===" ") setSpaceDown(false);};
    window.addEventListener("keydown",kd);window.addEventListener("keyup",ku);
    return()=>{window.removeEventListener("keydown",kd);window.removeEventListener("keyup",ku);};
  },[selectedId,setSegs,setSelectedId]);

  // Wheel zoom
  const onWheel=useCallback(e=>{
    e.preventDefault();
    const r=svgRef.current.getBoundingClientRect();
    const cx=e.clientX-r.left, cy=e.clientY-r.top;
    const factor=e.deltaY<0?1.12:1/1.12;
    const newZ=Math.max(0.35,Math.min(5,zoom*factor));
    // Zoom toward cursor
    setPan(p=>({x:cx-(cx-p.x)*(newZ/zoom),y:cy-(cy-p.y)*(newZ/zoom)}));
    setZoom(newZ);
  },[zoom]);

  useEffect(()=>{
    const el=svgRef.current;if(!el) return;
    el.addEventListener("wheel",onWheel,{passive:false});
    return()=>el.removeEventListener("wheel",onWheel);
  },[onWheel]);

  // Mouse handlers
  const onMouseDown=e=>{
    if(e.button===1||spaceDown){
      e.preventDefault();
      setPanStart({mx:e.clientX,my:e.clientY,px:pan.x,py:pan.y});
      setDragging({type:"pan"});return;
    }
    const pos=getSVGPos(e);
    if(tool==="draw"){
      if(!pending){setPending({x:pos.x,y:pos.y});}
      else{
        if(worldDist(pending.x,pending.y,pos.x,pos.y)>5){
          const s=mkWorldSeg(pending.x,pending.y,pos.x,pos.y,activeMod);
          setSegs(p=>[...p,s]);setSelectedId(s.id);
          setPending({x:pos.x,y:pos.y});  // chain
        }
      }
    } else if(tool==="erase"){
      // find closest seg
      let best=null,bestD=20/zoom;
      for(const s of segs){
        const mx=(s.x1+s.x2)/2,my=(s.y1+s.y2)/2;
        const d=worldDist(pos.x,pos.y,mx,my);
        if(d<bestD){bestD=d;best=s.id;}
      }
      if(best){setSegs(p=>p.filter(s=>s.id!==best));if(selectedId===best)setSelectedId(null);}
    }
  };

  const onMouseMove=e=>{
    if(dragging?.type==="pan"&&panStart){
      const dx=e.clientX-panStart.mx, dy=e.clientY-panStart.my;
      setPan({x:panStart.px+dx,y:panStart.py+dy});return;
    }
    const pos=getSVGPos(e);
    setMouse({x:pos.x,y:pos.y});
  };

  const onMouseUp=e=>{
    if(dragging?.type==="pan"){setDragging(null);setPanStart(null);}
  };

  const stopChain=()=>setPending(null);

  // Build grid
  const grid=useMemo(()=>{
    const els=[]; const step=snapMm; const major=1000;
    const {x:wx0,y:wy0}=screenToWorld(0,0,pan,zoom);
    const {x:wx1,y:wy1}=screenToWorld(VW,VH,pan,zoom);
    const x0=Math.floor(wx0/step)*step, x1=Math.ceil(wx1/step)*step;
    const y0=Math.floor(wy0/step)*step, y1=Math.ceil(wy1/step)*step;
    for(let x=x0;x<=x1;x+=step){
      const sx=x*zoom+pan.x; if(sx<0||sx>VW) continue;
      const isMaj=x%major===0;
      els.push(<line key={`gv${x}`} x1={sx} y1={0} x2={sx} y2={VH} stroke={isMaj?"#c8bfb0":"#e4ddd2"} strokeWidth={isMaj?.9:.3}/>);
      if(isMaj&&sx>20&&sx<VW-20) els.push(<text key={`gvl${x}`} x={sx+2} y={12} fontSize="8" fill="#c0b098" fontFamily="monospace">{(x/1000).toFixed(1)}m</text>);
    }
    for(let y=y0;y<=y1;y+=step){
      const sy=y*zoom+pan.y; if(sy<0||sy>VH) continue;
      const isMaj=y%major===0;
      els.push(<line key={`gh${y}`} x1={0} y1={sy} x2={VW} y2={sy} stroke={isMaj?"#c8bfb0":"#e4ddd2"} strokeWidth={isMaj?.9:.3}/>);
      if(isMaj&&sy>10&&sy<VH-10) els.push(<text key={`ghl${y}`} x={3} y={sy-2} fontSize="8" fill="#c0b098" fontFamily="monospace">{(y/1000).toFixed(1)}m</text>);
    }
    return els;
  },[pan,zoom,snapMm]);

  // Pre-compute corner renders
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
      {x:cx,           y:cy},
      {x:cx+nxA*dep,   y:cy+nyA*dep},
      {x:cx+nxA*dep+nxB*dep,y:cy+nyA*dep+nyB*dep},
      {x:cx+nxB*dep,   y:cy+nyB*dep},
    ].map(p=>worldToScreen(p.x,p.y,pan,zoom));
    const poly=pts.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const scx=pts.reduce((s,p)=>s+p.x,0)/4;
    const scy=pts.reduce((s,p)=>s+p.y,0)/4;
    return(
      <g key={corner.id} style={{pointerEvents:"none"}}>
        <polygon points={poly} fill={mod.color} fillOpacity={0.4} stroke={mod.color} strokeWidth={1.8}/>
        <text x={scx} y={scy+4} textAnchor="middle" fontSize="8.5" fill={mod.color} fontWeight="800" fontFamily="monospace">L</text>
      </g>
    );
  }),[segs,pan,zoom]);

  // Render a segment with depth polygon and label
  const renderSeg=(s,isPreview=false)=>{
    const mod=MODS[s.moduleType]||MODS.kitchen;
    const color=mod.color;
    const isSel=s.id===selectedId;
    const{x:sx1,y:sy1}=worldToScreen(s.x1,s.y1,pan,zoom);
    const{x:sx2,y:sy2}=worldToScreen(s.x2,s.y2,pan,zoom);
    const lenPx=Math.sqrt((sx2-sx1)**2+(sy2-sy1)**2);
    if(lenPx<1&&!isPreview) return null;
    const dx=(sx2-sx1)/(lenPx||1), dy=(sy2-sy1)/(lenPx||1);
    const nx=-dy*s.depthSide, ny=dx*s.depthSide;
    const depPx=Math.min(mmToPx(mod.depthMm,zoom),90);
    const mx=(sx1+sx2)/2, my=(sy1+sy2)/2;
    const lmm=segLenMm(s);
    const dimStr=lmm>=1000?`${(lmm/1000).toFixed(2)}m`:`${Math.round(lmm)}mm`;
    const ftStr=`${segLenFt(s)}ft`;
    // Depth polygon
    const poly=[[sx1,sy1],[sx2,sy2],[sx2+nx*depPx,sy2+ny*depPx],[sx1+nx*depPx,sy1+ny*depPx]].map(([a,b])=>`${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
    // Cabinet hatch
    const hatchStep=Math.max(8,depPx/4),hatchCount=Math.floor(depPx/hatchStep);
    const hatches=[];
    for(let i=1;i<hatchCount;i++){
      const t=i/hatchCount;
      hatches.push(<line key={i} x1={sx1+nx*depPx*t} y1={sy1+ny*depPx*t} x2={sx2+nx*depPx*t} y2={sy2+ny*depPx*t} stroke={color} strokeWidth=".5" opacity=".22"/>);
    }
    // Cabinet door division lines (every 600mm)
    const doorLines=[];
    if(!isPreview&&lenPx>40&&depPx>10){
      const doorPx=600*PX_PER_MM*zoom;
      const nDoors=Math.max(1,Math.round(lenPx/doorPx));
      for(let i=1;i<nDoors;i++){
        const t=i/nDoors;
        const dlx=sx1+t*(sx2-sx1), dly=sy1+t*(sy2-sy1);
        doorLines.push(<line key={`d${i}`}
          x1={dlx} y1={dly}
          x2={dlx+nx*depPx} y2={dly+ny*depPx}
          stroke={color} strokeWidth={1} strokeOpacity={isSel?.55:.35} strokeDasharray="2,2"/>);
      }
    }
    // Fixture rendering (sinks, hobs, etc.)
    const fxRenders=[];
    if(!isPreview){
      const dxW=(s.x2-s.x1)/(lmm||1),dyW=(s.y2-s.y1)/(lmm||1);
      const nxW=-dyW*s.depthSide,nyW=dxW*s.depthSide;
      (s.fixtures||[]).forEach((fx,fi)=>{
        const fxd=FIXTURES[fx.type];if(!fxd) return;
        const pos=Math.max(0.05,Math.min(0.95,fx.pos||0.5));
        const fwMm=fxd.planW/2,fdMm=Math.min(fxd.planD,mod.depthMm*0.88);
        // 4 corners of fixture rect in world mm
        const pcx=s.x1+pos*(s.x2-s.x1),pcy=s.y1+pos*(s.y2-s.y1);
        const corners=[
          {x:pcx-dxW*fwMm,     y:pcy-dyW*fwMm},
          {x:pcx+dxW*fwMm,     y:pcy+dyW*fwMm},
          {x:pcx+dxW*fwMm+nxW*fdMm,y:pcy+dyW*fwMm+nyW*fdMm},
          {x:pcx-dxW*fwMm+nxW*fdMm,y:pcy-dyW*fwMm+nyW*fdMm},
        ].map(p=>worldToScreen(p.x,p.y,pan,zoom));
        const fxPoly=corners.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
        const fScx=corners.reduce((s,p)=>s+p.x,0)/4;
        const fScy=corners.reduce((s,p)=>s+p.y,0)/4;
        const halfPx=Math.sqrt((corners[1].x-corners[0].x)**2+(corners[1].y-corners[0].y)**2)/2;
        const dPx=Math.sqrt((corners[2].x-corners[1].x)**2+(corners[2].y-corners[1].y)**2);
        const angleDeg=Math.atan2(sy2-sy1,sx2-sx1)*180/Math.PI;
        const fColor=fxd.color;
        fxRenders.push(
          <g key={`fx${fi}`} style={{pointerEvents:"none"}}>
            <polygon points={fxPoly} fill={fColor} fillOpacity={0.28} stroke={fColor} strokeWidth={1.6}/>
            <g transform={`translate(${fScx},${fScy}) rotate(${angleDeg})`}>
              {fx.type==="sink_s"&&<ellipse rx={halfPx*0.62} ry={dPx*0.36} fill="none" stroke={fColor} strokeWidth={1.3}/>}
              {fx.type==="sink_d"&&<>
                <ellipse cx={-halfPx*0.36} rx={halfPx*0.28} ry={dPx*0.34} fill="none" stroke={fColor} strokeWidth={1.2}/>
                <ellipse cx={ halfPx*0.36} rx={halfPx*0.28} ry={dPx*0.34} fill="none" stroke={fColor} strokeWidth={1.2}/>
              </>}
              {fx.type==="hob3"&&[-0.56,0,0.56].map((ox,k)=>(
                <circle key={k} cx={ox*halfPx} r={Math.max(3,halfPx*0.23)} fill="none" stroke={fColor} strokeWidth={1.2}/>
              ))}
              {fx.type==="hob4"&&[[-0.45,-0.32],[0.45,-0.32],[-0.45,0.32],[0.45,0.32]].map(([ox,oy],k)=>(
                <circle key={k} cx={ox*halfPx} cy={oy*dPx} r={Math.max(3,halfPx*0.22)} fill="none" stroke={fColor} strokeWidth={1.2}/>
              ))}
              {(fx.type==="fridge"||fx.type==="wm"||fx.type==="chimney"||fx.type==="basin"||fx.type==="wc")&&(
                <rect x={-halfPx*0.82} y={-dPx*0.38} width={halfPx*1.64} height={dPx*0.76} rx="3" fill="none" stroke={fColor} strokeWidth={1.1} strokeDasharray="3,2"/>
              )}
              <text y={dPx*0.58} textAnchor="middle" fontSize="8" fill={fColor} fontWeight="700" fontFamily="monospace">{fxd.sym}</text>
            </g>
          </g>
        );
      });
    }
    return(
      <g key={isPreview?"prev":s.id}
        onClick={e=>{if(isPreview)return;e.stopPropagation();if(tool==="erase"){setSegs(p=>p.filter(x=>x.id!==s.id));setSelectedId(null);}else setSelectedId(isSel?null:s.id);}}
        style={{cursor:isPreview?"crosshair":tool==="erase"?"crosshair":"pointer"}}>
        {/* Depth fill */}
        <polygon points={poly} fill={color} fillOpacity={isSel?.22:isPreview?.12:.14}/>
        {hatches}
        {doorLines}
        {/* Depth outline */}
        <polygon points={poly} fill="none" stroke={color} strokeWidth={isSel?1.5:1} strokeOpacity={isSel?1:.55} strokeDasharray={isPreview?"6,3":""}/>
        {/* Wall face line (front of cabinet) */}
        <line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke={color} strokeWidth={isSel?4:3} strokeLinecap="round" strokeOpacity={isPreview?.7:1}/>
        {/* Back wall line */}
        <line x1={sx1+nx*depPx} y1={sy1+ny*depPx} x2={sx2+nx*depPx} y2={sy2+ny*depPx} stroke={color} strokeWidth={isSel?1.5:.8} strokeLinecap="round" strokeOpacity={isSel?.6:.35} strokeDasharray="4,3"/>
        {/* Fixtures */}
        {fxRenders}
        {/* Selected halo */}
        {isSel&&<line x1={sx1} y1={sy1} x2={sx2} y2={sy2} stroke="white" strokeWidth="7" strokeLinecap="round" strokeOpacity=".15"/>}
        {/* Endpoint nodes */}
        {!isPreview&&[{x:sx1,y:sy1},{x:sx2,y:sy2}].map((pt,i)=>(
          <circle key={i} cx={pt.x} cy={pt.y} r={isSel?6:4} fill={color} opacity={isSel?1:.75} stroke="white" strokeWidth="1.5"/>
        ))}
        {/* Dimension label */}
        {!isPreview&&lenPx>50&&(
          <>
            <rect x={mx-30} y={my-9} width={60} height={17} rx="4" fill="white" fillOpacity=".93" stroke={color} strokeWidth=".8"/>
            <text x={mx} y={my+4} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="700" fill={color}>{dimStr}</text>
          </>
        )}
        {/* Module icon */}
        {!isPreview&&lenPx>30&&(
          <text x={sx1+(nx*depPx*.5)} y={sy1+(ny*depPx*.5)+4} textAnchor="middle" fontSize="12" style={{userSelect:"none"}}>{mod.icon}</text>
        )}
        {/* Room label */}
        {!isPreview&&s.label&&(
          <text x={mx+nx*depPx*.5} y={my+ny*depPx*.5+4} textAnchor="middle" fontSize="10" fill={color} fontWeight="600" style={{userSelect:"none"}}>{s.label}</text>
        )}
        {/* Ft dimension */}
        {!isPreview&&isSel&&lenPx>60&&(
          <text x={mx} y={my+18} textAnchor="middle" fontSize="8.5" fill={color} fontFamily="monospace" opacity=".8">{ftStr}</text>
        )}
      </g>
    );
  };

  // Preview segment while drawing
  const previewSeg=pending?renderSeg({...mkWorldSeg(pending.x,pending.y,mouse.x,mouse.y,activeMod),id:"__prev"},true):null;
  const{x:msx,y:msy}=worldToScreen(mouse.x,mouse.y,pan,zoom);
  const pendingScreen=pending?worldToScreen(pending.x,pending.y,pan,zoom):null;

  // Live measurement callout
  const liveLen=pending?worldDist(pending.x,pending.y,mouse.x,mouse.y):0;
  const liveDim=liveLen>=1000?`${(liveLen/1000).toFixed(2)}m`:`${Math.round(liveLen)}mm`;

  const cursor=spaceDown?"grab":(tool==="draw"?"crosshair":tool==="erase"?"crosshair":"default");

  return(
    <svg ref={svgRef} width={VW} height={VH}
      style={{display:"block",borderRadius:12,background:"#f9f5ed",border:"1.5px solid var(--bdr)",cursor,userSelect:"none",boxShadow:"var(--sh2)"}}
      onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp}
      onContextMenu={e=>{e.preventDefault();stopChain();}}>

      {/* Grid */}
      {grid}

      {/* Corner cabinets (L-joins) */}
      {cornerRenders}

      {/* Segments */}
      {segs.map(s=>renderSeg(s))}

      {/* Preview */}
      {previewSeg}

      {/* In-progress chain anchor */}
      {pending&&pendingScreen&&(
        <g style={{pointerEvents:"none"}}>
          <circle cx={pendingScreen.x} cy={pendingScreen.y} r="9" fill="var(--gold)" opacity=".25"/>
          <circle cx={pendingScreen.x} cy={pendingScreen.y} r="5" fill="var(--gold)" opacity=".9"/>
          <circle cx={pendingScreen.x} cy={pendingScreen.y} r="2.5" fill="white" opacity=".95"/>
        </g>
      )}

      {/* Live measure popup */}
      {pending&&liveLen>50&&(
        <g style={{pointerEvents:"none"}}>
          <rect x={(msx+pendingScreen.x)/2-36} y={(msy+pendingScreen.y)/2-15} width={72} height={20} rx="6" fill="#1a1007" opacity=".88"/>
          <text x={(msx+pendingScreen.x)/2} y={(msy+pendingScreen.y)/2-1} textAnchor="middle" fontSize="10.5" fontFamily="monospace" fontWeight="600" fill="var(--gold3)">{liveDim}</text>
        </g>
      )}

      {/* Snap crosshair */}
      <circle cx={msx} cy={msy} r="4" fill={pending?"var(--gold)":"rgba(184,133,42,.5)"} opacity=".8" style={{pointerEvents:"none"}}/>
      <line x1={msx-8} y1={msy} x2={msx+8} y2={msy} stroke="var(--gold)" strokeWidth="1.2" opacity=".5" style={{pointerEvents:"none"}}/>
      <line x1={msx} y1={msy-8} x2={msx} y2={msy+8} stroke="var(--gold)" strokeWidth="1.2" opacity=".5" style={{pointerEvents:"none"}}/>

      {/* Scale bar */}
      <g transform={`translate(${VW-180},${VH-36})`} style={{pointerEvents:"none"}}>
        <rect width={170} height={28} rx="6" fill="white" fillOpacity=".9" stroke="#ddd5c8" strokeWidth=".8"/>
        <line x1={10} y1={14} x2={110} y2={14} stroke="#888" strokeWidth="1.5"/>
        <line x1={10} y1={10} x2={10} y2={18} stroke="#888" strokeWidth="1.5"/>
        <line x1={110} y1={10} x2={110} y2={18} stroke="#888" strokeWidth="1.5"/>
        <text x={60} y={12} textAnchor="middle" fontSize="7.5" fill="#666" fontFamily="monospace" fontWeight="600">
          {`${Math.round(pxToMm(100,zoom))}mm`} = 100px
        </text>
        <text x={120} y={12} fontSize="7.5" fill="#b8a888" fontFamily="monospace">{Math.round(zoom*100)}%</text>
        <text x={60} y={23} textAnchor="middle" fontSize="7" fill="#c0b098" fontFamily="monospace">Scroll=Zoom • Space+Drag=Pan • Esc=Cancel</text>
      </g>

      {/* Right-click cancel hint */}
      {pending&&(
        <text x={VW/2} y={VH-10} textAnchor="middle" fontSize="9.5" fill="var(--gold)" opacity=".8" fontFamily="var(--fb)" fontWeight="600" style={{pointerEvents:"none"}}>
          Right-click or Esc to stop chain — Shift for H/V lock
        </text>
      )}
    </svg>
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
        <input type="number" value={seg.customRate} onChange={e=>onChange({...seg,customRate:e.target.value})} placeholder={`₹${MODS[seg.moduleType]?.rate||1500}`}/>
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
function DrawingBoard({segs,setSegs,onApply}){
  const [selectedId,setSelectedId]=useState(null);
  const [activeMod,setActiveMod]=useState("kitchen");
  const [snapMm,setSnapMm]=useState(100);
  const [tool,setTool]=useState("draw");

  const selSeg=segs.find(s=>s.id===selectedId)||null;
  const updSeg=s=>setSegs(p=>p.map(x=>x.id===s.id?s:x));
  const delSeg=()=>{setSegs(p=>p.filter(s=>s.id!==selectedId));setSelectedId(null);};
  const pushAll=()=>onApply(segs.map(s=>worldSegToZone(s)),"");

  const corners=findCorners(segs);

  return(
    <div style={{height:"calc(100vh - 52px)",display:"flex",flexDirection:"column",overflow:"hidden"}}>
      {/* Top action bar */}
      <div style={{padding:"8px 22px",borderBottom:"1px solid var(--bdr)",background:"var(--panel)",display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
        <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15,color:"var(--gold)"}}>✏️ Draw Layout</div>
        <div style={{fontSize:11.5,color:"var(--muted)"}}>Click once to start wall · click again to finish · right-click / Esc to stop chain</div>
        {corners.length>0&&(
          <div style={{background:"rgba(184,133,42,.1)",border:"1px solid rgba(184,133,42,.3)",borderRadius:20,padding:"3px 12px",fontSize:11,color:"var(--gold)",fontWeight:700}}>
            ⬛ {corners.length} L-corner{corners.length>1?"s":""} detected
          </div>
        )}
        <div style={{marginLeft:"auto",display:"flex",gap:6,alignItems:"center"}}>
          <Btn v="ghost" sm onClick={()=>{setSegs([]);setSelectedId(null);}}>Clear All</Btn>
          {segs.length>0&&<Btn v="gold" sm onClick={pushAll}>→ Push {segs.length} Wall{segs.length>1?"s":""} to Builder</Btn>}
        </div>
      </div>

      <div style={{flex:1,overflow:"hidden",display:"flex"}}>
        <div style={{flex:1,display:"flex",gap:0,overflow:"hidden"}}>
          {/* Left: toolbox + canvas */}
          <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",padding:"12px 0 12px 14px"}}>
            {/* Toolbox */}
            <div style={{display:"flex",gap:6,alignItems:"center",marginBottom:10,flexWrap:"wrap",flexShrink:0}}>
              <div style={{background:"var(--surf)",borderRadius:8,padding:3,display:"flex",gap:2,border:"1px solid var(--bdr)"}}>
                {[["draw","✏️ Draw"],["select","↖ Select"],["erase","✕ Erase"]].map(([t,l])=>(
                  <button key={t} onClick={()=>setTool(t)} style={{padding:"5px 13px",borderRadius:6,border:"none",background:tool===t?"white":"transparent",color:tool===t?"var(--text)":"var(--muted)",fontSize:11.5,fontWeight:tool===t?600:400,cursor:"pointer",transition:"all .15s",boxShadow:tool===t?"var(--sh)":"none"}}>
                    {l}
                  </button>
                ))}
              </div>
              <div style={{width:1,height:24,background:"var(--bdr)"}}/>
              {/* Module palette */}
              <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                {Object.entries(MODS).map(([id,m])=>(
                  <button key={id} onClick={()=>{setActiveMod(id);setTool("draw");}}
                    title={m.label}
                    style={{padding:"4px 9px",borderRadius:6,border:`1.5px solid ${activeMod===id&&tool==="draw"?m.color:"var(--bdr)"}`,background:activeMod===id&&tool==="draw"?m.color+"12":"transparent",color:activeMod===id&&tool==="draw"?m.color:"var(--muted)",fontSize:11,fontWeight:activeMod===id&&tool==="draw"?700:400,cursor:"pointer",transition:"all .15s",display:"flex",alignItems:"center",gap:4}}>
                    {m.icon} <span style={{display:"none"}}>{m.label}</span>
                  </button>
                ))}
              </div>
              <div style={{width:1,height:24,background:"var(--bdr)"}}/>
              {/* Snap */}
              <div style={{display:"flex",gap:3,alignItems:"center"}}>
                <span style={{fontSize:10.5,color:"var(--muted)"}}>Snap:</span>
                {[50,100,250,500,1000].map(s=>(
                  <button key={s} onClick={()=>setSnapMm(s)} style={{padding:"3px 8px",borderRadius:5,border:`1.5px solid ${snapMm===s?"var(--gold)":"var(--bdr)"}`,background:snapMm===s?"rgba(184,133,42,.09)":"transparent",color:snapMm===s?"var(--gold)":"var(--muted)",fontSize:10,fontWeight:snapMm===s?700:400,cursor:"pointer"}}>
                    {s<1000?`${s}mm`:`${s/1000}m`}
                  </button>
                ))}
              </div>
            </div>
            {/* Active module indicator */}
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,fontSize:11.5,flexShrink:0}}>
              <span style={{color:"var(--muted)"}}>Drawing:</span>
              <div style={{display:"flex",alignItems:"center",gap:5,background:MODS[activeMod].color+"12",border:`1px solid ${MODS[activeMod].color}30`,borderRadius:20,padding:"3px 10px",color:MODS[activeMod].color,fontWeight:700}}>
                {MODS[activeMod].icon} {MODS[activeMod].label}
              </div>
              <span style={{color:"var(--muted)",fontSize:10.5}}>Select a module above, then click to draw walls</span>
            </div>
            {/* Canvas */}
            <div style={{flex:1,overflow:"auto"}}>
              <DrawCanvas
                segs={segs}
                setSegs={setSegs}
                selectedId={selectedId}
                setSelectedId={setSelectedId}
                activeMod={activeMod}
                snapMm={snapMm}
                tool={tool}
                setTool={setTool}
              />
            </div>
          </div>

          {/* Right panels */}
          <div style={{width:262,borderLeft:"1px solid var(--bdr)",background:"var(--card)",display:"flex",flexDirection:"column",flexShrink:0,overflow:"hidden"}}>
            <div style={{flex:"0 0 auto",borderBottom:"1px solid var(--bdr)",overflowY:"auto",maxHeight:"55%"}}>
              <WallProps seg={selSeg} onChange={updSeg} onDelete={delSeg}/>
            </div>
            <div style={{flex:1,overflowY:"auto",padding:14}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:14,marginBottom:10}}>Live BOQ</div>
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

  return(
    <div className="fu" style={{background:"var(--card)",border:"1px solid var(--bdr)",borderLeft:`3.5px solid ${color}`,borderRadius:10,marginBottom:9,overflow:"hidden",boxShadow:"var(--sh)"}}>
      <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",cursor:"pointer",background:"rgba(0,0,0,.015)",borderBottom:open?"1px solid var(--bdr)":"none"}} onClick={()=>setOpen(!open)}>
        <span style={{fontSize:16}}>{mod.icon}</span>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
            <span style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:14}}>{zone.location||`${mod.label} ${idx+1}`}</span>
            <Badge color={color}>{mod.label}</Badge>
          </div>
          <div style={{fontSize:10,color:"var(--muted)",marginTop:1}}>{CARCASS.find(x=>x.id===zone.carcass)?.tag} · {FINISH.find(x=>x.id===zone.finish)?.tag} · {HARDWARE.find(x=>x.id===zone.hardware)?.tag}</div>
        </div>
        <div style={{textAlign:"right",marginRight:8,flexShrink:0}}>
          <div style={{fontFamily:"var(--fh)",fontWeight:700,color,fontSize:16}}>₹{fmt(c.subtotal)}</div>
          <div style={{fontSize:9.5,color:"var(--muted)"}}>excl. GST</div>
        </div>
        <button onClick={e=>{e.stopPropagation();onRemove();}} style={{background:"none",border:"1px solid var(--bdr)",color:"var(--red)",borderRadius:6,padding:"3px 9px",fontSize:11,flexShrink:0}}>✕</button>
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
              <input type="number" value={zone.customRate||""} onChange={e=>onChange({...zone,customRate:e.target.value})} placeholder={`₹${mod.rate}`}/>
            </F>
          </div>
          <div style={{display:"flex",gap:7,padding:"9px 12px",background:color+"08",borderRadius:8,border:`1px solid ${color}20`}}>
            <Chip label="Material ×" sub={c.M.toFixed(3)} color={color} mini/>
            <Chip label="Zone Total" sub={`₹${fmt(c.subtotal)}`} color={color} accent mini/>
          </div>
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
    <div style={{position:"fixed",inset:0,background:"rgba(26,16,7,.95)",zIndex:9999,overflow:"auto",display:"flex",justifyContent:"center",padding:"24px 16px"}}>
      <div style={{width:"100%",maxWidth:940}}>
        <div className="np" style={{display:"flex",gap:10,marginBottom:16}}>
          <Btn v="green" onClick={()=>window.print()}>🖨 Print / Save PDF</Btn>
          <Btn v="ghost" onClick={onClose} style={{color:"rgba(255,255,255,.6)",border:"1px solid rgba(255,255,255,.15)"}}>← Back</Btn>
        </div>
        <div style={{background:"#fff",color:"#26190e",borderRadius:12,overflow:"hidden",fontFamily:"'DM Sans',sans-serif",fontSize:12}}>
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
              <div key={label} style={{marginBottom:14}}>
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
              <div style={{marginBottom:14}}>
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
function Sidebar({nav,setNav,plan,setScreen}){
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
          <div key={id} style={{display:"flex",alignItems:"center",gap:7,padding:"5px 12px",borderRadius:5,fontSize:11}}>
            <span style={{fontSize:10}}>{m.icon}</span>
            <span style={{color:"rgba(255,255,255,.32)"}}>{m.label}</span>
          </div>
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

  /* ── Session state ── */
  const [screen,setScreen]   =useState(user?"projects":"auth");
  const [currentPid,setPid]  =useState(null);
  const [nav,setNav]         =useState("dashboard");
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

  const applyZones=(zones,name)=>{
    ud({zones:[...doc.zones,...zones],projectName:name||doc.projectName});
    setNav("builder");
  };

  const saveQuotation=()=>{
    const q={...doc,id:uid(),savedAt:new Date().toISOString()};
    const newQ=[q,...quotations];
    setQuots(newQ);
    saveToProject(newQ);
  };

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
      <Sidebar nav={nav} setNav={setNav} plan={plan} setScreen={setScreen}/>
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
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:14}}>10 Module Types</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8}}>
                {Object.entries(MODS).map(([id,m])=>(
                  <div key={id} style={{background:m.color+"08",border:`1px solid ${m.color}20`,borderRadius:9,padding:"12px 10px",textAlign:"center",cursor:"pointer",transition:"all .15s"}}
                    onMouseEnter={e=>{e.currentTarget.style.background=m.color+"18";}}
                    onMouseLeave={e=>{e.currentTarget.style.background=m.color+"08";}}>
                    <div style={{fontSize:22,marginBottom:6}}>{m.icon}</div>
                    <div style={{fontSize:11,fontWeight:700,color:m.color,marginBottom:2}}>{m.label}</div>
                    <div style={{fontSize:10,color:"var(--muted)",fontFamily:"var(--fm)"}}>₹{fmt(m.rate)}/rft</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ── DRAWING ── */}
        {nav==="drawing"&&<DrawingBoard segs={segs} setSegs={setSegs} onApply={applyZones}/>}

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
                  <div style={{fontSize:11.5,color:"var(--muted)",marginTop:2}}>Auto-populated from drawing, or add manually</div>
                </div>
                <div style={{display:"flex",gap:7,alignItems:"center"}}>
                  <Btn v="outline" sm onClick={()=>setNav("drawing")}>✏️ Drawing Board</Btn>
                  <div style={{display:"flex",gap:4}}>
                    {Object.entries(MODS).slice(0,5).map(([id,m])=>(
                      <button key={id} title={`Add ${m.label}`}
                        onClick={()=>ud({zones:[...doc.zones,{id:uid(),moduleType:id,location:"",expanded:true,carcass:"bwp",finish:"lam",hardware:"hettich",baseFt:8,wallFt:8,tallCount:0,loftFt:0,drawerCount:0,customBaseRate:1900,customWallRate:1350,customTallRate:9000,customLoftRate:800,customDrawRate:4800,widthFt:6,doorType:"swing2",height:"7ft",hasLoft:false,unitCount:1,customRate:"",notes:""}]})}
                        style={{width:28,height:28,borderRadius:6,border:`1px solid ${m.color}30`,background:m.color+"0a",fontSize:14,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
                        {m.icon}
                      </button>
                    ))}
                  </div>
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
          <div style={{padding:"26px 28px",maxWidth:720}} className="fu">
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
