import { useState, useRef, useEffect, useCallback, memo, useMemo, Component, useId } from "react";

let _ctr = 1;
const stableId = () => "r" + (_ctr++);

const BYA_T = ["Hovedbygg","Garasje","Carport","Bod","Overbygd terrasse","Takoverbygg","Anneks","Veranda","Utvendig trapp","Annet"];
const ROM_I = ["Stue","Kjøkken","Soverom","Bad","Gang","Vaskerom","Kontor","Hobbyrom","WC","Trapp","Annet"];
const ROM_B = ["Innglasset balkong","Innglasset terrasse","Annet"];
const ROM_E = ["Bod","Sportsbod","Lagerrom","Annet"];
const ROM_TBA = ["Åpen balkong","Åpen terrasse","Takterrasse","Altan","Annet"];
const ROM_KL = ["Kjeller","Loft"];
const ETASJER = ["1. etasje","2. etasje","3. etasje","Kjeller","Loft"];
const ENHETER = ["Felles", "Enhet A", "Enhet B", "Enhet C"];
const VARIG_OPPHOLD = ["Stue","Kjøkken","Soverom","Kontor","Hobbyrom"];
const IKKE_VARIG = ["Bad","Gang","Vaskerom","WC"];

const PARK_M2 = 18;
const PARK_HC_M2 = 27;
const PARK_SYKKEL_M2 = 2;

const REGLER = [
  {id:1,kat:"BRA-i",tittel:"Hva er BRA-i?",tekst:"BRA-i er arealet innenfor omsluttende vegger i boenheten, målt fra innside av yttervegg. Kun areal med takhøyde 1,9 m eller mer og bredde minst 0,6 m regnes med.",farge:"#3b82f6"},
  {id:2,kat:"BRA-i",tittel:"Rom som inngår i BRA-i",tekst:"Stue, kjøkken, soverom, bad, toalett, gang, vaskerom, kontor og hobbyrom innenfor boenheten. Sjakter, pipeløp og innvendige søyler medregnes når de er plassert inntil boenhetens omsluttende vegg.",farge:"#3b82f6"},
  {id:3,kat:"BRA-i",tittel:"Hva regnes ikke med i BRA-i",tekst:"Areal med takhøyde under 1,9 m eller bredde under 0,6 m. Åpne balkonger, terrasser og rom utenfor boenheten. Sjakter som betjener andre areal enn boligformål.",farge:"#3b82f6"},
  {id:4,kat:"BRA-b",tittel:"Hva er BRA-b?",tekst:"BRA-b er areal i innglassede balkonger og terrasser tilhørende boenheten. Krever permanent innglassing og takhøyde 1,9 m.",farge:"#10b981"},
  {id:5,kat:"BRA-b",tittel:"Krav til innglasset balkong",tekst:"Permanent innglasset, takhøyde 1,9 m og direkte tilknyttet boenheten. Åpne balkonger regnes ikke med i BRA-b, men oppgis som TBA.",farge:"#10b981"},
  {id:6,kat:"BRA-e",tittel:"Hva er BRA-e?",tekst:"BRA-e er areal utenfor selve boenheten men som tilhorer den. Eksempler: boder og lagerrom i kjeller forbeholdt boenheten.",farge:"#7c3aed"},
  {id:7,kat:"BRA-e",tittel:"Krav for BRA-e",tekst:"Rommet må være låsbart og eksklusivt tilgjengelig for boenheten. Fellesarealer regnes ikke som BRA-e.",farge:"#7c3aed"},
  {id:8,kat:"BYA",tittel:"Hva er BYA?",tekst:"BYA er det arealet bygningen opptar pa bakkeplan sett ovenfra. Grunnlag for utnyttelsesgrad.",farge:"#f59e0b"},
  {id:9,kat:"BYA",tittel:"Hva regnes med i BYA",tekst:"Bygningens fotavtrykk, garasje, carport, anneks, bod og skur. Biloppstillingsplasser: 18 m2 per plass. Takutstikk over 1,0 m regnes med.",farge:"#f59e0b"},
  {id:10,kat:"BYA",tittel:"50%-regelen",tekst:"Åpent overbygget areal som pergola og carport uten vegger regnes med 50% av arealet i BYA.",farge:"#f59e0b"},
  {id:11,kat:"U-grad",tittel:"Hva er utnyttelsesgrad?",tekst:"%-BYA = (BYA / tomteareal) x 100. Viser andelen av tomten som er bebygd. Noen reguleringsplaner bruker %-BRA i stedet.",farge:"#0891b2"},
  {id:12,kat:"U-grad",tittel:"Typiske grenser",tekst:"Eneboligomrader: 20-30%. Tettbygde omrader: 40-60%. Sjekk alltid reguleringsplanen.",farge:"#0891b2"},
  {id:13,kat:"Avstand",tittel:"Avstand til nabogrense",tekst:"Byggverk skal ha avstand fra nabogrense pa minst halvparten av bygningens høyde, og ikke under 4,0 m. Mindre tiltak under 50 m2 BRA/BYA kan plasseres 1,0 m fra grense med nabosamtykke. Utstikkende bygningsdeler over 1,0 m øker avstandskravet tilsvarende.",farge:"#ef4444"},
  {id:14,kat:"TEK17",tittel:"Takhøyde — varig opphold",tekst:"Rom for varig opphold (stue, kjøkken, soverom, kontor, hobbyrom): takhøyde minst 2,4 m. Ved skrått tak: minst halvparten av rommet må ha 2,4 m. Deler av rommet kan ha lavere høyde der det ikke påvirker funksjonen.",farge:"#6366f1"},
  {id:15,kat:"BRA-i",tittel:"Innvendig trapp i BRA",tekst:"Innvendig trapp regnes med i BRA i hver etasje den betjener. Trappearealet måles som lengde x bredde av trappeløpet, inkludert repos. Trappen telles i både etasjen den gar fra og etasjen den gar til.",farge:"#3b82f6"},
  {id:16,kat:"BYA",tittel:"Utvendig trapp i BYA",tekst:"Utvendig trapp som er større enn 3,0 m regnes med i BYA. Males som lengde x bredde sett ovenfra. Inngangspartier med overbygg teller også med i BYA.",farge:"#f59e0b"},
  {id:17,kat:"BYA",tittel:"Veranda og terrasse",tekst:"Overdekket veranda og terrasse med mer enn 50% vegg regnes fullt med i BYA. Åpne terrasser uten tak regnes normalt ikke med. Overbygd terrasse uten vegger regnes med 50% av arealet.",farge:"#f59e0b"},
  {id:18,kat:"TEK17",tittel:"Takhøyde — ikke varig opphold",tekst:"Rom som ikke er for varig opphold (bad, gang, vaskerom, WC): takhøyde minst 2,2 m. Fritidsbolig med en boenhet under 30 m2 BRA: minst 2,2 m i alle rom.",farge:"#6366f1"},
  {id:19,kat:"BYA",tittel:"0,5 m-regelen",tekst:"Konstruksjoner og bygningsdeler som ligger mer enn 0,5 m over planert terrengs gjennomsnittsniva skal medregnes i BYA. Eksempler: terrasse, platting, utvendig trapp. Bygningsdeler under 0,5 m over terreng regnes IKKE med — f.eks. lave lyssjakter, lave trapper og terrasser i bakkeplan.",farge:"#f59e0b"},
  {id:20,kat:"BYA",tittel:"Utkragede bygningsdeler",tekst:"Utkragede bygningsdeler med fri høyde over terreng under 5,0 m skal medregnes i BYA. Over 5,0 m fri høyde: arealet under utkragingen regnes IKKE med. Viktig unntak: utspring og utkragede bygningsdeler inntil 1,0 m ut fra fasadelivet skal IKKE medregnes. Dette gjelder primært takutstikk. For balkonger, karnapper og utkragede etasjer er regelen mer uklar — sjekk med kommunen.",farge:"#f59e0b"},
  {id:21,kat:"BRA-i",tittel:"Måleverdig areal",tekst:"Et areal er måleverdig når fri høyde er minst 1,90 m fra overkant ferdig gulv til underkant himling, og lengden og bredden er minst 0,60 x 0,60 m. Areal under 1,9 m høyde eller under 0,6 m bredde telles ikke i BRA.",farge:"#3b82f6"},
  {id:22,kat:"TEK17",tittel:"TBA — Terrasse- og balkongareal",tekst:"TBA er arealet av åpne terrasser, balkonger, verandaer og altaner tilknyttet boenheten. TBA inngår IKKE i boligens BRA, men skal oppgis separat ved salg og taksering etter NS 3940:2023.",farge:"#6366f1"},
  {id:23,kat:"TEK17",tittel:"Gesims- og monehøyde",tekst:"Gesimshøyde: høyde til skjæringen mellom yttervegg og takflate, målt fra planert terrengs gjennomsnittsniva. Monehøyde: høyde til skjæringen mellom to skra takflater. Uten reguleringsplan: maks gesims 8 m, maks mone 9 m. Avstand til nabogrense = halvparten av gesimshøyde, min 4 m.",farge:"#6366f1"},
  {id:24,kat:"TEK17",tittel:"NS 3940:2012 vs 2023",tekst:"TEK17 refererer fortsatt til NS 3940:2012 for byggesaker og prosjektering. NS 3940:2023 gjelder for salg, taksering og markedsforing fra 1. januar 2024. Ved beregning av grad av utnytting brukes den forskriften og NS-versjonen som gjaldt da arealplanen ble godkjent.",farge:"#6366f1"},
  {id:25,kat:"BRA-i",tittel:"Kjeller og loft",tekst:"Kjeller og loft er måleverdig dersom fri høyde er minst 1,90 m og bredden er minst 0,60 m. Arealet måles fra der høydekravet er oppfylt. Uinnredet loft og kald kjeller regnes normalt som sekundærareal. Innredet kjellerstue eller loftstue med takhøyde over 2,4 m regnes som rom for varig opphold.",farge:"#3b82f6"},
  {id:26,kat:"TEK17",tittel:"Klimagassregnskap",tekst:"TEK17 § 17-1 krever klimagassregnskap for boligblokker og yrkesbygg fra 1. juli 2022 (NS 3720:2018). Småhus er foreløpig unntatt. Regnskapet skal inkludere modulene A1–A3, A4, B2 og B4 med 50 års beregningsperiode. Nye grenseverdier per m² BTA er under innføring.",farge:"#059669"},
  {id:27,kat:"TEK17",tittel:"DK-grenseverdi for klimagass",tekst:"Danmark innførte i 2023 en grenseverdi på 12 kg CO₂e/m²/år for bygg over 1000 m². Denne grensen inkluderer både materialutslipp og energibruk i drift. Norge forventes å innføre tilsvarende krav. Estimater for kun materialer (A1–A3) er vesentlig lavere enn denne grensen.",farge:"#059669"},
];

const pf=v=>{if(typeof v==="number")return v||0;if(!v||typeof v!=="string")return 0;return parseFloat(v.replace(",","."))||0;};
const roomNetto=(l,b)=>pf(l)*pf(b);
const roomBrutto=(l,b,v)=>(pf(l)+pf(v)*2)*(pf(b)+pf(v)*2);
const byaBYA=(l,b,v,type)=>{const br=roomBrutto(l,b,v);const f=(type==="Overbygd terrasse"||type==="Takoverbygg")?0.5:1;return{bya:br*f,netto:pf(l)*pf(b),f};};

const PL_SCALE=20;
const normalizeUnit=u=>{if(u==null||u==="")return ENHETER[0];const s=String(u).trim();if(s.toLowerCase()==="felles")return"Felles";if(ENHETER.includes(s))return s;return ENHETER[0];};
const unitShortLabel=u=>{const n=normalizeUnit(u);if(n==="Felles")return"Felles";if(n==="Enhet A")return"A";if(n==="Enhet B")return"B";if(n==="Enhet C")return"C";return n.replace(/^Enhet\s+/i,"");};
const isFellesUnit=u=>normalizeUnit(u)==="Felles";

function collectFloorRooms(floorKey,rI,rB,rE,bya){
const out=[];
const add=(r,cat)=>{if(!r)return;const l=pf(r.l),b=pf(r.b);if(l<=0||b<=0)return;if((r.etasje||ETASJER[0])!==floorKey)return;const u=normalizeUnit(r.unit);const fel=isFellesUnit(u);out.push({id:r.id,cat,type:r.type||"",x:Number(r.x)||50,y:Number(r.y)||50,w:l*PL_SCALE,h:b*PL_SCALE,l,b,area:l*b,unitLabel:unitShortLabel(u),isFelles:fel,isBYA:false});};
(rI||[]).forEach(r=>add(r,"i"));
(rB||[]).forEach(r=>add(r,"b"));
(rE||[]).forEach(r=>add(r,"e"));
if(floorKey===ETASJER[0]){
(bya||[]).forEach(r=>{if(!r)return;const l=pf(r.l),b=pf(r.b);if(l<=0||b<=0)return;out.push({id:r.id,cat:"bya",type:r.type||"BYA",x:Number(r.x)||50,y:Number(r.y)||50,w:l*PL_SCALE,h:b*PL_SCALE,l,b,area:l*b,unitLabel:"BYA",isFelles:false,isBYA:true});});
}
return out;
}

function floorsWithRoomData(rI,rB,rE,bya){return ETASJER.filter(f=>collectFloorRooms(f,rI,rB,rE,bya).length>0);}

function floorBBox(rooms,padding=16){if(!rooms.length)return null;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;rooms.forEach(r=>{minX=Math.min(minX,r.x);minY=Math.min(minY,r.y);maxX=Math.max(maxX,r.x+r.w);maxY=Math.max(maxY,r.y+r.h);});return{minX:minX-padding,minY:minY-padding,maxX:maxX+padding,maxY:maxY+padding,w:(maxX-minX)+2*padding,h:(maxY-minY)+2*padding,cx:minX,cy:minY,innerW:maxX-minX,innerH:maxY-minY};}
function aggregateBraRowsByUnit(rI,rB,rE,klRows){
const rows=[];
const push=(r,src)=>{if(!r)return;const n=roomNetto(r.l,r.b);if(n<=0&&pf(r.l)<=0)return;rows.push({...r,src, n: n,normalizedUnit:normalizeUnit(r.unit)});};
(rI||[]).forEach(r=>push(r,"BRA-i"));
(rB||[]).forEach(r=>push(r,"BRA-b"));
(rE||[]).forEach(r=>push(r,"BRA-e"));
(klRows||[]).forEach(r=>push(r,"KL"));
const order=["Enhet A","Enhet B","Enhet C","Felles"];
const groups={};order.forEach(u=>{groups[u]={rows:[],total:0,floors:{}};});
rows.forEach(r=>{const u=r.normalizedUnit;if(!groups[u])groups[u]={rows:[],total:0,floors:{}};groups[u].rows.push(r);groups[u].total+=r.n;const fl=r.etasje||ETASJER[0];if(!groups[u].floors[fl])groups[u].floors[fl]=0;groups[u].floors[fl]+=r.n;});
return{rows,order,groups};
}

function buildFloorSvgXml(uid,floorTitle,rooms,tomteAreal,tW,tH){
const W=1200,H=800;
const box=floorBBox(rooms,20);
let outer="";
if(box&&box.innerW>0&&box.innerH>0){
const dim=18;
const ox=box.minX,oy=box.minY,bw=box.maxX-box.minX,bh=box.maxY-box.minY;
const yLine=oy-dim;
outer=`<g stroke="#64748b" stroke-width="1.2" fill="none"><line x1="${ox}" y1="${yLine}" x2="${ox+bw}" y2="${yLine}"/><line x1="${ox}" y1="${oy-dim-4}" x2="${ox}" y2="${oy}"/><line x1="${ox+bw}" y1="${oy-dim-4}" x2="${ox+bw}" y2="${oy}"/><text x="${ox+bw/2}" y="${yLine-6}" text-anchor="middle" font-size="12" fill="#334155" font-family="Arial,sans-serif">${(bw/PL_SCALE).toFixed(2)} m</text><line x1="${box.maxX+dim}" y1="${oy}" x2="${box.maxX+dim}" y2="${oy+bh}"/><line x1="${box.maxX+dim-4}" y1="${oy}" x2="${box.maxX+dim+4}" y2="${oy}"/><line x1="${box.maxX+dim-4}" y1="${oy+bh}" x2="${box.maxX+dim+4}" y2="${oy+bh}"/><text transform="rotate(-90 ${box.maxX+dim+14} ${oy+bh/2})" x="${box.maxX+dim+14}" y="${oy+bh/2}" font-size="12" fill="#334155" font-family="Arial,sans-serif" dominant-baseline="middle">${(bh/PL_SCALE).toFixed(2)} m</text></g>`;
}
const tomteG=tomteAreal>0&&tW>0&&tH>0?`<g transform="translate(40,40)"><rect width="${tW}" height="${tH}" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="8,8"/><text x="8" y="20" font-size="12" fill="#64748b" font-family="Arial,sans-serif">Tomte ${tomteAreal} m²</text></g>`:"";
const roomEls=rooms.map(r=>{
const fill=r.isBYA?`url(#${uid}-hatch)`:(r.isFelles?"#e8edf3":"#fafbfc");
const stroke=r.isFelles?"#94a3b8":"#1e293b";
const sw=r.isFelles?1:1.2;
const name=String(r.type||"").replace(/&/g,"&amp;").replace(/</g,"&lt;");
const ul=String(r.unitLabel||"").replace(/&/g,"&amp;");
const areaStr=(r.area||0).toFixed(1);
return`<g id="r-${r.id}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/><text x="${r.x+r.w/2}" y="${r.y+r.h/2-10}" text-anchor="middle" font-size="11" font-weight="600" fill="#0f172a" font-family="Arial,sans-serif">${name}</text><text x="${r.x+r.w/2}" y="${r.y+r.h/2+4}" text-anchor="middle" font-size="10" fill="${r.isFelles?"#64748b":"#475569"}" font-family="Arial,sans-serif">${ul}</text><text x="${r.x+r.w/2}" y="${r.y+r.h/2+18}" text-anchor="middle" font-size="10" fill="#334155" font-family="Arial,sans-serif">${areaStr} m²</text></g>`;
}).join("");
return`<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><pattern id="${uid}-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e8edf0" stroke-width="0.5"/></pattern><pattern id="${uid}-gl" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="url(#${uid}-grid)"/><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#d8dee6" stroke-width="1"/></pattern><pattern id="${uid}-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45 0 0)"><line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" stroke-width="1.2"/></pattern></defs><rect width="100%" height="100%" fill="url(#${uid}-gl)"/>${tomteG}${roomEls}${outer}<text x="24" y="28" font-size="13" font-weight="700" fill="#334155" font-family="Arial,sans-serif">${String(floorTitle).replace(/&/g,"&amp;")}</text></svg>`;
}

async function svgXmlToPngDataUrl(svgXml){
const blob=new Blob([svgXml],{type:"image/svg+xml;charset=utf-8"});
const url=URL.createObjectURL(blob);
try{
const img=new Image();
await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url;});
const canvas=document.createElement("canvas");
canvas.width=1200;canvas.height=800;
const ctx=canvas.getContext("2d");
ctx.fillStyle="#f8fafc";
ctx.fillRect(0,0,1200,800);
ctx.drawImage(img,0,0);
return canvas.toDataURL("image/png");
}finally{URL.revokeObjectURL(url);}
}

const T = {
  bg: "#f7f9fc",
  surface: "#ffffff",
  surfaceHigh: "#f8fafc",
  surfaceDim: "#f1f5f9",
  border: "#e2e8f0",
  borderLight: "#f1f5f9",
  primary: "#3b82f6",
  primaryDark: "#2563eb",
  primaryLight: "#eff6ff",
  primaryGhost: "#3b82f610",
  onPrimary: "#ffffff",
  text: "#0f172a",
  textSecondary: "#475569",
  textMuted: "#94a3b8",
  textFaint: "#cbd5e1",
  green: "#10b981",
  greenLight: "#ecfdf5",
  red: "#ef4444",
  redLight: "#fef2f2",
  amber: "#f59e0b",
  amberLight: "#fffbeb",
  purple: "#7c3aed",
  purpleLight: "#f5f3ff",
  indigo: "#6366f1",
  indigoLight: "#eef2ff",
  cyan: "#0891b2",
  cyanLight: "#ecfeff",
  emerald: "#059669",
  emeraldLight: "#ecfdf5",
  shadow: "0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)",
  shadowMd: "0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -2px rgba(0,0,0,0.03)",
  shadowLg: "0 10px 15px -3px rgba(0,0,0,0.06), 0 4px 6px -4px rgba(0,0,0,0.03)",
  radius: 12,
  radiusSm: 8,
  radiusXs: 6,
  font: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
};

const iStyle={padding:"8px 12px",border:`1px solid ${T.border}`,borderRadius:T.radiusSm,fontSize:13,background:T.surface,color:T.text,width:"100%",boxSizing:"border-box",outline:"none",fontFamily:T.font,transition:"border-color 0.15s, box-shadow 0.15s"};

function useIsMobile(bp=768){const[m,s]=useState(typeof window!=="undefined"?window.innerWidth<bp:false);useEffect(()=>{const h=()=>s(window.innerWidth<bp);window.addEventListener("resize",h);return()=>window.removeEventListener("resize",h);},[bp]);return m;}

const RoomRowDesktop=memo(function RoomRowDesktop({id,type,l,b,v,h,etasje,unit,types,col,onCommit,onDelete,canDelete,showHeight,showFloor}){
  const[lt,setLt]=useState(l);const[bt,setBt]=useState(b);const[vt,setVt]=useState(v);const[ht,setHt]=useState(h||"");const[tp,setTp]=useState(type);const[et,setEt]=useState(etasje||ETASJER[0]);const[un,setUn]=useState(unit||ENHETER[0]);
  const commit=()=>onCommit(id,tp,lt,bt,vt,ht,et,un);
  const netto=roomNetto(lt,bt);const brutto=roomBrutto(lt,bt,vt);
  const hVal=pf(ht);const needsH24=showHeight&&VARIG_OPPHOLD.includes(tp);const needsH22=showHeight&&IKKE_VARIG.includes(tp);
  const hWarn24=needsH24&&hVal>0&&hVal<2.4;const hWarn22=needsH22&&hVal>0&&hVal<2.2;const hLow=showHeight&&hVal>0&&hVal<1.9;
  return(<>
    <div style={{display:"grid",gridTemplateColumns:showFloor?(showHeight?"110px 80px 90px 1fr 1fr 50px 50px 50px 50px 24px":"110px 80px 90px 1fr 1fr 60px 60px 60px 24px"):(showHeight?"120px 80px 1fr 1fr 60px 60px 50px 50px 28px":"120px 80px 1fr 1fr 70px 60px 60px 28px"),gap:4,padding:"8px 14px",borderBottom:`1px solid ${T.borderLight}`,alignItems:"center",background:hLow?T.redLight:(hWarn24||hWarn22)?T.amberLight:"transparent",transition:"background 0.15s"}}>
      <select value={tp} onChange={e=>{setTp(e.target.value);onCommit(id,e.target.value,lt,bt,vt,ht,et,un);}} style={{padding:"5px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}>{types.map(t=><option key={t}>{t}</option>)}</select>
      <select value={un} onChange={e=>{setUn(e.target.value);onCommit(id,tp,lt,bt,vt,ht,et,e.target.value);}} style={{padding:"5px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}>{ENHETER.map(u=><option key={u}>{u}</option>)}</select>
      {showFloor&&<select value={et} onChange={e=>{setEt(e.target.value);onCommit(id,tp,lt,bt,vt,ht,e.target.value,un);}} style={{padding:"5px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}>{ETASJER.map(e=><option key={e}>{e}</option>)}</select>}
      <input type="text" inputMode="decimal" value={lt} onChange={e=>setLt(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="text" inputMode="decimal" value={bt} onChange={e=>setBt(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="text" inputMode="decimal" value={vt} onChange={e=>setVt(e.target.value)} onBlur={commit} placeholder="0.20" style={iStyle}/>
      {showHeight&&<input type="text" inputMode="decimal" value={ht} onChange={e=>setHt(e.target.value)} onBlur={commit} placeholder="2.4" style={{...iStyle,borderColor:(hWarn24||hWarn22)?T.amber:hLow?T.red:T.border}}/>}
      <div style={{textAlign:"right",fontSize:12,fontWeight:600,color:netto>0?col:T.textFaint,fontFamily:T.font}}>{netto?netto.toFixed(2):"--"}</div>
      <div style={{textAlign:"right",fontSize:11,color:brutto>0?T.textSecondary:T.textFaint,fontFamily:T.font}}>{brutto?brutto.toFixed(2):"--"}</div>
      <button onClick={()=>onDelete(id)} disabled={!canDelete} style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?T.textMuted:"#e2e8f0",fontSize:16,padding:0,lineHeight:1,transition:"color 0.15s"}}>{"×"}</button>
    </div>
    {showHeight&&hLow&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.red,fontWeight:500}}>Arealet er ikke måleverdig — takhøyde under 1,9 m.</div>}
    {showHeight&&!hLow&&hWarn24&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.amber,fontWeight:500}}>Minstekrav for varig opphold er 2,4 m (TEK17).</div>}
    {showHeight&&!hLow&&hWarn22&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.amber,fontWeight:500}}>Minstekrav for {tp.toLowerCase()} er 2,2 m (TEK17).</div>}
    {pf(bt)>0&&pf(bt)<0.6&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.red,fontWeight:500}}>Bredden er under 0,6 m — arealet er ikke måleverdig.</div>}
    </>
  );
});

const RoomRowMobile=memo(function RoomRowMobile({id,type,l,b,v,h,etasje,unit,types,col,onCommit,onDelete,canDelete,showHeight,showFloor}){
  const[lt,setLt]=useState(l);const[bt,setBt]=useState(b);const[vt,setVt]=useState(v);const[ht,setHt]=useState(h||"");const[tp,setTp]=useState(type);const[et,setEt]=useState(etasje||ETASJER[0]);const[un,setUn]=useState(unit||ENHETER[0]);
  const commit=()=>onCommit(id,tp,lt,bt,vt,ht,et,un);
  const netto=roomNetto(lt,bt);const hVal=pf(ht);
  const needsH24=showHeight&&VARIG_OPPHOLD.includes(tp);const needsH22=showHeight&&IKKE_VARIG.includes(tp);const hWarn24=needsH24&&hVal>0&&hVal<2.4;const hWarn22=needsH22&&hVal>0&&hVal<2.2;const hLow=showHeight&&hVal>0&&hVal<1.9;
  return(
    <div style={{padding:14,borderBottom:`1px solid ${T.borderLight}`,background:hLow?T.redLight:(hWarn24||hWarn22)?T.amberLight:T.surface,transition:"background 0.15s"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,gap:6}}>
        <select value={tp} onChange={e=>{setTp(e.target.value);onCommit(id,e.target.value,lt,bt,vt,ht,et,un);}} style={{padding:"6px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:13,background:T.surfaceHigh,color:T.text,flex:1,fontFamily:T.font}}>{types.map(t=><option key={t}>{t}</option>)}</select>
        <select value={un} onChange={e=>{setUn(e.target.value);onCommit(id,tp,lt,bt,vt,ht,et,e.target.value);}} style={{padding:"6px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:90,fontFamily:T.font}}>{ENHETER.map(u=><option key={u}>{u}</option>)}</select>
        {showFloor&&<select value={et} onChange={e=>{setEt(e.target.value);onCommit(id,tp,lt,bt,vt,ht,e.target.value,un);}} style={{padding:"6px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.primary,width:90,fontFamily:T.font}}>{ETASJER.map(e=><option key={e}>{e}</option>)}</select>}
        <button onClick={()=>onDelete(id)} disabled={!canDelete} style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?T.textMuted:"#e2e8f0",fontSize:20,padding:"0 4px"}}>{"×"}</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:showHeight?"1fr 1fr 1fr 1fr":"1fr 1fr 1fr",gap:8,marginBottom:8}}>
        <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>L (m)</div><input type="text" inputMode="decimal" value={lt} onChange={e=>setLt(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/></div>
        <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>B (m)</div><input type="text" inputMode="decimal" value={bt} onChange={e=>setBt(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/></div>
        <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>Vegg</div><input type="text" inputMode="decimal" value={vt} onChange={e=>setVt(e.target.value)} onBlur={commit} placeholder="0.20" style={iStyle}/></div>
        {showHeight&&<div><div style={{fontSize:10,color:(hWarn24||hWarn22)?T.amber:hLow?T.red:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>H (m)</div><input type="text" inputMode="decimal" value={ht} onChange={e=>setHt(e.target.value)} onBlur={commit} placeholder="2.4" style={{...iStyle,borderColor:(hWarn24||hWarn22)?T.amber:hLow?T.red:T.border}}/></div>}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontSize:12,color:T.textSecondary,fontFamily:T.font}}>Netto: <b style={{color:netto>0?col:T.textFaint}}>{netto?netto.toFixed(2):"--"} m{"²"}</b></span>
        {hWarn24&&<span style={{fontSize:11,color:T.amber,fontWeight:600}}>TEK17: Min 2,4 m for varig opphold</span>}
        {hWarn22&&<span style={{fontSize:11,color:T.amber,fontWeight:600}}>TEK17: Min 2,2 m for {tp.toLowerCase()}</span>}
        {hLow&&<span style={{fontSize:11,color:T.red,fontWeight:600}}>Ikke måleverdig (under 1,9 m)</span>}
        {pf(bt)>0&&pf(bt)<0.6&&<span style={{fontSize:11,color:T.red,fontWeight:600}}>Bredde under 0,6 m</span>}
      </div>
    </div>
  );
});

const BYARowDesktop=memo(function BYARowDesktop({id,type:iT,l:iL,b:iB,v:iV,onCommit,onDelete,canDelete}){
  const[type,setType]=useState(iT);const[l,setL]=useState(iL);const[b,setB]=useState(iB);const[v,setV]=useState(iV);
  const commit=()=>onCommit(id,type,l,b,v);const{bya,netto,f}=byaBYA(l,b,v,type);
  return(<div style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"8px 14px",borderBottom:`1px solid ${T.borderLight}`,alignItems:"center"}}>
    <select value={type} onChange={e=>{setType(e.target.value);onCommit(id,e.target.value,l,b,v);}} style={{padding:"5px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}>{BYA_T.map(t=><option key={t}>{t}</option>)}</select>
    <input type="text" inputMode="decimal" value={l} onChange={e=>setL(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
    <input type="text" inputMode="decimal" value={b} onChange={e=>setB(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
    <input type="text" inputMode="decimal" value={v} onChange={e=>setV(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
    <div style={{textAlign:"right",fontSize:12,color:netto>0?T.textSecondary:T.textFaint,fontFamily:T.font}}>{netto?netto.toFixed(2):"--"}</div>
    <div style={{textAlign:"right",fontSize:13,fontWeight:600,color:bya>0?T.amber:T.textFaint,fontFamily:T.font}}>{bya?bya.toFixed(2):"--"}{f<1&&bya?<span style={{fontSize:10,color:T.textMuted,display:"block"}}>50%</span>:null}</div>
    <button onClick={()=>onDelete(id)} disabled={!canDelete} style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?T.textMuted:"#e2e8f0",fontSize:16,padding:0,lineHeight:1}}>{"×"}</button>
  </div>);
});

const BYARowMobile=memo(function BYARowMobile({id,type:iT,l:iL,b:iB,v:iV,onCommit,onDelete,canDelete}){
  const[type,setType]=useState(iT);const[l,setL]=useState(iL);const[b,setB]=useState(iB);const[v,setV]=useState(iV);
  const commit=()=>onCommit(id,type,l,b,v);const{bya,f}=byaBYA(l,b,v,type);
  return(<div style={{padding:14,borderBottom:`1px solid ${T.borderLight}`,background:T.surface}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
      <select value={type} onChange={e=>{setType(e.target.value);onCommit(id,e.target.value,l,b,v);}} style={{padding:"6px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:13,background:T.surfaceHigh,color:T.text,flex:1,marginRight:8,fontFamily:T.font}}>{BYA_T.map(t=><option key={t}>{t}</option>)}</select>
      <button onClick={()=>onDelete(id)} disabled={!canDelete} style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?T.textMuted:"#e2e8f0",fontSize:20,padding:"0 4px"}}>{"×"}</button>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:8}}>
      <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>L (m)</div><input type="text" inputMode="decimal" value={l} onChange={e=>setL(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/></div>
      <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>B (m)</div><input type="text" inputMode="decimal" value={b} onChange={e=>setBt(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/></div>
      <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>Vegg</div><input type="text" inputMode="decimal" value={v} onChange={e=>setVt(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/></div>
    </div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:12,color:T.textSecondary,fontFamily:T.font}}>BYA: <b style={{color:bya>0?T.amber:T.textFaint}}>{bya?bya.toFixed(2):"--"} m{"²"}</b></span>{f<1&&bya>0&&<span style={{fontSize:11,color:T.textMuted}}>50%-regel</span>}</div>
  </div>);
});

function Card({children,p,style}){return<div style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,boxShadow:T.shadow,padding:p||20,...(style||{})}}>{children}</div>;}
function Badge({label,col}){return<span style={{padding:"3px 10px",background:col+"14",color:col,borderRadius:20,fontSize:11,fontWeight:600,display:"inline-block",letterSpacing:".01em"}}>{label}</span>;}
function Btn({label,onClick,primary,small,disabled}){return<button onClick={onClick} disabled={disabled} style={{padding:small?"7px 16px":"10px 20px",background:primary?T.primary:T.surface,color:primary?T.onPrimary:T.primary,border:primary?"none":`1px solid ${T.border}`,borderRadius:T.radiusSm,fontSize:small?12:13,fontWeight:600,cursor:disabled?"not-allowed":"pointer",opacity:disabled?0.6:1,display:"inline-flex",alignItems:"center",gap:6,fontFamily:T.font,transition:"all 0.15s",boxShadow:primary?"0 1px 3px rgba(59,130,246,0.3)":"none"}}>{label}</button>;}
function KPI({label,value,sub}){return<Card p="18px 20px"><div style={{fontSize:10,color:T.textMuted,marginBottom:8,fontWeight:700,textTransform:"uppercase",letterSpacing:".06em"}}>{label}</div><div style={{fontSize:24,fontWeight:800,color:T.text,letterSpacing:"-1px",lineHeight:1,fontFamily:T.font}}>{value}</div>{sub&&<div style={{fontSize:11,color:T.textMuted,marginTop:6}}>{sub}</div>}</Card>;}

const RoomTable=memo(function RoomTable({rows,onCommit,onDelete,onAdd,types,col,label,showHeight,showFloor,isMobile}){
  const sumN=rows.reduce((s,r)=>s+roomNetto(r.l,r.b),0);
  const hWarns=showHeight?rows.filter(r=>{const hv=pf(r.h);return hv>0&&((VARIG_OPPHOLD.includes(r.type)&&hv<2.4)||(IKKE_VARIG.includes(r.type)&&hv<2.2)||hv<1.9);}).length:0;

  const floorGroups=useMemo(()=>{
    if(!showFloor)return null;
    const groups={};
    ETASJER.forEach(e=>{const g=rows.filter(r=>(r.etasje||ETASJER[0])===e);if(g.length>0)groups[e]=g;});
    return groups;
  },[rows,showFloor]);

  const floorSum=(floorRows)=>floorRows.reduce((s,r)=>s+roomNetto(r.l,r.b),0);

  const desktopHeaders=showFloor?(showHeight?["Type","Enhet","Etasje","L (m)","B (m)","Vegg","H","Netto","Brutto",""]:["Type","Enhet","Etasje","L (m)","B (m)","Vegg","Netto","Brutto",""]):(showHeight?["Type","Enhet","L (m)","B (m)","Vegg","H","Netto","Brutto",""]:["Type","Enhet","L (m)","B (m)","Vegg","Netto","Brutto",""]);
  const desktopCols=showFloor?(showHeight?"110px 80px 90px 1fr 1fr 50px 50px 50px 50px 24px":"110px 80px 90px 1fr 1fr 60px 60px 60px 24px"):(showHeight?"120px 80px 1fr 1fr 60px 60px 50px 50px 28px":"120px 80px 1fr 1fr 70px 60px 60px 28px");

  const renderRow=(r)=>isMobile?
    <RoomRowMobile key={r.id} id={r.id} type={r.type} l={r.l} b={r.b} v={r.v} h={r.h} etasje={r.etasje} unit={r.unit} types={types} col={col} onCommit={onCommit} onDelete={onDelete} canDelete={rows.length>1} showHeight={showHeight} showFloor={showFloor}/>:
    <RoomRowDesktop key={r.id} id={r.id} type={r.type} l={r.l} b={r.b} v={r.v} h={r.h} etasje={r.etasje} unit={r.unit} types={types} col={col} onCommit={onCommit} onDelete={onDelete} canDelete={rows.length>1} showHeight={showHeight} showFloor={showFloor}/>;

  return(
    <div style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,boxShadow:T.shadow,marginBottom:16,overflow:"hidden"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",borderBottom:`1px solid ${T.border}`,background:T.surfaceHigh,flexWrap:"wrap",gap:6}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:10,height:10,borderRadius:"50%",background:col}}/>
          <span style={{fontSize:13,fontWeight:700,color:T.text,fontFamily:T.font}}>{label}</span>
          {hWarns>0&&<Badge label={hWarns+" takhøyde"} col={T.amber}/>}
        </div>
        <span style={{fontSize:12,color:T.textMuted,fontFamily:T.font}}>Netto <b style={{color:col}}>{sumN.toFixed(2)}</b> m{"²"}</span>
      </div>
      {rows.length===0?(
        <div style={{textAlign:"center",padding:"28px",color:T.textMuted,fontSize:13,fontFamily:T.font}}><div style={{marginBottom:10}}>Ingen rom lagt til.</div><Btn label="+ Legg til rom" onClick={onAdd} small/></div>
      ):(
        <div>
          {!isMobile&&<div style={{display:"grid",gridTemplateColumns:desktopCols,gap:4,padding:"7px 14px",background:T.surfaceDim,borderBottom:`1px solid ${T.border}`}}>{desktopHeaders.map((h,i)=><div key={i} style={{fontSize:10,color:T.textMuted,fontWeight:700,textTransform:"uppercase",letterSpacing:".04em"}}>{h}</div>)}</div>}

          {showFloor&&floorGroups?Object.entries(floorGroups).map(([floor,fRows])=>(
            <div key={floor}>
              <div style={{padding:"8px 14px",background:T.primaryLight,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:12,fontWeight:700,color:T.primary}}>{floor}</span>
                <span style={{fontSize:11,color:T.textSecondary}}>{floorSum(fRows).toFixed(2)} m{"²"}</span>
              </div>
              {fRows.map(renderRow)}
            </div>
          )):rows.map(renderRow)}

          <div style={{padding:"10px 14px"}}><button onClick={onAdd} style={{padding:"7px 16px",background:"none",border:`1px dashed ${col}40`,borderRadius:T.radiusXs,fontSize:12,color:col,cursor:"pointer",fontWeight:500,fontFamily:T.font,transition:"all 0.15s"}}>+ Legg til rom</button></div>
        </div>
      )}
    </div>
  );
});

const BYATable=memo(function BYATable({rows,onCommit,onDelete,onAdd,isMobile}){
  const tot=rows.reduce((s,r)=>s+byaBYA(r.l,r.b,r.v,r.type).bya,0);
  return(<div style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,boxShadow:T.shadow,overflow:"hidden",marginBottom:16}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",borderBottom:`1px solid ${T.border}`,background:T.surfaceHigh}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}><div style={{width:10,height:10,borderRadius:"50%",background:T.amber}}/><span style={{fontSize:13,fontWeight:700,color:T.text,fontFamily:T.font}}>Bygningsdeler</span></div>
      <span style={{fontSize:12,color:T.textMuted,fontFamily:T.font}}>BYA: <b style={{color:T.amber}}>{tot.toFixed(2)} m{"²"}</b></span>
    </div>
    {rows.length===0?(<div style={{textAlign:"center",padding:"28px",color:T.textMuted,fontSize:13}}><div style={{marginBottom:10}}>Ingen bygningsdeler.</div><Btn label="+ Legg til" onClick={onAdd} small/></div>):(<div>
      {!isMobile&&<div style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"7px 14px",background:T.surfaceDim,borderBottom:`1px solid ${T.border}`}}>{["Type","L (m)","B (m)","Vegg (m)","Netto","BYA m²",""].map((h,i)=><div key={i} style={{fontSize:10,color:T.textMuted,fontWeight:700,textTransform:"uppercase",letterSpacing:".04em"}}>{h}</div>)}</div>}
      {rows.map(r=>isMobile?<BYARowMobile key={r.id} id={r.id} type={r.type} l={r.l} b={r.b} v={r.v} onCommit={onCommit} onDelete={onDelete} canDelete={rows.length>1}/>:<BYARowDesktop key={r.id} id={r.id} type={r.type} l={r.l} b={r.b} v={r.v} onCommit={onCommit} onDelete={onDelete} canDelete={rows.length>1}/>)}
      <div style={{padding:"10px 14px"}}><button onClick={onAdd} style={{padding:"7px 16px",background:"none",border:`1px dashed ${T.amber}40`,borderRadius:T.radiusXs,fontSize:12,color:T.amber,cursor:"pointer",fontWeight:500,fontFamily:T.font}}>+ Legg til</button></div>
    </div>)}
  </div>);
});

const NAV=[
{id:"dash",label:"Oversikt",icon:"dashboard"},
{id:"bra",label:"BRA",icon:"square_foot"},
{id:"bya",label:"BYA",icon:"home_work"},
{id:"ugrad",label:"U-grad",icon:"thermostat"},
{id:"klima",label:"Klimagass",icon:"eco"},
{id:"sitemap",label:"Visuell plan",icon:"map"},
{id:"rapport",label:"Rapport",icon:"description"},
{id:"regler",label:"Regelverk",icon:"gavel"}
];

const LandingPage=memo(function LandingPage({onEnter}){
  const features=[
    {icon:"⊞",title:"BRA / BTA",desc:"Bruksareal og bruttoareal med etasjevis gruppering, takhøyde-kontroll og KVA-beregning."},
    {icon:"⊡",title:"BYA",desc:"Bebygd areal med 50 %-regel for overbygde arealer og biloppstillingsplasser."},
    {icon:"◈",title:"Utnyttelsesgrad",desc:"Automatisk kontroll mot reguleringsplan. %-BYA og %-BRA sammenligning."},
    {icon:"◇",title:"Klimagass",desc:"Forenklet klimagassindikator etter TEK17 § 17-1 med referanseverdier."},
    {icon:"▤",title:"Regelverk",desc:"27 regelverkskort med søk — TEK17, NS 3940:2023, DiBK-veiledninger."},
    {icon:"↓",title:"PDF-rapport",desc:"Profesjonell rapport med alle beregninger, klar for innsending eller arkiv."},
  ];
  return(
    <div style={{minHeight:"100vh",background:T.bg,fontFamily:T.font,display:"flex",flexDirection:"column"}}>
      <div style={{position:"fixed",inset:0,opacity:.02,backgroundImage:"linear-gradient(#94a3b8 1px,transparent 1px),linear-gradient(90deg,#94a3b8 1px,transparent 1px)",backgroundSize:"60px 60px",pointerEvents:"none",zIndex:0}}/>
      <header style={{position:"relative",zIndex:2,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"18px 32px",borderBottom:`1px solid ${T.border}`}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:36,height:36,borderRadius:10,background:`linear-gradient(135deg,${T.primary},${T.primaryDark})`,display:"flex",alignItems:"center",justifyContent:"center",color:T.onPrimary,fontWeight:800,fontSize:16,boxShadow:"0 2px 8px rgba(59,130,246,0.25)"}}>B</div>
          <div>
            <span style={{fontSize:16,fontWeight:700,color:T.text,letterSpacing:"-.02em"}}>ByggKalk Pro</span>
            <div style={{fontSize:10,color:T.textMuted,marginTop:-1}}>Technical Atelier</div>
          </div>
        </div>
        <a href="mailto:hamimihrari@gmail.com" style={{fontSize:13,color:T.textSecondary,textDecoration:"none"}}>hamimihrari@gmail.com</a>
      </header>
      <section style={{position:"relative",zIndex:1,flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"60px 24px 40px",textAlign:"center"}}>
        <div style={{display:"inline-flex",alignItems:"center",gap:8,background:T.surfaceDim,border:`1px solid ${T.border}`,borderRadius:20,padding:"6px 16px",marginBottom:28}}>
          <span style={{width:6,height:6,borderRadius:"50%",background:T.green}}/>
          <span style={{fontSize:12,color:T.textSecondary,fontWeight:500}}>NS 3940:2023  ·  TEK17  ·  Gratis verktøy</span>
        </div>
       <h1 style={{fontSize:"clamp(32px, 5vw, 52px)",fontWeight:800,color:T.text,lineHeight:1.1,letterSpacing:"-.03em",maxWidth:700,margin:"0 auto 16px"}}>
Enklere vei til korrekte arealtall
</h1>
        <p style={{fontSize:"clamp(15px, 2vw, 18px)",color:T.textSecondary,maxWidth:520,lineHeight:1.65,margin:"0 auto 36px"}}>
          Beregn BRA, BYA, BTA og utnyttelsesgrad i henhold til gjeldende regelverk. Ett verktøy, full kontroll.
        </p>
        <button onClick={onEnter} style={{padding:"14px 40px",background:T.primary,color:T.onPrimary,border:"none",borderRadius:T.radiusSm,fontSize:15,fontWeight:600,cursor:"pointer",letterSpacing:"-.01em",boxShadow:"0 4px 14px rgba(59,130,246,0.3)",transition:"transform .15s,box-shadow .15s",fontFamily:T.font}}
          onMouseEnter={e=>{e.target.style.transform="translateY(-1px)";e.target.style.boxShadow="0 6px 20px rgba(59,130,246,0.35)";}}
          onMouseLeave={e=>{e.target.style.transform="";e.target.style.boxShadow="0 4px 14px rgba(59,130,246,0.3)";}}>
          Kom i gang →
        </button>
        <div style={{marginTop:48,display:"flex",alignItems:"center",gap:12,color:T.textFaint}}>
          <div style={{width:40,height:1,background:T.textFaint}}/>
          <span style={{fontSize:11,letterSpacing:".1em",textTransform:"uppercase"}}>Funksjoner</span>
          <div style={{width:40,height:1,background:T.textFaint}}/>
        </div>
      </section>
      <section style={{position:"relative",zIndex:1,padding:"0 24px 48px",maxWidth:960,margin:"0 auto",width:"100%"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:16}}>
          {features.map((f,i)=>(
            <div key={i} style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:T.radius,padding:"22px 24px",transition:"border-color .2s,box-shadow .2s"}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor=T.textMuted;e.currentTarget.style.boxShadow=T.shadowMd;}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.boxShadow="none";}}>
              <div style={{fontSize:20,marginBottom:10,color:T.textSecondary}}>{f.icon}</div>
              <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:6}}>{f.title}</div>
              <div style={{fontSize:13,color:T.textSecondary,lineHeight:1.6}}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>
      <footer style={{position:"relative",zIndex:1,borderTop:`1px solid ${T.border}`,padding:"28px 32px",display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:12}}>
        <div>
          <div style={{fontSize:13,fontWeight:600,color:T.text}}>Hamim Ihrari</div>
          <div style={{fontSize:12,color:T.textMuted,marginTop:2}}>Student  ·  Fagskolen Oslo  ·  Bygg og anlegg</div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:16}}>
          <a href="mailto:hamimihrari@gmail.com" style={{fontSize:12,color:T.textSecondary,textDecoration:"none"}}>hamimihrari@gmail.com</a>
          <span style={{fontSize:11,color:T.textFaint}}>2026</span>
        </div>
      </footer>
    </div>
  );
});

const BYGG_TYPER=[
  {id:"enebolig",label:"Enebolig (tre)",co2:3.5},
  {id:"enebolig_mur",label:"Enebolig (mur/betong)",co2:5.5},
  {id:"rekkehus",label:"Rekkehus",co2:4.0},
  {id:"leilighet",label:"Leilighetsbygg (tre)",co2:5.0},
  {id:"leilighet_betong",label:"Leilighetsbygg (betong)",co2:7.5},
  {id:"kontor",label:"Kontorbygg",co2:8.0},
  {id:"skole",label:"Skole/barnehage",co2:6.5},
  {id:"industri",label:"Industri/lager",co2:4.5},
];

const PageKlima=memo(function PageKlima({totBTA,isMobile,klimaType,setKlimaType}){
  const valgt=BYGG_TYPER.find(b=>b.id===klimaType)||BYGG_TYPER[0];
  const totalCO2=totBTA>0?totBTA*valgt.co2:0;
  const perAr=valgt.co2/50;
  const dkGrense=12;
  const underDK=valgt.co2<=dkGrense;

  return(<div>
    <div style={{marginBottom:20}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.5px",fontFamily:T.font}}>Forenklet klimagassindikator</div><span style={{padding:"3px 8px",background:T.primaryLight,border:`1px solid #93c5fd`,borderRadius:T.radiusXs,fontSize:10,fontWeight:700,color:T.primary}}>Beta</span></div>
      <div style={{fontSize:13,color:T.textSecondary,marginTop:4}}>Veiledende overslag over materialutslipp. Ikke et fullstendig klimagassregnskap.</div>
    </div>
    <div style={{padding:"12px 16px",background:T.emeraldLight,border:"1px solid #a7f3d0",borderRadius:10,fontSize:12,color:"#065f46",lineHeight:1.7,marginBottom:16}}>
      Denne kalkulatoren gir et veiledende overslag basert på bygningstype — ikke et fullstendig klimagassregnskap etter NS 3720. Verdiene dekker kun materialutslipp (A1–A3). Danmarks grenseverdi på 12 kg inkluderer både materialer og energi i drift.
    </div>
    <Card style={{marginBottom:16}}>
      <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`,fontFamily:T.font}}>Inndata</div>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:16}}>
        <div>
          <div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:600}}>Bygningstype</div>
          <select value={klimaType} onChange={e=>setKlimaType(e.target.value)} style={{padding:"10px 14px",border:`1px solid ${T.border}`,borderRadius:T.radiusSm,fontSize:13,background:T.surface,color:T.text,width:"100%",boxSizing:"border-box",cursor:"pointer",fontWeight:500,fontFamily:T.font}}>
            {BYGG_TYPER.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
          <div style={{fontSize:11,color:T.textMuted,marginTop:6}}>Referanse: {valgt.co2} kg CO₂e per m² BTA</div>
        </div>
        <div>
          <div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:600}}>Bruttoareal (BTA)</div>
          <div style={{padding:"12px 16px",background:T.purpleLight,borderRadius:T.radiusSm,border:"1px solid #c4b5fd"}}>
            <div style={{fontSize:24,fontWeight:800,color:T.purple,fontFamily:T.font}}>{totBTA>0?totBTA.toFixed(1):"0"} <span style={{fontSize:13,fontWeight:400,color:T.textMuted}}>m²</span></div>
          </div>
          <div style={{fontSize:11,color:T.textMuted,marginTop:6}}>Hentes fra BRA-kalkulatoren.</div>
        </div>
      </div>
    </Card>

    {totBTA>0?(<>
      <Card style={{marginBottom:16,border:`2px solid ${underDK?T.green:T.cyan}`}}>
        <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`,fontFamily:T.font}}>Resultat</div>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr":"1fr 1fr 1fr 1fr",gap:12,marginBottom:16}}>
          {[
            {tittel:"Totalt",verdi:(totalCO2/1000).toFixed(1),enhet:"tonn CO₂e"},
            {tittel:"Per m² BTA",verdi:valgt.co2.toFixed(1),enhet:"kg CO₂e"},
            {tittel:"Per år (50 år)",verdi:perAr.toFixed(2),enhet:"kg (kun materialer)"},
            {tittel:"DK-grense",verdi:underDK?"Under":"Over",enhet:"12 kg (mat.+energi)"},
          ].map(k=>{const isLast=k.tittel==="DK-grense";return<div key={k.tittel} style={{padding:14,background:isLast?(underDK?T.greenLight:T.redLight):T.greenLight,borderRadius:10,textAlign:"center"}}>
            <div style={{fontSize:10,color:isLast?(underDK?T.green:T.red):T.green,fontWeight:600,textTransform:"uppercase",letterSpacing:".04em",marginBottom:4}}>{k.tittel}</div>
            <div style={{fontSize:22,fontWeight:800,color:isLast?(underDK?T.green:T.red):T.text,fontFamily:T.font}}>{k.verdi}</div>
            <div style={{fontSize:11,color:T.textSecondary,marginTop:2}}>{k.enhet}</div>
          </div>;})}
        </div>
        <div style={{padding:"8px 12px",background:T.amberLight,borderRadius:T.radiusSm,border:"1px solid #fde68a",fontSize:11,color:"#92400e",marginBottom:12}}>DK-grensen på 12 kg/m²/år inkluderer både materialer og energibruk i drift. Vårt estimat viser kun materialdelen, så tallet er vesentlig lavere.</div>
        <div style={{marginBottom:6,display:"flex",justifyContent:"space-between",fontSize:11,color:T.textMuted}}><span>0</span><span style={{color:T.amber}}>DK-grense: 12</span><span>20 kg</span></div>
        <div style={{background:T.surfaceDim,borderRadius:20,height:14,position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",left:0,top:0,height:"100%",width:Math.min(valgt.co2/20*100,100)+"%",background:underDK?T.green:T.red,borderRadius:20,transition:"width .5s"}}/>
          <div style={{position:"absolute",left:"60%",top:0,height:"100%",width:3,background:T.amber,opacity:.8}}/>
        </div>
      </Card>
      <Card style={{marginBottom:16}}>
        <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:14,paddingBottom:10,borderBottom:`1px solid ${T.border}`,fontFamily:T.font}}>Sammenligning</div>
        {BYGG_TYPER.map(b=>{const pct=b.co2/10*100;const aktiv=b.id===klimaType;return(
          <div key={b.id} style={{display:"flex",alignItems:"center",gap:10,marginBottom:6,padding:aktiv?"8px 10px":"4px 10px",background:aktiv?T.primaryLight:"transparent",borderRadius:T.radiusSm,border:aktiv?`1px solid #bfdbfe`:`1px solid transparent`,cursor:"pointer",transition:"all 0.15s"}} onClick={()=>setKlimaType(b.id)}>
            <div style={{fontSize:12,color:aktiv?T.primary:T.text,fontWeight:aktiv?700:400,width:isMobile?110:190,flexShrink:0}}>{b.label}</div>
            <div style={{flex:1,background:T.surfaceDim,borderRadius:10,height:10,position:"relative",overflow:"hidden"}}>
              <div style={{position:"absolute",left:0,top:0,height:"100%",width:Math.min(pct,100)+"%",background:b.co2<=5?T.green:b.co2<=8?T.amber:T.red,borderRadius:10,transition:"width .3s"}}/>
            </div>
            <div style={{fontSize:12,fontWeight:600,color:T.text,width:60,textAlign:"right"}}>{b.co2} kg</div>
          </div>
        );})}
      </Card>
    </>):(
      <Card><div style={{textAlign:"center",padding:"40px 20px"}}><div style={{fontSize:15,fontWeight:700,color:T.text,marginBottom:6}}>Ingen BTA beregnet</div><div style={{fontSize:13,color:T.textSecondary}}>Legg inn rom i BRA-kalkulatoren for å beregne klimagassutslipp.</div></div></Card>
    )}
  </div>);
});

const PageRegler=memo(function PageRegler(){
  const[q,setQ]=useState("");const[kat,setKat]=useState("Alle");
  const kats=["Alle","BRA-i","BRA-b","BRA-e","BYA","U-grad","Avstand","TEK17"];
  const filtered=useMemo(()=>REGLER.filter(r=>(kat==="Alle"||r.kat===kat)&&(!q||r.tittel.toLowerCase().includes(q.toLowerCase())||r.tekst.toLowerCase().includes(q.toLowerCase()))),[q,kat]);
  return(<div>
    <div style={{marginBottom:20}}><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.4px",marginBottom:2,fontFamily:T.font}}>Regelverk</div><div style={{fontSize:13,color:T.textSecondary}}>Søk i byggeregler og normer.</div></div>
    <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
      <input type="text" value={q} onChange={e=>setQ(e.target.value)} placeholder="Søk i regelverk..." style={{flex:1,minWidth:180,padding:"10px 14px",border:`1px solid ${T.border}`,borderRadius:T.radiusSm,fontSize:13,background:T.surface,color:T.text,outline:"none",boxSizing:"border-box",fontFamily:T.font}}/>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{kats.map(k=><button key={k} onClick={()=>setKat(k)} style={{padding:"7px 14px",borderRadius:T.radiusSm,border:`1px solid ${kat===k?T.primary:T.border}`,background:kat===k?T.primaryLight:T.surface,color:kat===k?T.primary:T.textSecondary,fontSize:12,cursor:"pointer",fontWeight:kat===k?600:400,fontFamily:T.font,transition:"all 0.15s"}}>{k}</button>)}</div>
    </div>
    {filtered.length===0?<div style={{textAlign:"center",padding:"40px",color:T.textMuted,fontSize:13}}>Ingen resultater.</div>:
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:12}}>
      {filtered.map(r=><div key={r.id} style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,boxShadow:T.shadow,padding:"18px 18px 16px",borderLeft:`3px solid ${r.farge}`,transition:"box-shadow 0.15s"}}
        onMouseEnter={e=>e.currentTarget.style.boxShadow=T.shadowMd}
        onMouseLeave={e=>e.currentTarget.style.boxShadow=T.shadow}>
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:10,marginBottom:8}}><div style={{fontSize:13,fontWeight:700,color:T.text}}>{r.tittel}</div><Badge label={r.kat} col={r.farge}/></div>
        <div style={{fontSize:13,color:T.textSecondary,lineHeight:1.7}}>{r.tekst}</div>
      </div>)}
    </div>}
  </div>);
});

const PageDash=memo(function PageDash({totBRA,totBTA,totBYA,ugrad,ugCol,ugOk,onGo}){
  const sc=[{id:"bra",label:"BRA-kalkulator",sub:"Beregn bruksareal",col:T.primary,icon:"square_foot"},{id:"bya",label:"BYA-kalkulator",sub:"Beregn bebygd areal",col:T.amber,icon:"home_work"},{id:"ugrad",label:"Utnyttelsesgrad",sub:"Kontroller mot reguleringsplan",col:T.green,icon:"thermostat"},{id:"klima",label:"Klimagass",sub:"Forenklet utslippsindikator",col:T.emerald,icon:"eco"},{id:"regler",label:"Regelverk",sub:"TEK17 og NS 3940",col:T.cyan,icon:"gavel"},{id:"rapport",label:"Rapport",sub:"Last ned PDF-rapport",col:T.purple,icon:"description"}];
  return(<div>
    <div style={{marginBottom:24}}><div style={{fontSize:24,fontWeight:800,color:T.text,letterSpacing:"-0.5px",marginBottom:4,fontFamily:T.font}}>Oversikt</div><div style={{fontSize:13,color:T.textSecondary}}>Oversikt over dine beregninger og verktøy.</div></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:24}}>
      <KPI label="Total BRA" value={totBRA>0?totBRA.toFixed(1)+" m²":"--"} sub="Netto bruksareal"/>
      <KPI label="Total BYA" value={totBYA>0?totBYA.toFixed(1)+" m²":"--"} sub="Bebygd areal"/>
      <KPI label="U-grad" value={ugrad!==null?ugrad.toFixed(1)+"%":"--"} sub={ugOk===true?"Innenfor plan":ugOk===false?"Overskrider plan":"Ikke beregnet"}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:14}}>
      {sc.map(s=><div key={s.id} onClick={()=>onGo(s.id)} style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,boxShadow:T.shadow,padding:"20px 22px",cursor:"pointer",display:"flex",alignItems:"center",gap:14,transition:"all 0.2s"}}
        onMouseEnter={e=>{e.currentTarget.style.boxShadow=T.shadowMd;e.currentTarget.style.borderColor=s.col+"60";}}
        onMouseLeave={e=>{e.currentTarget.style.boxShadow=T.shadow;e.currentTarget.style.borderColor=T.border;}}>
        <div style={{width:44,height:44,borderRadius:T.radius,background:s.col+"12",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
          <span className="material-symbols-outlined" style={{fontSize:22,color:s.col}}>{s.icon}</span>
        </div>
        <div style={{flex:1}}>
          <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:2,fontFamily:T.font}}>{s.label}</div>
          <div style={{fontSize:12,color:T.textSecondary}}>{s.sub}</div>
        </div>
        <div style={{color:T.textFaint,fontSize:18}}>{"→"}</div>
      </div>)}
    </div>
  </div>);
});

const PageBRA=memo(function PageBRA({rI,rB,rE,kl,tba,totBRA,totBTA,totKVA,totBRAi,totBRAb,totBRAe,totKL,totTBA,commitRI,commitRB,commitRE,commitKL,commitTBA,deleteRI,deleteRB,deleteRE,deleteKL,deleteTBA,addRI,addRB,addRE,addKL,addTBA,onGo,isMobile}){
  const hWarns=rI.filter(r=>{const hv=pf(r.h);return hv>0&&((VARIG_OPPHOLD.includes(r.type)&&hv<2.4)||(IKKE_VARIG.includes(r.type)&&hv<2.2)||hv<1.9);}).length;
  const floorSums=useMemo(()=>{const s={};ETASJER.forEach(e=>{const sum=rI.filter(r=>(r.etasje||ETASJER[0])===e).reduce((a,r)=>a+roomNetto(r.l,r.b),0);if(sum>0)s[e]=sum;});return s;},[rI]);
  const hasFloors=Object.keys(floorSums).length>1;

  return(<div>
    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}><div><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.4px",marginBottom:2,fontFamily:T.font}}>BRA — Bruksareal</div><div style={{fontSize:13,color:T.textSecondary}}>Lengde x bredde per rom. Velg etasje per rom i BRA-i.</div></div><Btn label="Neste: BYA" onClick={()=>onGo("bya")} primary small/></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(100px,1fr))",gap:12,marginBottom:20}}><KPI label="Totalt BRA" value={totBRA.toFixed(2)+" m²"} sub="netto"/><KPI label="BRA-i" value={totBRAi.toFixed(2)+" m²"} sub="internt"/><KPI label="BRA-b" value={totBRAb.toFixed(2)+" m²"} sub="balkong"/><KPI label="BRA-e" value={totBRAe.toFixed(2)+" m²"} sub="eksternt"/><KPI label="Kjeller/Loft" value={totKL>0?totKL.toFixed(2)+" m²":"--"} sub="måleverdig"/><KPI label="TBA" value={totTBA>0?totTBA.toFixed(2)+" m²":"--"} sub="ikke i BRA"/></div>

    {hasFloors&&<div style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,padding:"14px 18px",marginBottom:16,boxShadow:T.shadow}}>
      <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:10,fontFamily:T.font}}>BRA-i per etasje</div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{Object.entries(floorSums).map(([floor,sum])=><div key={floor} style={{padding:"8px 14px",background:T.primaryLight,borderRadius:T.radiusSm,border:"1px solid #bfdbfe"}}><div style={{fontSize:10,color:T.primary,fontWeight:600,marginBottom:2}}>{floor}</div><div style={{fontSize:16,fontWeight:800,color:T.text,fontFamily:T.font}}>{sum.toFixed(2)} <span style={{fontSize:11,color:T.textMuted}}>m{"²"}</span></div></div>)}</div>
    </div>}
    <div style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,padding:"14px 18px",marginBottom:16,boxShadow:T.shadow}}>
      <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:10,fontFamily:T.font}}>BRA-i per seksjon / enhet</div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{ENHETER.map(un=>{
        const unSum = rI.filter(r=>(r.unit||ENHETER[0])===un).reduce((a,r)=>a+roomNetto(r.l,r.b),0);
        if(unSum===0) return null;
        return <div key={un} style={{padding:"8px 14px",background:T.surfaceHigh,borderRadius:T.radiusSm,border:`1px solid ${T.border}`}}><div style={{fontSize:10,color:T.textSecondary,fontWeight:600,marginBottom:2}}>{un}</div><div style={{fontSize:16,fontWeight:800,color:T.text,fontFamily:T.font}}>{unSum.toFixed(2)} <span style={{fontSize:11,color:T.textMuted}}>m{"²"}</span></div></div>;
      })}</div>
    </div>

    {hWarns>0&&<div style={{padding:"12px 16px",background:T.amberLight,border:"1px solid #fde68a",borderRadius:10,marginBottom:16,display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:18}}>{"⚠"}</span><div><div style={{fontSize:13,fontWeight:600,color:"#92400e"}}>{hWarns} rom med takhøyde under 2,4 m (TEK17)</div><div style={{fontSize:12,color:"#a16207"}}>Rom for varig opphold krever minst 2,4 m takhøyde.</div></div></div>}
    <RoomTable rows={rI} onCommit={commitRI} onDelete={deleteRI} onAdd={addRI} types={ROM_I} col="#1d4ed8" label="BRA-i" showHeight={true} showFloor={true} isMobile={isMobile}/>
    <RoomTable rows={rB} onCommit={commitRB} onDelete={deleteRB} onAdd={addRB} types={ROM_B} col={T.green} label="BRA-b" showHeight={true} showFloor={true} isMobile={isMobile}/>
    <RoomTable rows={rE} onCommit={commitRE} onDelete={deleteRE} onAdd={addRE} types={ROM_E} col={T.purple} label="BRA-e" showHeight={true} showFloor={true} isMobile={isMobile}/>
    <div style={{padding:"10px 14px",background:T.indigoLight,border:"1px solid #c7d2fe",borderRadius:T.radiusSm,marginBottom:8,fontSize:12,color:"#4338ca",lineHeight:1.5}}>
      <b>Kjeller og Loft</b> — Måleverdig areal krever fri høyde minst <b>1,90 m</b> og bredde minst <b>0,60 x 0,60 m</b>. Totalt: <b>{totKL.toFixed(2)} m{"²"}</b>
    </div>
    <RoomTable rows={kl} onCommit={commitKL} onDelete={deleteKL} onAdd={addKL} types={ROM_KL} col={T.indigo} label="Kjeller/Loft" showHeight={true} isMobile={isMobile}/>
    <RoomTable rows={tba} onCommit={commitTBA} onDelete={deleteTBA} onAdd={addTBA} types={ROM_TBA} col={T.cyan} label="TBA (telles IKKE i BRA)" isMobile={isMobile}/>
    {totTBA>0&&<div style={{padding:"10px 14px",background:T.cyanLight,border:"1px solid #a5f3fc",borderRadius:T.radiusSm,fontSize:12,color:"#155e75",marginBottom:16}}>TBA {totTBA.toFixed(2)} m{"²"} — oppgis separat, inngår ikke i BRA.</div>}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
      <div style={{background:T.primaryLight,border:"1px solid #bfdbfe",borderRadius:T.radius,padding:"18px 22px"}}><div style={{fontSize:10,color:T.primary,textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BRA (netto)</div><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-2px",lineHeight:1,fontFamily:T.font}}>{totBRA.toFixed(2)} <span style={{fontSize:13,fontWeight:400,color:T.textMuted}}>m{"²"}</span></div></div>
      <div style={{background:T.purpleLight,border:"1px solid #c4b5fd",borderRadius:T.radius,padding:"18px 22px"}}><div style={{fontSize:10,color:T.purple,textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BTA (brutto)</div><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-2px",lineHeight:1,fontFamily:T.font}}>{totBTA.toFixed(2)} <span style={{fontSize:13,fontWeight:400,color:T.textMuted}}>m{"²"}</span></div><div style={{fontSize:11,color:T.textSecondary,marginTop:4}}>KVA (veggareal): {totKVA.toFixed(2)} m{"²"}</div></div>
    </div>
    <div style={{display:"flex",justifyContent:"flex-end"}}><Btn label="Neste: BYA" onClick={()=>onGo("bya")} primary small/></div>
    <div style={{padding:"10px 14px",background:T.surfaceHigh,border:`1px solid ${T.border}`,borderRadius:T.radiusSm,fontSize:11,color:T.textSecondary,marginTop:16,lineHeight:1.6}}>TEK17 refererer til NS 3940:2012 for byggesaker. NS 3940:2023 gjelder for salg/taksering fra 01.01.2024.</div>
  </div>);
});

const PageBYA=memo(function PageBYA({bya,totBYA,parkering,setParkering,commitBYA,deleteBYA,addBYA,onGo,isMobile}){
  const parkBYA = (pf(parkering.std) * PARK_M2) + (pf(parkering.hc) * PARK_HC_M2) + (pf(parkering.sykkel) * PARK_SYKKEL_M2);
  const totalBYA=totBYA+parkBYA;
  return(<div>
    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}><div><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.4px",marginBottom:2,fontFamily:T.font}}>BYA — Bebygd areal</div><div style={{fontSize:13,color:T.textSecondary}}>Utvendige mål per bygningsdel pluss parkering.</div></div><Btn label="Neste: U-grad" onClick={()=>onGo("ugrad")} primary small/></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12,marginBottom:20}}><KPI label="Totalt BYA" value={totalBYA.toFixed(2)+" m²"} sub="inkl. parkering"/><KPI label="Bygningsdeler" value={totBYA.toFixed(2)+" m²"} sub="uten parkering"/><KPI label="Parkering" value={parkBYA>0?parkBYA.toFixed(0)+" m²":"--"} sub={(pf(parkering.std)+pf(parkering.hc)+pf(parkering.sykkel))>0?(pf(parkering.std)+pf(parkering.hc)+pf(parkering.sykkel))+" plasser":"Ingen plasser"}/></div>

    <BYATable rows={bya} onCommit={commitBYA} onDelete={deleteBYA} onAdd={addBYA} isMobile={isMobile}/>
    <div style={{padding:"10px 14px",background:T.amberLight,border:"1px solid #fde68a",borderRadius:T.radiusSm,fontSize:12,color:"#92400e",lineHeight:1.6,marginBottom:16}}>Åpne carporter og andre åpne konstruksjoner uten omsluttende vegger har ikke målbart BRA eller BTA. De skal normalt kun føres med BYA. Carport uten omsluttende vegger skal ikke regnes som BRA.</div>

    <div style={{background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`,boxShadow:T.shadow,padding:"18px 20px",marginBottom:16}}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}><div style={{width:10,height:10,borderRadius:"50%",background:T.indigo}}/><span style={{fontSize:13,fontWeight:700,color:T.text,fontFamily:T.font}}>Parkering</span><span style={{fontSize:11,color:T.textMuted}}>Beregner automatisk BYA</span></div>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr",gap:16,marginBottom:12}}>
        <div>
          <div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Standard (18 m²)</div>
          <input type="text" inputMode="decimal" value={parkering.std} onChange={e=>setParkering({...parkering,std:e.target.value})} placeholder="0" style={iStyle}/>
        </div>
        <div>
          <div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>HC-plass (27 m²)</div>
          <input type="text" inputMode="decimal" value={parkering.hc} onChange={e=>setParkering({...parkering,hc:e.target.value})} placeholder="0" style={iStyle}/>
        </div>
        <div>
          <div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Sykkel (2 m²)</div>
          <input type="text" inputMode="decimal" value={parkering.sykkel} onChange={e=>setParkering({...parkering,sykkel:e.target.value})} placeholder="0" style={iStyle}/>
        </div>
      </div>
      {parkBYA>0&&<div style={{padding:"8px 14px",background:T.indigoLight,borderRadius:T.radiusSm,border:"1px solid #c7d2fe",display:"inline-block"}}><span style={{fontSize:13,fontWeight:600,color:T.indigo}}>Total parkering BYA: {parkBYA.toFixed(0)} m²</span></div>}
    </div>

    <div style={{background:T.amberLight,border:"1px solid #fde68a",borderRadius:T.radius,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}><div><div style={{fontSize:10,color:"#92400e",textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BYA (inkl. parkering)</div><div style={{fontSize:34,fontWeight:800,color:T.text,letterSpacing:"-2px",lineHeight:1,fontFamily:T.font}}>{totalBYA.toFixed(2)} <span style={{fontSize:14,fontWeight:400,color:T.textMuted}}>m{"²"}</span></div></div><Btn label="Neste: U-grad" onClick={()=>onGo("ugrad")} primary small/></div>
  </div>);
});

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Visual Plan Crash:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, textAlign: "center", background: "#fef2f2", border: "1px solid #f87171", borderRadius: 12 }}>
          <h2 style={{ color: "#b91c1c", marginBottom: 16 }}>Noe gikk galt i Visuell plan</h2>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: "10px 20px", background: "#ef4444", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: "bold" }}
          >
            Last siden på nytt
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const SITEMAP_MONO = '"Roboto Mono", monospace';

const PageSiteMap=memo(function PageSiteMap({rI,rB,rE,bya,updatePos,tomte,isMobile=false}){
const scale=PL_SCALE;
const gridSnap=10;
const uid=useId();
const[selectedRoomId,setSelectedRoomId]=useState(null);
const safeRI=rI||[],safeRB=rB||[],safeRE=rE||[],safeBya=bya||[];
const tomteAreal=Number(pf(tomte))||0;
const tW=tomteAreal>0?Math.round(Math.sqrt(tomteAreal*1.5))*scale:0;
const tH=tomteAreal>0?Math.round(tomteAreal/(tW/scale))*scale:0;
const floorsToShow=useMemo(()=>floorsWithRoomData(safeRI,safeRB,safeRE,safeBya),[safeRI,safeRB,safeRE,safeBya]);
const totalRows=safeRI.length+safeRB.length+safeRE.length+safeBya.length;
const svgW=1200,svgH=800;

if(totalRows===0&&tomteAreal===0){
return <div style={{padding:40,textAlign:"center",color:T.textSecondary,background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`}}>Ingen rom eller tomtegrenser å vise i visuell plan enda.</div>;
}
if(floorsToShow.length===0&&tomteAreal===0){
return <div style={{padding:40,textAlign:"center",color:T.textSecondary,background:T.surface,borderRadius:T.radius,border:`1px solid ${T.border}`}}>Ingen rom fordelt på etasjer. Fyll inn BRA/BYA og etasje.</div>;
}

const legendItems=[
{label:"BRA-i",stroke:"#334155",fill:"#fafbfc"},
{label:"BRA-b",stroke:"#334155",fill:"#fafbfc"},
{label:"BRA-e",stroke:"#334155",fill:"#fafbfc"},
{label:"BYA",stroke:"#475569",hatch:true},
{label:"Felles",stroke:"#94a3b8",fill:"#e8edf3"},
];

const renderOuterDims=(rooms)=>{
if(!rooms.length)return null;
const box=floorBBox(rooms,20);
if(!box||box.innerW<=0||box.innerH<=0)return null;
const dim=18;
const ox=box.minX,oy=box.minY,bw=box.maxX-box.minX,bh=box.maxY-box.minY;
const yLine=oy-dim;
return(
<g stroke="#64748b" strokeWidth={1.2} fill="none">
<line x1={ox} y1={yLine} x2={ox+bw} y2={yLine}/>
<line x1={ox} y1={oy-dim-4} x2={ox} y2={oy}/>
<line x1={ox+bw} y1={oy-dim-4} x2={ox+bw} y2={oy}/>
<text x={ox+bw/2} y={yLine-6} textAnchor="middle" fontSize={12} fill="#334155" style={{fontFamily:SITEMAP_MONO,fontWeight:600}}>{(bw/scale).toFixed(2)} m</text>
<line x1={box.maxX+dim} y1={oy} x2={box.maxX+dim} y2={oy+bh}/>
<line x1={box.maxX+dim-4} y1={oy} x2={box.maxX+dim+4} y2={oy}/>
<line x1={box.maxX+dim-4} y1={oy+bh} x2={box.maxX+dim+4} y2={oy+bh}/>
<text x={box.maxX+dim+14} y={oy+bh/2} fontSize={12} fill="#334155" dominantBaseline="middle" style={{fontFamily:SITEMAP_MONO,fontWeight:600}} transform={`rotate(-90 ${box.maxX+dim+14} ${oy+bh/2})`}>{(bh/scale).toFixed(2)} m</text>
</g>
);
};

return(
<div style={{padding:20,maxWidth:"100%",margin:"0 auto",boxSizing:"border-box"}}>
<div style={{marginBottom:16}}>
<div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.5px",marginBottom:2,fontFamily:T.font}}>Visuell plan</div>
<div style={{fontSize:13,color:T.textSecondary,lineHeight:1.5}}>Én plantegning per etasje. Klikk et rom for innvendige mål. Felles er nedtonet.</div>
</div>

<div style={{display:"flex",flexWrap:"wrap",gap:16,marginBottom:16,alignItems:"center",padding:"12px 14px",background:T.surface,border:`1px solid ${T.border}`,borderRadius:T.radiusSm}}>
<span style={{fontSize:11,fontWeight:700,color:T.textMuted,textTransform:"uppercase",letterSpacing:"0.06em",fontFamily:T.font}}>Tegnforklaring</span>
{legendItems.map(it=>(
<div key={it.label} style={{display:"flex",alignItems:"center",gap:8}}>
<div style={{width:14,height:14,border:`1px solid ${it.stroke}`,background:it.hatch?"repeating-linear-gradient(135deg,#e2e8f0 0,#e2e8f0 2px,transparent 2px,transparent 4px)":it.fill,borderRadius:2,boxSizing:"border-box"}}/>
<span style={{fontSize:13,color:T.textSecondary,fontFamily:T.font}}>{it.label}</span>
</div>
))}
</div>

{floorsToShow.map((floorName,fi)=>{
const rooms=collectFloorRooms(floorName,safeRI,safeRB,safeRE,safeBya);
const pid=`${uid}-f${fi}`;
return(
<section key={floorName} style={{marginBottom:28}}>
<h2 style={{fontSize:16,fontWeight:800,color:T.text,marginBottom:10,fontFamily:T.font}}>{floorName}</h2>
<div style={{width:"100%",maxHeight:isMobile?480:560,background:"#f8fafc",border:`1px solid ${T.border}`,borderRadius:T.radius,overflowX:"auto",overflowY:"auto",WebkitOverflowScrolling:"touch",boxShadow:T.shadow}}>
<div style={{padding:16,display:"flex",justifyContent:"center",minWidth:svgW,transform:isMobile?"scale(0.9)":"none",transformOrigin:"top center"}}>
<svg width={svgW} height={svgH} style={{display:"block"}} onClick={()=>setSelectedRoomId(null)}>
<defs>
<pattern id={`${pid}-grid`} width="10" height="10" patternUnits="userSpaceOnUse"><path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e8edf0" strokeWidth="0.5"/></pattern>
<pattern id={`${pid}-gl`} width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill={`url(#${pid}-grid)`}/><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#d8dee6" strokeWidth="1"/></pattern>
<pattern id={`${pid}-hatch`} width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="1.2"/></pattern>
</defs>
<rect width="100%" height="100%" fill={`url(#${pid}-gl)`} />
{floorName===ETASJER[0]&&tomteAreal>0&&(
<g transform="translate(40, 40)">
<rect width={tW} height={tH} fill="none" stroke="#94a3b8" strokeWidth={2} strokeDasharray="8,8" />
<text x={8} y={20} fontSize={12} fill="#64748b" fontWeight={600} style={{fontFamily:SITEMAP_MONO}}>Tomte {tomteAreal} m²</text>
</g>
)}
{rooms.map((rm)=>{
const sel=selectedRoomId===rm.id;
const fill=rm.isBYA?`url(#${pid}-hatch)`:(rm.isFelles?"#e8edf3":"#fafbfc");
const stroke=rm.isFelles?"#94a3b8":"#1e293b";
const sw=rm.isFelles?1:1.15;
const op=rm.isFelles?0.72:1;
return(
<g key={rm.id} opacity={op} style={{cursor:"move"}}
onMouseDown={(e)=>{e.stopPropagation();setSelectedRoomId(rm.id);const startX=e.clientX,startY=e.clientY,origX=rm.x,origY=rm.y;
const onMove=(mv)=>{updatePos(rm.id,Math.round((origX+(mv.clientX-startX))/gridSnap)*gridSnap,Math.round((origY+(mv.clientY-startY))/gridSnap)*gridSnap);};
const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
window.addEventListener("mousemove",onMove);window.addEventListener("mouseup",onUp);}}
onClick={(e)=>{e.stopPropagation();setSelectedRoomId(rm.id);}}>
<rect x={rm.x} y={rm.y} width={rm.w} height={rm.h} fill={fill} stroke={stroke} strokeWidth={sw}/>
<text x={rm.x+rm.w/2} y={rm.y+rm.h/2-12} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a" style={{fontFamily:T.font}} pointerEvents="none">{rm.type}</text>
<text x={rm.x+rm.w/2} y={rm.y+rm.h/2+2} textAnchor="middle" fontSize={10} fontWeight={600} fill={rm.isFelles?"#64748b":"#475569"} style={{fontFamily:T.font}} pointerEvents="none">{rm.isFelles?"Felles":rm.unitLabel}</text>
<text x={rm.x+rm.w/2} y={rm.y+rm.h/2+16} textAnchor="middle" fontSize={10} fill="#334155" style={{fontFamily:SITEMAP_MONO}} pointerEvents="none">{rm.unitLabel}: {rm.area.toFixed(1)} m²</text>
{sel&&(
<text x={rm.x+rm.w/2} y={rm.y+rm.h/2+30} textAnchor="middle" fontSize={9} fill="#64748b" style={{fontFamily:SITEMAP_MONO}} pointerEvents="none">L {rm.l.toFixed(2)} m · B {rm.b.toFixed(2)} m</text>
)}
</g>
);
})}
{renderOuterDims(rooms)}
</svg>
</div>
</div>
</section>
);
})}
</div>
);
});
const PageUgrad=memo(function PageUgrad({tomte,setTomte,ugType,setUgType,ugMan,setUgMan,ugMaks,setUgMaks,totBYA,totBRA,ugrad,ugCol,ugOk,ugMaksN,ugAreal,ugTomt,onGo,isMobile,totBRAe,totKL,totBRAi,bodInput,setBodInput}){
  const pBYA=ugTomt>0?(totBYA/ugTomt)*100:0;
  const pBRA=ugTomt>0?(totBRA/ugTomt)*100:0;
  const braTot=totBRA||0;
  const bodKrav=braTot<=50?2.5:5.0;
  const bodVal=pf(bodInput);
  const bodOk=bodVal>=bodKrav;

  return(<div>
    <div style={{marginBottom:20}}><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.5px",marginBottom:2,fontFamily:T.font}}>Utnyttelsesgrad</div><div style={{fontSize:13,color:T.textSecondary}}>Hovedkontroll for prosjektets arealbruk mot reguleringsplan.</div></div>

    <Card style={{marginBottom:16}}>
      <div style={{fontSize:13,fontWeight:700,color:T.text,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`,fontFamily:T.font}}>Reguleringsplan og tomtedata</div>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr",gap:14,marginBottom:14}}>
        <div><div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:500}}>Tomteareal</div><div style={{display:"flex",alignItems:"center",gap:8}}><input type="text" inputMode="decimal" value={tomte} onChange={e=>setTomte(e.target.value)} placeholder="600" style={{...iStyle,borderColor:ugTomt>0?T.border:T.red}}/><span style={{fontSize:12,color:T.textMuted}}>m{"²"}</span></div>{!ugTomt&&<div style={{fontSize:11,color:T.red,marginTop:4}}>Tomteareal må være større enn 0.</div>}</div>
        <div><div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:500}}>Maks tillatt</div><div style={{display:"flex",alignItems:"center",gap:8}}><input type="text" inputMode="decimal" value={ugMaks} onChange={e=>setUgMaks(e.target.value)} placeholder="30" style={iStyle}/><span style={{fontSize:12,color:T.textMuted}}>%/m{"²"}</span></div></div>
        <div><div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:500}}>Planen bruker</div><select value={ugType} onChange={e=>setUgType(e.target.value)} style={{padding:"8px 12px",border:`1px solid ${T.primary}`,borderRadius:T.radiusSm,fontSize:13,background:T.primaryLight,color:T.primary,width:"100%",boxSizing:"border-box",outline:"none",fontWeight:600,cursor:"pointer",fontFamily:T.font}}><option value="pctbya">%-BYA</option><option value="pctbra">%-BRA</option><option value="bya">BYA (m{"²"})</option><option value="bra">BRA (m{"²"})</option><option value="manuelt">Manuelt</option></select><div style={{fontSize:10,color:T.primary,marginTop:4}}>Velg metode fra reguleringsplanen.</div></div>
      </div>
      {ugType==="manuelt"&&<div style={{display:"flex",gap:8,alignItems:"center",marginBottom:14}}><input type="text" inputMode="decimal" value={ugMan} onChange={e=>setUgMan(e.target.value)} placeholder="Areal" style={iStyle}/><span style={{fontSize:12,color:T.textMuted}}>m{"²"}</span></div>}
      <div style={{padding:"10px 14px",background:"#f0f9ff",borderRadius:T.radiusSm,border:"1px solid #bae6fd",fontSize:12,color:"#0369a1",lineHeight:1.6}}>Noen reguleringsplaner bruker %-BYA (prosent bebygd areal), andre bruker %-BRA (prosent bruksareal), og noen angir maks areal direkte i m{"²"}. Kontroller alltid hvilken metode planen bruker.</div>
    </Card>

    {(()=>{
      let faktisk,tillatt,metodeNavn,statusOk,statusTxt;
      if(ugType==="pctbya"){faktisk=pBYA;tillatt=ugMaksN;metodeNavn="%-BYA";statusOk=ugMaksN>0&&ugTomt>0?faktisk<=tillatt:null;}
      else if(ugType==="pctbra"){faktisk=pBRA;tillatt=ugMaksN;metodeNavn="%-BRA";statusOk=ugMaksN>0&&ugTomt>0?faktisk<=tillatt:null;}
      else if(ugType==="bya"){faktisk=totBYA;tillatt=ugMaksN;metodeNavn="BYA (m²)";statusOk=ugMaksN>0?faktisk<=tillatt:null;}
      else if(ugType==="bra"){faktisk=totBRA;tillatt=ugMaksN;metodeNavn="BRA (m²)";statusOk=ugMaksN>0?faktisk<=tillatt:null;}
      else{faktisk=ugrad;tillatt=ugMaksN;metodeNavn="Manuelt";statusOk=ugMaksN>0&&ugrad!==null?ugrad<=ugMaksN:null;}
      const hasResult=faktisk!==null&&faktisk!==undefined&&(ugType==="pctbya"||ugType==="pctbra"?ugTomt>0:true);
      const isPct=ugType==="pctbya"||ugType==="pctbra"||ugType==="manuelt";
      const enhet=isPct?"%":" m²";
      return hasResult?(
        <Card style={{marginBottom:16,border:statusOk===true?`2px solid ${T.green}`:statusOk===false?`2px solid ${T.red}`:`1px solid ${T.border}`}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12,marginBottom:16}}>
            <div>
              <div style={{fontSize:10,color:T.textMuted,textTransform:"uppercase",letterSpacing:".06em",fontWeight:600,marginBottom:2}}>Regulert metode</div>
              <div style={{fontSize:18,fontWeight:800,color:T.primary,fontFamily:T.font}}>{metodeNavn}</div>
            </div>
            <div style={{fontSize:40,fontWeight:800,color:statusOk===true?T.green:statusOk===false?T.red:T.text,letterSpacing:"-2px",fontFamily:T.font}}>{isPct?faktisk.toFixed(1):faktisk.toFixed(2)}{enhet}</div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
            <div style={{padding:12,background:T.surfaceHigh,borderRadius:T.radiusSm,textAlign:"center"}}><div style={{fontSize:10,color:T.textMuted,marginBottom:4,textTransform:"uppercase"}}>Faktisk</div><div style={{fontSize:18,fontWeight:700,color:T.text,fontFamily:T.font}}>{isPct?faktisk.toFixed(1):faktisk.toFixed(2)}{enhet}</div></div>
            <div style={{padding:12,background:T.surfaceHigh,borderRadius:T.radiusSm,textAlign:"center"}}><div style={{fontSize:10,color:T.textMuted,marginBottom:4,textTransform:"uppercase"}}>Tillatt</div><div style={{fontSize:18,fontWeight:700,color:T.text,fontFamily:T.font}}>{tillatt>0?tillatt+enhet:"--"}</div></div>
            <div style={{padding:12,background:statusOk===true?T.greenLight:statusOk===false?T.redLight:T.surfaceHigh,borderRadius:T.radiusSm,textAlign:"center"}}><div style={{fontSize:10,color:T.textMuted,marginBottom:4,textTransform:"uppercase"}}>Status</div><div style={{fontSize:16,fontWeight:700,color:statusOk===true?T.green:statusOk===false?T.red:T.textMuted,fontFamily:T.font}}>{statusOk===true?"Innenfor":statusOk===false?"Overskrider":"--"}</div></div>
          </div>
          {statusOk===false&&<div style={{padding:"10px 14px",background:T.redLight,borderRadius:T.radiusSm,fontSize:12,color:T.red,fontWeight:600}}>Prosjektet overskrider reguleringsplanens grense med {isPct?(faktisk-tillatt).toFixed(1)+" pp.":(faktisk-tillatt).toFixed(2)+" m²"}.</div>}
          {statusOk===true&&<div style={{padding:"10px 14px",background:T.greenLight,borderRadius:T.radiusSm,fontSize:12,color:T.green,fontWeight:600}}>Prosjektet er innenfor reguleringsplanens grense.</div>}
          {ugType!=="manuelt"&&ugType!=="bya"&&ugType!=="bra"&&isPct&&tillatt>0&&ugTomt>0&&(
            <div style={{marginTop:12}}><div style={{marginBottom:4,display:"flex",justifyContent:"space-between",fontSize:11,color:T.textMuted}}><span>0%</span><span style={{color:statusOk===true?T.green:statusOk===false?T.red:T.textMuted}}>Maks: {tillatt}%</span><span>100%</span></div><div style={{background:T.surfaceDim,borderRadius:20,height:14,position:"relative",overflow:"hidden"}}><div style={{position:"absolute",left:0,top:0,height:"100%",width:Math.min(faktisk,100)+"%",background:statusOk===true?T.green:statusOk===false?T.red:T.amber,borderRadius:20,transition:"width .5s"}}/>{tillatt>0&&<div style={{position:"absolute",left:Math.min(tillatt,100)+"%",top:0,height:"100%",width:3,background:statusOk===true?T.green:T.red,opacity:.8}}/>}</div></div>
          )}
        </Card>
      ):(!ugTomt?null:<Card style={{marginBottom:16}}><div style={{textAlign:"center",padding:20,color:T.textMuted,fontSize:13}}>Legg inn maks tillatt verdi for å se status.</div></Card>);
    })()}

    {ugTomt>0&&totBRA>0&&totBYA>0&&(
      <Card style={{marginBottom:16}}>
        <div style={{fontSize:13,fontWeight:700,color:T.text,marginBottom:14,paddingBottom:10,borderBottom:`1px solid ${T.border}`,fontFamily:T.font}}>Sammenligning: %-BYA vs %-BRA</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
          <div style={{padding:"14px",background:ugType==="pctbya"?T.amberLight:T.surfaceHigh,borderRadius:10,border:ugType==="pctbya"?`2px solid ${T.amber}`:`1px solid ${T.border}`,textAlign:"center"}}>
            <div style={{fontSize:10,color:T.amber,fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",marginBottom:4}}>%-BYA{ugType==="pctbya"?" (valgt)":""}</div>
            <div style={{fontSize:24,fontWeight:800,color:T.text,letterSpacing:"-1px",fontFamily:T.font}}>{pBYA.toFixed(1)}%</div>
            <div style={{fontSize:11,color:T.textSecondary,marginTop:4}}>{totBYA.toFixed(1)} / {ugTomt} m{"²"}</div>
          </div>
          <div style={{padding:"14px",background:ugType==="pctbra"?T.primaryLight:T.surfaceHigh,borderRadius:10,border:ugType==="pctbra"?`2px solid ${T.primary}`:`1px solid ${T.border}`,textAlign:"center"}}>
            <div style={{fontSize:10,color:T.primary,fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",marginBottom:4}}>%-BRA{ugType==="pctbra"?" (valgt)":""}</div>
            <div style={{fontSize:24,fontWeight:800,color:T.text,letterSpacing:"-1px",fontFamily:T.font}}>{pBRA.toFixed(1)}%</div>
            <div style={{fontSize:11,color:T.textSecondary,marginTop:4}}>{totBRA.toFixed(1)} / {ugTomt} m{"²"}</div>
          </div>
        </div>
        {ugType!=="pctbya"&&ugType!=="pctbra"&&<div style={{padding:"8px 14px",background:T.amberLight,borderRadius:T.radiusSm,fontSize:11,color:"#92400e"}}>Reguleringsplanen bruker {ugType==="bya"?"BYA":ugType==="bra"?"BRA":"manuelt areal"}. Prosentsammenligningen er kun veiledende.</div>}
      </Card>
    )}

    {braTot>0&&(
      <Card style={{marginBottom:16,border:bodOk?`1px solid ${T.border}`:`2px solid ${T.amber}`}}>
        <div style={{fontSize:13,fontWeight:700,color:T.text,marginBottom:12,paddingBottom:10,borderBottom:`1px solid ${T.border}`,fontFamily:T.font}}>Oppbevaringsplass / bod (TEK17)</div>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr 1fr",gap:10,marginBottom:12}}>
          <div>
            <div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:500}}>Bodareal</div>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <input type="text" inputMode="decimal" value={bodInput} onChange={e=>setBodInput(e.target.value)} placeholder="0" style={{...iStyle,borderColor:bodOk?T.border:T.amber,fontSize:14,fontWeight:700}}/>
              <span style={{fontSize:12,color:T.textMuted,flexShrink:0}}>m²</span>
            </div>
          </div>
          <div style={{padding:10,background:T.surfaceHigh,borderRadius:T.radiusSm,textAlign:"center"}}><div style={{fontSize:10,color:T.textMuted,marginBottom:4,textTransform:"uppercase"}}>Krav</div><div style={{fontSize:16,fontWeight:700,color:T.text,fontFamily:T.font}}>{bodKrav} m²</div></div>
          <div style={{padding:10,background:T.surfaceHigh,borderRadius:T.radiusSm,textAlign:"center"}}><div style={{fontSize:10,color:T.textMuted,marginBottom:4,textTransform:"uppercase"}}>Registrert</div><div style={{fontSize:16,fontWeight:700,color:bodVal>0?T.text:T.textMuted,fontFamily:T.font}}>{bodVal>0?bodVal.toFixed(1):"0"} m²</div></div>
          <div style={{padding:10,background:bodOk?T.greenLight:T.redLight,borderRadius:T.radiusSm,textAlign:"center"}}><div style={{fontSize:10,color:T.textMuted,marginBottom:4,textTransform:"uppercase"}}>Status</div><div style={{fontSize:14,fontWeight:700,color:bodOk?T.green:T.red,fontFamily:T.font}}>{bodOk?"Oppfylt":"Mangler"}</div></div>
        </div>
        {!bodOk&&bodVal>=0&&<div style={{padding:"8px 14px",background:T.redLight,borderRadius:T.radiusSm,fontSize:12,color:T.red,marginBottom:8}}>Du mangler {(bodKrav-bodVal).toFixed(1)} m² oppbevaringsplass.</div>}
        <div style={{padding:"10px 14px",background:T.surfaceHigh,borderRadius:T.radiusSm,border:`1px solid ${T.border}`,fontSize:11,color:T.textSecondary,lineHeight:1.7}}>
          Oppbevaringsplass for sykler, sportsutstyr, barnevogner o.l. Minstekrav: 5,0 m² (eller 2,5 m² for boenheter under 50 m² BRA). Tekniske installasjoner kan ikke regnes med. Arealet må være egnet og sammenhengende.
        </div>
      </Card>
    )}

    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{[{l:"BRA",id:"bra"},{l:"BYA",id:"bya"},{l:"Rapport",id:"rapport"}].map(q=><button key={q.id} onClick={()=>onGo(q.id)} style={{padding:"8px 16px",background:T.primaryLight,border:"1px solid #bfdbfe",borderRadius:T.radiusSm,fontSize:12,color:T.primary,cursor:"pointer",fontWeight:500,fontFamily:T.font,transition:"all 0.15s"}}>{q.l}</button>)}</div>
  </div>);
});

const PageRapport=memo(function PageRapport({totBRA,totBTA,totKVA,totBRAi,totBRAb,totBRAe,totKL,klRows,totTBA,tbaRows,totBYA,parkBYA,totalBYA,ugrad,ugOk,ugMaksN,ugCol,rI,rB,rE,byaRows,parkering,tomteAreal,klimaType,isMobile}){
  const[generating,setGenerating]=useState(false);
  const[prosjekt,setProsjekt]=useState("");const[adresse,setAdresse]=useState("");const[tiltakshaver,setTiltakshaver]=useState("");
  const today=new Date();const datoStr=today.toLocaleDateString("nb-NO",{day:"numeric",month:"long",year:"numeric"});
  const hasData=totBRA>0||totalBYA>0;

  const generatePDF=useCallback(async()=>{
    setGenerating(true);
    try{
      const{default:jsPDF}=await import("jspdf");
      const doc=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
      const pw=210,mg=18,cw=pw-mg*2;let y=0;
      const ln=(x1,y1,x2,y2,c,w)=>{doc.setDrawColor(c[0],c[1],c[2]);doc.setLineWidth(w||0.3);doc.line(x1,y1,x2,y2);};
      const cp=(n)=>{if(y+n>275){doc.addPage();y=16;}};
      const gray=(v)=>doc.setTextColor(v,v,v);
      const section=(title,color)=>{cp(16);y+=4;doc.setFillColor(color[0],color[1],color[2]);doc.rect(mg,y,3,10,"F");doc.setFont("helvetica","bold");doc.setFontSize(12);gray(30);doc.text(title,mg+8,y+7);y+=14;};

      doc.setFillColor(30,41,59);doc.rect(0,0,pw,44,"F");
      doc.setFillColor(59,130,246);doc.rect(0,40,pw,4,"F");
      doc.setFont("helvetica","bold");doc.setFontSize(22);doc.setTextColor(255,255,255);doc.text("ByggKalk Pro",mg,18);
      doc.setFontSize(9);doc.setTextColor(148,163,184);doc.text(datoStr,mg,27);
      if(prosjekt){doc.setFont("helvetica","bold");doc.setFontSize(10);doc.setTextColor(255,255,255);doc.text(prosjekt,pw-mg,18,{align:"right"});}
      if(adresse){doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(148,163,184);doc.text(adresse,pw-mg,27,{align:"right"});}
      if(tiltakshaver){doc.text("Tiltakshaver: "+tiltakshaver,pw-mg,35,{align:"right"});}
      y=50;

      const kpiW=(cw-9)/4;
      const kpis=[
        {l:"BRA (netto)",v:totBRA.toFixed(1)+" m²",c:[59,130,246]},
        {l:"BTA (brutto)",v:totBTA.toFixed(1)+" m²",c:[124,58,237]},
        {l:"BYA",v:totalBYA.toFixed(1)+" m²",c:[245,158,11]},
        {l:"U-grad",v:ugrad!==null?ugrad.toFixed(1)+"%":"--",c:ugrad!==null?(ugOk===true?[16,185,129]:ugOk===false?[239,68,68]:[100,116,139]):[100,116,139]},
      ];
      kpis.forEach((k,i)=>{
        const x=mg+i*(kpiW+3);
        doc.setFillColor(248,250,252);doc.roundedRect(x,y,kpiW,24,2,2,"F");doc.setDrawColor(226,232,240);doc.roundedRect(x,y,kpiW,24,2,2,"S");
        doc.setFillColor(k.c[0],k.c[1],k.c[2]);doc.rect(x,y,kpiW,3,"F");
        doc.setFont("helvetica","normal");doc.setFontSize(7);doc.setTextColor(k.c[0],k.c[1],k.c[2]);doc.text(k.l,x+kpiW/2,y+9,{align:"center"});
        doc.setFont("helvetica","bold");doc.setFontSize(14);gray(30);doc.text(k.v,x+kpiW/2,y+19,{align:"center"});
      });y+=32;

      const tomtePdf=pf(tomteAreal);
      const tWpdf=tomtePdf>0?Math.round(Math.sqrt(tomtePdf*1.5))*PL_SCALE:0;
      const tHpdf=tomtePdf>0?Math.round(tomtePdf/(tWpdf/PL_SCALE))*PL_SCALE:0;
      const flPdf=floorsWithRoomData(rI,rB,rE,byaRows);
      for(let fi=0;fi<flPdf.length;fi++){
        const floorName=flPdf[fi];
        const rooms=collectFloorRooms(floorName,rI,rB,rE,byaRows);
        if(rooms.length===0)continue;
        const svg=buildFloorSvgXml("pdf"+fi,floorName,rooms,tomtePdf,tWpdf,tHpdf);
        const png=await svgXmlToPngDataUrl(svg);
        cp(110);
        doc.setFont("helvetica","bold");doc.setFontSize(11);gray(30);doc.text("Plantegning — "+floorName,mg,y+4);y+=8;
        const imgW=cw;const imgH=imgW*(800/1200);
        if(y+imgH>270){doc.addPage();y=16;}
        doc.addImage(png,"PNG",mg,y,imgW,imgH);
        y+=imgH+8;
      }

      const aggPdf=aggregateBraRowsByUnit(rI,rB,rE,klRows);
      if(aggPdf.rows.length>0){
        cp(28);
        section("Fordeling per enhet (BRA)",[59,130,246]);
        const uOrd=["Enhet A","Enhet B","Enhet C","Felles"];
        uOrd.forEach(un=>{
          const g=aggPdf.groups[un];
          if(!g||!g.rows.length||g.total<1e-6)return;
          cp(14+g.rows.length*6);
          const title=un==="Felles"?"Fellesareal":un;
          doc.setFont("helvetica","bold");doc.setFontSize(10);gray(35);doc.text(title,mg+2,y+5);doc.text(g.total.toFixed(2)+" m² BRA",mg+cw-4,y+5,{align:"right"});y+=10;
          doc.setFont("helvetica","normal");doc.setFontSize(7.5);gray(50);
          g.rows.forEach(r=>{
            const br=roomBrutto(r.l,r.b,r.v);cp(6);
            doc.text(r.type+"  ("+r.src+")",mg+2,y+3.5);
            doc.text((r.etasje||ETASJER[0]).substring(0,10),mg+58,y+3.5);
            doc.text(pf(r.l).toFixed(2)+"×"+pf(r.b).toFixed(2),mg+92,y+3.5);
            doc.text(pf(r.v)>0?pf(r.v).toFixed(2):"–",mg+118,y+3.5);
            doc.text(r.n.toFixed(2),mg+138,y+3.5);
            gray(130);doc.text(br>0?br.toFixed(2):"–",mg+cw-4,y+3.5,{align:"right"});gray(50);
            ln(mg,y+5,mg+cw,y+5,[235,238,242],0.15);y+=6;
          });
          doc.setFont("helvetica","italic");doc.setFontSize(7);gray(120);
          Object.entries(g.floors).forEach(([fl,sum])=>{cp(5);doc.text("  "+fl+": "+sum.toFixed(2)+" m²",mg+4,y+3);y+=5;});
          doc.setFont("helvetica","normal");y+=4;
        });
      }

      if(totBRA>0){
        section("BRA – Bruksareal",[59,130,246]);
        const subs=[{l:"BRA-i (internt)",v:totBRAi.toFixed(2),c:[59,130,246]},{l:"BRA-b (balkong)",v:totBRAb.toFixed(2),c:[16,185,129]},{l:"BRA-e (eksternt)",v:totBRAe.toFixed(2),c:[124,58,237]},{l:"Kjeller/Loft",v:totKL.toFixed(2),c:[99,102,241]}];
        subs.forEach(s=>{if(pf(s.v)>0){doc.setFont("helvetica","normal");doc.setFontSize(9);gray(100);doc.text(s.l,mg+4,y+4);doc.setFont("helvetica","bold");doc.setTextColor(s.c[0],s.c[1],s.c[2]);doc.text(s.v+" m²",mg+cw-4,y+4,{align:"right"});y+=7;}});
        doc.setFillColor(239,246,255);doc.roundedRect(mg,y,cw/2-2,10,2,2,"F");doc.setFont("helvetica","bold");doc.setFontSize(10);doc.setTextColor(59,130,246);doc.text("Totalt BRA",mg+4,y+7);doc.text(totBRA.toFixed(2)+" m²",mg+cw/2-6,y+7,{align:"right"});
        doc.setFillColor(245,243,255);doc.roundedRect(mg+cw/2+2,y,cw/2-2,10,2,2,"F");doc.setTextColor(124,58,237);doc.text("Totalt BTA",mg+cw/2+6,y+7);doc.text(totBTA.toFixed(2)+" m²",mg+cw-4,y+7,{align:"right"});y+=16;

        const drawRoomTable=(title,rows,color,hasFloor)=>{
          if(rows.length===0||rows.every(r=>roomNetto(r.l,r.b)===0&&pf(r.l)===0))return;
          cp(14);doc.setFont("helvetica","bold");doc.setFontSize(8);doc.setTextColor(color[0],color[1],color[2]);doc.text(title,mg,y+3);y+=6;
          doc.setFillColor(248,250,252);doc.rect(mg,y,cw,5,"F");doc.setFont("helvetica","bold");doc.setFontSize(6.5);gray(160);
          const cols=hasFloor?[mg+2,mg+24,mg+40,mg+56,mg+76,mg+90,mg+104,mg+120,mg+138]:[mg+2,mg+40,mg+72,mg+94,mg+120,mg+150];
          const hdrs=hasFloor?["TYPE","ETASJE","ENHET","L×B","V","H","N","BTA",""]:["TYPE","L x B","VEGG","H","NETTO","BRUTTO"];
          hdrs.forEach((h,i)=>doc.text(h,cols[i],y+3.5));y+=6;
          if(hasFloor){
            const floors={};ETASJER.forEach(e=>{const g=rows.filter(r=>(r.etasje||ETASJER[0])===e);if(g.length>0)floors[e]=g;});
            Object.entries(floors).forEach(([floor,fRows])=>{
              cp(8+fRows.length*6);doc.setFillColor(240,245,255);doc.rect(mg,y,cw,5,"F");doc.setFont("helvetica","bold");doc.setFontSize(7);doc.setTextColor(59,130,246);
              const fN=fRows.reduce((s,r)=>s+roomNetto(r.l,r.b),0);doc.text(floor,mg+3,y+3.5);doc.text(fN.toFixed(2)+" m²",mg+cw-4,y+3.5,{align:"right"});y+=6;
              doc.setFont("helvetica","normal");doc.setFontSize(7.5);gray(50);
              fRows.forEach(r=>{const n=roomNetto(r.l,r.b);const br=roomBrutto(r.l,r.b,r.v);if(n>0||pf(r.l)>0){cp(6);
                const hV=pf(r.h);const warn=VARIG_OPPHOLD.includes(r.type)&&hV>0&&hV<2.4;
                doc.text(r.type,cols[0],y+3.5);
                doc.text((r.etasje||ETASJER[0]).substring(0,6),cols[1],y+3.5);
                doc.text(unitShortLabel(normalizeUnit(r.unit)),cols[2],y+3.5);
                doc.text(pf(r.l).toFixed(2)+"×"+pf(r.b).toFixed(2),cols[3],y+3.5);
                doc.text(pf(r.v)>0?pf(r.v).toFixed(2):"–",cols[4],y+3.5);
                if(warn){doc.setTextColor(245,158,11);doc.setFont("helvetica","bold");}
                doc.text(hV>0?hV.toFixed(2):"–",cols[5],y+3.5);
                if(warn){gray(50);doc.setFont("helvetica","normal");}
                doc.text(n>0?n.toFixed(2):"–",cols[6],y+3.5);
                gray(130);doc.text(br>0?br.toFixed(2):"–",cols[7],y+3.5);gray(50);
                ln(mg,y+5,mg+cw,y+5,[235,238,242],0.15);y+=6;}});y+=2;
            });
          }else{
            doc.setFont("helvetica","normal");doc.setFontSize(7.5);gray(50);
            rows.forEach(r=>{const n=roomNetto(r.l,r.b);const br=roomBrutto(r.l,r.b,r.v);if(n>0||pf(r.l)>0){cp(6);
              doc.text(r.type,cols[0],y+3.5);doc.text(pf(r.l).toFixed(2)+" x "+pf(r.b).toFixed(2),cols[1],y+3.5);
              doc.text(pf(r.v)>0?pf(r.v).toFixed(2):"–",cols[2],y+3.5);
              doc.text(pf(r.h)>0?pf(r.h).toFixed(2):"–",cols[3],y+3.5);
              doc.text(n>0?n.toFixed(2):"–",cols[4],y+3.5);
              gray(130);doc.text(br>0?br.toFixed(2):"–",cols[5],y+3.5);gray(50);
              ln(mg,y+5,mg+cw,y+5,[235,238,242],0.15);y+=6;}});y+=2;
          }
        };
        drawRoomTable("BRA-i (internt)",rI,[29,78,216],true);
        drawRoomTable("BRA-b (balkong/terrasse)",rB,[16,185,129],false);
        drawRoomTable("BRA-e (eksternt)",rE,[124,58,237],false);
        if(totKL>0&&klRows&&klRows.length>0){
          cp(14);doc.setFont("helvetica","bold");doc.setFontSize(8);doc.setTextColor(99,102,241);doc.text("Kjeller / Loft",mg,y+3);y+=6;
          doc.setFillColor(248,250,252);doc.rect(mg,y,cw,5,"F");doc.setFont("helvetica","bold");doc.setFontSize(6.5);gray(160);
          ["TYPE","L × B","VEGG","H","NETTO","BRUTTO"].forEach((h,i)=>doc.text(h,[mg+2,mg+40,mg+72,mg+92,mg+112,mg+142][i],y+3.5));y+=6;
          doc.setFont("helvetica","normal");doc.setFontSize(7.5);gray(50);
          klRows.forEach(r=>{const n=roomNetto(r.l,r.b);const br=roomBrutto(r.l,r.b,r.v);if(n>0||pf(r.l)>0){cp(6);
            const hV=pf(r.h);const vV=pf(r.v);const warn=hV>0&&hV<1.9;
            doc.text(r.type,mg+2,y+3.5);doc.text(pf(r.l).toFixed(2)+" × "+pf(r.b).toFixed(2),mg+40,y+3.5);doc.text(vV>0?vV.toFixed(2):"–",mg+72,y+3.5);
            if(warn){doc.setTextColor(239,68,68);doc.setFont("helvetica","bold");}
            doc.text(hV>0?hV.toFixed(2):"–",mg+92,y+3.5);if(warn){gray(50);doc.setFont("helvetica","normal");}
            doc.text(n>0?n.toFixed(2):"–",mg+112,y+3.5);gray(130);doc.text(br>0?br.toFixed(2):"–",mg+142,y+3.5);gray(50);
            ln(mg,y+5,mg+cw,y+5,[235,238,242],0.15);y+=6;}});
          doc.setFillColor(238,242,255);doc.roundedRect(mg,y,cw,8,1.5,1.5,"F");doc.setFont("helvetica","bold");doc.setFontSize(8);doc.setTextColor(99,102,241);doc.text("Totalt Kjeller/Loft",mg+4,y+5.5);doc.text(totKL.toFixed(2)+" m²",mg+cw-4,y+5.5,{align:"right"});y+=12;
        }
      }

      if(totTBA>0&&tbaRows&&tbaRows.length>0){
        section("TBA – Terrasse- og balkongareal",[8,145,178]);
        doc.setFont("helvetica","italic");doc.setFontSize(7.5);gray(120);doc.text("Inngår ikke i BRA. Oppgis separat iht. NS 3940:2023.",mg+4,y);y+=5;
        doc.setFont("helvetica","normal");doc.setFontSize(8);gray(50);
        tbaRows.forEach(r=>{const n=roomNetto(r.l,r.b);if(n>0){cp(6);doc.text(r.type,mg+4,y+3.5);doc.setFont("helvetica","bold");doc.setTextColor(8,145,178);doc.text(n.toFixed(2)+" m²",mg+cw-4,y+3.5,{align:"right"});doc.setFont("helvetica","normal");gray(50);ln(mg,y+5,mg+cw,y+5,[235,238,242],0.15);y+=6;}});
        doc.setFillColor(236,254,255);doc.roundedRect(mg,y,cw,8,1.5,1.5,"F");doc.setFont("helvetica","bold");doc.setFontSize(9);doc.setTextColor(21,94,117);doc.text("Totalt TBA",mg+4,y+5.5);doc.text(totTBA.toFixed(2)+" m²",mg+cw-4,y+5.5,{align:"right"});y+=14;
      }

      if(totalBYA>0){
        section("BYA – Bebygd areal",[245,158,11]);
        if(byaRows.length>0){
          doc.setFillColor(248,250,252);doc.rect(mg,y,cw,5,"F");doc.setFont("helvetica","bold");doc.setFontSize(6.5);gray(160);
          const bCols=[mg+2,mg+42,mg+62,mg+82,mg+102,mg+128,mg+155];
          ["TYPE","L (m)","B (m)","VEGG (m)","NETTO","BYA",""].forEach((h,i)=>doc.text(h,bCols[i],y+3.5));y+=6;
          doc.setFont("helvetica","normal");doc.setFontSize(7.5);gray(50);
          byaRows.forEach(r=>{const{bya:bv,netto:nv,f}=byaBYA(r.l,r.b,r.v,r.type);if(bv>0||pf(r.l)>0){cp(6);
            doc.text(r.type,bCols[0],y+3.5);doc.text(pf(r.l)>0?pf(r.l).toFixed(2):"–",bCols[1],y+3.5);doc.text(pf(r.b)>0?pf(r.b).toFixed(2):"–",bCols[2],y+3.5);doc.text(pf(r.v)>0?pf(r.v).toFixed(2):"–",bCols[3],y+3.5);doc.text(nv>0?nv.toFixed(2):"–",bCols[4],y+3.5);
            doc.setFont("helvetica","bold");doc.setTextColor(245,158,11);doc.text(bv>0?bv.toFixed(2):"–",bCols[5],y+3.5);
            if(f<1&&bv>0){doc.setFontSize(6);gray(130);doc.text("50 %",bCols[6],y+3.5);doc.setFontSize(7.5);}
            doc.setFont("helvetica","normal");gray(50);ln(mg,y+5,mg+cw,y+5,[235,238,242],0.15);y+=6;}});y+=2;
        }
        if(parkBYA>0){cp(8);doc.setFillColor(238,242,255);doc.roundedRect(mg,y,cw,8,1.5,1.5,"F");doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(99,102,241);doc.text("Parkering ("+(pf(parkering.std)+pf(parkering.hc)+pf(parkering.sykkel))+" plasser totalt)",mg+4,y+5.5);doc.setFont("helvetica","bold");doc.text(parkBYA.toFixed(0)+" m²",mg+cw-4,y+5.5,{align:"right"});y+=10;}
        doc.setFillColor(255,251,235);doc.roundedRect(mg,y,cw,8,1.5,1.5,"F");doc.setFont("helvetica","bold");doc.setFontSize(9);doc.setTextColor(146,64,14);doc.text("Totalt BYA",mg+4,y+5.5);doc.text(totalBYA.toFixed(2)+" m²",mg+cw-4,y+5.5,{align:"right"});y+=14;
      }

      if(ugrad!==null){
        section("Utnyttelsesgrad",[8,145,178]);
        const uc=ugOk===true?[16,185,129]:ugOk===false?[239,68,68]:[100,116,139];
        doc.setFont("helvetica","bold");doc.setFontSize(28);doc.setTextColor(uc[0],uc[1],uc[2]);doc.text(ugrad.toFixed(1)+"%",mg+4,y+4);
        if(ugMaksN>0){doc.setFont("helvetica","normal");doc.setFontSize(9);gray(100);doc.text("Maks "+ugMaksN+"%  •  "+(ugOk?"Innenfor reguleringsplan":"Overskrider reguleringsplan"),mg+40,y);}y+=10;
        const ugTomt2=pf(tomteAreal);
        if(ugTomt2>0&&totBRA>0&&totalBYA>0){
          const pBYA2=(totalBYA/ugTomt2*100);const pBRA2=(totBRA/ugTomt2*100);
          cp(16);doc.setFont("helvetica","bold");doc.setFontSize(8);gray(80);doc.text("Sammenligning",mg+4,y+3);y+=6;
          const hW=cw/2-2;
          doc.setFillColor(255,251,235);doc.roundedRect(mg,y,hW,12,2,2,"F");doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(245,158,11);doc.text("%-BYA",mg+4,y+5);gray(40);doc.setFont("helvetica","bold");doc.text(pBYA2.toFixed(1)+"%",mg+hW-4,y+5,{align:"right"});doc.setFont("helvetica","normal");doc.setFontSize(7);gray(130);doc.text(totalBYA.toFixed(1)+" / "+ugTomt2+" m²",mg+4,y+10);
          doc.setFillColor(239,246,255);doc.roundedRect(mg+hW+4,y,hW,12,2,2,"F");doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(59,130,246);doc.text("%-BRA",mg+hW+8,y+5);gray(40);doc.setFont("helvetica","bold");doc.text(pBRA2.toFixed(1)+"%",mg+cw-4,y+5,{align:"right"});doc.setFont("helvetica","normal");doc.setFontSize(7);gray(130);doc.text(totBRA.toFixed(1)+" / "+ugTomt2+" m²",mg+hW+8,y+10);
          y+=18;
        }
      }

      if(totBTA>0&&klimaType){
        const kv=BYGG_TYPER.find(b=>b.id===klimaType)||BYGG_TYPER[0];
        const kTot=totBTA*kv.co2;
        section("Klimagassindikator (beta)",[5,150,105]);
        doc.setFont("helvetica","italic");doc.setFontSize(7);gray(130);doc.text("Forenklet estimat, kun materialer (A1–A3). Ikke et fullstendig regnskap.",mg+4,y);y+=5;
        const kkW=(cw-9)/4;
        [{l:"Bygningstype",v:kv.label},{l:"Totalt",v:(kTot/1000).toFixed(1)+" tonn"},{l:"Per m² BTA",v:kv.co2+" kg"},{l:"Per år",v:(kv.co2/50).toFixed(2)+" kg"}].forEach((k,i)=>{
          const x=mg+i*(kkW+3);doc.setFillColor(240,253,244);doc.roundedRect(x,y,kkW,16,2,2,"F");
          doc.setFont("helvetica","normal");doc.setFontSize(6.5);doc.setTextColor(5,150,105);doc.text(k.l,x+kkW/2,y+5,{align:"center"});
          doc.setFont("helvetica","bold");doc.setFontSize(9);gray(40);doc.text(k.v,x+kkW/2,y+12,{align:"center"});
        });y+=22;
      }

      const tp=doc.internal.getNumberOfPages();for(let i=1;i<=tp;i++){doc.setPage(i);
        doc.setFillColor(248,250,252);doc.rect(0,282,pw,15,"F");ln(0,282,pw,282,[226,232,240],0.3);
        doc.setFont("helvetica","normal");doc.setFontSize(7);gray(160);doc.text("ByggKalk Pro  •  NS 3940:2023  •  TEK17  •  Alle beregninger er veiledende",mg,287);doc.text("Side "+i+" av "+tp,pw-mg,287,{align:"right"});
      }
      doc.save("byggkalk-"+(prosjekt?prosjekt.replace(/[^a-zA-Z0-9]/g,"-").toLowerCase()+"-":"")+today.toISOString().slice(0,10)+".pdf");
    }catch(e){console.error(e);alert("Feil ved PDF.");}setGenerating(false);
  },[totBRA,totBTA,totKVA,totBRAi,totBRAb,totBRAe,totKL,klRows,totTBA,tbaRows,totBYA,totalBYA,parkBYA,parkering,ugrad,ugOk,ugMaksN,rI,rB,rE,byaRows,datoStr,today,prosjekt,adresse,tiltakshaver,tomteAreal,klimaType]);

  return(<div>
    <div style={{marginBottom:20}}><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.4px",marginBottom:2,fontFamily:T.font}}>Rapport</div><div style={{fontSize:13,color:T.textSecondary}}>Last ned en PDF-rapport med alle beregninger.</div></div>
    {!hasData?<Card><div style={{textAlign:"center",padding:"40px 20px"}}><div style={{fontSize:15,fontWeight:700,color:T.text,marginBottom:6}}>Ingen beregninger</div><div style={{fontSize:13,color:T.textSecondary}}>Legg inn data i BRA/BYA-kalkulatorene.</div></div></Card>:(
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 320px",gap:16,alignItems:"start"}}>
        <Card>
          <div style={{marginBottom:20,paddingBottom:16,borderBottom:`1px solid ${T.border}`}}>
            <div style={{fontSize:13,fontWeight:700,color:T.text,marginBottom:12,fontFamily:T.font}}>Prosjektinfo (valgfritt)</div>
            <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr",gap:10}}>
              <div><div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Prosjektnavn</div><input type="text" value={prosjekt} onChange={e=>setProsjekt(e.target.value)} placeholder="F.eks. Enebolig Smestad" style={iStyle}/></div>
              <div><div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Adresse</div><input type="text" value={adresse} onChange={e=>setAdresse(e.target.value)} placeholder="F.eks. Smestadveien 10" style={iStyle}/></div>
              <div><div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Tiltakshaver</div><input type="text" value={tiltakshaver} onChange={e=>setTiltakshaver(e.target.value)} placeholder="F.eks. Ola Nordmann" style={iStyle}/></div>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20,paddingBottom:14,borderBottom:`1px solid ${T.border}`}}><div><div style={{fontSize:15,fontWeight:700,color:T.text,fontFamily:T.font}}>{prosjekt||"Arealrapport"}</div><div style={{fontSize:12,color:T.textMuted}}>{datoStr}{adresse?" — "+adresse:""}</div></div><Badge label="PDF" col={T.primary}/></div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
            <div style={{padding:16,background:T.primaryLight,borderRadius:10,textAlign:"center"}}><div style={{fontSize:9,color:T.primary,fontWeight:600,textTransform:"uppercase",marginBottom:6}}>Total BRA</div><div style={{fontSize:22,fontWeight:800,color:T.text,fontFamily:T.font}}>{totBRA.toFixed(2)}</div><div style={{fontSize:11,color:T.textMuted}}>m{"²"}</div></div>
            <div style={{padding:16,background:T.amberLight,borderRadius:10,textAlign:"center"}}><div style={{fontSize:9,color:T.amber,fontWeight:600,textTransform:"uppercase",marginBottom:6}}>Total BYA</div><div style={{fontSize:22,fontWeight:800,color:T.text,fontFamily:T.font}}>{totalBYA.toFixed(2)}</div><div style={{fontSize:11,color:T.textMuted}}>m{"²"}{parkBYA>0?" (inkl. P)":""}</div></div>
            <div style={{padding:16,background:ugrad!==null?(ugOk===true?T.greenLight:ugOk===false?T.redLight:T.surfaceHigh):T.surfaceHigh,borderRadius:10,textAlign:"center"}}><div style={{fontSize:9,color:ugCol,fontWeight:600,textTransform:"uppercase",marginBottom:6}}>U-grad</div><div style={{fontSize:22,fontWeight:800,color:T.text,fontFamily:T.font}}>{ugrad!==null?ugrad.toFixed(1):"—"}</div><div style={{fontSize:11,color:T.textMuted}}>{ugrad!==null?"%":"--"}</div></div>
          </div>
          <div style={{padding:"14px 16px",background:T.surfaceHigh,borderRadius:10,border:`1px solid ${T.border}`,marginBottom:20}}><div style={{fontSize:13,color:T.textSecondary,lineHeight:1.7}}>Prosjektet har BRA {totBRA.toFixed(2)} m{"²"}, BYA {totalBYA.toFixed(2)} m{"²"}{parkBYA>0&&" (inkl. "+(pf(parkering.std)+pf(parkering.hc)+pf(parkering.sykkel))+" biloppstillingsplasser)"}{totTBA>0&&<>, TBA {totTBA.toFixed(2)} m{"²"}</>}{ugrad!==null&&<>, utnyttelsesgrad {ugrad.toFixed(1)}%</>}. Veiledende.</div></div>
          <button onClick={generatePDF} disabled={generating} style={{width:"100%",padding:"14px 24px",background:generating?"#93c5fd":`linear-gradient(135deg,${T.primary},${T.primaryDark})`,color:T.onPrimary,border:"none",borderRadius:10,fontSize:14,fontWeight:700,cursor:generating?"wait":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:10,boxShadow:"0 4px 14px rgba(59,130,246,0.3)",fontFamily:T.font,transition:"all 0.15s"}}>{generating?<><div style={{width:18,height:18,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:T.onPrimary,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>Genererer...</>:<><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Last ned PDF</>}</button>
          <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
        </Card>
        {!isMobile&&<div><Card><div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12,fontFamily:T.font}}>Rapporten inneholder</div>{["Prosjektinfo","BRA netto og brutto per rom","Veggtykkelse per rom","Etasjefordeling med delsummer","Takhøydekontroll (TEK17)","Kjeller/Loft (måleverdigkrav)","TBA (terrasse/balkong)","BYA med lengde, bredde og vegg","Parkering (biloppstillingsplasser)","%-BYA vs %-BRA","Klimagassindikator","NS 3940:2023 / TEK17"].map((item,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}><div style={{width:18,height:18,borderRadius:5,background:T.green+"22",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={T.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div><span style={{fontSize:12,color:T.textSecondary}}>{item}</span></div>)}</Card></div>}
      </div>
    )}
  </div>);
});

const PROJECTS_KEY="byggkalk_projects_v1";
const ACTIVE_KEY="byggkalk_active_v1";
const emptyProject=()=>({id:Date.now().toString(),name:"Nytt prosjekt",rI:[],rB:[],rE:[],kl:[],tba:[],bya:[],parkering:{std:"",hc:"",sykkel:""},tomte:"",ugType:"bya",ugMan:"",ugMaks:""});
const loadProjects=()=>{try{const d=localStorage.getItem(PROJECTS_KEY);return d?JSON.parse(d):null;}catch{return null;}};
const saveProjects=(projects)=>{try{localStorage.setItem(PROJECTS_KEY,JSON.stringify(projects));}catch(e){console.warn(e);}};
const loadActiveId=()=>{try{return localStorage.getItem(ACTIVE_KEY)||null;}catch{return null;}};
const saveActiveId=(id)=>{try{localStorage.setItem(ACTIVE_KEY,id);}catch{}};

export default function App(){
  const[tab,setTab]=useState("dash");const[mob,setMob]=useState(false);const isMobile=useIsMobile();

  const[route,setRoute]=useState(()=>{const h=window.location.hash;return h==="#/app"?"app":"landing";});
  useEffect(()=>{
    const onHash=()=>{const h=window.location.hash;setRoute(h==="#/app"?"app":"landing");};
    window.addEventListener("hashchange",onHash);
    return()=>window.removeEventListener("hashchange",onHash);
  },[]);
  const goToApp=useCallback(()=>{window.location.hash="#/app";},[]);
  const goHome=useCallback(()=>{window.location.hash="#/";},[]);

  const initProjects=useMemo(()=>{
    const p=loadProjects();
    if(p&&p.length>0)return p;
    return[emptyProject()];
  },[]);
  const[projects,setProjects]=useState(initProjects);
  const[activeId,setActiveId]=useState(()=>{
    const saved=loadActiveId();
    if(saved&&initProjects.find(p=>p.id===saved))return saved;
    return initProjects[0].id;
  });

  const proj=projects.find(p=>p.id===activeId)||projects[0];

  const[rI,setRI]=useState(proj.rI||[]);const[rB,setRB]=useState(proj.rB||[]);const[rE,setRE]=useState(proj.rE||[]);
  const[kl,setKL]=useState(proj.kl||[]);const[tba,setTBA]=useState(proj.tba||[]);const[bya,setBya]=useState(proj.bya||[]);
  const[parkering,setParkering]=useState(typeof proj.parkering === 'object' ? proj.parkering : {std:proj.parkering||"",hc:"",sykkel:""});
  const[tomte,setTomte]=useState(proj.tomte||"");const[ugType,setUgType]=useState(proj.ugType||"bya");
  const[ugMan,setUgMan]=useState(proj.ugMan||"");const[ugMaks,setUgMaks]=useState(proj.ugMaks||"");
  const[klimaType,setKlimaType]=useState(proj.klimaType||"enebolig");
  const[bodInput,setBodInput]=useState(proj.bodInput||"");
  const[lastSaved,setLastSaved]=useState(null);

  useEffect(()=>{
    const timer=setTimeout(()=>{
      setProjects(prev=>{
        const updated=prev.map(p=>p.id===activeId?{...p,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput}:p);
        saveProjects(updated);saveActiveId(activeId);
        setLastSaved(new Date().toLocaleTimeString('nb-NO', {hour: '2-digit', minute:'2-digit'}));
        return updated;
      });
    },500);
    return()=>clearTimeout(timer);
  },[rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,activeId,klimaType,bodInput]);

  const switchProject=useCallback((id)=>{
    setProjects(prev=>{
      const updated=prev.map(p=>p.id===activeId?{...p,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput}:p);
      saveProjects(updated);
      const target=updated.find(p=>p.id===id);
      if(target){
        setRI(target.rI||[]);setRB(target.rB||[]);setRE(target.rE||[]);
        setKL(target.kl||[]);setTBA(target.tba||[]);setBya(target.bya||[]);
        setParkering(typeof target.parkering === 'object' ? target.parkering : {std:target.parkering||"",hc:"",sykkel:""});
        setTomte(target.tomte||"");
        setUgType(target.ugType||"bya");setUgMan(target.ugMan||"");setUgMaks(target.ugMaks||"");
        setKlimaType(target.klimaType||"enebolig");
        setBodInput(target.bodInput||"");
      }
      return updated;
    });
    setActiveId(id);saveActiveId(id);
  },[activeId,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput]);

  const addProject=useCallback(()=>{
    const name=window.prompt("Navn pa nytt prosjekt:","Nytt prosjekt");
    if(!name)return;
    const np={...emptyProject(),name};
    setProjects(prev=>{
      const updated=[...prev.map(p=>p.id===activeId?{...p,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput}:p),np];
      saveProjects(updated);return updated;
    });
    switchProject(np.id);
  },[activeId,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,switchProject]);

  const renameProject=useCallback((id,name)=>{
    setProjects(prev=>{const updated=prev.map(p=>p.id===id?{...p,name}:p);saveProjects(updated);return updated;});
  },[]);

  const deleteProject=useCallback((id)=>{
    if(projects.length<=1){alert("Du må ha minst ett prosjekt.");return;}
    if(!window.confirm("Slette dette prosjektet?"))return;
    setProjects(prev=>{
      const updated=prev.filter(p=>p.id!==id);saveProjects(updated);
      if(id===activeId){const next=updated[0];switchProject(next.id);}
      return updated;
    });
  },[projects.length,activeId,switchProject]);

  const isMV=(r)=>{const h=pf(r.h);const b=pf(r.b);return(h===0||h>=1.9)&&(b===0||b>=0.6);};
  const totBRAi=rI.reduce((s,r)=>s+(isMV(r)?roomNetto(r.l,r.b):0),0);const totBRAb=rB.reduce((s,r)=>s+(isMV(r)?roomNetto(r.l,r.b):0),0);const totBRAe=rE.reduce((s,r)=>s+(isMV(r)?roomNetto(r.l,r.b):0),0);
  const totKL=kl.reduce((s,r)=>s+(isMV(r)?roomNetto(r.l,r.b):0),0);
  const totBRA=totBRAi+totBRAb+totBRAe+totKL;
  const totTBA=tba.reduce((s,r)=>s+roomNetto(r.l,r.b),0);
  const totBYAbygg=bya.reduce((s,r)=>s+byaBYA(r.l,r.b,r.v,r.type).bya,0);
  const parkBYA = (pf(parkering.std) * PARK_M2) + (pf(parkering.hc) * PARK_HC_M2) + (pf(parkering.sykkel) * PARK_SYKKEL_M2);
  const totalBYA=totBYAbygg+parkBYA;
  const totBTAi=rI.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,r.v):0),0);
  const totBTAb=rB.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,r.v):0),0);
  const totBTAe=rE.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,r.v):0),0);
  const totBTAkl=kl.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,r.v):0),0);
  const totBTA=totBTAi+totBTAb+totBTAe+totBTAkl;const totKVA=totBTA-totBRA;
  const ugAreal=(ugType==="bya"||ugType==="pctbya")?totalBYA:(ugType==="bra"||ugType==="pctbra")?totBRA:pf(ugMan);const ugTomt=pf(tomte);
  const ugrad=ugTomt>0?(ugAreal/ugTomt)*100:null;const ugMaksN=pf(ugMaks);
  const ugOk=ugrad!==null&&ugMaksN>0?ugrad<=ugMaksN:null;
  const ugCol=ugrad===null?T.textMuted:ugOk===true?T.green:ugOk===false?T.red:ugrad<=30?T.green:ugrad<=50?T.amber:T.red;

  const commitRI=useCallback((id,type,l,b,v,h,etasje,unit)=>setRI(p=>p.map(r=>r.id===id?{...r,type,l,b,v,h:h||r.h||"",etasje:etasje||r.etasje||ETASJER[0],unit:unit||r.unit||ENHETER[0]}:r)),[]);
  const commitRB=useCallback((id,type,l,b,v,h,etasje,unit)=>setRB(p=>p.map(r=>r.id===id?{...r,type,l,b,v,h:h||r.h||"",etasje:etasje||r.etasje||"",unit:unit||r.unit||ENHETER[0]}:r)),[]);
  const commitRE=useCallback((id,type,l,b,v,h,etasje,unit)=>setRE(p=>p.map(r=>r.id===id?{...r,type,l,b,v,h:h||r.h||"",etasje:etasje||r.etasje||"",unit:unit||r.unit||ENHETER[0]}:r)),[]);
  const commitBYA=useCallback((id,type,l,b,v)=>setBya(p=>p.map(r=>r.id===id?{...r,type,l,b,v}:r)),[]);
  const deleteRI=useCallback(id=>setRI(p=>p.filter(r=>r.id!==id)),[]);const deleteRB=useCallback(id=>setRB(p=>p.filter(r=>r.id!==id)),[]);
  const deleteRE=useCallback(id=>setRE(p=>p.filter(r=>r.id!==id)),[]);const deleteBYA=useCallback(id=>setBya(p=>p.filter(r=>r.id!==id)),[]);
  const addRI=useCallback(()=>setRI(p=>[...p,{id:stableId(),type:ROM_I[0],l:"",b:"",v:"",h:"",etasje:ETASJER[0],unit:ENHETER[0],x:50,y:50}]),[]);
  const addRB=useCallback(()=>setRB(p=>[...p,{id:stableId(),type:ROM_B[0],l:"",b:"",v:"",h:"",etasje:ETASJER[0],unit:ENHETER[0],x:50,y:50}]),[]);
  const addRE=useCallback(()=>setRE(p=>[...p,{id:stableId(),type:ROM_E[0],l:"",b:"",v:"",h:"",etasje:ETASJER[0],unit:ENHETER[0],x:50,y:50}]),[]);
  const commitKL=useCallback((id,type,l,b,v,h,etasje,unit)=>setKL(p=>p.map(r=>r.id===id?{...r,type,l,b,v,h:h||r.h||"",etasje:etasje||r.etasje||"Kjeller",unit:unit||r.unit||ENHETER[0]}:r)),[]);
  const deleteKL=useCallback(id=>setKL(p=>p.filter(r=>r.id!==id)),[]);
  const addKL=useCallback(()=>setKL(p=>[...p,{id:stableId(),type:ROM_KL[0],l:"",b:"",v:"",h:"",etasje:"Kjeller",unit:ENHETER[0],x:50,y:50}]),[]);
  const commitTBA=useCallback((id,type,l,b,v,h,etasje)=>setTBA(p=>p.map(r=>r.id===id?{...r,type,l,b,v}:r)),[]);
  const deleteTBA=useCallback(id=>setTBA(p=>p.filter(r=>r.id!==id)),[]);
  const addTBA=useCallback(()=>setTBA(p=>[...p,{id:stableId(),type:ROM_TBA[0],l:"",b:"",v:""}]),[]);
  const addBYA=useCallback(()=>setBya(p=>[...p,{id:stableId(),type:BYA_T[0],l:"",b:"",v:"",x:50,y:50}]),[]);
  const go=useCallback(id=>{setTab(id);setMob(false);},[]);

  const updatePos = useCallback((id, x, y) => {
    const updateArr = (arr, setter) => setter(p => p.map(r => r.id === id ? { ...r, x, y } : r));
    updateArr(rI, setRI); updateArr(rB, setRB); updateArr(rE, setRE); updateArr(bya, setBya);
  }, [rI, rB, rE, bya]);

const renderPage=()=>{switch(tab){
case"dash":return<PageDash totBRA={totBRA} totBTA={totBTA} totBYA={totalBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} onGo={go}/>;
case"sitemap":return<ErrorBoundary><PageSiteMap rI={rI} rB={rB} rE={rE} bya={bya} updatePos={updatePos} tomte={tomte} isMobile={isMobile}/></ErrorBoundary>;
    case"bra":return<PageBRA rI={rI} rB={rB} rE={rE} kl={kl} tba={tba} totBRA={totBRA} totBTA={totBTA} totKVA={totKVA} totBRAi={totBRAi} totBRAb={totBRAb} totBRAe={totBRAe} totKL={totKL} totTBA={totTBA} commitRI={commitRI} commitRB={commitRB} commitRE={commitRE} commitKL={commitKL} commitTBA={commitTBA} deleteRI={deleteRI} deleteRB={deleteRB} deleteRE={deleteRE} deleteKL={deleteKL} deleteTBA={deleteTBA} addRI={addRI} addRB={addRB} addRE={addRE} addKL={addKL} addTBA={addTBA} onGo={go} isMobile={isMobile}/>;
    case"bya":return<PageBYA bya={bya} totBYA={totBYAbygg} parkering={parkering} setParkering={setParkering} commitBYA={commitBYA} deleteBYA={deleteBYA} addBYA={addBYA} onGo={go} isMobile={isMobile}/>;
    case"ugrad":return<PageUgrad tomte={tomte} setTomte={setTomte} ugType={ugType} setUgType={setUgType} ugMan={ugMan} setUgMan={setUgMan} ugMaks={ugMaks} setUgMaks={setUgMaks} totBYA={totalBYA} totBRA={totBRA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} ugMaksN={ugMaksN} ugAreal={ugAreal} ugTomt={ugTomt} onGo={go} isMobile={isMobile} totBRAe={totBRAe} totKL={totKL} totBRAi={totBRAi} bodInput={bodInput} setBodInput={setBodInput}/>;
    case"klima":return<PageKlima totBTA={totBTA} isMobile={isMobile} klimaType={klimaType} setKlimaType={setKlimaType}/>;
    case"regler":return<PageRegler/>;
    case"rapport":return<PageRapport totBRA={totBRA} totBTA={totBTA} totKVA={totKVA} totBRAi={totBRAi} totBRAb={totBRAb} totBRAe={totBRAe} totKL={totKL} klRows={kl} totTBA={totTBA} tbaRows={tba} totBYA={totBYAbygg} parkBYA={parkBYA} totalBYA={totalBYA} ugrad={ugrad} ugOk={ugOk} ugMaksN={ugMaksN} ugCol={ugCol} rI={rI} rB={rB} rE={rE} byaRows={bya} parkering={parkering} tomteAreal={tomte} klimaType={klimaType} isMobile={isMobile}/>;
    default:return<PageDash totBRA={totBRA} totBTA={totBTA} totBYA={totalBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} onGo={go}/>;
  }};

  const[editingName,setEditingName]=useState(null);
  const[tempName,setTempName]=useState("");

  function SideNav(){return(
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:T.surfaceHigh,borderRight:"none",fontFamily:T.font}}>
      <div style={{padding:"24px 20px 20px",cursor:"pointer"}} onClick={goHome}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:36,height:36,borderRadius:10,background:`linear-gradient(135deg,${T.primary},${T.primaryDark})`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,fontWeight:800,color:T.onPrimary,flexShrink:0,boxShadow:"0 2px 8px rgba(59,130,246,0.25)"}}>B</div>
          <div>
            <div style={{fontSize:15,fontWeight:700,color:T.text,letterSpacing:"-.02em"}}>ByggKalk Pro</div>
            <div style={{fontSize:10,color:T.textMuted,letterSpacing:".02em"}}>Technical Atelier</div>
          </div>
        </div>
      </div>
      <div style={{padding:"0 16px 16px"}}>
        <button onClick={addProject} style={{width:"100%",background:T.primary,color:T.onPrimary,padding:"10px 14px",borderRadius:T.radiusSm,border:"none",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontSize:13,fontWeight:600,cursor:"pointer",boxShadow:"0 2px 8px rgba(59,130,246,0.2)",fontFamily:T.font,transition:"all 0.15s"}}>
          <span style={{fontSize:16,lineHeight:1}}>+</span>
          Nytt prosjekt
        </button>
      </div>
      <div style={{padding:"0 12px 8px",borderBottom:`1px solid ${T.border}`}}>
        <div style={{fontSize:10,color:T.textMuted,fontWeight:700,textTransform:"uppercase",letterSpacing:".06em",padding:"4px 8px 8px"}}>Prosjekter</div>
        {projects.map(p=>(
          <div key={p.id} style={{display:"flex",alignItems:"center",gap:4,marginBottom:3}}>
            {editingName===p.id?(
              <input autoFocus value={tempName} onChange={e=>setTempName(e.target.value)} onBlur={()=>{renameProject(p.id,tempName||"Uten navn");setEditingName(null);}} onKeyDown={e=>{if(e.key==="Enter"){renameProject(p.id,tempName||"Uten navn");setEditingName(null);}}} style={{flex:1,padding:"5px 8px",border:`1px solid ${T.primary}`,borderRadius:T.radiusXs,fontSize:12,background:T.surface,color:T.text,outline:"none",fontFamily:T.font}}/>
            ):(
              <button onClick={()=>switchProject(p.id)} onDoubleClick={()=>{setEditingName(p.id);setTempName(p.name);}} style={{flex:1,padding:"7px 10px",borderRadius:T.radiusSm,border:p.id===activeId?`1px solid ${T.primary}`:"1px solid transparent",background:p.id===activeId?T.primaryLight:"transparent",color:p.id===activeId?T.primary:T.textSecondary,fontSize:12,cursor:"pointer",textAlign:"left",fontWeight:p.id===activeId?600:400,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",fontFamily:T.font,transition:"all 0.15s"}}>{p.name}</button>
            )}
            {projects.length>1&&<button onClick={()=>deleteProject(p.id)} style={{background:"none",border:"none",color:T.textMuted,cursor:"pointer",fontSize:14,padding:"2px 4px",flexShrink:0,transition:"color 0.15s"}} title="Slett">{"×"}</button>}
          </div>
        ))}
      </div>
      <nav style={{flex:1,padding:"12px 12px",overflowY:"auto"}}>
        <div style={{fontSize:10,color:T.textMuted,fontWeight:700,textTransform:"uppercase",letterSpacing:".06em",padding:"4px 8px 8px"}}>Meny</div>
        {NAV.map(({id,label,icon})=>{
          const active=tab===id;
          return<button key={id} onClick={()=>go(id)} style={{
            display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 12px",borderRadius:T.radiusSm,
            border:"none",cursor:"pointer",marginBottom:2,
            background:active?T.primaryLight:"transparent",
            color:active?T.primary:T.textSecondary,
            fontWeight:active?600:400,fontSize:13,textAlign:"left",fontFamily:T.font,
            borderLeft:active?`3px solid ${T.primary}`:"3px solid transparent",
            transition:"all 0.15s"
          }}>
            <span className="material-symbols-outlined" style={{fontSize:20,color:active?T.primary:T.textMuted}}>{icon}</span>
            {label}
          </button>;
        })}
      </nav>
      <div style={{padding:"14px 16px",borderTop:`1px solid ${T.border}`}}>
        <div style={{fontSize:10,color:T.textMuted}}>NS 3940:2023 · TEK17</div>
        <div style={{fontSize:9,color:T.textFaint,marginTop:4}}>Laget av Hamim Ihrari · Fagskolen Oslo</div>
      </div>
    </div>
  );}

  if(route==="landing")return<LandingPage onEnter={goToApp}/>;

  return(
    <div style={{display:"flex",fontFamily:T.font,background:T.bg,minHeight:"100vh"}}>
      <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>

      <style>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        input:focus,select:focus{outline:none;border-color:${T.primary}!important;box-shadow:0 0 0 3px ${T.primary}18!important;}
        input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;}
        input[type=number]{-moz-appearance:textfield;}
        ::-webkit-scrollbar{width:5px;}
        ::-webkit-scrollbar-thumb{background:${T.border};border-radius:4px;}
        ::-webkit-scrollbar-thumb:hover{background:${T.textMuted};}
        .material-symbols-outlined{font-variation-settings:'FILL' 0,'wght' 400,'GRAD' 0,'opsz' 24;}
        @media(max-width:860px){.deskside{display:none!important;}.hamBtn{display:flex!important;}.topbadges{display:none!important;}}
        button:hover{opacity:0.92;}
      `}</style>

      <div className="deskside" style={{width:256,flexShrink:0,height:"100vh",position:"sticky",top:0}}><SideNav/></div>
      {mob&&<div style={{position:"fixed",inset:0,zIndex:50,display:"flex"}}><div style={{position:"absolute",inset:0,background:"rgba(0,0,0,.25)",backdropFilter:"blur(2px)"}} onClick={()=>setMob(false)}/><div style={{position:"relative",zIndex:1,width:256,height:"100vh"}}><SideNav/></div></div>}

      <div style={{flex:1,display:"flex",flexDirection:"column",minWidth:0}}>
        <header style={{
          background:"rgba(255,255,255,0.85)",
          backdropFilter:"blur(12px)",
          borderBottom:`1px solid ${T.border}`,
          padding:"0 24px",
          height:64,
          display:"flex",
          alignItems:"center",
          gap:16,
          position:"sticky",top:0,zIndex:10,
          boxShadow:"0 1px 2px rgba(0,0,0,0.03)"
        }}>
          <button className="hamBtn" onClick={()=>setMob(!mob)} style={{display:"none",background:"none",border:"none",cursor:"pointer",color:T.textSecondary,padding:4,fontSize:20}}>{"☰"}</button>

          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:15,fontWeight:700,color:T.text,fontFamily:T.font}}>{NAV.find(n=>n.id===tab)?.label}</span>
            <span style={{fontSize:12,color:T.textMuted,fontWeight:400}}>·</span>
            <span style={{fontSize:12,color:T.textMuted,fontWeight:500}}>{proj.name}</span>
          </div>

          <nav style={{display:"flex",gap:20,marginLeft:"auto"}}>
            {[{id:"dash",l:"Oversikt"},{id:"bra",l:"Beregninger"},{id:"rapport",l:"Arkiv"}].map(n=>{
              const active=tab===n.id||(n.id==="bra"&&["bra","bya","ugrad","klima","sitemap"].includes(tab));
              return <a key={n.id} onClick={()=>go(n.id)} style={{
                color:active?T.primary:T.textSecondary,
                fontSize:13,fontWeight:600,cursor:"pointer",textDecoration:"none",
                borderBottom:active?`2px solid ${T.primary}`:"2px solid transparent",
                paddingBottom:4,transition:"all 0.15s",fontFamily:T.font
              }}>{n.l}</a>;
            })}
          </nav>

          <div style={{marginLeft:16, display:"flex", alignItems:"center", gap:16}}>
            {lastSaved && <span style={{fontSize:11, color:T.green, fontWeight:500}}>✓ Autolagret kl. {lastSaved}</span>}
            <button onClick={()=>go("rapport")} style={{background:T.primary,color:T.onPrimary,padding:"7px 16px",borderRadius:T.radiusXs,border:"none",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:T.font,transition:"all 0.15s"}}>Eksporter rapport</button>
          </div>
        </header>

        <main style={{flex:1,padding:isMobile?"16px":"28px 32px",overflowY:"auto",maxWidth:1280,width:"100%",margin:"0 auto"}}>
          {renderPage()}
        </main>

        <div style={{padding:"12px 24px",borderTop:`1px solid ${T.border}`,background:T.surface,fontSize:11,color:T.textMuted,display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:4,fontFamily:T.font}}>
          <span>ByggKalk Pro · NS 3940:2023 · TEK17 · Hamim Ihrari, Fagskolen Oslo</span>
          <span>Data lagres lokalt i nettleseren</span>
        </div>
      </div>
    </div>
  );
}