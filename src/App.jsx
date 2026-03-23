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
const DEFAULT_OUTER_WALL = 0.25;
const DEFAULT_INNER_WALL = 0.10;
const ROOM_MAX_WALLS = 6;

const WALL_TYPES = ["Yttervegg","Innervegg"];
const WALL_NAMES = ["Nord","Øst","Sør","Vest","Vegg 5","Vegg 6"];

const getWallName = (idx) => WALL_NAMES[idx] || `Vegg ${idx + 1}`;
function buildDefaultWalls(count=4){
  return Array.from({length:Math.max(1, Math.min(ROOM_MAX_WALLS, Number(count)||4))}, (_,idx)=>({
    id:`w${idx+1}`,
    label:getWallName(idx),
    type:"Innervegg",
    thickness:"",
  }));
}
function normalizeWalls(row){
  const wallCount=Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row?.wallCount)||4));
  const source=Array.isArray(row?.walls)?row.walls:[];
  return Array.from({length:wallCount}, (_,idx)=>{
    const prev=source[idx]||{};
    return {
      id: prev.id || `w${idx+1}`,
      label: prev.label || getWallName(idx),
      type: prev.type==="Yttervegg" ? "Yttervegg" : "Innervegg",
      thickness: prev.thickness ?? "",
    };
  });
}
function resolveWallThickness(row, wall, globalOuter=DEFAULT_OUTER_WALL, globalInner=DEFAULT_INNER_WALL){
  const direct=pf(wall?.thickness);
  if(direct>0) return direct;
  const roomDefault=pf(row?.v);
  if(roomDefault>0) return roomDefault;
  return wall?.type==="Yttervegg" ? normWall(globalOuter, DEFAULT_OUTER_WALL) : normWall(globalInner, DEFAULT_INNER_WALL);
}
function ensureRoomWalls(row, globalOuter=DEFAULT_OUTER_WALL, globalInner=DEFAULT_INNER_WALL){
  if(!row) return row;
  const wallCount=Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row.wallCount)||4));
  const walls=normalizeWalls(row).map(w=>({...w, thickness:w.thickness ?? ""}));
  const next={...row, wallCount, walls};
  if(next.v==null || next.v===""){
    const outerCount=walls.filter(w=>w.type==="Yttervegg").length;
    next.v=String(outerCount>0 ? normWall(globalOuter, DEFAULT_OUTER_WALL) : normWall(globalInner, DEFAULT_INNER_WALL));
  }
  return next;
}
function resizeWalls(row, nextCount){
  const count=Math.max(1, Math.min(ROOM_MAX_WALLS, Number(nextCount)||4));
  const current=normalizeWalls(row);
  return Array.from({length:count}, (_,idx)=>({
    ...(current[idx] || {id:`w${idx+1}`, type:"Innervegg", thickness:""}),
    id:(current[idx] && current[idx].id) || `w${idx+1}`,
    label:getWallName(idx),
  }));
}
function wallSummary(row, globalOuter=DEFAULT_OUTER_WALL, globalInner=DEFAULT_INNER_WALL){
  const walls=normalizeWalls(row);
  return walls.map((wall,idx)=>`${wall.label || getWallName(idx)}: ${wall.type} (${resolveWallThickness(row, wall, globalOuter, globalInner).toFixed(2)} m)`).join(" · ");
}
function outerWallSummary(row, globalOuter=DEFAULT_OUTER_WALL, globalInner=DEFAULT_INNER_WALL){
  const walls=normalizeWalls(row).filter(w=>w.type==="Yttervegg");
  if(!walls.length) return "Ingen yttervegger markert";
  return walls.map(w=>`${w.label}: ${resolveWallThickness(row, w, globalOuter, globalInner).toFixed(2)} m`).join(" · ");
}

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
const normWall=(v,d)=>{const n=pf(v);return n>0?n:d;};
const isRoomMeasurable=row=>{if(!row)return false;const h=pf(row.h);const b=pf(row.b);return (h===0||h>=1.9)&&(b===0||b>=0.6)&&pf(row.l)>0&&pf(row.b)>0;};
const roomBruttoNS=(l,b,outerWall)=>roomBrutto(l,b,normWall(outerWall,DEFAULT_OUTER_WALL));
const byaBYA=(l,b,v,type)=>{const br=roomBruttoNS(l,b,v);const f=(type==="Overbygd terrasse"||type==="Takoverbygg")?0.5:1;return{bya:br*f,netto:pf(l)*pf(b),f};};

const PL_SCALE=40;
const SNAP_GRID_PX=10;
const SNAP_GRID_M=SNAP_GRID_PX/PL_SCALE;
const MEASURE_EPS=0.001;
const overlap1D=(a1,a2,b1,b2)=>Math.min(a2,b2)-Math.max(a1,b1)>MEASURE_EPS;
function edgeContacts(a,b,tol=SNAP_GRID_M){
  const ax1=(Number(a.x)||0)/PL_SCALE, ay1=(Number(a.y)||0)/PL_SCALE, ax2=ax1+pf(a.l), ay2=ay1+pf(a.b);
  const bx1=(Number(b.x)||0)/PL_SCALE, by1=(Number(b.y)||0)/PL_SCALE, bx2=bx1+pf(b.l), by2=by1+pf(b.b);
  return {
    left: Math.abs(ax1-bx2)<=tol && overlap1D(ay1,ay2,by1,by2),
    right: Math.abs(ax2-bx1)<=tol && overlap1D(ay1,ay2,by1,by2),
    top: Math.abs(ay1-by2)<=tol && overlap1D(ax1,ax2,bx1,bx2),
    bottom: Math.abs(ay2-by1)<=tol && overlap1D(ax1,ax2,bx1,bx2),
  };
}
function expandedRectForRoom(room, peers, innerWall, outerWall, includeOuter){
  const inner=normWall(innerWall,DEFAULT_INNER_WALL);
  const outer=normWall(outerWall,DEFAULT_OUTER_WALL);
  const rect={x:(Number(room.x)||0)/PL_SCALE,y:(Number(room.y)||0)/PL_SCALE,w:pf(room.l),h:pf(room.b)};
  let left=includeOuter?outer:0,right=includeOuter?outer:0,top=includeOuter?outer:0,bottom=includeOuter?outer:0;
  (peers||[]).forEach(other=>{
    if(!other||other.id===room.id) return;
    const c=edgeContacts(room,other);
    if(c.left) left=Math.max(left,inner/2);
    if(c.right) right=Math.max(right,inner/2);
    if(c.top) top=Math.max(top,inner/2);
    if(c.bottom) bottom=Math.max(bottom,inner/2);
  });
  return {x:rect.x-left,y:rect.y-top,w:rect.w+left+right,h:rect.h+top+bottom};
}
function unionAreaOfRects(rects){
  const rs=(rects||[]).filter(r=>r&&r.w>0&&r.h>0);
  if(!rs.length) return 0;
  const xs=[...new Set(rs.flatMap(r=>[r.x,r.x+r.w]).sort((a,b)=>a-b))].sort((a,b)=>a-b);
  let area=0;
  for(let i=0;i<xs.length-1;i++){
    const x1=xs[i],x2=xs[i+1],width=x2-x1;
    if(width<=0) continue;
    const segs=[];
    rs.forEach(r=>{if(r.x<x2-MEASURE_EPS&&r.x+r.w>x1+MEASURE_EPS) segs.push([r.y,r.y+r.h]);});
    if(!segs.length) continue;
    segs.sort((a,b)=>a[0]-b[0]);
    let covered=0,[cs,ce]=segs[0];
    for(let j=1;j<segs.length;j++){
      const [s,e]=segs[j];
      if(s<=ce+MEASURE_EPS) ce=Math.max(ce,e); else {covered+=Math.max(0,ce-cs); cs=s; ce=e;}
    }
    covered+=Math.max(0,ce-cs);
    area+=width*covered;
  }
  return area;
}
function calcBraForRows(rows){
  const measurable=(rows||[]).filter(isRoomMeasurable);
  if(!measurable.length) return 0;
  const rects=measurable.map(r=>({x:(Number(r.x)||0)/PL_SCALE,y:(Number(r.y)||0)/PL_SCALE,w:pf(r.l),h:pf(r.b)}));
  return unionAreaOfRects(rects);
}

function getWallFootprintRect(room, wall, wallIndex, globalOuter, globalInner){
  if(!room || !wall || wall.type!=="Yttervegg") return null;
  const rect={x:(Number(room.x)||0)/PL_SCALE,y:(Number(room.y)||0)/PL_SCALE,w:pf(room.l),h:pf(room.b)};
  const thickness=resolveWallThickness(room, wall, globalOuter, globalInner);
  if(thickness<=0) return null;
  if(wallIndex===0) return {x:rect.x,y:rect.y-thickness,w:rect.w,h:thickness};
  if(wallIndex===1) return {x:rect.x+rect.w,y:rect.y,w:thickness,h:rect.h};
  if(wallIndex===2) return {x:rect.x,y:rect.y+rect.h,w:rect.w,h:thickness};
  if(wallIndex===3) return {x:rect.x-thickness,y:rect.y,w:thickness,h:rect.h};
  return null;
}
function calcByaFromRooms(rows, innerWall, outerWall){
  const enclosed=(rows||[]).filter(r=>pf(r.l)>0&&pf(r.b)>0&&String(r.etasje||ETASJER[0])===ETASJER[0]);
  if(!enclosed.length) return 0;
  const nettoRects=enclosed.map(r=>({x:(Number(r.x)||0)/PL_SCALE,y:(Number(r.y)||0)/PL_SCALE,w:pf(r.l),h:pf(r.b)}));
  const wallRects=[];
  enclosed.forEach(r=>{
    normalizeWalls(r).forEach((wall,idx)=>{
      const wr=getWallFootprintRect(r, wall, idx, outerWall, innerWall);
      if(wr) wallRects.push(wr);
    });
  });
  return unionAreaOfRects([...nettoRects,...wallRects]);
}

function getPlanWallSegments(room, palette){
  const walls=normalizeWalls(room);
  const count=Math.max(1, Math.min(ROOM_MAX_WALLS, Number(room?.wallCount)||walls.length||4));
  const w=Number(room?.w)||0;
  const h=Number(room?.h)||0;
  const outerColor=palette?.borderColor || T.text;
  const innerColor=palette?.textColor || T.textSecondary;
  const thicknessPx=(wall)=>{
    const m=resolveWallThickness(room, wall, DEFAULT_OUTER_WALL, DEFAULT_INNER_WALL);
    return Math.max(2, Math.min(6, Math.round(m*PL_SCALE)));
  };
  const base=[
    {x1:0,y1:0,x2:w,y2:0},
    {x1:w,y1:0,x2:w,y2:h},
    {x1:w,y1:h,x2:0,y2:h},
    {x1:0,y1:h,x2:0,y2:0},
    {x1:0,y1:0,x2:w,y2:h},
    {x1:w,y1:0,x2:0,y2:h},
  ];
  return base.slice(0,count).map((seg,idx)=>{
    const wall=walls[idx] || {type:"Innervegg",thickness:""};
    const isOuter=wall.type==="Yttervegg";
    return {...seg, color:isOuter?outerColor:innerColor, strokeWidth:thicknessPx(wall), dash:isOuter?undefined:"6 4"};
  });
}

const RoomPlanBox = memo(function RoomPlanBox({ room, palette, state, isDragging, onPointerDown, compact=false }) {
  const segs=getPlanWallSegments(room, palette);
  const textBase=compact?8:9;
  return (
    <div onPointerDown={onPointerDown} style={{ position:"absolute", left:room.x, top:room.y, width:room.w, height:room.h, cursor:onPointerDown?(isDragging?"grabbing":"grab"):"default", userSelect:"none", zIndex:isDragging?100:1 }}>
      <svg width={room.w} height={room.h} style={{ position:"absolute", inset:0, overflow:"visible" }}>
        <rect x="0" y="0" width={room.w} height={room.h} rx="8" ry="8" fill={palette.fillColor} fillOpacity="0.72" stroke="none" />
        {segs.map((seg,idx)=><line key={idx} x1={seg.x1} y1={seg.y1} x2={seg.x2} y2={seg.y2} stroke={seg.color} strokeWidth={seg.strokeWidth} strokeDasharray={seg.dash} strokeLinecap="round" />)}
      </svg>
      <div style={{position:"absolute", inset:0, display:"flex", flexDirection:"column", justifyContent:"center", alignItems:"center", textAlign:"center", padding:4, pointerEvents:"none"}}>
        <div style={{ fontSize:textBase+1, lineHeight:1.1, fontWeight:"800", textTransform:"uppercase", fontFamily:"'Inter', sans-serif", color:palette.textColor, maxWidth:"100%", overflow:"hidden" }}>{(room.type||"Rom").replace(/ – flyttbar|- flyttbar/gi,"")}</div>
        <div style={{ fontSize:textBase, fontWeight:"700", fontFamily:"'Inter', sans-serif", color:"#0f172a", marginTop:3 }}>{(Number(room.l)*Number(room.b)).toFixed(1).replace(".",",")} m²</div>
        <div style={{ fontSize:Math.max(8,textBase-1), fontWeight:"700", fontFamily:"'Inter', sans-serif", marginTop:2, color:palette.borderColor }}>{state?.overlaps ? "Overlapper" : state?.touching ? `V:${room.wallCount||normalizeWalls(room).length}` : `${room.wallCount||normalizeWalls(room).length} vegger`}</div>
      </div>
    </div>
  );
});

const meterToMm=value=>`${Math.round(pf(value)*1000)} mm`;
const normalizeUnit=u=>{if(u==null||u==="")return ENHETER[0];const s=String(u).trim();if(s.toLowerCase()==="felles")return"Felles";if(ENHETER.includes(s))return s;return ENHETER[0];};
const unitShortLabel=u=>{const n=normalizeUnit(u);if(n==="Felles")return"Felles";if(n==="Enhet A")return"A";if(n==="Enhet B")return"B";if(n==="Enhet C")return"C";return n.replace(/^Enhet\s+/i,"");};
const isFellesUnit=u=>normalizeUnit(u)==="Felles";

function buildParkingRooms(floorKey, parkering){
const out=[];
if(floorKey!==ETASJER[0]||!parkering)return out;
const std=Math.max(0,Math.round(pf(parkering.std)));
const hc=Math.max(0,Math.round(pf(parkering.hc)));
const sykkel=Math.max(0,Math.round(pf(parkering.sykkel)));
let idx=0;
const push=(count,type,l,b)=>{for(let i=0;i<count;i++){out.push({id:`park_${type}_${i}`,cat:"park",type:type==="std"?"Parkering":type==="hc"?"HC-parkering":"Sykkel",etasje:ETASJER[0],x:80+(idx%4)*140,y:900+Math.floor(idx/4)*160,w:l*PL_SCALE,h:b*PL_SCALE,l,b,area:l*b,isBYA:true,isParking:true});idx++;}};
push(std,"std",2.5,7.2);
push(hc,"hc",3.6,7.5);
push(sykkel,"sykkel",1.0,2.0);
return out;
}

function collectFloorRooms(floorKey,rI,rB,rE,klRows,tbaRows,bya,parkering){
const out=[];
const add=(r,cat,options={})=>{if(!r)return;const l=pf(r.l),b=pf(r.b);if(l<=0||b<=0)return;const etasje=(r.etasje||ETASJER[0]);if(etasje!==floorKey)return;out.push({...ensureRoomWalls(r),id:r.id,cat,type:r.type||"",etasje,x:Number(r.x)||80,y:Number(r.y)||80,w:l*PL_SCALE,h:b*PL_SCALE,l,b,area:l*b,isBYA:!!options.isBYA,isParking:!!options.isParking});};
(rI||[]).forEach(r=>add(r,"i"));
(rB||[]).forEach(r=>add(r,"b"));
(rE||[]).forEach(r=>add(r,"e"));
(klRows||[]).forEach(r=>add(r,"kl"));
(tbaRows||[]).forEach(r=>add(r,"tba"));
if(floorKey===ETASJER[0]){
(bya||[]).forEach(r=>add(r,"bya",{isBYA:true}));
buildParkingRooms(floorKey,parkering).forEach(r=>out.push(r));
}
return out;
}

function floorsWithRoomData(rI,rB,rE,klRows,tbaRows,bya,parkering){return ETASJER.filter(f=>collectFloorRooms(f,rI,rB,rE,klRows,tbaRows,bya,parkering).length>0);}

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

function layoutMinimalFloorRooms(rooms){
const gapX=140;
const gapY=120;
const paddingX=120;
const paddingY=110;
const maxCols=3;
return(rooms||[]).map((r,idx)=>{
const col=idx%maxCols;
const row=Math.floor(idx/maxCols);
const w=Math.max(220,Math.round((Number(r.w)||0)+80));
const h=Math.max(140,Math.round((Number(r.h)||0)+70));
const x=paddingX+col*(w+gapX);
const y=paddingY+row*(h+gapY);
return {...r,drawX:x,drawY:y,drawW:w,drawH:h};
});
}

function buildFloorSvgXml(uid,floorTitle,rooms,tomteAreal,tW,tH){
const laidOut=layoutMinimalFloorRooms(rooms);
const cols=3;
const rows=Math.max(1,Math.ceil(laidOut.length/cols));
const W=2200;
const H=Math.max(1200,220+rows*360);
const esc=v=>String(v||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const roomEls=laidOut.map(r=>{
const cx=r.drawX+r.drawW/2;
const cy=r.drawY+r.drawH/2;
const dimTopY=r.drawY-28;
const dimRightX=r.drawX+r.drawW+28;
return`<g id="r-${r.id}"><rect x="${r.drawX}" y="${r.drawY}" width="${r.drawW}" height="${r.drawH}" fill="none" stroke="#000000" stroke-width="2.4" rx="6" ry="6"/><line x1="${r.drawX}" y1="${dimTopY}" x2="${r.drawX+r.drawW}" y2="${dimTopY}" stroke="#000000" stroke-width="1.4"/><line x1="${r.drawX}" y1="${dimTopY-8}" x2="${r.drawX}" y2="${r.drawY}" stroke="#000000" stroke-width="1.4"/><line x1="${r.drawX+r.drawW}" y1="${dimTopY-8}" x2="${r.drawX+r.drawW}" y2="${r.drawY}" stroke="#000000" stroke-width="1.4"/><text x="${cx}" y="${dimTopY-10}" text-anchor="middle" font-size="16" fill="#000000" font-family="Roboto Mono, monospace">${meterToMm(r.l)}</text><line x1="${dimRightX}" y1="${r.drawY}" x2="${dimRightX}" y2="${r.drawY+r.drawH}" stroke="#000000" stroke-width="1.4"/><line x1="${r.drawX+r.drawW}" y1="${r.drawY}" x2="${dimRightX+8}" y2="${r.drawY}" stroke="#000000" stroke-width="1.4"/><line x1="${r.drawX+r.drawW}" y1="${r.drawY+r.drawH}" x2="${dimRightX+8}" y2="${r.drawY+r.drawH}" stroke="#000000" stroke-width="1.4"/><text x="${dimRightX+18}" y="${cy}" text-anchor="middle" font-size="16" fill="#000000" font-family="Roboto Mono, monospace" dominant-baseline="middle" transform="rotate(-90 ${dimRightX+18} ${cy})">${meterToMm(r.b)}</text><text x="${cx}" y="${cy-12}" text-anchor="middle" font-size="22" fill="#000000" font-family="Roboto Mono, monospace">${esc(r.type||"Rom")}</text><text x="${cx}" y="${cy+18}" text-anchor="middle" font-size="16" fill="#000000" font-family="Roboto Mono, monospace">${(r.area||0).toFixed(1)} m²</text><text x="${cx}" y="${cy+46}" text-anchor="middle" font-size="15" fill="#000000" font-family="Roboto Mono, monospace">– flyttbar</text></g>`;
}).join("");
return`<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#ffffff"/>${roomEls}<text x="40" y="46" font-size="20" fill="#000000" font-family="Roboto Mono, monospace">${esc(floorTitle)}</text></svg>`;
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

const WallEditorInline = memo(function WallEditorInline({ row, onChange, isMobile }) {
  const wallCount=Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row?.wallCount)||4));
  const walls=normalizeWalls(row);
  return (
    <div style={{padding:"8px 14px 10px",background:T.surfaceHigh,borderBottom:`1px solid ${T.borderLight}`}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap",marginBottom:8}}>
        <div style={{fontSize:11,color:T.textSecondary,fontWeight:600}}>Veggkonfigurasjon</div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:11,color:T.textMuted}}>Antall vegger</span>
          <select
            value={wallCount}
            onChange={e=>onChange({wallCount:Number(e.target.value),walls:resizeWalls(row, Number(e.target.value))})}
            style={{padding:"4px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surface,color:T.text,fontFamily:T.font}}
          >
            {[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"repeat(2,minmax(0,1fr))",gap:8}}>
        {walls.map((wall, idx)=>(
          <div key={wall.id || idx} style={{display:"grid",gridTemplateColumns:"1fr 110px 88px",gap:6,alignItems:"center",padding:"6px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,background:T.surface}}>
            <div style={{fontSize:11,fontWeight:600,color:T.text}}>{wall.label || getWallName(idx)}</div>
            <select
              value={wall.type}
              onChange={e=>{
                const next=walls.map((w,i)=>i===idx?{...w,type:e.target.value}:w);
                onChange({walls:next});
              }}
              style={{padding:"4px 6px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:11,background:T.surfaceHigh,color:T.text,fontFamily:T.font}}
            >
              {WALL_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
            </select>
            <input
              type="text"
              inputMode="decimal"
              value={wall.thickness ?? ""}
              onChange={e=>{
                const next=walls.map((w,i)=>i===idx?{...w,thickness:e.target.value}:w);
                onChange({walls:next});
              }}
              placeholder="Global"
              style={{padding:"5px 7px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:11,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}
            />
          </div>
        ))}
      </div>
      <div style={{fontSize:10,color:T.textMuted,marginTop:8,lineHeight:1.5}}>La tykkelse stå tom for å bruke rommets standard/global veggtykkelse.</div>
    </div>
  );
});



const RoomRowDesktop=memo(function RoomRowDesktop({row,types,col,onCommit,onDelete,canDelete,showHeight,showFloor,isMobile}){
  const { id, type, l, b, v, h, etasje, unit } = row;
  const[lt,setLt]=useState(l);const[bt,setBt]=useState(b);const[vt,setVt]=useState(v);const[ht,setHt]=useState(h||"");const[tp,setTp]=useState(type);const[et,setEt]=useState(etasje||ETASJER[0]);const[un]=useState(unit||ENHETER[0]);
  const[wallCount,setWallCount]=useState(Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row.wallCount)||4)));
  const[walls,setWalls]=useState(normalizeWalls(row));
  useEffect(()=>{setLt(l);setBt(b);setVt(v);setHt(h||"");setTp(type);setEt(etasje||ETASJER[0]);setWallCount(Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row.wallCount)||4)));setWalls(normalizeWalls(row));},[id,type,l,b,v,h,etasje,row.wallCount,JSON.stringify(row.walls||[])]);
  const emit=(extra={})=>onCommit(id,tp,lt,bt,vt,ht,et,un,{wallCount,walls,...extra});
  const netto=roomNetto(lt,bt);const brutto=roomBrutto(lt,bt,vt);
  const hVal=pf(ht);const needsH24=showHeight&&VARIG_OPPHOLD.includes(tp);const needsH22=showHeight&&IKKE_VARIG.includes(tp);
  const hWarn24=needsH24&&hVal>0&&hVal<2.4;const hWarn22=needsH22&&hVal>0&&hVal<2.2;const hLow=showHeight&&hVal>0&&hVal<1.9;
  return(<>
    <div style={{display:"grid",gridTemplateColumns:showFloor?(showHeight?"130px 90px 1fr 1fr 60px 60px 55px 55px 24px":"130px 90px 1fr 1fr 70px 60px 60px 24px"):(showHeight?"140px 1fr 1fr 70px 70px 60px 60px 28px":"140px 1fr 1fr 80px 70px 70px 28px"),gap:4,padding:"8px 14px",borderBottom:`1px solid ${T.borderLight}`,alignItems:"center",background:hLow?T.redLight:(hWarn24||hWarn22)?T.amberLight:"transparent",transition:"background 0.15s"}}>
      <select value={tp} onChange={e=>{setTp(e.target.value);onCommit(id,e.target.value,lt,bt,vt,ht,et,un,{wallCount,walls});}} style={{padding:"5px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}>{types.map(t=><option key={t}>{t}</option>)}</select>
      {showFloor&&<select value={et} onChange={e=>{setEt(e.target.value);onCommit(id,tp,lt,bt,vt,ht,e.target.value,un,{wallCount,walls});}} style={{padding:"5px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}>{ETASJER.map(e=><option key={e}>{e}</option>)}</select>}
      <input type="text" inputMode="decimal" value={lt} onChange={e=>setLt(e.target.value)} onBlur={()=>emit()} placeholder="0.00" style={iStyle}/>
      <input type="text" inputMode="decimal" value={bt} onChange={e=>setBt(e.target.value)} onBlur={()=>emit()} placeholder="0.00" style={iStyle}/>
      <input type="text" inputMode="decimal" value={vt} onChange={e=>setVt(e.target.value)} onBlur={()=>emit()} placeholder="0.20" style={iStyle}/>
      {showHeight&&<input type="text" inputMode="decimal" value={ht} onChange={e=>setHt(e.target.value)} onBlur={()=>emit()} placeholder="2.4" style={{...iStyle,borderColor:(hWarn24||hWarn22)?T.amber:hLow?T.red:T.border}}/>}
      <div style={{textAlign:"right",fontSize:12,fontWeight:600,color:netto>0?col:T.textFaint,fontFamily:T.font}}>{netto?netto.toFixed(2):"--"}</div>
      <div style={{textAlign:"right",fontSize:11,color:brutto>0?T.textSecondary:T.textFaint,fontFamily:T.font}}>{brutto?brutto.toFixed(2):"--"}</div>
      <button onClick={()=>onDelete(id)} disabled={!canDelete} style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?T.textMuted:"#e2e8f0",fontSize:16,padding:0,lineHeight:1,transition:"color 0.15s"}}>{"×"}</button>
    </div>
    <WallEditorInline row={{...row, wallCount, walls, v:vt}} isMobile={isMobile} onChange={(updates)=>{const nextCount=updates.wallCount ?? wallCount; const nextWalls=updates.walls ?? walls; setWallCount(nextCount); setWalls(nextWalls); onCommit(id,tp,lt,bt,vt,ht,et,un,{wallCount:nextCount,walls:nextWalls});}} />
    {showHeight&&hLow&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.red,fontWeight:500}}>Arealet er ikke måleverdig — takhøyde under 1,9 m.</div>}
    {showHeight&&!hLow&&hWarn24&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.amber,fontWeight:500}}>Minstekrav for varig opphold er 2,4 m (TEK17).</div>}
    {showHeight&&!hLow&&hWarn22&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.amber,fontWeight:500}}>Minstekrav for {tp.toLowerCase()} er 2,2 m (TEK17).</div>}
    {pf(bt)>0&&pf(bt)<0.6&&<div style={{padding:"3px 14px 6px",fontSize:11,color:T.red,fontWeight:500}}>Bredden er under 0,6 m — arealet er ikke måleverdig.</div>}
    </>
  );
});

const RoomRowMobile=memo(function RoomRowMobile({row,types,col,onCommit,onDelete,canDelete,showHeight,showFloor,isMobile}){
  const { id, type, l, b, v, h, etasje, unit } = row;
  const[lt,setLt]=useState(l);const[bt,setBt]=useState(b);const[vt,setVt]=useState(v);const[ht,setHt]=useState(h||"");const[tp,setTp]=useState(type);const[et,setEt]=useState(etasje||ETASJER[0]);const[un]=useState(unit||ENHETER[0]);
  const[wallCount,setWallCount]=useState(Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row.wallCount)||4)));
  const[walls,setWalls]=useState(normalizeWalls(row));
  useEffect(()=>{setLt(l);setBt(b);setVt(v);setHt(h||"");setTp(type);setEt(etasje||ETASJER[0]);setWallCount(Math.max(1, Math.min(ROOM_MAX_WALLS, Number(row.wallCount)||4)));setWalls(normalizeWalls(row));},[id,type,l,b,v,h,etasje,row.wallCount,JSON.stringify(row.walls||[])]);
  const emit=(extra={})=>onCommit(id,tp,lt,bt,vt,ht,et,un,{wallCount,walls,...extra});
  const netto=roomNetto(lt,bt);const hVal=pf(ht);
  const needsH24=showHeight&&VARIG_OPPHOLD.includes(tp);const needsH22=showHeight&&IKKE_VARIG.includes(tp);const hWarn24=needsH24&&hVal>0&&hVal<2.4;const hWarn22=needsH22&&hVal>0&&hVal<2.2;const hLow=showHeight&&hVal>0&&hVal<1.9;
  return(
    <div style={{padding:14,borderBottom:`1px solid ${T.borderLight}`,background:hLow?T.redLight:(hWarn24||hWarn22)?T.amberLight:T.surface,transition:"background 0.15s"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,gap:6}}>
        <select value={tp} onChange={e=>{setTp(e.target.value);onCommit(id,e.target.value,lt,bt,vt,ht,et,un,{wallCount,walls});}} style={{padding:"6px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:13,background:T.surfaceHigh,color:T.text,flex:1,fontFamily:T.font}}>{types.map(t=><option key={t}>{t}</option>)}</select>
        {showFloor&&<select value={et} onChange={e=>{setEt(e.target.value);onCommit(id,tp,lt,bt,vt,ht,e.target.value,un,{wallCount,walls});}} style={{padding:"6px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.primary,width:110,fontFamily:T.font}}>{ETASJER.map(e=><option key={e}>{e}</option>)}</select>}
        <button onClick={()=>onDelete(id)} disabled={!canDelete} style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?T.textMuted:"#e2e8f0",fontSize:20,padding:"0 4px"}}>{"×"}</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:showHeight?"1fr 1fr 1fr 1fr":"1fr 1fr 1fr",gap:8,marginBottom:8}}>
        <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>L (m)</div><input type="text" inputMode="decimal" value={lt} onChange={e=>setLt(e.target.value)} onBlur={()=>emit()} placeholder="0.00" style={iStyle}/></div>
        <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>B (m)</div><input type="text" inputMode="decimal" value={bt} onChange={e=>setBt(e.target.value)} onBlur={()=>emit()} placeholder="0.00" style={iStyle}/></div>
        <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>Standard</div><input type="text" inputMode="decimal" value={vt} onChange={e=>setVt(e.target.value)} onBlur={()=>emit()} placeholder="0.20" style={iStyle}/></div>
        {showHeight&&<div><div style={{fontSize:10,color:(hWarn24||hWarn22)?T.amber:hLow?T.red:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>H (m)</div><input type="text" inputMode="decimal" value={ht} onChange={e=>setHt(e.target.value)} onBlur={()=>emit()} placeholder="2.4" style={{...iStyle,borderColor:(hWarn24||hWarn22)?T.amber:hLow?T.red:T.border}}/></div>}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
        <span style={{fontSize:12,color:T.textSecondary,fontFamily:T.font}}>Netto: <b style={{color:netto>0?col:T.textFaint}}>{netto?netto.toFixed(2):"--"} m{"²"}</b></span>
        {hWarn24&&<span style={{fontSize:11,color:T.amber,fontWeight:600}}>TEK17: Min 2,4 m</span>}
        {hWarn22&&<span style={{fontSize:11,color:T.amber,fontWeight:600}}>TEK17: Min 2,2 m</span>}
        {hLow&&<span style={{fontSize:11,color:T.red,fontWeight:600}}>Ikke måleverdig</span>}
      </div>
      <WallEditorInline row={{...row, wallCount, walls, v:vt}} isMobile={isMobile} onChange={(updates)=>{const nextCount=updates.wallCount ?? wallCount; const nextWalls=updates.walls ?? walls; setWallCount(nextCount); setWalls(nextWalls); onCommit(id,tp,lt,bt,vt,ht,et,un,{wallCount:nextCount,walls:nextWalls});}} />
      {pf(bt)>0&&pf(bt)<0.6&&<span style={{fontSize:11,color:T.red,fontWeight:600}}>Bredde under 0,6 m</span>}
    </div>
  );
});

const BYARowDesktop = memo(function BYARowDesktop({ id, type:iT, l:iL, b:iB, v:iV, onCommit, onDelete, canDelete }) {
  const [type, setType] = useState(iT);
  const [l, setL] = useState(iL);
  const [b, setB] = useState(iB);
  const [v, setV] = useState(iV);

  const commit = () => onCommit(id, type, l, b, v);
  const { bya, netto, f } = byaBYA(l, b, v, type);

  return (
    <div style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"8px 14px",borderBottom:`1px solid ${T.borderLight}`,alignItems:"center"}}>
      <select
        value={type}
        onChange={e => { setType(e.target.value); onCommit(id, e.target.value, l, b, v); }}
        style={{padding:"5px 8px",border:`1px solid ${T.border}`,borderRadius:T.radiusXs,fontSize:12,background:T.surfaceHigh,color:T.text,width:"100%",fontFamily:T.font}}
      >
        {BYA_T.map(t => <option key={t}>{t}</option>)}
      </select>

      <input type="text" inputMode="decimal" value={l} onChange={e => setL(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="text" inputMode="decimal" value={b} onChange={e => setB(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="text" inputMode="decimal" value={v} onChange={e => setV(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>

      <div style={{textAlign:"right",fontSize:12,color:netto>0?T.textSecondary:T.textFaint,fontFamily:T.font}}>
        {netto ? netto.toFixed(2) : "--"}
      </div>

      <div style={{textAlign:"right",fontSize:13,fontWeight:600,color:bya>0?T.amber:T.textFaint,fontFamily:T.font}}>
        {bya ? bya.toFixed(2) : "--"}
        {f < 1 && bya ? <span style={{fontSize:10,color:T.textMuted,display:"block"}}>50%</span> : null}
      </div>

      <button
        onClick={() => onDelete(id)}
        disabled={!canDelete}
        style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?T.textMuted:"#e2e8f0",fontSize:16,padding:0,lineHeight:1}}
      >
        {"×"}
      </button>
    </div>
  );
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
      <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>B (m)</div><input type="text" inputMode="decimal" value={b} onChange={e=>setB(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/></div>
      <div><div style={{fontSize:10,color:T.textMuted,marginBottom:3,fontWeight:600,letterSpacing:".04em",textTransform:"uppercase"}}>Vegg</div><input type="text" inputMode="decimal" value={v} onChange={e=>setV(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/></div>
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
    <RoomRowMobile key={r.id} row={r} types={types} col={col} onCommit={onCommit} onDelete={onDelete} canDelete={rows.length>1} showHeight={showHeight} showFloor={showFloor} isMobile={isMobile}/>:
    <RoomRowDesktop key={r.id} row={r} types={types} col={col} onCommit={onCommit} onDelete={onDelete} canDelete={rows.length>1} showHeight={showHeight} showFloor={showFloor} isMobile={isMobile}/>;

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

const WallSettingsCard=memo(function WallSettingsCard({yttervegg,setYttervegg,innervegg,setInnervegg,isMobile}){
  return(<Card style={{marginBottom:16}}><div style={{fontSize:13,fontWeight:700,color:T.text,marginBottom:14,fontFamily:T.font}}>Veggtykkelser</div><div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:12}}><div><div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:500}}>Global yttervegg</div><input type="text" inputMode="decimal" value={yttervegg} onChange={e=>setYttervegg(e.target.value)} placeholder="0.25" style={iStyle}/></div><div><div style={{fontSize:12,color:T.textSecondary,marginBottom:6,fontWeight:500}}>Global innervegg</div><input type="text" inputMode="decimal" value={innervegg} onChange={e=>setInnervegg(e.target.value)} placeholder="0.10" style={iStyle}/></div></div><div style={{fontSize:11,color:T.textMuted,marginTop:10,lineHeight:1.6}}>Per rom kan du angi antall vegger, markere hver side som yttervegg/innervegg og eventuelt overstyre tykkelsen. Tom tykkelse bruker global verdi.</div></Card>);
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

const PageBRA=memo(function PageBRA({rI,rB,rE,kl,tba,totBRA,totBTA,totKVA,totBRAi,totBRAb,totBRAe,totKL,totTBA,commitRI,commitRB,commitRE,commitKL,commitTBA,deleteRI,deleteRB,deleteRE,deleteKL,deleteTBA,addRI,addRB,addRE,addKL,addTBA,onGo,isMobile,yttervegg,setYttervegg,innervegg,setInnervegg}){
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

    <WallSettingsCard yttervegg={yttervegg} setYttervegg={setYttervegg} innervegg={innervegg} setInnervegg={setInnervegg} isMobile={isMobile}/>
    {hWarns>0&&<div style={{padding:"12px 16px",background:T.amberLight,border:"1px solid #fde68a",borderRadius:10,marginBottom:16,display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:18}}>{"⚠"}</span><div><div style={{fontSize:13,fontWeight:600,color:"#92400e"}}>{hWarns} rom med takhøyde under 2,4 m (TEK17)</div><div style={{fontSize:12,color:"#a16207"}}>Rom for varig opphold krever minst 2,4 m takhøyde.</div></div></div>}
    <RoomTable rows={rI} onCommit={commitRI} onDelete={deleteRI} onAdd={addRI} types={ROM_I} col="#1d4ed8" label="BRA-i" showHeight={true} showFloor={true} isMobile={isMobile}/>
    <RoomTable rows={rB} onCommit={commitRB} onDelete={deleteRB} onAdd={addRB} types={ROM_B} col={T.green} label="BRA-b" showHeight={true} showFloor={true} isMobile={isMobile}/>
    <RoomTable rows={rE} onCommit={commitRE} onDelete={deleteRE} onAdd={addRE} types={ROM_E} col={T.purple} label="BRA-e" showHeight={true} showFloor={true} isMobile={isMobile}/>
    <div style={{padding:"10px 14px",background:T.indigoLight,border:"1px solid #c7d2fe",borderRadius:T.radiusSm,marginBottom:8,fontSize:12,color:"#4338ca",lineHeight:1.5}}>
      <b>Kjeller og Loft</b> — Måleverdig areal krever fri høyde minst <b>1,90 m</b> og bredde minst <b>0,60 x 0,60 m</b>. Totalt: <b>{totKL.toFixed(2)} m{"²"}</b>
    </div>
    <RoomTable rows={kl} onCommit={commitKL} onDelete={deleteKL} onAdd={addKL} types={ROM_KL} col={T.indigo} label="Kjeller/Loft" showHeight={true} showFloor={true} isMobile={isMobile}/>
    <RoomTable rows={tba} onCommit={commitTBA} onDelete={deleteTBA} onAdd={addTBA} types={ROM_TBA} col={T.cyan} label="TBA (telles IKKE i BRA)" showFloor={true} isMobile={isMobile}/>
    {totTBA>0&&<div style={{padding:"10px 14px",background:T.cyanLight,border:"1px solid #a5f3fc",borderRadius:T.radiusSm,fontSize:12,color:"#155e75",marginBottom:16}}>TBA {totTBA.toFixed(2)} m{"²"} — oppgis separat, inngår ikke i BRA.</div>}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
      <div style={{background:T.primaryLight,border:"1px solid #bfdbfe",borderRadius:T.radius,padding:"18px 22px"}}><div style={{fontSize:10,color:T.primary,textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BRA (netto)</div><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-2px",lineHeight:1,fontFamily:T.font}}>{totBRA.toFixed(2)} <span style={{fontSize:13,fontWeight:400,color:T.textMuted}}>m{"²"}</span></div></div>
      <div style={{background:T.purpleLight,border:"1px solid #c4b5fd",borderRadius:T.radius,padding:"18px 22px"}}><div style={{fontSize:10,color:T.purple,textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BTA (brutto)</div><div style={{fontSize:28,fontWeight:800,color:T.text,letterSpacing:"-2px",lineHeight:1,fontFamily:T.font}}>{totBTA.toFixed(2)} <span style={{fontSize:13,fontWeight:400,color:T.textMuted}}>m{"²"}</span></div><div style={{fontSize:11,color:T.textSecondary,marginTop:4}}>KVA (veggareal): {totKVA.toFixed(2)} m{"²"}</div></div>
    </div>
    <div style={{display:"flex",justifyContent:"flex-end"}}><Btn label="Neste: BYA" onClick={()=>onGo("bya")} primary small/></div>
    <div style={{padding:"10px 14px",background:T.surfaceHigh,border:`1px solid ${T.border}`,borderRadius:T.radiusSm,fontSize:11,color:T.textSecondary,marginTop:16,lineHeight:1.6}}>TEK17 refererer til NS 3940:2012 for byggesaker. NS 3940:2023 gjelder for salg/taksering fra 01.01.2024.</div>
  </div>);
});

const PageBYA=memo(function PageBYA({bya,totBYA,parkering,setParkering,commitBYA,deleteBYA,addBYA,onGo,isMobile,yttervegg,setYttervegg,innervegg,setInnervegg,byaByRooms}){
  const parkBYA = (pf(parkering.std) * PARK_M2) + (pf(parkering.hc) * PARK_HC_M2) + (pf(parkering.sykkel) * PARK_SYKKEL_M2);
  const totalBYA=byaByRooms+totBYA+parkBYA;
  return(<div>
    <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}><div><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.4px",marginBottom:2,fontFamily:T.font}}>BYA — Bebygd areal</div><div style={{fontSize:13,color:T.textSecondary}}>Utvendige mål per bygningsdel pluss parkering.</div></div><Btn label="Neste: U-grad" onClick={()=>onGo("ugrad")} primary small/></div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12,marginBottom:20}}><KPI label="Totalt BYA" value={totalBYA.toFixed(2)+" m²"} sub="inkl. parkering"/><KPI label="1. etasje" value={byaByRooms>0?byaByRooms.toFixed(2)+" m²":"--"} sub="rom + yttervegg"/><KPI label="Bygningsdeler" value={totBYA.toFixed(2)+" m²"} sub="separate tiltak"/><KPI label="Parkering" value={parkBYA>0?parkBYA.toFixed(0)+" m²":"--"} sub={(pf(parkering.std)+pf(parkering.hc)+pf(parkering.sykkel))>0?(pf(parkering.std)+pf(parkering.hc)+pf(parkering.sykkel))+" plasser":"Ingen plasser"}/></div>

    <WallSettingsCard yttervegg={yttervegg} setYttervegg={setYttervegg} innervegg={innervegg} setInnervegg={setInnervegg} isMobile={isMobile}/>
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
    console.error("Page crash:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, textAlign: "center", background: "#fef2f2", border: "1px solid #f87171", borderRadius: 12 }}>
          <h2 style={{ color: "#b91c1c", marginBottom: 16 }}>Noe gikk galt på siden</h2>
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

const PageSiteMap = memo(function PageSiteMap({ rI, rB, rE, kl, tba, bya, parkering, updatePos, tomte, isMobile }) {
  const wrapRefs = useRef({});
  const [dragging, setDragging] = useState(null);
  const GRID = SNAP_GRID_PX;

  const floors = useMemo(() => {
    return ETASJER.map((floorKey) => ({
      floorKey,
      rooms: collectFloorRooms(floorKey, rI || [], rB || [], rE || [], kl || [], tba || [], bya || [], parkering || {}),
    })).filter((f) => f.rooms.length > 0);
  }, [rI, rB, rE, kl, tba, bya, parkering]);

  const getRoomState = useCallback((floorKey, room) => {
    const peers = collectFloorRooms(floorKey, rI || [], rB || [], rE || [], kl || [], tba || [], bya || [], parkering || {}).filter(x => x.id !== room.id);
    const overlaps = peers.some(other => room.x < other.x + other.w && room.x + room.w > other.x && room.y < other.y + other.h && room.y + room.h > other.y);
    const touching = peers.some(other => {
      const horizontalTouch = (Math.abs((room.x + room.w) - other.x) <= GRID || Math.abs((other.x + other.w) - room.x) <= GRID) && room.y < other.y + other.h && room.y + room.h > other.y;
      const verticalTouch = (Math.abs((room.y + room.h) - other.y) <= GRID || Math.abs((other.y + other.h) - room.y) <= GRID) && room.x < other.x + other.w && room.x + room.w > other.x;
      return horizontalTouch || verticalTouch;
    });
    return { overlaps, touching };
  }, [rI, rB, rE, kl, tba, bya, parkering]);

  const handlePointerDown = useCallback((e, floorKey, room) => {
    if (e.button !== 0) return;
    const root = wrapRefs.current[floorKey];
    if (!root) return;
    const rect = root.getBoundingClientRect();
    setDragging({
      id: room.id,
      floorKey,
      offsetX: e.clientX - rect.left - room.x,
      offsetY: e.clientY - rect.top - room.y,
      roomW: room.w,
      roomH: room.h,
    });
    e.preventDefault();
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const root = wrapRefs.current[dragging.floorKey];
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const maxX = Math.max(0, rect.width - dragging.roomW);
      const maxY = Math.max(0, rect.height - dragging.roomH);
      const x = Math.max(0, Math.min(maxX, Math.round((e.clientX - rect.left - dragging.offsetX) / GRID) * GRID));
      const y = Math.max(0, Math.min(maxY, Math.round((e.clientY - rect.top - dragging.offsetY) / GRID) * GRID));
      if (typeof updatePos === "function") updatePos(dragging.id, x, y);
    };
    const onUp = () => setDragging(null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragging, updatePos]);

  const formatMm = (v) => Math.round((Number(v) || 0) * 1000).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " mm";
  const roomPalette = (room, state) => {
    if (state.overlaps) return { borderColor: "#dc2626", fillColor: "#fee2e2", textColor: "#991b1b" };
    if (state.touching) return { borderColor: "#d97706", fillColor: "#fef3c7", textColor: "#92400e" };
    if (room.cat === "i") return { borderColor: "#2563eb", fillColor: "#eff6ff", textColor: "#1d4ed8" };
    if (room.cat === "b") return { borderColor: "#059669", fillColor: "#ecfdf5", textColor: "#047857" };
    if (room.cat === "e") return { borderColor: "#7c3aed", fillColor: "#f5f3ff", textColor: "#6d28d9" };
    if (room.cat === "kl") return { borderColor: "#4f46e5", fillColor: "#eef2ff", textColor: "#4338ca" };
    if (room.cat === "tba") return { borderColor: "#0891b2", fillColor: "#ecfeff", textColor: "#0e7490" };
    if (room.cat === "park") return { borderColor: "#475569", fillColor: "#f8fafc", textColor: "#334155" };
    return { borderColor: "#111827", fillColor: "#ffffff", textColor: "#111827" };
  };

  const renderFloorContainer = (floorName, title) => {
    const rooms = collectFloorRooms(floorName, rI || [], rB || [], rE || [], kl || [], tba || [], bya || [], parkering || {});
    const maxX = Math.max(1200, ...rooms.map(r => r.x + r.w + 140));
    const maxY = Math.max(900, ...rooms.map(r => r.y + r.h + 140));
    return (
      <div key={floorName} style={{ position: "relative", backgroundColor: "#fff", minHeight: maxY + 60, width: "100%", overflow: "hidden", border: "1px solid #d1d5db", borderRadius: 16, boxShadow: "0 4px 16px rgba(0,0,0,.06)" }}>
        <h1 style={{ position: "relative", fontFamily: "'Inter', sans-serif", fontSize: isMobile ? "18px" : "22px", fontWeight: "900", padding: isMobile ? "22px 18px 10px" : "24px 24px 12px", margin: 0, color: "#000", textTransform: "uppercase", letterSpacing: "1.5px", zIndex: 10 }}>{title}</h1>
        <div style={{padding: isMobile ? "0 18px 18px" : "0 24px 20px", color: "#475569", fontSize: 12.5}}>Dra rom for å plassere dem. Snap til {GRID}×{GRID}-grid. Rom viser valgt antall vegger med 8–10 px tekst for å unngå overlapping.</div>
        <div style={{ overflow: "auto", padding: isMobile ? "0 12px 16px" : "0 24px 24px" }}>
          <div ref={el => { wrapRefs.current[floorName] = el; }} style={{ position: "relative", width: maxX, height: maxY, backgroundColor: "#fff", backgroundImage: "linear-gradient(to right, rgba(148,163,184,.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,.18) 1px, transparent 1px)", backgroundSize: `${GRID}px ${GRID}px`, border: "1px solid #e5e7eb", borderRadius: 12 }}>
            {rooms.map((r) => {
              const state = getRoomState(floorName, r);
              const palette = roomPalette(r, state);
              return (
                <div key={r.id} style={{ position: "absolute", left: r.x, top: r.y, zIndex: dragging?.id === r.id ? 100 : 1 }}>
                  <div style={{ position: "absolute", top: "-22px", left: 0, width: r.w, textAlign: "center", fontSize: "10px", fontWeight: "700", fontFamily: "monospace", color: palette.borderColor }}>{formatMm(r.l)}</div>
                  <div style={{ position: "absolute", right: "-58px", top: 0, height: r.h, display: "flex", alignItems: "center", width: "54px", fontSize: "10px", fontWeight: "700", fontFamily: "monospace", color: palette.borderColor }}><div style={{ transform: "rotate(90deg)", whiteSpace: "nowrap" }}>{formatMm(r.b)}</div></div>
                  <RoomPlanBox room={r} palette={palette} state={state} isDragging={dragging?.id === r.id} onPointerDown={(e) => handlePointerDown(e, floorName, r)} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ background: "#f3f4f6", display: "grid", gap: 16 }}>
      {floors.length ? floors.map(({ floorKey }) => renderFloorContainer(floorKey, `Plantegning — ${floorKey} (Visuell plan)`)) : <div style={{ padding: 32, background: "#fff", borderRadius: 12 }}>Ingen rom å vise.</div>}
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


const PageRapport=memo(function PageRapport({totBRA,totBTA,totKVA,totBRAi,totBRAb,totBRAe,totKL,klRows,totTBA,tbaRows,totBYA,parkBYA,totalBYA,ugrad,ugOk,ugMaksN,ugCol,rI,rB,rE,byaRows,parkering,tomteAreal,klimaType,isMobile,yttervegg,innervegg,byaByRooms}){
  const[generating,setGenerating]=useState(false);
  const[pdfStatus,setPdfStatus]=useState("");
  const[prosjekt,setProsjekt]=useState("");const[adresse,setAdresse]=useState("");const[tiltakshaver,setTiltakshaver]=useState("");
  const planCaptureRef=useRef(null);
  const today=new Date();const datoStr=today.toLocaleDateString("nb-NO",{day:"numeric",month:"long",year:"numeric"});
  const hasData=totBRA>0||totalBYA>0;
  const klimaValg=BYGG_TYPER.find(b=>b.id===klimaType)||BYGG_TYPER[0];
  const allRows=useMemo(()=>[
    ...rI.map(r=>({...ensureRoomWalls(r), kategori:"BRA-i", bra:isRoomMeasurable(r)?roomNetto(r.l,r.b):0 })),
    ...rB.map(r=>({...ensureRoomWalls(r), kategori:"BRA-b", bra:isRoomMeasurable(r)?roomNetto(r.l,r.b):0 })),
    ...rE.map(r=>({...ensureRoomWalls(r), kategori:"BRA-e", bra:isRoomMeasurable(r)?roomNetto(r.l,r.b):0 })),
    ...klRows.map(r=>({...ensureRoomWalls(r), kategori:"Kjeller/Loft", bra:isRoomMeasurable(r)?roomNetto(r.l,r.b):0 })),
    ...tbaRows.map(r=>({...ensureRoomWalls(r), kategori:"TBA", bra:roomNetto(r.l,r.b) })),
  ].filter(r=>pf(r.l)>0&&pf(r.b)>0), [rI,rB,rE,klRows,tbaRows]);
  const byaRowsReport=useMemo(()=>[
    ...[...rI,...rB,...rE,...klRows].filter(r=>(r.etasje||ETASJER[0])===ETASJER[0]&&pf(r.l)>0&&pf(r.b)>0).map(r=>({...ensureRoomWalls(r), kategori:"Romfotavtrykk", bya:0})),
    ...byaRows.filter(r=>pf(r.l)>0&&pf(r.b)>0).map(r=>({...ensureRoomWalls(r), kategori:r.type||"BYA-tiltak", bya:byaBYA(r.l,r.b,yttervegg,r.type).bya })),
  ], [rI,rB,rE,klRows,byaRows,yttervegg]);

  const reportFloors=useMemo(()=>floorsWithRoomData(rI,rB,rE,klRows,tbaRows,byaRows,parkering),[rI,rB,rE,klRows,tbaRows,byaRows,parkering]);

  const planPreview = useMemo(() => {
    return reportFloors.map(floorName => {
      const rooms=collectFloorRooms(floorName,rI,rB,rE,klRows,tbaRows,byaRows,parkering);
      const maxX=Math.max(600,...rooms.map(r=>r.x+r.w+80));const maxY=Math.max(360,...rooms.map(r=>r.y+r.h+80));
      return { floorName, rooms, maxX, maxY };
    });
  }, [reportFloors,rI,rB,rE,klRows,tbaRows,byaRows,parkering]);

  const compactBraRows = allRows.map(r=>({
    kategori:r.kategori,
    rom:r.type,
    etasje:r.etasje||"—",
    veggantall:String(r.wallCount || normalizeWalls(r).length || 4),
    takhoyde:pf(r.h)>0?pf(r.h).toFixed(2):"—",
    vegger:wallSummary(r, yttervegg, innervegg),
    areal:r.bra.toFixed(2),
  }));
  const compactByaRows = byaRowsReport.map(r=>({
    kategori:r.kategori,
    rom:r.type,
    etasje:r.etasje||"1. etasje",
    veggantall:String(r.wallCount || normalizeWalls(r).length || 4),
    vegger:outerWallSummary(r, yttervegg, innervegg),
    areal:(r.kategori==="Romfotavtrykk" ? "Se samlet BYA" : (r.bya||0).toFixed(2)),
  }));

  const drawTable = (doc, title, columns, rows, startY) => {
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 12;
    const usable = pageW - margin*2;
    const colWidths = columns.map(c => c.w * usable);
    let y = startY;
    const rowH = 6.8;
    doc.setFillColor(248,250,252);
    doc.roundedRect(margin, y, usable, 8, 2, 2, "F");
    doc.setFont("helvetica","bold"); doc.setFontSize(11); doc.text(title, margin+3, y+5.4);
    y += 10;
    doc.setFillColor(241,245,249);
    doc.rect(margin, y, usable, rowH, "F");
    let x = margin;
    doc.setFontSize(8); doc.setFont("helvetica","bold");
    columns.forEach((col, idx)=>{ doc.text(col.label, x+1.5, y+4.6); x += colWidths[idx]; });
    y += rowH;
    doc.setFont("helvetica","normal");
    rows.forEach((row, idx)=>{
      let maxLines = 1;
      const cells = columns.map((col, i)=>{
        const txt = String(row[col.key] ?? "");
        const lines = doc.splitTextToSize(txt, colWidths[i]-3);
        maxLines = Math.max(maxLines, lines.length);
        return lines;
      });
      const h = Math.max(rowH, maxLines*4 + 2.5);
      if(y + h > doc.internal.pageSize.getHeight() - 12){
        doc.addPage();
        y = 14;
      }
      if(idx % 2 === 0){
        doc.setFillColor(255,255,255);
        doc.rect(margin, y, usable, h, "F");
      }
      let xx = margin;
      cells.forEach((lines, i)=>{
        doc.text(lines, xx+1.5, y+4);
        xx += colWidths[i];
      });
      doc.setDrawColor(226,232,240);
      doc.line(margin, y+h, margin+usable, y+h);
      y += h;
    });
    return y + 4;
  };

  const generatePDF=useCallback(async()=>{
    if(!hasData) return;
    setGenerating(true);
    setPdfStatus("Forbereder PDF …");
    try{
      const [{ jsPDF }, html2canvasModule] = await Promise.all([import("jspdf"), import("html2canvas")]);
      const html2canvas = html2canvasModule.default || html2canvasModule;
      if(document.fonts?.ready) await document.fonts.ready;
      await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));
      const doc=new jsPDF({orientation:"portrait",unit:"mm",format:"a4",compress:true});
      doc.setFont("helvetica","bold");
      doc.setFontSize(18);
      doc.text(prosjekt||"Arealrapport", 12, 16);
      doc.setFontSize(9);
      doc.setFont("helvetica","normal");
      doc.text(`${datoStr}${adresse?` — ${adresse}`:""}${tiltakshaver?` — Tiltakshaver: ${tiltakshaver}`:""}`, 12, 22);
      doc.setFillColor(239,246,255); doc.roundedRect(12, 27, 58, 18, 2, 2, "F");
      doc.setFillColor(255,251,235); doc.roundedRect(74, 27, 58, 18, 2, 2, "F");
      doc.setFillColor(245,243,255); doc.roundedRect(136, 27, 58, 18, 2, 2, "F");
      doc.setFont("helvetica","bold"); doc.setFontSize(8);
      doc.text("BRA", 15, 33); doc.text("BYA", 77, 33); doc.text("BTA", 139, 33);
      doc.setFontSize(14); doc.text(`${totBRA.toFixed(2)} m²`, 15, 41); doc.text(`${totalBYA.toFixed(2)} m²`, 77, 41); doc.text(`${totBTA.toFixed(2)} m²`, 139, 41);
      doc.setFont("helvetica","normal"); doc.setFontSize(8);
      doc.text(`U-grad: ${ugrad!==null?ugrad.toFixed(1)+"%":"--"} · 1. etasje BYA: ${byaByRooms.toFixed(2)} m² · Separate BYA: ${totBYA.toFixed(2)} m² · Parkering: ${parkBYA.toFixed(2)} m²`, 12, 51);
      doc.text(`Global yttervegg: ${normWall(yttervegg,DEFAULT_OUTER_WALL).toFixed(2)} m · Global innervegg: ${normWall(innervegg,DEFAULT_INNER_WALL).toFixed(2)} m · BRA under 1,90 m = 0 m²`, 12, 56);

      let y = 61;
      y = drawTable(doc, "Romoversikt", [
        {label:"Kategori", key:"kategori", w:.12},
        {label:"Rom", key:"rom", w:.12},
        {label:"Etasje", key:"etasje", w:.11},
        {label:"Vegger", key:"veggantall", w:.08},
        {label:"Høyde", key:"takhoyde", w:.08},
        {label:"Veggtyper / tykkelser", key:"vegger", w:.35},
        {label:"BRA", key:"areal", w:.10},
      ], compactBraRows, y);

      y = drawTable(doc, "BYA-oversikt", [
        {label:"Kategori", key:"kategori", w:.16},
        {label:"Rom / tiltak", key:"rom", w:.18},
        {label:"Etasje", key:"etasje", w:.12},
        {label:"Vegger", key:"veggantall", w:.08},
        {label:"Yttervegger", key:"vegger", w:.34},
        {label:"BYA", key:"areal", w:.10},
      ], compactByaRows, y);

      if(planCaptureRef.current){
        setPdfStatus("Rendrer plantegning …");
        const canvas = await html2canvas(planCaptureRef.current, {
          scale: 1.6,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false,
          windowWidth: planCaptureRef.current.scrollWidth,
          windowHeight: planCaptureRef.current.scrollHeight,
        });
        const img = canvas.toDataURL("image/png");
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        const imgW = pageW - 24;
        const imgH = canvas.height * (imgW / canvas.width);
        doc.addPage();
        doc.setFont("helvetica","bold"); doc.setFontSize(14); doc.text("Visuell plantegning (WYSIWYG)", 12, 16);
        doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.text("Eksportert med html2canvas fra den visuelle plantegningen.", 12, 21);
        if(imgH <= pageH - 30){
          doc.addImage(img, "PNG", 12, 26, imgW, imgH, undefined, "FAST");
        }else{
          const usableH = pageH - 32;
          const scale = imgW / canvas.width;
          const slicePx = Math.max(1, Math.floor(usableH / scale));
          let sy = 0;
          let first = true;
          while(sy < canvas.height){
            const h = Math.min(slicePx, canvas.height - sy);
            const slice = document.createElement("canvas");
            slice.width = canvas.width;
            slice.height = h;
            const ctx = slice.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0,0,slice.width,slice.height);
            ctx.drawImage(canvas, 0, sy, canvas.width, h, 0, 0, canvas.width, h);
            if(!first) doc.addPage();
            doc.addImage(slice.toDataURL("image/png"), "PNG", 12, 26, imgW, h * scale, undefined, "FAST");
            first = false;
            sy += h;
          }
        }
      }
      const filename=`byggkalk-${(prosjekt||"arealrapport").replace(/[^a-zA-Z0-9]+/g,"-").toLowerCase()}-${today.toISOString().slice(0,10)}.pdf`;
      doc.save(filename);
      setPdfStatus("PDF lastet ned.");
    }catch(e){
      console.error(e);
      setPdfStatus("PDF kunne ikke genereres.");
    }finally{
      setGenerating(false);
    }
  },[hasData,compactBraRows,compactByaRows,prosjekt,datoStr,adresse,tiltakshaver,totBRA,totalBYA,totBTA,ugrad,byaByRooms,totBYA,parkBYA,yttervegg,innervegg,today]);

  return(<div>
    <div style={{marginBottom:20}}><div style={{fontSize:22,fontWeight:800,color:T.text,letterSpacing:"-0.4px",marginBottom:2,fontFamily:T.font}}>Rapport</div><div style={{fontSize:13,color:T.textSecondary}}>Kompakt PDF-rapport med tabeller og visuell plantegning.</div></div>
    {!hasData?<Card><div style={{textAlign:"center",padding:"40px 20px"}}><div style={{fontSize:15,fontWeight:700,color:T.text,marginBottom:6}}>Ingen beregninger</div><div style={{fontSize:13,color:T.textSecondary}}>Legg inn data i BRA/BYA-kalkulatorene.</div></div></Card>:(<div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 320px",gap:16,alignItems:"start"}}>
      <Card>
        <div style={{marginBottom:20,paddingBottom:16,borderBottom:`1px solid ${T.border}`}}>
          <div style={{fontSize:13,fontWeight:700,color:T.text,marginBottom:12,fontFamily:T.font}}>Prosjektinfo (valgfritt)</div>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr",gap:10}}>
            <div><div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Prosjektnavn</div><input type="text" value={prosjekt} onChange={e=>setProsjekt(e.target.value)} placeholder="F.eks. Enebolig Smestad" style={iStyle}/></div>
            <div><div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Adresse</div><input type="text" value={adresse} onChange={e=>setAdresse(e.target.value)} placeholder="F.eks. Smestadveien 10" style={iStyle}/></div>
            <div><div style={{fontSize:11,color:T.textSecondary,marginBottom:4}}>Tiltakshaver</div><input type="text" value={tiltakshaver} onChange={e=>setTiltakshaver(e.target.value)} placeholder="F.eks. Ola Nordmann" style={iStyle}/></div>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"repeat(3,1fr)",gap:12,marginBottom:16}}>
          <div style={{padding:16,background:T.primaryLight,borderRadius:10,textAlign:"center"}}><div style={{fontSize:9,color:T.primary,fontWeight:600,textTransform:"uppercase",marginBottom:6}}>Total BRA</div><div style={{fontSize:22,fontWeight:800,color:T.text,fontFamily:T.font}}>{totBRA.toFixed(2)}</div><div style={{fontSize:11,color:T.textMuted}}>m²</div></div>
          <div style={{padding:16,background:T.amberLight,borderRadius:10,textAlign:"center"}}><div style={{fontSize:9,color:T.amber,fontWeight:600,textTransform:"uppercase",marginBottom:6}}>Total BYA</div><div style={{fontSize:22,fontWeight:800,color:T.text,fontFamily:T.font}}>{totalBYA.toFixed(2)}</div><div style={{fontSize:11,color:T.textMuted}}>m²</div></div>
          <div style={{padding:16,background:T.purpleLight,borderRadius:10,textAlign:"center"}}><div style={{fontSize:9,color:T.purple,fontWeight:600,textTransform:"uppercase",marginBottom:6}}>Total BTA</div><div style={{fontSize:22,fontWeight:800,color:T.text,fontFamily:T.font}}>{totBTA.toFixed(2)}</div><div style={{fontSize:11,color:T.textMuted}}>m²</div></div>
        </div>

        <div style={{padding:16,border:`1px solid ${T.border}`,borderRadius:T.radius,marginBottom:16}}>
          <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:10}}>Romoversikt</div>
          <div style={{display:"grid",gridTemplateColumns:"1.05fr .95fr .85fr .45fr .5fr 2.2fr .6fr",gap:8,fontSize:10,textTransform:"uppercase",color:T.textMuted,fontWeight:700,paddingBottom:8,borderBottom:`1px solid ${T.border}`}}>
            <div>Kategori</div><div>Rom</div><div>Etasje</div><div>V</div><div>H</div><div>Veggtyper / tykkelser</div><div style={{textAlign:"right"}}>BRA</div>
          </div>
          {compactBraRows.map((r,idx)=><div key={idx} style={{display:"grid",gridTemplateColumns:"1.05fr .95fr .85fr .45fr .5fr 2.2fr .6fr",gap:8,fontSize:11,padding:"8px 0",borderBottom:`1px solid ${T.borderLight}`}}><div>{r.kategori}</div><div style={{fontWeight:600,color:T.text}}>{r.rom}</div><div>{r.etasje}</div><div>{r.veggantall}</div><div>{r.takhoyde}</div><div style={{color:T.textSecondary}}>{r.vegger}</div><div style={{textAlign:"right",fontWeight:700,color:T.text}}>{r.areal}</div></div>)}
        </div>

        <div style={{padding:16,border:`1px solid ${T.border}`,borderRadius:T.radius,marginBottom:16}}>
          <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:10}}>BYA-oversikt</div>
          <div style={{display:"grid",gridTemplateColumns:".95fr .95fr .8fr .45fr 2.2fr .6fr",gap:8,fontSize:10,textTransform:"uppercase",color:T.textMuted,fontWeight:700,paddingBottom:8,borderBottom:`1px solid ${T.border}`}}>
            <div>Kategori</div><div>Rom / tiltak</div><div>Etasje</div><div>V</div><div>Yttervegger</div><div style={{textAlign:"right"}}>BYA</div>
          </div>
          {compactByaRows.map((r,idx)=><div key={idx} style={{display:"grid",gridTemplateColumns:".95fr .95fr .8fr .45fr 2.2fr .6fr",gap:8,fontSize:11,padding:"8px 0",borderBottom:`1px solid ${T.borderLight}`}}><div>{r.kategori}</div><div style={{fontWeight:600,color:T.text}}>{r.rom}</div><div>{r.etasje}</div><div>{r.veggantall}</div><div style={{color:T.textSecondary}}>{r.vegger}</div><div style={{textAlign:"right",fontWeight:700,color:T.text}}>{r.areal}</div></div>)}
        </div>

        <button onClick={generatePDF} disabled={generating} style={{width:"100%",padding:"14px 24px",background:generating?"#93c5fd":`linear-gradient(135deg,${T.primary},${T.primaryDark})`,color:T.onPrimary,border:"none",borderRadius:10,fontSize:14,fontWeight:700,cursor:generating?"wait":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:10,boxShadow:"0 4px 14px rgba(59,130,246,0.3)",fontFamily:T.font,transition:"all 0.15s"}}>{generating?"Genererer PDF …":"Last ned PDF"}</button>
        {!!pdfStatus&&<div style={{marginTop:12,padding:"10px 12px",borderRadius:10,background:pdfStatus.includes("kunne ikke")?T.redLight:pdfStatus.includes("lastet ned")?T.greenLight:T.surfaceHigh,border:`1px solid ${pdfStatus.includes("kunne ikke")?"#fecaca":pdfStatus.includes("lastet ned")?"#a7f3d0":T.border}`,fontSize:12,color:pdfStatus.includes("kunne ikke")?T.red:pdfStatus.includes("lastet ned")?T.green:T.textSecondary}}>{pdfStatus}</div>}
      </Card>
      {!isMobile&&<Card><div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12,fontFamily:T.font}}>Rapporten inneholder</div>{["Kompakt tabell-layout","Etasje, takhøyde og veggtyper","BRA med 1,90 m-regel","BYA fra markerte yttervegger","WYSIWYG plantegning via html2canvas","jsPDF med await-håndtering"].map((item,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}><div style={{width:18,height:18,borderRadius:5,background:T.green+"22",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={T.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div><span style={{fontSize:12,color:T.textSecondary}}>{item}</span></div>)}</Card>}
    </div>)}
    {hasData&&<div style={{position:"fixed",left:-20000,top:0,pointerEvents:"none",opacity:1}}>
      <div ref={planCaptureRef} style={{width:1120,background:"#ffffff",padding:24}}>
        {planPreview.map((floor)=>(
          <div key={floor.floorName} style={{padding:16,border:`1px solid ${T.border}`,borderRadius:16,marginBottom:16}}>
            <div style={{fontSize:16,fontWeight:800,marginBottom:10}}>{floor.floorName}</div>
            <div style={{position:"relative",width:floor.maxX,height:floor.maxY,border:`1px solid ${T.border}`,borderRadius:12,overflow:"hidden",backgroundImage:"linear-gradient(to right, rgba(148,163,184,.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,.18) 1px, transparent 1px)",backgroundSize:`${SNAP_GRID_PX}px ${SNAP_GRID_PX}px`}}>
              {floor.rooms.map(r=>{const palette=r.cat==="i"?{borderColor:T.primary,fillColor:T.primaryLight,textColor:T.primary}:r.cat==="b"?{borderColor:T.green,fillColor:T.greenLight,textColor:T.green}:r.cat==="e"?{borderColor:T.purple,fillColor:T.purpleLight,textColor:T.purple}:r.cat==="kl"?{borderColor:T.indigo,fillColor:T.indigoLight,textColor:T.indigo}:r.cat==="tba"?{borderColor:T.cyan,fillColor:T.cyanLight,textColor:T.cyan}:r.cat==="park"?{borderColor:"#475569",fillColor:"#f8fafc",textColor:"#334155"}:{borderColor:T.amber,fillColor:T.amberLight,textColor:T.amber};return <RoomPlanBox key={r.id} room={r} palette={palette} compact state={{}} />;})}
            </div>
          </div>
        ))}
      </div>
    </div>}
  </div>);
});

const PROJECTS_KEY = "byggkalk_projects_v2";
const ACTIVE_KEY = "byggkalk_active_v1";
const emptyProject = () => ({
  id: Date.now().toString(),
  name: "Nytt prosjekt",
  rI: [],
  rB: [],
  rE: [],
  kl: [],
  tba: [],
  bya: [],
  parkering: { std: "", hc: "", sykkel: "" },
  tomte: "",
  ugType: "bya",
  ugMan: "",
  ugMaks: "",
  yttervegg: String(DEFAULT_OUTER_WALL),
  innervegg: String(DEFAULT_INNER_WALL),
  klimaType: "enebolig",
  bodInput: ""
});
const loadProjects = () => {
  try {
    const data = localStorage.getItem(PROJECTS_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};
const saveProjects = (projects) => {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch (e) {
    console.warn(e);
  }
};
const loadActiveId = () => {
  try {
    return localStorage.getItem(ACTIVE_KEY) || null;
  } catch {
    return null;
  }
};
const saveActiveId = (id) => {
  try {
    localStorage.setItem(ACTIVE_KEY, id || "");
  } catch {}
};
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

  const normalizeRoomRows=useCallback((rows)=> (rows||[]).map(r=>ensureRoomWalls(r)), []);
  const[rI,setRI]=useState(normalizeRoomRows(proj.rI||[]));const[rB,setRB]=useState(normalizeRoomRows(proj.rB||[]));const[rE,setRE]=useState(normalizeRoomRows(proj.rE||[]));
  const[kl,setKL]=useState(normalizeRoomRows(proj.kl||[]));const[tba,setTBA]=useState(normalizeRoomRows(proj.tba||[]));const[bya,setBya]=useState(normalizeRoomRows(proj.bya||[]));
  const[parkering,setParkering]=useState(typeof proj.parkering === 'object' ? proj.parkering : {std:proj.parkering||"",hc:"",sykkel:""});
  const[tomte,setTomte]=useState(proj.tomte||"");const[ugType,setUgType]=useState(proj.ugType||"bya");
  const[ugMan,setUgMan]=useState(proj.ugMan||"");const[ugMaks,setUgMaks]=useState(proj.ugMaks||"");
  const[klimaType,setKlimaType]=useState(proj.klimaType||"enebolig");
  const[bodInput,setBodInput]=useState(proj.bodInput||"");
  const[yttervegg,setYttervegg]=useState(proj.yttervegg||String(DEFAULT_OUTER_WALL));
  const[innervegg,setInnervegg]=useState(proj.innervegg||String(DEFAULT_INNER_WALL));
  const[lastSaved,setLastSaved]=useState(null);

  useEffect(()=>{
    const timer=setTimeout(()=>{
      setProjects(prev=>{
        const updated=prev.map(p=>p.id===activeId?{...p,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput,yttervegg,innervegg}:p);
        saveProjects(updated);saveActiveId(activeId);
        setLastSaved(new Date().toLocaleTimeString('nb-NO', {hour: '2-digit', minute:'2-digit'}));
        return updated;
      });
    },500);
    return()=>clearTimeout(timer);
  },[rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,activeId,klimaType,bodInput,yttervegg,innervegg]);

  const switchProject=useCallback((id)=>{
    setProjects(prev=>{
      const updated=prev.map(p=>p.id===activeId?{...p,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput,yttervegg,innervegg}:p);
      saveProjects(updated);
      const target=updated.find(p=>p.id===id);
      if(target){
        setRI(normalizeRoomRows(target.rI||[]));setRB(normalizeRoomRows(target.rB||[]));setRE(normalizeRoomRows(target.rE||[]));
        setKL(normalizeRoomRows(target.kl||[]));setTBA(normalizeRoomRows(target.tba||[]));setBya(normalizeRoomRows(target.bya||[]));
        setParkering(typeof target.parkering === 'object' ? target.parkering : {std:target.parkering||"",hc:"",sykkel:""});
        setTomte(target.tomte||"");
        setUgType(target.ugType||"bya");setUgMan(target.ugMan||"");setUgMaks(target.ugMaks||"");
        setKlimaType(target.klimaType||"enebolig");
        setBodInput(target.bodInput||"");
        setYttervegg(target.yttervegg||String(DEFAULT_OUTER_WALL));setInnervegg(target.innervegg||String(DEFAULT_INNER_WALL));
      }
      return updated;
    });
    setActiveId(id);saveActiveId(id);
  },[activeId,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput,yttervegg,innervegg]);

  const addProject=useCallback(()=>{
    const name=window.prompt("Navn pa nytt prosjekt:","Nytt prosjekt");
    if(!name)return;
    const np={...emptyProject(),name};
    setProjects(prev=>{
      const updated=[...prev.map(p=>p.id===activeId?{...p,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,klimaType,bodInput,yttervegg,innervegg}:p),np];
      saveProjects(updated);return updated;
    });
    switchProject(np.id);
  },[activeId,rI,rB,rE,kl,tba,bya,parkering,tomte,ugType,ugMan,ugMaks,yttervegg,innervegg,switchProject]);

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

  const isMV=isRoomMeasurable;
  const innerWallN=normWall(innervegg,DEFAULT_INNER_WALL);
  const outerWallN=normWall(yttervegg,DEFAULT_OUTER_WALL);
  const totBRAi=calcBraForRows(rI,innerWallN);const totBRAb=calcBraForRows(rB,innerWallN);const totBRAe=calcBraForRows(rE,innerWallN);
  const totKL=calcBraForRows(kl,innerWallN);
  const totBRA=totBRAi+totBRAb+totBRAe+totKL;
  const totTBA=tba.reduce((s,r)=>s+roomNetto(r.l,r.b),0);
  const firstFloorRooms=[...rI,...rB,...rE,...kl].filter(r=>(r.etasje||ETASJER[0])===ETASJER[0]);
  const byaByRooms=calcByaFromRooms(firstFloorRooms,innerWallN,outerWallN);
  const extraBYA=bya.reduce((s,r)=>s+byaBYA(r.l,r.b,outerWallN,r.type).bya,0);
  const totBYAbygg=extraBYA+byaByRooms;
  const parkBYA = (pf(parkering.std) * PARK_M2) + (pf(parkering.hc) * PARK_HC_M2) + (pf(parkering.sykkel) * PARK_SYKKEL_M2);
  const totalBYA=totBYAbygg+parkBYA;
  const totBTAi=rI.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,innerWallN):0),0);
  const totBTAb=rB.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,innerWallN):0),0);
  const totBTAe=rE.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,innerWallN):0),0);
  const totBTAkl=kl.reduce((s,r)=>s+(isMV(r)?roomBrutto(r.l,r.b,innerWallN):0),0);
  const totBTA=totBTAi+totBTAb+totBTAe+totBTAkl;const totKVA=totBTA-totBRA;
  const ugAreal=(ugType==="bya"||ugType==="pctbya")?totalBYA:(ugType==="bra"||ugType==="pctbra")?totBRA:pf(ugMan);const ugTomt=pf(tomte);
  const ugrad=ugTomt>0?(ugAreal/ugTomt)*100:null;const ugMaksN=pf(ugMaks);
  const ugOk=ugrad!==null&&ugMaksN>0?ugrad<=ugMaksN:null;
  const ugCol=ugrad===null?T.textMuted:ugOk===true?T.green:ugOk===false?T.red:ugrad<=30?T.green:ugrad<=50?T.amber:T.red;

  const commitRI=useCallback((id,type,l,b,v,h,etasje,unit,extra={})=>setRI(p=>p.map(r=>r.id===id?ensureRoomWalls({...r,type,l,b,v,h:h??r.h??"",etasje:etasje||r.etasje||ETASJER[0],unit:unit||r.unit||ENHETER[0],wallCount:extra.wallCount ?? r.wallCount,walls:extra.walls ?? r.walls}):r)),[]);
  const commitRB=useCallback((id,type,l,b,v,h,etasje,unit,extra={})=>setRB(p=>p.map(r=>r.id===id?ensureRoomWalls({...r,type,l,b,v,h:h??r.h??"",etasje:etasje||r.etasje||ETASJER[0],unit:unit||r.unit||ENHETER[0],wallCount:extra.wallCount ?? r.wallCount,walls:extra.walls ?? r.walls}):r)),[]);
  const commitRE=useCallback((id,type,l,b,v,h,etasje,unit,extra={})=>setRE(p=>p.map(r=>r.id===id?ensureRoomWalls({...r,type,l,b,v,h:h??r.h??"",etasje:etasje||r.etasje||ETASJER[0],unit:unit||r.unit||ENHETER[0],wallCount:extra.wallCount ?? r.wallCount,walls:extra.walls ?? r.walls}):r)),[]);
  const commitBYA=useCallback((id,type,l,b,v)=>setBya(p=>p.map(r=>r.id===id?{...r,type,l,b,v}:r)),[]);
  const deleteRI=useCallback(id=>setRI(p=>p.filter(r=>r.id!==id)),[]);const deleteRB=useCallback(id=>setRB(p=>p.filter(r=>r.id!==id)),[]);
  const deleteRE=useCallback(id=>setRE(p=>p.filter(r=>r.id!==id)),[]);const deleteBYA=useCallback(id=>setBya(p=>p.filter(r=>r.id!==id)),[]);
  const addRI=useCallback(()=>setRI(p=>[...p,ensureRoomWalls({id:stableId(),type:ROM_I[0],l:"",b:"",v:String(innerWallN),h:"",etasje:ETASJER[0],unit:ENHETER[0],x:50,y:50,wallCount:4,walls:buildDefaultWalls(4)})]),[innerWallN]);
  const addRB=useCallback(()=>setRB(p=>[...p,ensureRoomWalls({id:stableId(),type:ROM_B[0],l:"",b:"",v:String(innerWallN),h:"",etasje:ETASJER[0],unit:ENHETER[0],x:50,y:50,wallCount:4,walls:buildDefaultWalls(4)})]),[innerWallN]);
  const addRE=useCallback(()=>setRE(p=>[...p,ensureRoomWalls({id:stableId(),type:ROM_E[0],l:"",b:"",v:String(innerWallN),h:"",etasje:ETASJER[0],unit:ENHETER[0],x:50,y:50,wallCount:4,walls:buildDefaultWalls(4)})]),[innerWallN]);
  const commitKL=useCallback((id,type,l,b,v,h,etasje,unit,extra={})=>setKL(p=>p.map(r=>r.id===id?ensureRoomWalls({...r,type,l,b,v,h:h??r.h??"",etasje:etasje||r.etasje||"Kjeller",unit:unit||r.unit||ENHETER[0],wallCount:extra.wallCount ?? r.wallCount,walls:extra.walls ?? r.walls}):r)),[]);
  const deleteKL=useCallback(id=>setKL(p=>p.filter(r=>r.id!==id)),[]);
  const addKL=useCallback(()=>setKL(p=>[...p,ensureRoomWalls({id:stableId(),type:ROM_KL[0],l:"",b:"",v:String(innerWallN),h:"",etasje:"Kjeller",unit:ENHETER[0],x:50,y:50,wallCount:4,walls:buildDefaultWalls(4)})]),[innerWallN]);
  const commitTBA=useCallback((id,type,l,b,v,h,etasje,unit,extra={})=>setTBA(p=>p.map(r=>r.id===id?ensureRoomWalls({...r,type,l,b,v,etasje:etasje||r.etasje||ETASJER[0],x:r.x??50,y:r.y??50,wallCount:extra.wallCount ?? r.wallCount,walls:extra.walls ?? r.walls}):r)),[]);
  const deleteTBA=useCallback(id=>setTBA(p=>p.filter(r=>r.id!==id)),[]);
  const addTBA=useCallback(()=>setTBA(p=>[...p,ensureRoomWalls({id:stableId(),type:ROM_TBA[0],l:"",b:"",v:String(innerWallN),etasje:ETASJER[0],x:50,y:50,wallCount:4,walls:buildDefaultWalls(4)})]),[innerWallN]);
  const addBYA=useCallback(()=>setBya(p=>[...p,ensureRoomWalls({id:stableId(),type:BYA_T[0],l:"",b:"",v:String(outerWallN),etasje:ETASJER[0],x:50,y:50,wallCount:4,walls:buildDefaultWalls(4).map((w,i)=>i<4?{...w,type:"Yttervegg"}:w)})]),[outerWallN]);
  const go=useCallback(id=>{setTab(id);setMob(false);},[]);

  const updatePos = useCallback((id, x, y) => {
    const apply = setter => setter(prev => prev.map(r => r.id === id ? { ...r, x, y } : r));
    apply(setRI); apply(setRB); apply(setRE); apply(setKL); apply(setTBA); apply(setBya);
  }, [setRI, setRB, setRE, setKL, setTBA, setBya]);

const renderPage=()=>{switch(tab){
case"dash":return<PageDash totBRA={totBRA} totBTA={totBTA} totBYA={totalBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} onGo={go}/>;
case "sitemap": return <ErrorBoundary><PageSiteMap rI={rI} rB={rB} rE={rE} kl={kl} tba={tba} bya={bya} parkering={parkering} updatePos={updatePos} tomte={tomte} isMobile={isMobile} /></ErrorBoundary>;
    case"bra":return<PageBRA rI={rI} rB={rB} rE={rE} kl={kl} tba={tba} totBRA={totBRA} totBTA={totBTA} totKVA={totKVA} totBRAi={totBRAi} totBRAb={totBRAb} totBRAe={totBRAe} totKL={totKL} totTBA={totTBA} commitRI={commitRI} commitRB={commitRB} commitRE={commitRE} commitKL={commitKL} commitTBA={commitTBA} deleteRI={deleteRI} deleteRB={deleteRB} deleteRE={deleteRE} deleteKL={deleteKL} deleteTBA={deleteTBA} addRI={addRI} addRB={addRB} addRE={addRE} addKL={addKL} addTBA={addTBA} onGo={go} isMobile={isMobile} yttervegg={yttervegg} setYttervegg={setYttervegg} innervegg={innervegg} setInnervegg={setInnervegg}/>;
    case"bya":return<PageBYA bya={bya} totBYA={extraBYA} parkering={parkering} setParkering={setParkering} commitBYA={commitBYA} deleteBYA={deleteBYA} addBYA={addBYA} onGo={go} isMobile={isMobile} yttervegg={yttervegg} setYttervegg={setYttervegg} innervegg={innervegg} setInnervegg={setInnervegg} byaByRooms={byaByRooms}/>;
    case"ugrad":return<ErrorBoundary><PageUgrad tomte={tomte} setTomte={setTomte} ugType={ugType} setUgType={setUgType} ugMan={ugMan} setUgMan={setUgMan} ugMaks={ugMaks} setUgMaks={setUgMaks} totBYA={totalBYA} totBRA={totBRA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} ugMaksN={ugMaksN} ugAreal={ugAreal} ugTomt={ugTomt} onGo={go} isMobile={isMobile} totBRAe={totBRAe} totKL={totKL} totBRAi={totBRAi} bodInput={bodInput} setBodInput={setBodInput}/></ErrorBoundary>;
    case"klima":return<PageKlima totBTA={totBTA} isMobile={isMobile} klimaType={klimaType} setKlimaType={setKlimaType}/>;
    case"regler":return<PageRegler/>;
    case"rapport":return<PageRapport totBRA={totBRA} totBTA={totBTA} totKVA={totKVA} totBRAi={totBRAi} totBRAb={totBRAb} totBRAe={totBRAe} totKL={totKL} klRows={kl} totTBA={totTBA} tbaRows={tba} totBYA={extraBYA} parkBYA={parkBYA} totalBYA={totalBYA} ugrad={ugrad} ugOk={ugOk} ugMaksN={ugMaksN} ugCol={ugCol} rI={rI} rB={rB} rE={rE} byaRows={bya} parkering={parkering} tomteAreal={tomte} klimaType={klimaType} isMobile={isMobile} yttervegg={yttervegg} innervegg={innervegg} byaByRooms={byaByRooms}/>;
    default:return<PageDash totBRA={totBRA} totBTA={totBTA} totBYA={totalBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} onGo={go}/>;
  }}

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