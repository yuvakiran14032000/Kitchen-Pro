import { useState, useMemo } from "react";

/* ═══ DESIGN SYSTEM ════════════════════════════════════════════════════ */
const GS = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
    :root{
      --bg:#f7f4ef;--panel:#ffffff;--card:#ffffff;--surface:#f2ede6;
      --border:#e4ddd4;--muted:#9b8e80;--text:#2c2420;--dark:#1a1208;
      --brass:#b8852a;--brass2:#d4a848;--brass3:#f0c96a;
      --teak:#7a4f2e;--green:#2d7a56;--red:#c04030;--blue:#2a6898;
      --lavender:#6b5fa8;--warm:#fff8f0;
      --fh:'Playfair Display',serif;--fb:'DM Sans',sans-serif;--fm:'DM Mono',monospace;
      --sh:0 1px 3px rgba(44,36,32,.08),0 4px 16px rgba(44,36,32,.06);
      --sh2:0 2px 8px rgba(44,36,32,.1),0 8px 32px rgba(44,36,32,.08);
    }
    .app{font-family:var(--fb);background:var(--bg);color:var(--text);min-height:100vh;font-size:13px;line-height:1.5}
    input,select,textarea{font-family:var(--fb);background:var(--warm);border:1.5px solid var(--border);color:var(--text);border-radius:6px;padding:7px 10px;font-size:12.5px;outline:none;transition:all .18s;width:100%}
    input:focus,select:focus,textarea:focus{border-color:var(--brass);background:#fff;box-shadow:0 0 0 3px rgba(184,133,42,.12)}
    input[type=number]{text-align:right;font-family:var(--fm)}
    input::placeholder{color:var(--muted)}
    select option{background:#fff}
    textarea{resize:vertical;min-height:60px}
    button{cursor:pointer;font-family:var(--fb)}
    ::-webkit-scrollbar{width:5px;height:5px}
    ::-webkit-scrollbar-thumb{background:var(--border);border-radius:3px}
    @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    @keyframes slideIn{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:.6}}
    .fu{animation:fadeUp .3s ease forwards}
    .fi{animation:fadeIn .25s ease forwards}
    .si{animation:slideIn .22s ease forwards}
    @media print{.np{display:none!important}.app{background:#fff}}
  `}</style>
);

/* ═══ SUBSCRIPTION PLANS ═══════════════════════════════════════════════ */
const PLANS = [
  {
    id:"starter", name:"Starter", price:999, period:"month",
    color:"#6b7c8a", tag:"For freelancers",
    quotes:10, team:1,
    modules:["kitchen","wardrobe"],
    features:["Kitchen & Wardrobe BOQ","10 quotations/month","PDF export","Basic module library","Email support"],
    locked:["storage","custom_modules","team","analytics","custom_brand"],
  },
  {
    id:"professional", name:"Professional", price:2499, period:"month",
    color:"#b8852a", tag:"Most Popular", popular:true,
    quotes:50, team:3,
    modules:["kitchen","wardrobe","storage"],
    features:["All unit types (8+ modules)","50 quotations/month","Team access (3 seats)","Custom module rates","Priority support","Client portal links"],
    locked:["custom_brand","analytics_deep"],
  },
  {
    id:"studio", name:"Studio", price:4999, period:"month",
    color:"#2d7a56", tag:"Full power",
    quotes:999, team:10,
    modules:["kitchen","wardrobe","storage","custom"],
    features:["Unlimited quotations","10 team seats","Custom branding & logo","Advanced analytics","API access","Dedicated account manager","White-label quotes"],
    locked:[],
  },
];

/* ═══ ALL MODULE TYPES ════════════════════════════════════════════════ */
const MODULE_CATALOG = {
  kitchen:    {id:"kitchen",    icon:"🍳", label:"Kitchen",          color:"#b8852a", category:"kitchen",  unit:"rft",  defaultRate:1900},
  wardrobe:   {id:"wardrobe",   icon:"🗄", label:"Wardrobe",         color:"#6b5fa8", category:"wardrobe", unit:"rft",  defaultRate:1700},
  tv_unit:    {id:"tv_unit",    icon:"📺", label:"TV Unit",          color:"#2a6898", category:"storage",  unit:"rft",  defaultRate:1400},
  foyer:      {id:"foyer",      icon:"🪑", label:"Foyer Unit",       color:"#c04030", category:"storage",  unit:"rft",  defaultRate:1600},
  study:      {id:"study",      icon:"📚", label:"Study Table",      color:"#2d7a56", category:"storage",  unit:"rft",  defaultRate:2200},
  wall_hung:  {id:"wall_hung",  icon:"📋", label:"Wall Hung Unit",   color:"#7a4f2e", category:"storage",  unit:"rft",  defaultRate:1100},
  shoe_rack:  {id:"shoe_rack",  icon:"👟", label:"Shoe Rack",        color:"#9b6a2a", category:"storage",  unit:"rft",  defaultRate:1200},
  utility:    {id:"utility",    icon:"🔧", label:"Utility Unit",     color:"#4a7a60", category:"storage",  unit:"rft",  defaultRate:1350},
  janitor:    {id:"janitor",    icon:"🧹", label:"Janitor Unit",     color:"#6b7a4a", category:"storage",  unit:"unit", defaultRate:8500},
  bathroom:   {id:"bathroom",   icon:"🪥", label:"Bathroom Vanity",  color:"#3a7a98", category:"storage",  unit:"unit", defaultRate:9500},
};

/* ═══ MATERIALS ════════════════════════════════════════════════════════ */
const CARCASS=[{id:"bwp",name:"BWP Plywood 18mm",tag:"BWP",mult:1.00},{id:"bwr",name:"BWR Plywood 18mm",tag:"BWR",mult:0.88},{id:"hdhmr",name:"HDHMR Board",tag:"HDHMR",mult:0.92},{id:"mdf",name:"MDF 18mm",tag:"MDF",mult:0.78}];
const FINISH=[{id:"laminate",name:"Laminate",tag:"LAM",mult:1.00},{id:"acrylic",name:"Acrylic High Gloss",tag:"ACR",mult:1.30},{id:"pu",name:"PU Paint",tag:"PU",mult:1.45},{id:"membrane",name:"Membrane / Foil",tag:"MEM",mult:0.88}];
const HARDWARE=[{id:"hettich",name:"Hettich",tag:"HET",mult:1.20},{id:"hafele",name:"Häfele",tag:"HAF",mult:1.25},{id:"ebco",name:"Ebco / Local",tag:"ECO",mult:1.00}];

/* ═══ STORAGE UNIT SPECS ═══════════════════════════════════════════════ */
const STORAGE_SPECS = {
  tv_unit:   {label:"TV Unit",    heightOpts:["2.5ft (750mm)","3ft (900mm)","4ft (1200mm)"],depthOpts:["350mm (Standard)","450mm (Deep)"],desc:"TV cabinet with back panel, shelves, and optional doors"},
  foyer:     {label:"Foyer Unit", heightOpts:["3ft (900mm)","4ft (1200mm)","7ft (2100mm)"],depthOpts:["300mm","400mm"],desc:"Entry unit: shoe storage + console + overhead"},
  study:     {label:"Study Table",heightOpts:["30\" desk height","Overhead 2ft","Overhead 3ft"],depthOpts:["500mm","600mm"],desc:"Study table with overhead shelf unit"},
  wall_hung: {label:"Wall Hung",  heightOpts:["18\" (450mm)","24\" (600mm)","30\" (750mm)"],depthOpts:["250mm","300mm","350mm"],desc:"Floating wall shelf / cabinet unit"},
  shoe_rack: {label:"Shoe Rack",  heightOpts:["5ft (1500mm)","6ft (1830mm)","7ft (2100mm)"],depthOpts:["300mm (Standard)","350mm (Deep)"],desc:"Multi-tier shoe rack with open/closed options"},
  utility:   {label:"Utility",    heightOpts:["6ft (1830mm)","7ft (2100mm)","8ft (2440mm)"],depthOpts:["500mm","600mm"],desc:"Utility room storage: shelves, cabinets, washing area surround"},
  janitor:   {label:"Janitor",    heightOpts:["7ft (2100mm)"],depthOpts:["600mm"],desc:"Tall broom/cleaning unit with locking doors (priced per unit)"},
  bathroom:  {label:"Bathroom Vanity",heightOpts:["24\" height","30\" height"],depthOpts:["450mm","500mm"],desc:"Bathroom sink vanity unit with under-sink storage (priced per unit)"},
};

const WARDROBE_DOOR_TYPES=[{id:"swing2",name:"2-Door Swing",icon:"⊏⊐"},{id:"swing3",name:"3-Door Swing",icon:"⊏|⊐"},{id:"sliding",name:"Sliding",icon:"⟺"}];
const WARDROBE_LAYOUTS=[{id:"std",name:"Standard (Shelves + Hanging)"},{id:"drawers",name:"With 2 Drawers"},{id:"full_hang",name:"Full Hanging"},{id:"dressing",name:"Dressing Room Layout"}];
const WARDROBE_HTS=[{id:"6ft",name:"6 ft",h:6},{id:"7ft",name:"7 ft",h:7},{id:"8ft",name:"8 ft",h:8}];

const KITCHEN_SHAPES={
  straight:{label:"Straight",segs:[{id:"A",label:"Main Wall",len:3000,dir:0}]},
  l_shape:{label:"L-Shape",segs:[{id:"A",label:"Long Wall",len:3600,dir:0},{id:"B",label:"Short Wall",len:2400,dir:90}]},
  u_shape:{label:"U-Shape",segs:[{id:"A",label:"Left",len:2400,dir:270},{id:"B",label:"Back",len:3600,dir:0},{id:"C",label:"Right",len:2400,dir:90}]},
  c_shape:{label:"C-Shape",segs:[{id:"A",label:"Top",len:3600,dir:0},{id:"B",label:"Side",len:2700,dir:90},{id:"C",label:"Bottom",len:3000,dir:180}]},
  parallel:{label:"Parallel",segs:[{id:"A",label:"Wall A",len:3600,dir:0},{id:"B",label:"Wall B",len:3600,dir:0}]},
  island:{label:"Island",segs:[{id:"A",label:"Main",len:3600,dir:0},{id:"B",label:"Island",len:1800,dir:0}]},
  custom:{label:"Custom",segs:[{id:"A",label:"Run 1",len:3000,dir:0}]},
};

const OPTIONALS=[
  {id:"chimney",name:"Chimney / Hood",cat:"appliance",rate:13500,unit:"no"},
  {id:"hob3",name:"3-Burner Hob",cat:"appliance",rate:7500,unit:"no"},
  {id:"hob4",name:"4-Burner Hob",cat:"appliance",rate:9500,unit:"no"},
  {id:"sink_s",name:"SS Sink Single",cat:"appliance",rate:4500,unit:"no"},
  {id:"sink_d",name:"SS Sink Double",cat:"appliance",rate:6500,unit:"no"},
  {id:"led",name:"LED Strip Light",cat:"lighting",rate:280,unit:"rft"},
  {id:"tandem",name:"Tandem Drawer",cat:"hardware",rate:4200,unit:"no"},
  {id:"pullout",name:"Pull-out Basket",cat:"hardware",rate:2800,unit:"no"},
  {id:"mirror",name:"Mirror Panel",cat:"accessory",rate:220,unit:"sqft"},
  {id:"glass_shutt",name:"Glass Shutter",cat:"hardware",rate:850,unit:"no"},
  {id:"backspl",name:"Tile Backsplash",cat:"civil",rate:90,unit:"sqft"},
  {id:"elec",name:"Electrical Point",cat:"civil",rate:1800,unit:"point"},
  {id:"plumb",name:"Plumbing Point",cat:"civil",rate:2500,unit:"point"},
];
const OPT_CATS=["appliance","lighting","hardware","accessory","civil"];
const OPT_CAT_LABELS={appliance:"Appliances",lighting:"Lighting",hardware:"Hardware & Fittings",accessory:"Accessories",civil:"Civil Works"};

const GST=0.18;
const PAL=["#b8852a","#2d7a56","#c04030","#2a6898","#6b5fa8","#c0703a","#2a8c8c","#a06090","#6b7a4a","#3a7a98"];

/* ═══ HELPERS ══════════════════════════════════════════════════════════ */
const fmt=n=>Math.round(n||0).toLocaleString("en-IN");
const fmtD=d=>new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
const rndId=()=>Math.random().toString(36).slice(2,6).toUpperCase();
const d2r=d=>d*Math.PI/180;
const ftToMm=ft=>+(ft*304.8).toFixed(0);

function buildPath(segs,sx=0,sy=0){
  const pts=[{x:sx,y:sy}];let cx=sx,cy=sy;
  for(const s of segs){const r=d2r(s.dir),L=(s.len||3000)/1000;cx+=L*Math.cos(r);cy+=L*Math.sin(r);pts.push({x:cx,y:cy});}
  return pts;
}
function calcMult(zone){
  const car=CARCASS.find(x=>x.id===zone.carcass)||CARCASS[0];
  const fin=FINISH.find(x=>x.id===zone.finish)||FINISH[0];
  const hw=HARDWARE.find(x=>x.id===zone.hardware)||HARDWARE[0];
  return{M:car.mult*fin.mult*hw.mult,car,fin,hw};
}
function calcZone(zone,defRates){
  const{M,car,fin,hw}=calcMult(zone);
  const mod=MODULE_CATALOG[zone.moduleType];
  if(!mod) return{subtotal:0,car,fin,hw,M};
  if(zone.moduleType==="kitchen"){
    const base=(parseFloat(zone.baseFt)||0)*(zone.customBaseRate?parseFloat(zone.customBaseRate):defRates.base||1900)*M;
    const wall=(parseFloat(zone.wallFt)||0)*(zone.customWallRate?parseFloat(zone.customWallRate):defRates.wall||1350)*M;
    const tall=(parseInt(zone.tallCount)||0)*(zone.customTallRate?parseFloat(zone.customTallRate):defRates.tall||9000)*M;
    const loft=(parseFloat(zone.loftFt)||0)*(zone.customLoftRate?parseFloat(zone.customLoftRate):defRates.loft||800)*car.mult;
    const drawers=(parseInt(zone.drawerCount)||0)*(zone.customDrawRate?parseFloat(zone.customDrawRate):defRates.drawer||4800)*hw.mult;
    return{subtotal:base+wall+tall+loft+drawers,base,wall,tall,loft,drawers,car,fin,hw,M};
  }
  if(zone.moduleType==="wardrobe"){
    const w=parseFloat(zone.widthFt)||6;
    const rateKey=zone.doorType||"swing2";
    const rates={swing2:defRates.wrb_swing2||1700,swing3:defRates.wrb_swing3||1750,sliding:defRates.wrb_slide||2400};
    const r=zone.customRate?parseFloat(zone.customRate):rates[rateKey];
    const body=w*r*M;
    const loft=zone.hasLoft?(w*(defRates.wrb_loft||750)*car.mult):0;
    return{subtotal:body+loft,body,loft,car,fin,hw,M};
  }
  // Storage modules
  const isPerUnit=mod.unit==="unit";
  const q=isPerUnit?(parseInt(zone.unitCount)||1):(parseFloat(zone.widthFt)||0);
  const rate=zone.customRate?parseFloat(zone.customRate):(defRates[zone.moduleType]||mod.defaultRate);
  const amt=q*rate*M;
  return{subtotal:amt,amt,q,car,fin,hw,M};
}
function calcOpt(item){
  const cat=OPTIONALS.find(x=>x.id===item.catalogId)||OPTIONALS[0];
  const rate=item.customRate!==""?parseFloat(item.customRate)||0:cat.rate;
  return{rate,total:rate*(parseFloat(item.qty)||0),cat};
}

/* ═══ FACTORIES ════════════════════════════════════════════════════════ */
const mkZone=(moduleType="kitchen")=>({
  id:Date.now()+Math.random(), moduleType,
  location:"", expanded:true,
  carcass:"bwp", finish:"laminate", hardware:"hettich",
  // kitchen
  baseFt:10,wallFt:10,tallCount:0,loftFt:0,drawerCount:0,
  shapeType:"l_shape", segs:KITCHEN_SHAPES.l_shape.segs.map(s=>({...s})),
  customBaseRate:"",customWallRate:"",customTallRate:"",customLoftRate:"",customDrawRate:"",
  // wardrobe
  widthFt:6,doorType:"swing2",height:"7ft",internalLayout:"std",hasLoft:true,
  // storage
  unitCount:1, heightOpt:"", depthOpt:"",
  customRate:"", notes:"",
});
const mkOpt=(catalogId="chimney")=>({id:Date.now()+Math.random(),catalogId,desc:"",qty:1,customRate:""});
const mkDefRates=()=>({base:1900,wall:1350,tall:9000,loft:800,drawer:4800,wrb_swing2:1700,wrb_swing3:1750,wrb_slide:2400,wrb_loft:750,tv_unit:1400,foyer:1600,study:2200,wall_hung:1100,shoe_rack:1200,utility:1350,janitor:8500,bathroom:9500});

/* ═══ ATOMS ════════════════════════════════════════════════════════════ */
function Btn({children,onClick,v="primary",sm,disabled,block,style:sx={}}){
  const styles={
    primary:{bg:"var(--brass)",cl:"#fff",br:"none",sh:"0 2px 8px rgba(184,133,42,.35)"},
    dark:   {bg:"var(--dark)",cl:"#fff",br:"none",sh:"0 2px 8px rgba(26,18,8,.25)"},
    ghost:  {bg:"transparent",cl:"var(--text)",br:"1.5px solid var(--border)",sh:"none"},
    light:  {bg:"var(--surface)",cl:"var(--text)",br:"1.5px solid var(--border)",sh:"none"},
    green:  {bg:"var(--green)",cl:"#fff",br:"none",sh:"0 2px 8px rgba(45,122,86,.3)"},
    red:    {bg:"transparent",cl:"var(--red)",br:"1.5px solid var(--red)",sh:"none"},
    teak:   {bg:"var(--teak)",cl:"#fff",br:"none",sh:"0 2px 8px rgba(122,79,46,.3)"},
    lavender:{bg:"var(--lavender)",cl:"#fff",br:"none",sh:"0 2px 8px rgba(107,95,168,.3)"},
  };
  const s=styles[v]||styles.primary;
  return <button onClick={onClick} disabled={disabled} style={{background:s.bg,color:s.cl,border:s.br,
    boxShadow:disabled?"none":s.sh,padding:sm?"5px 12px":"8px 18px",borderRadius:"7px",
    fontSize:sm?11:12.5,fontWeight:600,letterSpacing:".025em",
    opacity:disabled?.45:1,display:"inline-flex",alignItems:"center",gap:6,
    transition:"all .15s",width:block?"100%":"auto",justifyContent:block?"center":"flex-start",...sx}}
    onMouseEnter={e=>{if(!disabled)e.currentTarget.style.opacity=".85"}}
    onMouseLeave={e=>{if(!disabled)e.currentTarget.style.opacity="1"}}>
    {children}
  </button>;
}
const Lbl=({c,sx={}})=><div style={{fontSize:10.5,fontWeight:600,letterSpacing:".07em",textTransform:"uppercase",color:"var(--muted)",marginBottom:4,...sx}}>{c}</div>;
const F=({label,children,span,style:sx={}})=><div style={{display:"flex",flexDirection:"column",gridColumn:span?`span ${span}`:undefined,...sx}}>{label&&<Lbl c={label}/>}{children}</div>;
const Card=({children,style:sx={}})=><div style={{background:"var(--card)",border:"1px solid var(--border)",borderRadius:10,padding:18,boxShadow:"var(--sh)",...sx}}>{children}</div>;
const Badge=({children,color="var(--brass)"})=><span style={{background:color+"18",color,border:`1px solid ${color}30`,borderRadius:20,padding:"2px 9px",fontSize:10.5,fontWeight:600}}>{children}</span>;
const Tag=({children,bg,cl})=><span style={{background:bg||"var(--surface)",color:cl||"var(--muted)",borderRadius:4,padding:"2px 7px",fontSize:10,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase"}}>{children}</span>;

const MetricTile=({label,value,sub,color="#b8852a",accent})=>(
  <div style={{background:accent?color:color+"0e",border:`1px solid ${color}${accent?"":"28"}`,borderRadius:8,padding:"10px 14px",flex:1,minWidth:90}}>
    <div style={{fontSize:9.5,color:accent?"rgba(255,255,255,.7)":color,textTransform:"uppercase",letterSpacing:".07em",fontWeight:600,marginBottom:3}}>{label}</div>
    <div style={{fontFamily:"var(--fh)",fontWeight:700,color:accent?"#fff":color,fontSize:18,lineHeight:1.1}}>{value}</div>
    {sub&&<div style={{fontSize:10,color:accent?"rgba(255,255,255,.6)":color,opacity:.8,marginTop:3}}>{sub}</div>}
  </div>
);

/* ═══ SIDEBAR ══════════════════════════════════════════════════════════ */
const SIDEBAR_NAV=[
  {id:"dashboard", icon:"◈",  label:"Dashboard"},
  {id:"builder",   icon:"⬡",  label:"BOQ Builder"},
  {id:"modules",   icon:"◼",  label:"Module Library"},
  {id:"history",   icon:"⊞",  label:"Quotations"},
  {id:"settings",  icon:"⚙",  label:"Settings"},
];

function Sidebar({nav,setNav,plan,setScreen}){
  const p=PLANS.find(x=>x.id===plan)||PLANS[0];
  return (
    <div style={{width:220,background:var_("--dark"),height:"100vh",position:"fixed",top:0,left:0,display:"flex",flexDirection:"column",zIndex:50}}>
      <div style={{padding:"22px 20px 18px",borderBottom:"1px solid rgba(255,255,255,.08)"}}>
        <div style={{fontFamily:"var(--fh)",fontSize:22,fontWeight:700,color:"var(--brass3)",letterSpacing:"-.01em",lineHeight:1}}>InteriorPro</div>
        <div style={{fontSize:10,color:"rgba(255,255,255,.35)",marginTop:4,letterSpacing:".05em"}}>QUOTATION STUDIO</div>
      </div>
      <nav style={{flex:1,padding:"14px 12px",overflowY:"auto"}}>
        {SIDEBAR_NAV.map(item=>(
          <button key={item.id} onClick={()=>setNav(item.id)} style={{
            width:"100%",textAlign:"left",background:nav===item.id?"rgba(184,133,42,.18)":"transparent",
            color:nav===item.id?"var(--brass3)":"rgba(255,255,255,.5)",
            border:nav===item.id?"1px solid rgba(184,133,42,.25)":"1px solid transparent",
            borderRadius:8,padding:"9px 14px",fontSize:13,fontFamily:"var(--fb)",fontWeight:nav===item.id?600:400,
            cursor:"pointer",display:"flex",alignItems:"center",gap:10,marginBottom:3,transition:"all .15s"}}>
            <span style={{fontSize:14,opacity:.8}}>{item.icon}</span>
            {item.label}
          </button>
        ))}
        <div style={{height:1,background:"rgba(255,255,255,.08)",margin:"12px 0"}}/>
        {/* Module shortcuts */}
        <div style={{fontSize:9.5,color:"rgba(255,255,255,.25)",letterSpacing:".08em",textTransform:"uppercase",padding:"0 14px",marginBottom:8}}>Quick Add</div>
        {Object.values(MODULE_CATALOG).map(mod=>{
          const locked=!p.modules.includes(mod.category);
          return (
            <button key={mod.id} onClick={()=>!locked&&setNav("builder")} style={{
              width:"100%",textAlign:"left",background:"transparent",
              color:locked?"rgba(255,255,255,.2)":"rgba(255,255,255,.45)",
              border:"none",borderRadius:6,padding:"6px 14px",fontSize:11.5,
              fontFamily:"var(--fb)",cursor:locked?"default":"pointer",
              display:"flex",alignItems:"center",gap:8,marginBottom:1,transition:"color .15s"}}>
              <span style={{fontSize:11,opacity:.7}}>{mod.icon}</span>
              {mod.label}
              {locked&&<span style={{marginLeft:"auto",fontSize:8.5,color:"rgba(255,255,255,.2)",border:"1px solid rgba(255,255,255,.1)",borderRadius:3,padding:"1px 5px"}}>LOCKED</span>}
            </button>
          );
        })}
      </nav>
      {/* Plan badge */}
      <div style={{padding:"14px 16px",borderTop:"1px solid rgba(255,255,255,.08)"}}>
        <div style={{background:"rgba(184,133,42,.15)",border:"1px solid rgba(184,133,42,.25)",borderRadius:8,padding:"10px 12px",cursor:"pointer"}} onClick={()=>setScreen("pricing")}>
          <div style={{fontSize:10,color:"rgba(255,255,255,.4)",letterSpacing:".06em",textTransform:"uppercase"}}>Current Plan</div>
          <div style={{fontSize:13,fontWeight:700,color:"var(--brass3)",marginTop:2}}>{p.name}</div>
          <div style={{fontSize:10,color:"rgba(255,255,255,.35)",marginTop:2}}>₹{fmt(p.price)}/month</div>
          <div style={{marginTop:8}}><div style={{height:3,background:"rgba(255,255,255,.1)",borderRadius:2}}><div style={{height:"100%",width:p.id==="starter"?"30%":p.id==="professional"?"65%":"100%",background:"var(--brass2)",borderRadius:2}}/></div></div>
          <div style={{fontSize:10,color:"var(--brass3)",marginTop:5,fontWeight:500}}>⬆ Upgrade Plan</div>
        </div>
      </div>
    </div>
  );
}

const var_=(v)=>`var(${v})`;

/* ═══ PRICING SCREEN ══════════════════════════════════════════════════ */
function PricingScreen({currentPlan,onSelect,onBack}){
  const [billing,setBilling]=useState("monthly");
  return (
    <div className="fi" style={{minHeight:"100vh",background:"var(--dark)",display:"flex",flexDirection:"column",alignItems:"center",padding:"40px 24px 60px"}}>
      {onBack&&<div style={{width:"100%",maxWidth:1100,marginBottom:24}}><Btn v="ghost" sm onClick={onBack} style={{color:"rgba(255,255,255,.5)",border:"1px solid rgba(255,255,255,.1)"}}>← Back to App</Btn></div>}
      <div style={{textAlign:"center",marginBottom:48}}>
        <div style={{display:"inline-block",background:"rgba(184,133,42,.15)",border:"1px solid rgba(184,133,42,.3)",borderRadius:20,padding:"4px 14px",fontSize:11,color:"var(--brass3)",letterSpacing:".06em",marginBottom:16}}>SUBSCRIPTION PLANS</div>
        <div style={{fontFamily:"var(--fh)",fontSize:44,fontWeight:700,color:"#fff",lineHeight:1.1,marginBottom:12}}>
          Choose your<br/><span style={{color:"var(--brass3)",fontStyle:"italic"}}>studio plan</span>
        </div>
        <div style={{fontSize:14,color:"rgba(255,255,255,.45)",maxWidth:480,margin:"0 auto"}}>
          Built for interior designers, modular kitchen studios, and furniture companies across India.
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10,justifyContent:"center",marginTop:20}}>
          {["monthly","annual"].map(b=>(
            <button key={b} onClick={()=>setBilling(b)} style={{background:billing===b?"var(--brass)":"transparent",color:billing===b?"#1a1208":"rgba(255,255,255,.4)",border:"1px solid rgba(255,255,255,.15)",borderRadius:20,padding:"6px 16px",fontSize:11.5,fontWeight:600,cursor:"pointer",letterSpacing:".03em",transition:"all .2s"}}>
              {b==="monthly"?"Monthly":"Annual (save 20%)"}
            </button>
          ))}
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:20,maxWidth:1100,width:"100%"}}>
        {PLANS.map((plan,pi)=>{
          const price=billing==="annual"?Math.round(plan.price*.8):plan.price;
          const isCurrent=plan.id===currentPlan;
          return (
            <div key={plan.id} className="fu" style={{
              background:plan.popular?"linear-gradient(135deg,#2a1f08,#3a2c10)":"rgba(255,255,255,.04)",
              border:`1.5px solid ${plan.popular?"rgba(184,133,42,.5)":"rgba(255,255,255,.1)"}`,
              borderRadius:14,padding:"28px 24px",position:"relative",
              boxShadow:plan.popular?"0 8px 40px rgba(184,133,42,.25)":"none",
              animationDelay:`${pi*.08}s`,opacity:0}}>
              {plan.popular&&<div style={{position:"absolute",top:-12,left:"50%",transform:"translateX(-50%)",background:"var(--brass)",color:"#1a1208",fontSize:10.5,fontWeight:700,padding:"4px 14px",borderRadius:20,letterSpacing:".05em"}}>MOST POPULAR</div>}
              {isCurrent&&<div style={{position:"absolute",top:-12,right:20,background:"var(--green)",color:"#fff",fontSize:10,fontWeight:700,padding:"4px 10px",borderRadius:20,letterSpacing:".05em"}}>CURRENT</div>}
              <div style={{fontSize:11,color:"rgba(255,255,255,.4)",letterSpacing:".08em",textTransform:"uppercase",marginBottom:6}}>{plan.tag}</div>
              <div style={{fontFamily:"var(--fh)",fontSize:26,fontWeight:700,color:"#fff"}}>{plan.name}</div>
              <div style={{margin:"16px 0",borderTop:"1px solid rgba(255,255,255,.08)",paddingTop:16}}>
                <span style={{fontFamily:"var(--fm)",fontSize:38,fontWeight:500,color:plan.popular?"var(--brass3)":"#fff"}}>₹{fmt(price)}</span>
                <span style={{fontSize:12,color:"rgba(255,255,255,.35)",marginLeft:4}}>/{billing==="annual"?"mo (billed yearly":"month"}{billing==="annual"?")":("]".replace("]",""))}</span>
              </div>
              <div style={{fontSize:12,color:"rgba(255,255,255,.45)",marginBottom:20}}>
                {plan.quotes===999?"Unlimited":plan.quotes} quotes/mo · {plan.team} seat{plan.team>1?"s":""}
              </div>
              <div style={{marginBottom:24}}>
                {plan.features.map(f=>(
                  <div key={f} style={{display:"flex",alignItems:"flex-start",gap:8,marginBottom:9,fontSize:12.5,color:"rgba(255,255,255,.75)"}}>
                    <span style={{color:"var(--brass3)",flexShrink:0,marginTop:1}}>✓</span>{f}
                  </div>
                ))}
                {plan.locked.map(f=>(
                  <div key={f} style={{display:"flex",alignItems:"flex-start",gap:8,marginBottom:9,fontSize:12,color:"rgba(255,255,255,.25)"}}>
                    <span style={{flexShrink:0}}>—</span>{f.replace(/_/g," ")}
                  </div>
                ))}
              </div>
              <button onClick={()=>onSelect(plan.id)} style={{
                width:"100%",padding:"12px",borderRadius:8,fontSize:13,fontWeight:600,
                background:isCurrent?"transparent":plan.popular?"var(--brass)":"rgba(255,255,255,.1)",
                color:isCurrent?"rgba(255,255,255,.5)":plan.popular?"#1a1208":"#fff",
                border:isCurrent?"1px solid rgba(255,255,255,.15)":"none",
                cursor:isCurrent?"default":"pointer",letterSpacing:".02em",transition:"all .2s"}}
                onMouseEnter={e=>{if(!isCurrent)e.currentTarget.style.opacity=".85"}}
                onMouseLeave={e=>{e.currentTarget.style.opacity="1"}}>
                {isCurrent?"Current Plan":`Get ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
      <div style={{marginTop:40,fontSize:12,color:"rgba(255,255,255,.25)",textAlign:"center"}}>
        All plans include GST @ 18% · Cancel anytime · Data stored securely in India<br/>
        <span style={{color:"var(--brass3)",opacity:.7}}>Need custom pricing for large teams? </span>
        <span style={{color:"rgba(255,255,255,.45)"}}>Contact enterprise@interiorpro.in</span>
      </div>
    </div>
  );
}

/* ═══ PLAN GATE ════════════════════════════════════════════════════════ */
function PlanGate({plan,required,children,onUpgrade}){
  const p=PLANS.find(x=>x.id===plan)||PLANS[0];
  const allowed=p.modules.includes(required);
  if(allowed) return children;
  const next=PLANS.find(x=>x.modules.includes(required));
  return (
    <div style={{background:"var(--surface)",border:"2px dashed var(--border)",borderRadius:10,padding:"28px 24px",textAlign:"center"}}>
      <div style={{fontSize:28,marginBottom:8}}>🔒</div>
      <div style={{fontFamily:"var(--fh)",fontSize:16,fontWeight:600,marginBottom:6}}>Module Locked</div>
      <div style={{fontSize:12.5,color:"var(--muted)",marginBottom:16}}>
        {next?.name||"Professional"} plan or higher includes this module.
      </div>
      <Btn v="primary" onClick={onUpgrade}>Upgrade to {next?.name||"Professional"} →</Btn>
    </div>
  );
}

/* ═══ SHAPE THUMB ══════════════════════════════════════════════════════ */
function ShapeThumb({sid,active,onClick}){
  const p=KITCHEN_SHAPES[sid],pts=buildPath(p.segs);
  const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y);
  const mnX=Math.min(...xs),mxX=Math.max(...xs),mnY=Math.min(...ys),mxY=Math.max(...ys);
  const W=50,H=38,pad=8,rX=mxX-mnX||.1,rY=mxY-mnY||.1;
  const sc=Math.min((W-pad*2)/rX,(H-pad*2)/rY);
  const ox=(W-rX*sc)/2-mnX*sc,oy=(H-rY*sc)/2-mnY*sc;
  const mp=pts.map(q=>({x:ox+q.x*sc,y:oy+q.y*sc}));
  const d=mp.map((q,i)=>`${i===0?"M":"L"} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" ");
  const col=active?"var(--brass)":"var(--muted)";
  return <div onClick={onClick} title={p.label} style={{width:74,border:`1.5px solid ${active?"var(--brass)":"var(--border)"}`,borderRadius:7,padding:"5px 3px 4px",background:active?"rgba(184,133,42,.08)":"var(--surface)",cursor:"pointer",textAlign:"center",transition:"all .15s",userSelect:"none"}}>
    <svg width={W} height={H}><path d={d} fill="none" stroke={col} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>{mp.map((q,i)=><circle key={i} cx={q.x} cy={q.y} r="2.4" fill={col}/>)}</svg>
    <div style={{fontSize:8.5,fontWeight:600,color:col,letterSpacing:".03em"}}>{p.label}</div>
  </div>;
}

/* ═══ PLAN VIEW ════════════════════════════════════════════════════════ */
function PlanCanvas({segs,color,W=280,H=190}){
  if(!segs?.length)return null;
  const pts=buildPath(segs);
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const mnX=Math.min(...xs),mxX=Math.max(...xs),mnY=Math.min(...ys),mxY=Math.max(...ys);
  const pad=38,rX=mxX-mnX||.01,rY=mxY-mnY||.01;
  const sc=Math.min((W-pad*2)/rX,(H-pad*2)/rY,55);
  const ox=(W-rX*sc)/2-mnX*sc,oy=(H-rY*sc)/2-mnY*sc;
  const mp=pts.map(p=>({x:ox+p.x*sc,y:oy+p.y*sc}));
  const pid=`pv${W}${color.replace(/[^a-f0-9]/gi,"")}`;
  return <svg width={W} height={H} style={{display:"block",borderRadius:8,background:"#100e08"}}>
    <defs><pattern id={pid} width="18" height="18" patternUnits="userSpaceOnUse"><path d="M 18 0 L 0 0 0 18" fill="none" stroke="#1a1610" strokeWidth=".5"/></pattern></defs>
    <rect width={W} height={H} fill={`url(#${pid})`}/>
    {segs.map((seg,i)=>{
      const a=mp[i],b=mp[i+1];if(!b)return null;
      const dx=b.x-a.x,dy=b.y-a.y,l=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/l,ny=dx/l,dep=0.5*sc;
      const poly=[a,b,{x:b.x+nx*dep,y:b.y+ny*dep},{x:a.x+nx*dep,y:a.y+ny*dep}].map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      return <g key={i}><polygon points={poly} fill={color} opacity=".1"/><polygon points={poly} fill="none" stroke={color} strokeWidth="1.3" opacity=".6"/><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth="2.2" opacity=".85"/><rect x={mx-14} y={my-5} width={28} height={10} rx="2" fill="#100e08" opacity=".9"/><text x={mx} y={my+2.5} textAnchor="middle" fill={color} fontSize="7.5" fontFamily="monospace">{(seg.len/1000).toFixed(1)}m</text></g>;
    })}
    {mp.map((p,i)=><g key={i}><rect x={p.x-4} y={p.y-4} width={8} height={8} rx="2" fill={color} opacity=".8"/><rect x={p.x-2} y={p.y-2} width={4} height={4} rx="1" fill="#100e08" opacity=".8"/></g>)}
  </svg>;
}

/* ═══ ZONE CARD ════════════════════════════════════════════════════════ */
function ZoneCard({zone,index,onChange,onRemove,defRates,plan,onUpgrade}){
  const mod=MODULE_CATALOG[zone.moduleType]||MODULE_CATALOG.kitchen;
  const color=PAL[index%PAL.length];
  const [tab,setTab]=useState("dims");
  const c=calcZone(zone,defRates);
  const planObj=PLANS.find(x=>x.id===plan)||PLANS[0];
  const isLocked=!planObj.modules.includes(mod.category);

  const setShape=sid=>onChange({...zone,shapeType:sid,segs:KITCHEN_SHAPES[sid].segs.map(s=>({...s}))});
  const updSeg=(i,d)=>onChange({...zone,segs:zone.segs.map((s,j)=>j===i?d:s)});
  const addSeg=()=>onChange({...zone,shapeType:"custom",segs:[...zone.segs,{id:rndId(),label:`Run ${zone.segs.length+1}`,len:2400,dir:0}]});
  const rmSeg=i=>{if(zone.segs.length<=1)return;onChange({...zone,segs:zone.segs.filter((_,j)=>j!==i)});};

  const isPerUnit=mod.unit==="unit";
  const isStorage=mod.category==="storage";
  const isKitchen=zone.moduleType==="kitchen";
  const isWardrobe=zone.moduleType==="wardrobe";

  const TABS_KIT=[["dims","📐 Dimensions"],["layout","🗺 Layout"],["mat","🎨 Materials"]];
  const TABS_WRB=[["dims","📐 Dimensions"],["mat","🎨 Materials"]];
  const TABS_STR=[["dims","📐 Dimensions"],["mat","🎨 Materials"]];
  const tabs=isKitchen?TABS_KIT:isWardrobe?TABS_WRB:TABS_STR;

  if(isLocked) return (
    <div className="fu" style={{background:"var(--card)",border:"1.5px dashed var(--border)",borderRadius:10,marginBottom:10,overflow:"hidden",opacity:.7}}>
      <div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 16px"}}>
        <span style={{fontSize:20}}>{mod.icon}</span>
        <div style={{flex:1}}>
          <div style={{fontWeight:600,fontSize:14}}>{zone.location||mod.label}</div>
          <div style={{fontSize:11,color:"var(--muted)"}}>🔒 Locked — requires Professional plan or higher</div>
        </div>
        <Btn v="primary" sm onClick={onUpgrade}>Upgrade</Btn>
        <button onClick={onRemove} style={{background:"none",border:"none",color:"var(--muted)",fontSize:16,padding:"4px"}}>✕</button>
      </div>
    </div>
  );

  return (
    <div className="fu" style={{background:"var(--card)",border:"1px solid var(--border)",borderLeft:`3px solid ${color}`,borderRadius:10,marginBottom:10,overflow:"hidden",boxShadow:"var(--sh)"}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"center",gap:10,padding:"11px 16px",background:"var(--warm)",borderBottom:zone.expanded?"1px solid var(--border)":"none",cursor:"pointer"}} onClick={()=>onChange({...zone,expanded:!zone.expanded})}>
        <div style={{width:32,height:32,borderRadius:7,background:color+"18",border:`1.5px solid ${color}38`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}>{mod.icon}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
            <span style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15}}>{zone.location||`${mod.label} ${index+1}`}</span>
            <Badge color={color}>{mod.label}</Badge>
            {isKitchen&&<><Badge color="var(--muted)">{zone.baseFt||0}ft base</Badge><Badge color="var(--muted)">{zone.wallFt||0}ft wall</Badge></>}
            {isWardrobe&&<><Badge color="var(--muted)">{zone.widthFt||0}ft wide</Badge><Badge color="var(--muted)">{zone.doorType}</Badge></>}
            {isStorage&&<Badge color="var(--muted)">{isPerUnit?`${zone.unitCount||1} unit(s)`:`${zone.widthFt||0} ft`}</Badge>}
          </div>
          <div style={{fontSize:10.5,color:"var(--muted)",marginTop:2}}>{c.car?.tag} · {c.fin?.tag} · {c.hw?.tag}</div>
        </div>
        <div style={{textAlign:"right",marginRight:10,flexShrink:0}}>
          <div style={{fontFamily:"var(--fh)",fontWeight:700,color:color,fontSize:17}}>₹{fmt(c.subtotal)}</div>
          <div style={{fontSize:9.5,color:"var(--muted)"}}>excl. GST</div>
        </div>
        <button onClick={e=>{e.stopPropagation();onRemove();}} style={{background:"none",border:"1px solid var(--border)",color:"var(--red)",borderRadius:6,padding:"4px 8px",fontSize:11,flexShrink:0}}>✕</button>
        <span style={{color:"var(--muted)",fontSize:11,flexShrink:0}}>{zone.expanded?"▲":"▼"}</span>
      </div>

      {zone.expanded&&(
        <div style={{padding:16}}>
          <div style={{marginBottom:12}}><F label="Location / Zone Name"><input value={zone.location} onChange={e=>onChange({...zone,location:e.target.value})} placeholder={`e.g. ${mod.label} — Master Bedroom`}/></F></div>
          <div style={{display:"flex",gap:0,borderBottom:"1px solid var(--border)",marginBottom:14}}>
            {tabs.map(([t,lbl])=>(
              <button key={t} onClick={()=>setTab(t)} style={{background:tab===t?color+"12":"transparent",border:"none",borderBottom:`2px solid ${tab===t?color:"transparent"}`,color:tab===t?color:"var(--muted)",padding:"7px 16px",fontSize:12,fontWeight:600,fontFamily:"var(--fb)",cursor:"pointer",transition:"all .15s",borderRadius:"4px 4px 0 0"}}>
                {lbl}
              </button>
            ))}
          </div>

          {/* ── KITCHEN DIMS ── */}
          {isKitchen&&tab==="dims"&&(
            <div className="si">
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:14}}>
                <F label="Base Cabinet ft"><input type="number" min="0" step="0.5" value={zone.baseFt} onChange={e=>onChange({...zone,baseFt:e.target.value})}/><div style={{fontSize:9,color:"var(--muted)",marginTop:2,textAlign:"right"}}>{ftToMm(zone.baseFt||0)} mm</div></F>
                <F label="Wall Cabinet ft"><input type="number" min="0" step="0.5" value={zone.wallFt} onChange={e=>onChange({...zone,wallFt:e.target.value})}/><div style={{fontSize:9,color:"var(--muted)",marginTop:2,textAlign:"right"}}>{ftToMm(zone.wallFt||0)} mm</div></F>
                <F label="Tall Units"><input type="number" min="0" value={zone.tallCount} onChange={e=>onChange({...zone,tallCount:e.target.value})}/><div style={{fontSize:9,color:"var(--muted)",marginTop:2,textAlign:"right"}}>@ 7ft each</div></F>
                <F label="Loft ft"><input type="number" min="0" step="0.5" value={zone.loftFt} onChange={e=>onChange({...zone,loftFt:e.target.value})}/></F>
                <F label="Drawer Units"><input type="number" min="0" value={zone.drawerCount} onChange={e=>onChange({...zone,drawerCount:e.target.value})}/></F>
              </div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
                {(zone.baseFt>0)&&<MetricTile label="Base" value={`₹${fmt(c.base)}`} sub={`${zone.baseFt}ft`} color={color}/>}
                {(zone.wallFt>0)&&<MetricTile label="Wall" value={`₹${fmt(c.wall)}`} sub={`${zone.wallFt}ft`} color={color}/>}
                {(zone.tallCount>0)&&<MetricTile label="Tall" value={`₹${fmt(c.tall)}`} sub={`${zone.tallCount} units`} color={color}/>}
                {(zone.loftFt>0)&&<MetricTile label="Loft" value={`₹${fmt(c.loft)}`} sub={`${zone.loftFt}ft`} color={color}/>}
                {(zone.drawerCount>0)&&<MetricTile label="Drawers" value={`₹${fmt(c.drawers)}`} sub={`${zone.drawerCount} units`} color={color}/>}
                <MetricTile label="Total" value={`₹${fmt(c.subtotal)}`} sub="excl. GST" color={color} accent/>
              </div>
              <details><summary style={{fontSize:11,color:"var(--muted)",cursor:"pointer",padding:"6px 0",userSelect:"none"}}>⚙ Custom rate overrides (leave blank for Module Library rates)</summary>
                <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8,marginTop:8,padding:12,background:"var(--surface)",borderRadius:8,border:"1px solid var(--border)"}}>
                  <F label="Base ₹/ft"><input type="number" value={zone.customBaseRate} onChange={e=>onChange({...zone,customBaseRate:e.target.value})} placeholder={`₹${defRates.base}`}/></F>
                  <F label="Wall ₹/ft"><input type="number" value={zone.customWallRate} onChange={e=>onChange({...zone,customWallRate:e.target.value})} placeholder={`₹${defRates.wall}`}/></F>
                  <F label="Tall ₹/unit"><input type="number" value={zone.customTallRate} onChange={e=>onChange({...zone,customTallRate:e.target.value})} placeholder={`₹${defRates.tall}`}/></F>
                  <F label="Loft ₹/ft"><input type="number" value={zone.customLoftRate} onChange={e=>onChange({...zone,customLoftRate:e.target.value})} placeholder={`₹${defRates.loft}`}/></F>
                  <F label="Drawer ₹/unit"><input type="number" value={zone.customDrawRate} onChange={e=>onChange({...zone,customDrawRate:e.target.value})} placeholder={`₹${defRates.drawer}`}/></F>
                </div>
              </details>
            </div>
          )}

          {/* ── WARDROBE DIMS ── */}
          {isWardrobe&&tab==="dims"&&(
            <div className="si">
              <div style={{marginBottom:14}}>
                <Lbl c="Door Type"/>
                <div style={{display:"flex",gap:10}}>
                  {WARDROBE_DOOR_TYPES.map(dt=>(
                    <div key={dt.id} onClick={()=>onChange({...zone,doorType:dt.id})} style={{padding:"10px 16px",border:`1.5px solid ${zone.doorType===dt.id?"var(--brass)":"var(--border)"}`,borderRadius:8,cursor:"pointer",background:zone.doorType===dt.id?"rgba(184,133,42,.08)":"var(--surface)",transition:"all .15s",userSelect:"none"}}>
                      <div style={{fontSize:18,textAlign:"center",marginBottom:4}}>{dt.icon}</div>
                      <div style={{fontSize:10.5,fontWeight:600,color:zone.doorType===dt.id?"var(--brass)":"var(--muted)",textAlign:"center"}}>{dt.name}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:12}}>
                <F label="Width (ft)"><input type="number" min="2" step="0.5" value={zone.widthFt} onChange={e=>onChange({...zone,widthFt:e.target.value})}/><div style={{fontSize:9,color:"var(--muted)",marginTop:2,textAlign:"right"}}>{ftToMm(zone.widthFt||0)} mm</div></F>
                <F label="Height"><select value={zone.height} onChange={e=>onChange({...zone,height:e.target.value})}>{WARDROBE_HTS.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}</select></F>
                <F label="Internal Layout"><select value={zone.internalLayout} onChange={e=>onChange({...zone,internalLayout:e.target.value})}>{WARDROBE_LAYOUTS.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></F>
                <F label="Loft Add-on"><label style={{display:"flex",alignItems:"center",gap:8,marginTop:6,cursor:"pointer"}}><input type="checkbox" checked={zone.hasLoft} onChange={e=>onChange({...zone,hasLoft:e.target.checked})} style={{width:15,height:15,accentColor:"var(--brass)"}}/><span style={{fontSize:12.5}}>Include loft</span></label></F>
              </div>
              <div style={{marginBottom:12}}><F label="Custom Rate ₹/ft (optional)"><input type="number" value={zone.customRate} onChange={e=>onChange({...zone,customRate:e.target.value})} placeholder={`Default ₹${defRates[`wrb_${zone.doorType}`]||1700}/ft`}/></F></div>
              <div style={{display:"flex",gap:8}}>
                <MetricTile label="Wardrobe Body" value={`₹${fmt(c.body)}`} sub={`${zone.widthFt}ft × ${WARDROBE_HTS.find(h=>h.id===zone.height)?.h||7}ft`} color={color}/>
                {zone.hasLoft&&<MetricTile label="Loft" value={`₹${fmt(c.loft)}`} sub={`${zone.widthFt}ft`} color={color}/>}
                <MetricTile label="Total" value={`₹${fmt(c.subtotal)}`} sub="excl. GST" color={color} accent/>
              </div>
            </div>
          )}

          {/* ── STORAGE DIMS ── */}
          {isStorage&&tab==="dims"&&(
            <div className="si">
              {STORAGE_SPECS[zone.moduleType]&&(
                <div style={{padding:"10px 14px",background:color+"0d",border:`1px solid ${color}22`,borderRadius:8,marginBottom:12,fontSize:12,color:"var(--text)"}}>
                  <strong>{STORAGE_SPECS[zone.moduleType].label}:</strong> {STORAGE_SPECS[zone.moduleType].desc}
                </div>
              )}
              <div style={{display:"grid",gridTemplateColumns:isPerUnit?"1fr 1fr":"1fr 1fr 1fr",gap:10,marginBottom:12}}>
                {isPerUnit?(
                  <F label="Number of Units">
                    <input type="number" min="1" value={zone.unitCount} onChange={e=>onChange({...zone,unitCount:e.target.value})}/>
                  </F>
                ):(
                  <F label="Width / Running Length (ft)">
                    <input type="number" min="0" step="0.5" value={zone.widthFt} onChange={e=>onChange({...zone,widthFt:e.target.value})}/>
                    <div style={{fontSize:9,color:"var(--muted)",marginTop:2,textAlign:"right"}}>{ftToMm(zone.widthFt||0)} mm</div>
                  </F>
                )}
                {STORAGE_SPECS[zone.moduleType]&&(
                  <F label="Height">
                    <select value={zone.heightOpt} onChange={e=>onChange({...zone,heightOpt:e.target.value})}>
                      <option value="">Select height</option>
                      {STORAGE_SPECS[zone.moduleType].heightOpts.map(h=><option key={h} value={h}>{h}</option>)}
                    </select>
                  </F>
                )}
                {STORAGE_SPECS[zone.moduleType]&&(
                  <F label="Depth">
                    <select value={zone.depthOpt} onChange={e=>onChange({...zone,depthOpt:e.target.value})}>
                      <option value="">Select depth</option>
                      {STORAGE_SPECS[zone.moduleType].depthOpts.map(d=><option key={d} value={d}>{d}</option>)}
                    </select>
                  </F>
                )}
              </div>
              <div style={{marginBottom:12}}><F label={`Custom Rate ₹/${isPerUnit?"unit":"ft"} (optional)`}><input type="number" value={zone.customRate} onChange={e=>onChange({...zone,customRate:e.target.value})} placeholder={`Default ₹${defRates[zone.moduleType]||mod.defaultRate}/${isPerUnit?"unit":"ft"}`}/></F></div>
              <div style={{display:"flex",gap:8}}>
                <MetricTile label={isPerUnit?"Units":"Running Length"} value={isPerUnit?`${zone.unitCount||1} unit(s)`:`${zone.widthFt||0} ft`} sub={isPerUnit?`@ ₹${defRates[zone.moduleType]||mod.defaultRate}/unit`:`@ ₹${zone.customRate||defRates[zone.moduleType]||mod.defaultRate}/ft`} color={color}/>
                <MetricTile label="Material Mult" value={`${(c.M||1).toFixed(2)}×`} sub={`${c.car?.tag}·${c.fin?.tag}·${c.hw?.tag}`} color={color}/>
                <MetricTile label="Total" value={`₹${fmt(c.subtotal)}`} sub="excl. GST" color={color} accent/>
              </div>
            </div>
          )}

          {/* ── LAYOUT (Kitchen only) ── */}
          {isKitchen&&tab==="layout"&&(
            <div className="si">
              <Lbl c="Kitchen Shape"/>
              <div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:10}}>
                {Object.keys(KITCHEN_SHAPES).map(sid=><ShapeThumb key={sid} sid={sid} active={zone.shapeType===sid} onClick={()=>setShape(sid)}/>)}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}><Lbl c="Runs"/><Btn v="light" sm onClick={addSeg}>+ Add Run</Btn></div>
                  {zone.segs.map((seg,i)=>(
                    <div key={i} style={{display:"grid",gridTemplateColumns:"18px 1fr 72px 1fr 22px",gap:6,alignItems:"end",background:"var(--surface)",borderRadius:6,padding:"7px 9px",marginBottom:6,border:"1px solid var(--border)"}}>
                      <div style={{width:16,height:16,borderRadius:3,background:color+"20",display:"flex",alignItems:"center",justifyContent:"center",fontSize:8,fontWeight:800,color}}>{seg.id}</div>
                      <F label="Label"><input value={seg.label} onChange={e=>updSeg(i,{...seg,label:e.target.value})}/></F>
                      <F label="mm"><input type="number" min="300" step="50" value={seg.len} onChange={e=>updSeg(i,{...seg,len:parseFloat(e.target.value)||0})}/></F>
                      <F label="Direction"><select value={[0,90,180,270].includes(seg.dir)?seg.dir:-1} onChange={e=>{const v=parseInt(e.target.value);if(v!==-1)updSeg(i,{...seg,dir:v});}}><option value={0}>→ Right</option><option value={90}>↓ Down</option><option value={180}>← Left</option><option value={270}>↑ Up</option><option value={-1}>Custom</option></select></F>
                      <button onClick={()=>rmSeg(i)} disabled={zone.segs.length<=1} style={{background:"none",border:"1px solid var(--border)",color:"var(--red)",borderRadius:4,padding:"3px",height:24,opacity:zone.segs.length<=1?.3:1}}>✕</button>
                    </div>
                  ))}
                </div>
                <div><Lbl c="Live Plan View"/><PlanCanvas segs={zone.segs} color={color} W={280} H={190}/></div>
              </div>
            </div>
          )}

          {/* ── MATERIALS ── */}
          {tab==="mat"&&(
            <div className="si">
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:12}}>
                <F label="Carcass"><select value={zone.carcass} onChange={e=>onChange({...zone,carcass:e.target.value})}>{CARCASS.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></F>
                <F label="Shutter Finish"><select value={zone.finish} onChange={e=>onChange({...zone,finish:e.target.value})}>{FINISH.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></F>
                <F label="Hardware"><select value={zone.hardware} onChange={e=>onChange({...zone,hardware:e.target.value})}>{HARDWARE.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}</select></F>
              </div>
              <div style={{padding:"10px 14px",background:"var(--surface)",borderRadius:8,border:"1px solid var(--border)",fontSize:11.5}}>
                <span style={{color:"var(--muted)"}}>Combined multiplier: </span>
                <strong style={{color:color,fontSize:13}}>{(c.M||1).toFixed(3)}×</strong>
                <span style={{color:"var(--muted)",marginLeft:10}}>{c.car?.tag} ({c.car?.mult}×) × {c.fin?.tag} ({c.fin?.mult}×) × {c.hw?.tag} ({c.hw?.mult}×)</span>
              </div>
              <div style={{marginTop:10}}><F label="Notes / Special Instructions"><input value={zone.notes} onChange={e=>onChange({...zone,notes:e.target.value})} placeholder="Colour code, brand preference, site notes…"/></F></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══ OPTIONAL PANEL ═══════════════════════════════════════════════════ */
function OptionalPanel({items,onChange}){
  const [cat,setCat]=useState("appliance");
  const catOpts=OPTIONALS.filter(x=>x.cat===cat);
  const upd=(id,d)=>onChange(items.map(x=>x.id===id?d:x));
  const del=(id)=>onChange(items.filter(x=>x.id!==id));
  return (
    <Card style={{marginBottom:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
        <div>
          <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:16}}>Optional Items & Accessories</div>
          <div style={{fontSize:11.5,color:"var(--muted)",marginTop:2}}>Chimney · Hob · Sink · LED · Tandem Drawers · Pull-outs · Mirrors · Civil</div>
        </div>
        <Badge color="var(--teak)">{items.length} items</Badge>
      </div>
      {/* Quick add */}
      <div style={{display:"flex",gap:8,alignItems:"flex-end",marginBottom:12,padding:"10px 12px",background:"var(--surface)",borderRadius:8,border:"1px solid var(--border)"}}>
        <F label="Category" style={{flex:"0 0 130px"}}><select value={cat} onChange={e=>setCat(e.target.value)}>{OPT_CATS.map(c=><option key={c} value={c}>{OPT_CAT_LABELS[c]}</option>)}</select></F>
        <F label="Item" style={{flex:1}}><select id="opt-sel">{catOpts.map(o=><option key={o.id} value={o.id}>{o.name} — ₹{fmt(o.rate)}/{o.unit}</option>)}</select></F>
        <Btn v="primary" sm onClick={()=>{const s=document.getElementById("opt-sel");if(s)onChange([...items,mkOpt(s.value)]);}}>+ Add</Btn>
      </div>
      {items.length===0?(
        <div style={{border:"2px dashed var(--border)",borderRadius:8,padding:"18px",textAlign:"center",color:"var(--muted)",fontSize:12}}>No items yet — use the quick-add above</div>
      ):(
        OPT_CATS.map(oc=>{
          const grp=items.filter(x=>{const c=OPTIONALS.find(o=>o.id===x.catalogId);return c?.cat===oc;});
          if(!grp.length)return null;
          return <div key={oc} style={{marginBottom:12}}>
            <div style={{fontSize:10,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"var(--muted)",marginBottom:6,paddingBottom:5,borderBottom:"1px solid var(--border)"}}>{OPT_CAT_LABELS[oc]}</div>
            {grp.map(item=>{
              const c=calcOpt(item);
              return <div key={item.id} style={{display:"grid",gridTemplateColumns:"1.5fr 1fr 70px 72px 90px 28px",gap:8,padding:"7px 0",borderBottom:"1px solid var(--border)",alignItems:"end"}}>
                <F label="Description"><input value={item.desc} onChange={e=>upd(item.id,{...item,desc:e.target.value})} placeholder={c.cat.name}/></F>
                <F label="Type"><select value={item.catalogId} onChange={e=>upd(item.id,{...item,catalogId:e.target.value,customRate:""})}>{OPTIONALS.filter(o=>o.cat===c.cat.cat).map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></F>
                <F label={`Qty(${c.cat.unit})`}><input type="number" min="0" value={item.qty} onChange={e=>upd(item.id,{...item,qty:e.target.value})}/></F>
                <F label="Rate ₹"><input type="number" min="0" value={item.customRate} onChange={e=>upd(item.id,{...item,customRate:e.target.value})} placeholder={String(c.cat.rate)}/></F>
                <div style={{padding:"6px 10px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:6,fontSize:12.5,fontWeight:700,color:"var(--teak)",textAlign:"right"}}>₹{fmt(c.total)}</div>
                <button onClick={()=>del(item.id)} style={{background:"none",border:"1px solid var(--border)",color:"var(--red)",borderRadius:5,padding:"4px",height:30}}>✕</button>
              </div>;
            })}
          </div>;
        })
      )}
    </Card>
  );
}

/* ═══ DASHBOARD ════════════════════════════════════════════════════════ */
function Dashboard({doc,defRates,plan,setNav,quotations,onUpgrade}){
  const planObj=PLANS.find(x=>x.id===plan)||PLANS[0];
  const zones=doc.zones;
  const total=zones.reduce((s,z)=>s+calcZone(z,defRates).subtotal,0)+doc.optionals.reduce((s,o)=>s+calcOpt(o).total,0);
  const byMod={};
  zones.forEach(z=>{
    const m=MODULE_CATALOG[z.moduleType];
    if(!m)return;
    byMod[m.label]=(byMod[m.label]||0)+calcZone(z,defRates).subtotal;
  });
  const kitCount=zones.filter(z=>z.moduleType==="kitchen").length;
  const wrbCount=zones.filter(z=>z.moduleType==="wardrobe").length;
  const storCount=zones.filter(z=>!["kitchen","wardrobe"].includes(z.moduleType)).length;

  const STATS=[
    {label:"Current Quote",value:`₹${fmt(total*(1+GST))}`,sub:"incl. GST",color:"var(--brass)"},
    {label:"Zones Added",value:zones.length,sub:`${kitCount}K · ${wrbCount}W · ${storCount}S`,color:"var(--blue)"},
    {label:"Saved Quotes",value:quotations.length,sub:"this session",color:"var(--green)"},
    {label:"Plan",value:planObj.name,sub:`${planObj.quotes===999?"Unlimited":planObj.quotes} quotes/mo`,color:"var(--lavender)"},
  ];

  return (
    <div className="fu" style={{padding:"24px 28px"}}>
      <div style={{marginBottom:24}}>
        <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:28,letterSpacing:"-.02em",marginBottom:4}}>
          Good day! <span style={{fontStyle:"italic",color:"var(--brass)"}}>Interior Designer</span>
        </div>
        <div style={{fontSize:13,color:"var(--muted)"}}>Here's your studio overview for today.</div>
      </div>
      {/* Stats row */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,marginBottom:24}}>
        {STATS.map(s=>(
          <Card key={s.label} style={{padding:18}}>
            <div style={{fontSize:10.5,color:"var(--muted)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:6}}>{s.label}</div>
            <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:26,color:s.color,lineHeight:1}}>{s.value}</div>
            <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>{s.sub}</div>
          </Card>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1.4fr 1fr",gap:14,marginBottom:24}}>
        {/* Module cards */}
        <Card>
          <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:16,marginBottom:14}}>Add a Zone to Your Quote</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
            {Object.values(MODULE_CATALOG).map(mod=>{
              const locked=!planObj.modules.includes(mod.category);
              return (
                <div key={mod.id} onClick={()=>!locked&&setNav("builder")} style={{
                  padding:"12px",border:`1.5px solid ${locked?"var(--border)":mod.color+"28"}`,
                  borderRadius:9,background:locked?"var(--surface)":mod.color+"08",
                  cursor:locked?"default":"pointer",transition:"all .15s",textAlign:"center",
                  opacity:locked?.5:1}}
                  onMouseEnter={e=>{if(!locked)e.currentTarget.style.transform="translateY(-2px)"}}
                  onMouseLeave={e=>{e.currentTarget.style.transform="none"}}>
                  <div style={{fontSize:22,marginBottom:4}}>{mod.icon}</div>
                  <div style={{fontSize:11.5,fontWeight:600,color:locked?"var(--muted)":mod.color}}>{mod.label}</div>
                  {locked&&<div style={{fontSize:9,color:"var(--muted)",marginTop:3}}>🔒 Upgrade</div>}
                </div>
              );
            })}
          </div>
        </Card>
        {/* Cost by module */}
        <Card>
          <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:16,marginBottom:14}}>Current Quote Breakdown</div>
          {Object.keys(byMod).length===0?(
            <div style={{textAlign:"center",padding:"24px 0",color:"var(--muted)",fontSize:12}}>Add zones to see the breakdown</div>
          ):(
            Object.entries(byMod).map(([label,amt],i)=>(
              <div key={label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid var(--border)"}}>
                <span style={{fontSize:12.5}}>{label}</span>
                <span style={{fontFamily:"var(--fm)",fontWeight:600,color:PAL[i%PAL.length]}}>₹{fmt(amt)}</span>
              </div>
            ))
          )}
          {Object.keys(byMod).length>0&&(
            <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0 0",fontFamily:"var(--fh)",fontWeight:700,fontSize:15,color:"var(--brass)"}}>
              <span>Total (incl. GST)</span>
              <span>₹{fmt(total*(1+GST))}</span>
            </div>
          )}
        </Card>
      </div>
      {/* Upgrade CTA if not studio */}
      {plan!=="studio"&&(
        <Card style={{background:"linear-gradient(135deg,#1a1208,#2c1e08)",border:"1px solid rgba(184,133,42,.3)"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:18,color:"var(--brass3)",marginBottom:4}}>
                Unlock all {Object.keys(MODULE_CATALOG).length} modules
              </div>
              <div style={{fontSize:12.5,color:"rgba(255,255,255,.5)"}}>
                TV units, Foyer, Study tables, Shoe racks, Utility, Janitor, Bathroom vanities — all in Professional & Studio plans.
              </div>
            </div>
            <Btn v="primary" onClick={onUpgrade} style={{flexShrink:0}}>View Plans →</Btn>
          </div>
        </Card>
      )}
    </div>
  );
}

/* ═══ MODULE LIBRARY ═══════════════════════════════════════════════════ */
function ModuleLibrary({defRates,onChange,plan,onUpgrade}){
  const planObj=PLANS.find(x=>x.id===plan)||PLANS[0];
  const sections=[
    {title:"🍳 Kitchen",keys:[{k:"base",l:"Base Cabinet",u:"₹/rft"},{k:"wall",l:"Wall Cabinet",u:"₹/rft"},{k:"tall",l:"Tall Unit",u:"₹/unit"},{k:"loft",l:"Loft Cabinet",u:"₹/rft"},{k:"drawer",l:"Drawer Unit",u:"₹/unit"}],cat:"kitchen"},
    {title:"🗄 Wardrobe",keys:[{k:"wrb_swing2",l:"2-Door Swing",u:"₹/rft"},{k:"wrb_swing3",l:"3-Door Swing",u:"₹/rft"},{k:"wrb_slide",l:"Sliding",u:"₹/rft"},{k:"wrb_loft",l:"Loft Add-on",u:"₹/rft"}],cat:"wardrobe"},
    {title:"📦 Storage Units",keys:[{k:"tv_unit",l:"TV Unit",u:"₹/rft"},{k:"foyer",l:"Foyer Unit",u:"₹/rft"},{k:"study",l:"Study Table",u:"₹/rft"},{k:"wall_hung",l:"Wall Hung Unit",u:"₹/rft"},{k:"shoe_rack",l:"Shoe Rack",u:"₹/rft"},{k:"utility",l:"Utility Unit",u:"₹/rft"},{k:"janitor",l:"Janitor Unit",u:"₹/unit"},{k:"bathroom",l:"Bathroom Vanity",u:"₹/unit"}],cat:"storage"},
  ];
  return (
    <div style={{padding:"24px 28px"}} className="fu">
      <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:26,marginBottom:4}}>Module Library</div>
      <div style={{fontSize:13,color:"var(--muted)",marginBottom:24}}>Default rates applied to all zones. Override per-zone in the BOQ Builder.</div>
      {sections.map(sec=>{
        const locked=!planObj.modules.includes(sec.cat);
        return (
          <Card key={sec.title} style={{marginBottom:16}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17}}>{sec.title}</div>
              {locked&&<Badge color="var(--muted)">🔒 Locked — Upgrade to unlock</Badge>}
            </div>
            {locked?(
              <PlanGate plan={plan} required={sec.cat} onUpgrade={onUpgrade}><div/></PlanGate>
            ):(
              <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
                {sec.keys.map(({k,l,u})=>(
                  <div key={k} style={{background:"var(--surface)",borderRadius:8,padding:"12px",border:"1px solid var(--border)"}}>
                    <div style={{fontSize:11.5,fontWeight:600,marginBottom:6,color:"var(--text)"}}>{l}</div>
                    <input type="number" min="0" step="50" value={defRates[k]||0} onChange={e=>onChange({...defRates,[k]:parseFloat(e.target.value)||0})}/>
                    <div style={{fontSize:9.5,color:"var(--muted)",marginTop:3,textAlign:"right"}}>{u}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}
      {/* Material multipliers */}
      <Card>
        <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17,marginBottom:14}}>⚙️ Material Multipliers</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14}}>
          {[["Carcass",CARCASS],["Shutter Finish",FINISH],["Hardware",HARDWARE]].map(([title,data])=>(
            <div key={title}>
              <div style={{fontSize:10.5,fontWeight:700,textTransform:"uppercase",letterSpacing:".07em",color:"var(--muted)",marginBottom:8}}>{title}</div>
              {data.map(d=>(
                <div key={d.id} style={{display:"flex",justifyContent:"space-between",padding:"7px 10px",background:"var(--surface)",borderRadius:6,marginBottom:4,border:"1px solid var(--border)"}}>
                  <span style={{fontSize:11.5,fontWeight:500}}>{d.name}</span>
                  <strong style={{color:"var(--brass)",fontFamily:"var(--fm)"}}>{d.mult.toFixed(2)}×</strong>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ═══ PRINT DOC ════════════════════════════════════════════════════════ */
function PrintDoc({doc,company,defRates,onClose}){
  const{zones,optionals,client,projectName,projectAddress,docNumber,date,dueDate,discountPct,notes,isInvoice,paymentTerms}=doc;
  const zoneTotal=zones.reduce((s,z)=>s+calcZone(z,defRates).subtotal,0);
  const optTotal=optionals.reduce((s,o)=>s+calcOpt(o).total,0);
  const sub=zoneTotal+optTotal,disc=sub*(discountPct/100),after=sub-disc,gst=after*GST,total=after+gst;

  const grouped={};
  zones.forEach(z=>{const m=MODULE_CATALOG[z.moduleType];if(m){const cat=m.category;grouped[cat]=grouped[cat]||[];grouped[cat].push(z);}});

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(26,18,8,.94)",backdropFilter:"blur(6px)",zIndex:9999,overflow:"auto",display:"flex",justifyContent:"center",padding:"24px 16px"}}>
      <div style={{width:"100%",maxWidth:900}}>
        <div className="np" style={{display:"flex",gap:10,marginBottom:16}}>
          <Btn v="green" onClick={()=>window.print()}>🖨 Print / Save PDF</Btn>
          <Btn v="ghost" onClick={onClose} style={{color:"rgba(255,255,255,.6)",border:"1px solid rgba(255,255,255,.15)"}}>← Back</Btn>
        </div>
        <div style={{background:"#fff",color:"#2c2420",borderRadius:10,overflow:"hidden",fontFamily:"'DM Sans',sans-serif",fontSize:12}}>
          {/* Letterhead */}
          <div style={{background:"#1a1208",padding:"24px 38px",display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:26,fontWeight:700,color:"#d4a848",letterSpacing:"-.01em"}}>{company.name||"Interior Studio"}</div>
              <div style={{fontSize:10.5,color:"rgba(255,255,255,.45)",marginTop:5,lineHeight:2}}>
                {[company.address,company.phone&&`T: ${company.phone}`,company.email&&`E: ${company.email}`,company.gstin&&`GSTIN: ${company.gstin}`].filter(Boolean).map((l,i)=><div key={i}>{l}</div>)}
              </div>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:28,fontWeight:700,color:"#d4a848",fontStyle:"italic"}}>{isInvoice?"Invoice":"Quotation"}</div>
              <div style={{fontSize:15,fontWeight:600,color:"rgba(255,255,255,.6)",marginTop:2}}>#{docNumber}</div>
              <div style={{fontSize:10.5,color:"rgba(255,255,255,.35)",marginTop:6,lineHeight:2}}><div>Date: {fmtD(date)}</div><div>{isInvoice?"Due:":"Valid:"} {fmtD(dueDate)}</div></div>
            </div>
          </div>
          {/* Client + Project */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24,padding:"16px 38px",borderBottom:"2px solid #f2ede6"}}>
            <div><div style={{fontSize:9.5,fontWeight:700,letterSpacing:".1em",color:"#9b7040",textTransform:"uppercase",marginBottom:6}}>{isInvoice?"Invoice To":"Prepared For"}</div>
              <div style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:15}}>{client.name||"—"}</div>
              {[client.company,client.address,client.email,client.phone].filter(Boolean).map((l,i)=><div key={i} style={{fontSize:11,color:"#666",marginTop:2}}>{l}</div>)}</div>
            <div><div style={{fontSize:9.5,fontWeight:700,letterSpacing:".1em",color:"#9b7040",textTransform:"uppercase",marginBottom:6}}>Project</div>
              <div style={{fontFamily:"'Playfair Display',serif",fontWeight:700,fontSize:15}}>{projectName||"—"}</div>
              {projectAddress&&<div style={{fontSize:11,color:"#666",marginTop:2}}>📍 {projectAddress}</div>}</div>
          </div>
          {/* BOQ */}
          <div style={{padding:"16px 38px"}}>
            <div style={{fontFamily:"'Playfair Display',serif",fontSize:16,fontWeight:700,marginBottom:12}}>Bill of Quantities</div>
            {/* Grouped by category */}
            {Object.entries(grouped).map(([cat,czones])=>{
              const catTotal=czones.reduce((s,z)=>s+calcZone(z,defRates).subtotal,0);
              const catLabel={kitchen:"Kitchen Works",wardrobe:"Wardrobe Works",storage:"Storage & Furniture"}[cat]||"Works";
              return <div key={cat} style={{marginBottom:14}}>
                <div style={{fontSize:10,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"#b8852a",padding:"6px 9px",background:"#fdf8f0",borderRadius:4,marginBottom:2}}>{catLabel}</div>
                <div style={{display:"grid",gridTemplateColumns:"20px 1.8fr 1.2fr 1fr 1fr 80px",gap:2,background:"#2c2420",color:"#d4a848",padding:"7px 9px",fontSize:8.5,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase"}}>
                  {["#","Zone","Module","Dimensions","Materials","Total"].map((h,i)=><div key={i}>{h}</div>)}
                </div>
                {czones.map((z,i)=>{
                  const c=calcZone(z,defRates);const mod=MODULE_CATALOG[z.moduleType];
                  const dimStr=z.moduleType==="kitchen"?`B:${z.baseFt}ft W:${z.wallFt}ft T:${z.tallCount||0}`:z.moduleType==="wardrobe"?`${z.widthFt}ft × ${z.height}`:mod?.unit==="unit"?`${z.unitCount||1} unit(s)`:`${z.widthFt||0}ft`;
                  return <div key={z.id} style={{display:"grid",gridTemplateColumns:"20px 1.8fr 1.2fr 1fr 1fr 80px",gap:2,padding:"7px 9px",borderBottom:"1px solid #f2ede6",fontSize:11,background:i%2===0?"#fff":"#fdf8f0"}}>
                    <div style={{color:"#c8a030",fontWeight:700,fontSize:9}}>{String(i+1).padStart(2,"0")}</div>
                    <div style={{fontWeight:600}}>{z.location||`${mod?.label||"Zone"} ${i+1}`}</div>
                    <div style={{fontSize:10.5,color:"#888"}}>{mod?.icon} {mod?.label}</div>
                    <div style={{fontSize:10,color:"#666"}}>{dimStr}</div>
                    <div style={{fontSize:9.5,color:"#666"}}>{c.car?.tag} · {c.fin?.tag} · {c.hw?.tag}</div>
                    <div style={{textAlign:"right",fontWeight:700}}>₹{fmt(c.subtotal)}</div>
                  </div>;
                })}
                <div style={{display:"flex",justifyContent:"flex-end",padding:"6px 9px",background:"#f2ede6",fontSize:12}}><span style={{color:"#888",marginRight:12}}>Subtotal</span><strong>₹{fmt(catTotal)}</strong></div>
              </div>;
            })}
            {/* Optionals */}
            {optionals.length>0&&<div style={{marginBottom:14}}>
              <div style={{fontSize:10,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"#7a4f2e",padding:"6px 9px",background:"#fdf5ec",borderRadius:4,marginBottom:2}}>Optional Items & Accessories</div>
              {optionals.map((o,i)=>{const c=calcOpt(o);return <div key={o.id} style={{display:"grid",gridTemplateColumns:"20px 2fr 1fr 1fr 90px",gap:2,padding:"6px 9px",borderBottom:"1px solid #f2ede6",fontSize:10.5,background:i%2===0?"#fff":"#fdf8f0"}}><div style={{color:"#c8a030"}}>+</div><div>{o.desc||c.cat.name}</div><div>{o.qty} {c.cat.unit}</div><div>₹{fmt(c.rate)}</div><div style={{textAlign:"right",fontWeight:700}}>₹{fmt(c.total)}</div></div>;})}
              <div style={{display:"flex",justifyContent:"flex-end",padding:"6px 9px",background:"#f2ede6",fontSize:12}}><span style={{color:"#888",marginRight:12}}>Subtotal</span><strong>₹{fmt(optTotal)}</strong></div>
            </div>}
            {/* Totals */}
            <div style={{display:"flex",justifyContent:"flex-end",marginTop:20}}>
              <div style={{width:300}}>
                {[["Total Works",zoneTotal],["Optional Items",optTotal],["Subtotal",sub],discountPct>0?[`Discount (${discountPct}%)`,disc,true]:null,["GST @ 18%",gst]].filter(Boolean).map(([l,v,neg])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",fontSize:12,borderBottom:"1px solid #f2ede6",color:neg?"#c04030":"#333"}}><span style={{color:"#888"}}>{l}</span><span style={{fontWeight:600}}>{neg?"-":""}₹{fmt(Math.abs(v))}</span></div>
                ))}
                <div style={{display:"flex",justifyContent:"space-between",padding:"13px 16px",marginTop:8,background:"#1a1208",color:"#fff",borderRadius:7,fontFamily:"'Playfair Display',serif",fontSize:19,fontWeight:700}}>
                  <span>TOTAL</span><span style={{color:"#d4a848"}}>₹{fmt(total)}</span>
                </div>
                {isInvoice&&<div style={{marginTop:8,padding:"9px 12px",background:"#f0faf5",border:"1px solid #2d7a56",borderRadius:6,fontSize:11.5,color:"#1a4a30"}}>Payment Terms: {paymentTerms}</div>}
              </div>
            </div>
            {notes&&<div style={{marginTop:18,padding:14,background:"#fffaf0",borderLeft:"3px solid #b8852a",borderRadius:4}}><div style={{fontSize:9.5,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"#9b7040",marginBottom:5}}>Notes & Terms</div><div style={{fontSize:11.5,color:"#555",lineHeight:2,whiteSpace:"pre-line"}}>{notes}</div></div>}
          </div>
          <div style={{background:"#f7f4ef",padding:"11px 38px",display:"flex",justifyContent:"space-between",borderTop:"2px solid #e4ddd4"}}>
            <div style={{fontSize:11,color:"#b8852a",fontFamily:"'Playfair Display',serif"}}>{company.name||"InteriorPro Studio"}</div>
            <div style={{fontSize:9.5,color:"#9b8e80"}}>Generated {new Date().toLocaleString("en-IN")} · Page 1 of 1</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══ ROOT APP ═════════════════════════════════════════════════════════ */
export default function App(){
  const[screen,setScreen]=useState("pricing"); // "pricing" | "app"
  const[plan,setPlan]=useState("starter");
  const[nav,setNav]=useState("dashboard");
  const[preview,setPreview]=useState(null);
  const[quotations,setQuotations]=useState([]);
  const[defRates,setDefRates]=useState(mkDefRates());
  const[company,setCompany]=useState({name:"Artisan Interiors Studio",address:"14 Design Ave, Bengaluru 560001",phone:"+91 98765 43210",email:"info@artisaninteriors.in",gstin:"29AABCA1234F1Z5"});
  const[doc,setDoc]=useState({
    zones:[],optionals:[],
    client:{name:"",company:"",address:"",email:"",phone:""},
    projectName:"",projectAddress:"",docNumber:"IP-001",
    date:new Date().toISOString().split("T")[0],
    dueDate:new Date(Date.now()+30*864e5).toISOString().split("T")[0],
    discountPct:0,
    notes:"• Quotation valid for 30 days.\n• 50% advance required before commencement.\n• Balance payment before delivery.\n• Warranty: 10 years carcass, 2 years hardware.\n• Site to be ready (civil, electrical, flooring) before installation.",
    paymentTerms:"50% advance · 40% before delivery · 10% on completion",
  });
  const ud=p=>setDoc(d=>({...d,...p}));
  const uc=p=>ud({client:{...doc.client,...p}});

  const addZone=mType=>ud({zones:[...doc.zones,mkZone(mType)]});
  const chZone=(id,data)=>ud({zones:doc.zones.map(z=>z.id===id?data:z)});
  const rmZone=id=>ud({zones:doc.zones.filter(z=>z.id!==id)});

  const zoneTotal=doc.zones.reduce((s,z)=>s+calcZone(z,defRates).subtotal,0);
  const optTotal=doc.optionals.reduce((s,o)=>s+calcOpt(o).total,0);
  const sub=zoneTotal+optTotal,disc=sub*(doc.discountPct/100),after=sub-disc,gst=after*GST,total=after+gst;

  const planObj=PLANS.find(x=>x.id===plan)||PLANS[0];
  const handleUpgrade=()=>setScreen("pricing");
  const handlePlanSelect=pid=>{setPlan(pid);setScreen("app");};

  if(screen==="pricing") return (
    <div className="app">
      <GS/>
      <PricingScreen currentPlan={plan} onSelect={handlePlanSelect} onBack={plan?"_"!=="_"?()=>setScreen("app"):null:null}/>
      {plan&&<div style={{position:"fixed",bottom:20,left:"50%",transform:"translateX(-50%)",zIndex:100}}>
        <button onClick={()=>setScreen("app")} style={{background:"rgba(255,255,255,.1)",color:"rgba(255,255,255,.5)",border:"1px solid rgba(255,255,255,.15)",borderRadius:20,padding:"8px 20px",fontSize:12,cursor:"pointer",fontFamily:"var(--fb)"}}>← Continue with {planObj.name}</button>
      </div>}
    </div>
  );

  return (
    <div className="app" style={{display:"flex"}}>
      <GS/>
      <Sidebar nav={nav} setNav={setNav} plan={plan} setScreen={setScreen}/>
      <main style={{marginLeft:220,flex:1,minHeight:"100vh",background:"var(--bg)"}}>
        {/* Top bar */}
        <div style={{background:"var(--panel)",borderBottom:"1px solid var(--border)",padding:"0 24px",height:52,display:"flex",alignItems:"center",gap:12,position:"sticky",top:0,zIndex:40,boxShadow:"var(--sh)"}}>
          <div style={{flex:1,fontFamily:"var(--fh)",fontSize:15,fontWeight:600,color:"var(--text)",opacity:.7,letterSpacing:".02em"}}>
            {SIDEBAR_NAV.find(x=>x.id===nav)?.label||""}
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {nav==="builder"&&<>
              <Btn v="ghost" sm onClick={()=>setPreview({...doc,isInvoice:false})}>📄 Quotation</Btn>
              <Btn v="teak" sm onClick={()=>setPreview({...doc,isInvoice:true})}>🧾 Invoice</Btn>
              <Btn v="primary" sm onClick={()=>setQuotations(q=>[{...doc,id:Date.now(),savedAt:new Date().toISOString()},...q])}>💾 Save Quote</Btn>
            </>}
            <div style={{width:32,height:32,borderRadius:"50%",background:"var(--brass)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:"#1a1208",fontWeight:700,cursor:"pointer"}} onClick={()=>setNav("settings")}>A</div>
          </div>
        </div>

        {/* Dashboard */}
        {nav==="dashboard"&&<Dashboard doc={doc} defRates={defRates} plan={plan} setNav={setNav} quotations={quotations} onUpgrade={handleUpgrade}/>}

        {/* Builder */}
        {nav==="builder"&&(
          <div style={{padding:"20px 28px 60px"}}>
            {/* Client + Project row */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:16}}>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15,marginBottom:12,color:"var(--brass)"}}>Client Details</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>
                  <F label="Client Name"><input value={doc.client.name} onChange={e=>uc({name:e.target.value})} placeholder="Mr. Rajeev Sharma"/></F>
                  <F label="Company"><input value={doc.client.company} onChange={e=>uc({company:e.target.value})} placeholder="Optional"/></F>
                  <F label="Email"><input value={doc.client.email} onChange={e=>uc({email:e.target.value})} placeholder="client@email.com"/></F>
                  <F label="Phone"><input value={doc.client.phone} onChange={e=>uc({phone:e.target.value})} placeholder="+91 98xxx xxxxx"/></F>
                  <F label="Address" span={2}><input value={doc.client.address} onChange={e=>uc({address:e.target.value})} placeholder="Flat / Villa address"/></F>
                </div>
              </Card>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15,marginBottom:12,color:"var(--brass)"}}>Project & Document</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:9}}>
                  <F label="Project Name" span={2}><input value={doc.projectName} onChange={e=>ud({projectName:e.target.value})} placeholder="e.g. 3BHK Full Interior — Whitefield"/></F>
                  <F label="Site Address" span={2}><input value={doc.projectAddress} onChange={e=>ud({projectAddress:e.target.value})}/></F>
                  <F label="Doc #"><input value={doc.docNumber} onChange={e=>ud({docNumber:e.target.value})}/></F>
                  <F label="Issue Date"><input type="date" value={doc.date} onChange={e=>ud({date:e.target.value})}/></F>
                  <F label="Valid Until"><input type="date" value={doc.dueDate} onChange={e=>ud({dueDate:e.target.value})}/></F>
                  <F label="Discount %"><input type="number" min="0" max="50" step=".5" value={doc.discountPct} onChange={e=>ud({discountPct:parseFloat(e.target.value)||0})}/></F>
                </div>
              </Card>
            </div>

            {/* Add Zone buttons */}
            <Card style={{marginBottom:14}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                <div>
                  <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:17}}>Zones & Modules <Badge>{doc.zones.length}</Badge></div>
                  <div style={{fontSize:11.5,color:"var(--muted)",marginTop:2}}>Add any combination of kitchen, wardrobe and storage units</div>
                </div>
              </div>
              {/* Module add grid */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8,marginBottom:14,padding:"14px",background:"var(--surface)",borderRadius:8,border:"1px solid var(--border)"}}>
                {Object.values(MODULE_CATALOG).map(mod=>{
                  const locked=!planObj.modules.includes(mod.category);
                  return (
                    <button key={mod.id} onClick={()=>locked?handleUpgrade():addZone(mod.id)} style={{
                      padding:"9px 6px",border:`1.5px solid ${locked?"var(--border)":mod.color+"30"}`,
                      borderRadius:8,background:locked?"transparent":mod.color+"08",
                      cursor:"pointer",transition:"all .15s",textAlign:"center",
                      display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                      <span style={{fontSize:18,opacity:locked?.4:1}}>{mod.icon}</span>
                      <span style={{fontSize:10.5,fontWeight:600,color:locked?"var(--muted)":mod.color}}>{mod.label}</span>
                      {locked&&<span style={{fontSize:8.5,color:"var(--muted)",borderRadius:3,padding:"1px 4px",background:"var(--border)"}}>PRO</span>}
                    </button>
                  );
                })}
              </div>
              {doc.zones.length===0?(
                <div style={{border:"2px dashed var(--border)",borderRadius:8,padding:"32px",textAlign:"center",color:"var(--muted)",lineHeight:2.5}}>
                  <div style={{fontSize:28,opacity:.2,marginBottom:4}}>⬡</div>
                  <div style={{fontSize:13,fontWeight:500}}>Click any module button above to add a zone</div>
                  <div style={{fontSize:11}}>Kitchen · Wardrobe · TV Unit · Foyer · Study · Wall Hung · Shoe Rack · Utility · Janitor · Bathroom</div>
                </div>
              ):(
                doc.zones.map((zone,i)=>(
                  <ZoneCard key={zone.id} zone={zone} index={i} onChange={data=>chZone(zone.id,data)} onRemove={()=>rmZone(zone.id)} defRates={defRates} plan={plan} onUpgrade={handleUpgrade}/>
                ))
              )}
            </Card>

            <OptionalPanel items={doc.optionals} onChange={items=>ud({optionals:items})}/>

            {/* Notes + Summary */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:14}}>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:600,fontSize:14,color:"var(--muted)",marginBottom:10}}>Notes & Terms</div>
                <textarea value={doc.notes} onChange={e=>ud({notes:e.target.value})} rows={6}/>
                <div style={{marginTop:10}}><F label="Payment Terms"><input value={doc.paymentTerms} onChange={e=>ud({paymentTerms:e.target.value})}/></F></div>
              </Card>
              <Card>
                <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15,color:"var(--brass)",marginBottom:12}}>Cost Summary</div>
                {[["Works Total",zoneTotal],["Optional Items",optTotal],["Subtotal",sub],doc.discountPct>0?[`Discount (${doc.discountPct}%)`,-disc]:null,["GST @ 18%",gst]].filter(Boolean).map(([l,v])=>(
                  <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",borderBottom:"1px solid var(--border)",fontSize:12}}>
                    <span style={{color:"var(--muted)"}}>{l}</span>
                    <span style={{color:v<0?"var(--red)":"var(--text)",fontWeight:600}}>{v<0?"-":""}₹{fmt(Math.abs(v))}</span>
                  </div>
                ))}
                <div style={{display:"flex",justifyContent:"space-between",padding:"12px 0 5px",fontFamily:"var(--fh)",fontWeight:700,fontSize:20,color:"var(--brass)"}}>
                  <span>TOTAL</span><span>₹{fmt(total)}</span>
                </div>
                <div style={{fontSize:10,color:"var(--muted)",marginBottom:14}}>inclusive of GST @ 18%</div>
                <Btn v="ghost" block onClick={()=>setPreview({...doc,isInvoice:false})} style={{marginBottom:8}}>📄 Preview Quotation</Btn>
                <Btn v="teak" block onClick={()=>setPreview({...doc,isInvoice:true})}>🧾 Preview Invoice</Btn>
              </Card>
            </div>
          </div>
        )}

        {/* Module Library */}
        {nav==="modules"&&<ModuleLibrary defRates={defRates} onChange={setDefRates} plan={plan} onUpgrade={handleUpgrade}/>}

        {/* Quotations History */}
        {nav==="history"&&(
          <div style={{padding:"24px 28px"}} className="fu">
            <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:26,marginBottom:4}}>Saved Quotations</div>
            <div style={{fontSize:13,color:"var(--muted)",marginBottom:20}}>All saved quotes from this session</div>
            {quotations.length===0?(
              <Card><div style={{textAlign:"center",padding:"48px",color:"var(--muted)"}}>No saved quotations yet. Build a quote and click Save Quote.</div></Card>
            ):quotations.map(q=>{
              const qt=q.zones.reduce((s,z)=>s+calcZone(z,defRates).subtotal,0)+q.optionals.reduce((s,o)=>s+calcOpt(o).total,0);
              const tot=qt*(1-q.discountPct/100)*(1+GST);
              return (
                <Card key={q.id} style={{marginBottom:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:4}}>
                      <Badge>{q.docNumber}</Badge>
                      <span style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:15}}>{q.projectName||"Untitled"}</span>
                      <span style={{fontSize:12,color:"var(--muted)"}}>{q.client.name||"—"}</span>
                    </div>
                    <div style={{fontSize:11,color:"var(--muted)"}}>
                      {q.zones.length} zones · {q.optionals.length} extras · Saved {fmtD(q.savedAt)}
                    </div>
                  </div>
                  <div style={{display:"flex",gap:12,alignItems:"center"}}>
                    <span style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:18,color:"var(--brass)"}}>₹{fmt(tot)}</span>
                    <Btn v="ghost" sm onClick={()=>setPreview({...q,isInvoice:false})}>View</Btn>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Settings */}
        {nav==="settings"&&(
          <div style={{padding:"24px 28px",maxWidth:720}} className="fu">
            <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:26,marginBottom:4}}>Settings</div>
            <div style={{fontSize:13,color:"var(--muted)",marginBottom:20}}>Your studio profile and preferences</div>
            <Card style={{marginBottom:14}}>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:16,marginBottom:14}}>Company Details</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                <F label="Company Name" span={2}><input value={company.name} onChange={e=>setCompany({...company,name:e.target.value})}/></F>
                <F label="Address" span={2}><input value={company.address} onChange={e=>setCompany({...company,address:e.target.value})}/></F>
                <F label="Phone"><input value={company.phone} onChange={e=>setCompany({...company,phone:e.target.value})}/></F>
                <F label="Email"><input value={company.email} onChange={e=>setCompany({...company,email:e.target.value})}/></F>
                <F label="GSTIN"><input value={company.gstin} onChange={e=>setCompany({...company,gstin:e.target.value})}/></F>
                <F label="PAN"><input placeholder="AABCA1234F"/></F>
              </div>
              <div style={{marginTop:14,display:"flex",gap:9}}>
                <Btn v="primary">✓ Save Changes</Btn>
              </div>
            </Card>
            <Card>
              <div style={{fontFamily:"var(--fh)",fontWeight:700,fontSize:16,marginBottom:14}}>Subscription</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",background:"var(--surface)",borderRadius:9,border:"1px solid var(--border)"}}>
                <div>
                  <div style={{fontWeight:700,fontSize:14}}>{planObj.name} Plan</div>
                  <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>₹{fmt(planObj.price)}/month · {planObj.quotes===999?"Unlimited":planObj.quotes} quotes · {planObj.team} seat{planObj.team>1?"s":""}</div>
                </div>
                <Btn v="primary" onClick={handleUpgrade}>Manage Plan</Btn>
              </div>
            </Card>
          </div>
        )}
      </main>
      {preview&&<PrintDoc doc={preview} company={company} defRates={defRates} onClose={()=>setPreview(null)}/>}
    </div>
  );
}
