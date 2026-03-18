import { useState, useRef, useEffect } from "react";

const API_URL = "/api/chat";
const AI_SYS = "Du er Hamim, AI-assistent for byggbransjen i Norge. Svar pa norsk. Ingen emojis. Ingen ### overskrifter. Hjelp med BRA, BYA, u-grad, TEK17, NS 3940 og reguleringsplaner.";

const mkId = () => Math.random().toString(36).slice(2);
const toDay = () => new Date().toLocaleDateString("no-NO");

const BYA_T = ["Hovedbygg","Garasje","Carport","Bod","Overbygd terrasse","Takoverbygg","Anneks","Annet"];
const ROM_I = ["Stue","Kjokken","Soverom","Bad","Gang","Vaskerom","Kontor","Hobbyrom","WC","Annet"];
const ROM_B = ["Innglasset balkong","Innglasset terrasse","Annet"];
const ROM_E = ["Bod","Sportsbod","Sykkelbod","Lagerrom","Annet"];

const FYLKER = {
  "Akershus":["Asker","Baerum","Frogn","Gjerdrum","Lorenskog","Nannestad","Nes","Nesodden","Nittedal","Ralingen","Ski","Skedsmo","Ullensaker","Vestby","As"],
  "Oslo":["Oslo"],
  "Buskerud":["Drammen","Kongsberg","Ringerike","Lier","Modum","Sigdal","Flesberg","Nore og Uvdal"],
  "Vestfold":["Tonsberg","Sandefjord","Larvik","Holmestrand","Horten","Notteroy"],
  "Telemark":["Skien","Porsgrunn","Notodden","Bamble","Kragero","Nome","Tinn"],
  "Agder":["Kristiansand","Arendal","Grimstad","Mandal","Farsund","Flekkefjord","Vennesla","Lillesand"],
  "Rogaland":["Stavanger","Sandnes","Haugesund","Klepp","Time","Randaberg","Sola","Karmoy"],
  "Vestland":["Bergen","Askoy","Os","Stord","Odda","Voss","Sogndal","Hoyanger"],
  "More og Romsdal":["Alesund","Molde","Kristiansund","Orsta","Volda","Sykkylven"],
  "Trondelag":["Trondheim","Steinkjer","Namsos","Verdal","Levanger","Stjordal","Malvik","Melhus"],
  "Nordland":["Bodo","Narvik","Fauske","Sortland","Alstahaug","Rana"],
  "Troms":["Tromso","Harstad","Lenvik","Balsfjord","Lyngen"],
  "Finnmark":["Alta","Hammerfest","Vadso","Karasjok","Kautokeino"],
  "Innlandet":["Hamar","Lillehammer","Gjovik","Ringsaker","Stange","Elverum","Trysil"],
};

const REGLER = [
  {id:1,kat:"BRA-i",tittel:"Hva er BRA-i?",tekst:"BRA-i er arealet innenfor omsluttende vegger i boenheten, malt fra innside av yttervegg. Kun areal med takhøyde 1,9 m eller mer regnes med.",farge:"#3b82f6"},
  {id:2,kat:"BRA-i",tittel:"Rom som inngaar i BRA-i",tekst:"Stue, kjokken, soverom, bad, toalett, gang, vaskerom, kontor og hobbyrom innenfor boenheten med takhøyde 1,9 m.",farge:"#3b82f6"},
  {id:3,kat:"BRA-i",tittel:"Hva regnes ikke med i BRA-i",tekst:"Areal med takhøyde under 1,9 m, apne balkonger, terrasser, carport og rom utenfor boenheten regnes ikke som BRA-i.",farge:"#3b82f6"},
  {id:4,kat:"BRA-b",tittel:"Hva er BRA-b?",tekst:"BRA-b er areal i innglassede balkonger og terrasser tilhørende boenheten. Krever permanent innglassing og takhøyde 1,9 m.",farge:"#10b981"},
  {id:5,kat:"BRA-b",tittel:"Krav til innglasset balkong",tekst:"Permanent innglasset, takhøyde 1,9 m og direkte tilknyttet boenheten. Apne balkonger regnes ikke med i BRA.",farge:"#10b981"},
  {id:6,kat:"BRA-e",tittel:"Hva er BRA-e?",tekst:"BRA-e er areal utenfor selve boenheten men som tilhorer den. Eksempler: boder og lagerrom i kjeller forbeholdt boenheten.",farge:"#7c3aed"},
  {id:7,kat:"BRA-e",tittel:"Krav for BRA-e",tekst:"Rommet ma vaere lasbart og eksklusivt tilgjengelig for boenheten. Fellesarealer regnes ikke som BRA-e.",farge:"#7c3aed"},
  {id:8,kat:"BYA",tittel:"Hva er BYA?",tekst:"BYA er det arealet bygningen opptar pa bakkeplan sett ovenfra. Grunnlag for utnyttelsesgrad.",farge:"#f59e0b"},
  {id:9,kat:"BYA",tittel:"Hva regnes med i BYA",tekst:"Bygningens fotavtrykk, garasje, carport, anneks, bod og skur. Biloppstillingsplasser: 18 m per plass. Takutstikk over 1,0 m regnes med.",farge:"#f59e0b"},
  {id:10,kat:"BYA",tittel:"50%-regelen",tekst:"Apent overbygget areal som pergola og carport uten vegger regnes med 50% av arealet i BYA.",farge:"#f59e0b"},
  {id:11,kat:"U-grad",tittel:"Hva er utnyttelsesgrad?",tekst:"%-BYA = (BYA / tomteareal) x 100. Viser andelen av tomten som er bebygd. Tillatt grense fastsettes i kommunens reguleringsplan.",farge:"#0891b2"},
  {id:12,kat:"U-grad",tittel:"Typiske grenser for %-BYA",tekst:"Eneboligomrader: 20-30%. Tettbygde omrader: 40-60%. Sjekk alltid reguleringsplanen for din tomt.",farge:"#0891b2"},
  {id:13,kat:"U-grad",tittel:"Overskridelse av U-grad",tekst:"Ma sokes dispensasjon fra reguleringsplanen. Dispensasjon er ikke en rettighet.",farge:"#0891b2"},
  {id:14,kat:"Avstand",tittel:"Avstand til nabogrense",tekst:"Bygning kan plasseres inntil 4,0 m fra nabogrense. Mindre bygninger under 15 m kan plasseres 1,0 m fra grense.",farge:"#ef4444"},
  {id:15,kat:"TEK17",tittel:"Takhøyde krav",tekst:"Rom for varig opphold skal ha takhøyde minst 2,4 m. Ved skrat tak kreves at minst halvparten av rommet har fri høyde 2,4 m.",farge:"#6366f1"},
];

const calcRoom = r => {
  const l=parseFloat(r.l)||0, b=parseFloat(r.b)||0, v=(parseFloat(r.v)||0)/1000;
  return {netto:l*b, brutto:(l+v*2)*(b+v*2)};
};
const calcBYA = it => {
  const l=parseFloat(it.l)||0, b=parseFloat(it.b)||0, v=(parseFloat(it.v)||0)/1000;
  const br=(l+v*2)*(b+v*2);
  const f=(it.type==="Overbygd terrasse"||it.type==="Takoverbygg")?0.5:1;
  return {netto:l*b, brutto:br, bya:br*f, f};
};
const mkRoom = types => ({id:mkId(),type:types[0],l:"",b:"",v:""});
const mkBYA = () => ({id:mkId(),type:BYA_T[0],l:"",b:"",v:""});

// Colors
const BG="#f5f7fa", WHITE="#ffffff", BORDER="#e5e7eb";
const BLUE="#3b82f6", BLUE_L="#eff6ff";
const TEXT="#1f2937", MUTED="#6b7280", LIGHT="#9ca3af";
const GREEN="#10b981", RED="#ef4444", AMBER="#f59e0b", PURPLE="#7c3aed";

const s = (...parts) => parts.join("");

// ── Tiny chart components ────────────────────────────────
function Spark({data, col, h, w}) {
  col=col||BLUE; h=h||40; w=w||90;
  if (!data||data.length<2) return null;
  const max=Math.max(...data), min=Math.min(...data), rng=max-min||1;
  const pts = data.map((v,i) => ((i/(data.length-1))*w).toFixed(1)+","+(h-((v-min)/rng)*(h-6)-3).toFixed(1)).join(" ");
  return (
    <svg width={w} height={h} style={{display:"block",flexShrink:0}}>
      <polyline points={pts} fill="none" stroke={col} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function Donut({vals, cols, sz}) {
  sz=sz||100;
  const total=vals.reduce((a,b)=>a+b,0)||1;
  const r=36, circ=2*Math.PI*r;
  let off=0;
  const slices = vals.map((v,i) => {
    const pct=v/total, da=pct*circ, ga=circ-da, dashoff=-(off*circ);
    const el = <circle key={i} cx="50" cy="50" r={r} fill="none" stroke={cols[i]} strokeWidth="12" strokeDasharray={da+" "+ga} strokeDashoffset={dashoff}/>;
    off+=pct; return el;
  });
  return <svg width={sz} height={sz} viewBox="0 0 100 100">{slices}<circle cx="50" cy="50" r="30" fill="white"/></svg>;
}

function Bars({data, col, h}) {
  col=col||BLUE; h=h||60;
  const max=Math.max(...data.map(d=>d.v))||1;
  return (
    <div style={{display:"flex",alignItems:"flex-end",gap:4,height:h,paddingTop:4}}>
      {data.map((d,i) => (
        <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
          <div style={{flex:1,display:"flex",alignItems:"flex-end",width:"100%"}}>
            <div style={{width:"100%",background:col,borderRadius:"3px 3px 0 0",height:Math.max(4,(d.v/max)*100)+"%"}}/>
          </div>
          <div style={{fontSize:9,color:LIGHT,whiteSpace:"nowrap"}}>{d.l}</div>
        </div>
      ))}
    </div>
  );
}

// ── Shared UI ────────────────────────────────────────────
function Card({children, p, style}) {
  return <div style={{background:WHITE,borderRadius:12,border:"1px solid "+BORDER,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",padding:p||20,...(style||{})}}>{children}</div>;
}
function Badge({label, col}) {
  return <span style={{padding:"3px 10px",background:col+"22",color:col,borderRadius:20,fontSize:11,fontWeight:600,display:"inline-block"}}>{label}</span>;
}
function Btn({label, onClick, primary, small, disabled}) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{padding:small?"6px 14px":"9px 18px",background:primary?BLUE:WHITE,color:primary?WHITE:BLUE,
        border:primary?"none":"1px solid "+BORDER,borderRadius:8,fontSize:small?12:13,fontWeight:600,
        cursor:disabled?"not-allowed":"pointer",opacity:disabled?0.6:1,display:"inline-flex",alignItems:"center",gap:6}}>
      {label}
    </button>
  );
}
function KPI({label, value, sub, col, data}) {
  col=col||BLUE;
  return (
    <Card p="18px 20px">
      <div style={{fontSize:10,color:MUTED,marginBottom:8,fontWeight:600,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>
      <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",gap:8}}>
        <div>
          <div style={{fontSize:26,fontWeight:800,color:TEXT,letterSpacing:"-1px",lineHeight:1}}>{value}</div>
          {sub && <div style={{fontSize:11,color:LIGHT,marginTop:4}}>{sub}</div>}
        </div>
        {data && <Spark data={data} col={col}/>}
      </div>
    </Card>
  );
}
function Input({val, set, ph, num, style}) {
  return <input type={num===false?"text":"number"} value={val} onChange={e=>set(e.target.value)} placeholder={ph}
    style={{padding:"7px 10px",border:"1px solid "+BORDER,borderRadius:7,fontSize:13,background:"#fafbfc",color:TEXT,width:"100%",boxSizing:"border-box",outline:"none",...(style||{})}}/>;
}

const NAV = [
  {id:"dash",   label:"Dashboard"},
  {id:"bra",    label:"BRA"},
  {id:"bya",    label:"BYA"},
  {id:"ugrad",  label:"U-grad"},
  {id:"kommune",label:"Kommune"},
  {id:"regler", label:"Regelverk"},
  {id:"prosj",  label:"Prosjekter"},
  {id:"chat",   label:"Hamim AI"},
];

// ════════════════════════════════════════════════════════
export default function App() {
  const [tab, setTab] = useState("dash");
  const [mob, setMob] = useState(false);

  // BRA
  const [rI, setRI] = useState([]);
  const [rB, setRB] = useState([]);
  const [rE, setRE] = useState([]);

  // BYA
  const [byaList, setByaList] = useState([]);

  // U-grad
  const [tomte, setTomte] = useState("");
  const [ugType, setUgType] = useState("bya");
  const [ugMan, setUgMan] = useState("");

  // Kommune
  const [kq, setKq] = useState("");
  const [kVal, setKVal] = useState(null);
  const [kInfo, setKInfo] = useState(null);
  const [kLoad, setKLoad] = useState(false);

  // Regelverk
  const [rq, setRq] = useState("");
  const [rkat, setRkat] = useState("Alle");

  // Prosjekter
  const [prosj, setProsj] = useState([
    {id:"p1",name:"Enebolig Bergveien 12",kommune:"Oslo",bra:148,bya:92,ugrad:18,status:"Godkjent",dato:"14.06.2025"},
    {id:"p2",name:"Tilbygg Skovveien 4",kommune:"Baerum",bra:32,bya:28,ugrad:12,status:"Sendt",dato:"02.07.2025"},
    {id:"p3",name:"Garasje Granveien 7",kommune:"Drammen",bra:24,bya:26,ugrad:8,status:"Utkast",dato:"18.07.2025"},
  ]);
  const [nyNavn, setNyNavn] = useState("");
  const [visNy, setVisNy] = useState(false);

  // Chat
  const [msgs, setMsgs] = useState([{r:"a",t:"Hei, jeg er Hamim. Jeg hjelper deg med BRA, BYA, u-grad og byggeregler. Hva lurer du pa?"}]);
  const [ci, setCi] = useState("");
  const [cload, setCload] = useState(false);
  const chatEnd = useRef(null);

  useEffect(() => { chatEnd.current?.scrollIntoView({behavior:"smooth"}); }, [msgs]);

  // Computed
  const sumR = rs => rs.reduce((a,r)=>{const{netto,brutto}=calcRoom(r);return{n:a.n+netto,b:a.b+brutto};},{n:0,b:0});
  const sI=sumR(rI), sB=sumR(rB), sE=sumR(rE);
  const totBRA = sI.n+sB.n+sE.n;
  const totBYA = byaList.reduce((s,it)=>s+calcBYA(it).bya,0);
  const ugAreal = ugType==="bya"?totBYA:ugType==="bra"?totBRA:(parseFloat(ugMan)||0);
  const ugTomt = parseFloat(tomte)||0;
  const ugrad = ugTomt>0?(ugAreal/ugTomt)*100:null;
  const ugCol = ugrad===null?LIGHT:ugrad<=30?GREEN:ugrad<=50?AMBER:RED;

  const updR = (set,id,f,v) => set(p=>p.map(r=>r.id===id?{...r,[f]:v}:r));
  const delR = (set,id) => set(p=>p.filter(r=>r.id!==id));

  const askHamim = async msg => {
    setCload(true);
    const ctx = "Kommune:"+( kVal||"?")+" BRA:"+totBRA.toFixed(1)+" BYA:"+totBYA.toFixed(1)+" U-grad:"+(ugrad?ugrad.toFixed(1)+"%":"?");
    const hist = [...msgs,{r:"u",t:msg}];
    try {
      const res = await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-opus-4-6",max_tokens:800,system:AI_SYS+" Kontekst:"+ctx,
          messages:hist.map(m=>({role:m.r==="u"?"user":"assistant",content:m.t}))})});
      const d = await res.json();
      const rep = d.content?.find(b=>b.type==="text")?.text||"Beklager, feil.";
      setMsgs([...hist,{r:"a",t:rep}]);
    } catch { setMsgs([...hist,{r:"a",t:"Kunne ikke koble til AI."}]); }
    setCload(false);
  };

  const fetchK = async k => {
    setKLoad(true); setKInfo(null);
    try {
      const res = await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-opus-4-6",max_tokens:600,system:"Ekspert pa norsk plan- og bygningsrett. Norsk. Ingen emojis. Ingen ### overskrifter.",
          messages:[{role:"user",content:"Gi kortfattet oversikt over typiske reguleringsbestemmelser for "+k+" kommune: tillatt BYA, u-grad, gesims, avstandskrav. Vær konkret med tall."}]})});
      const d = await res.json();
      setKInfo(d.content?.find(b=>b.type==="text")?.text||"Ingen info.");
    } catch { setKInfo("Feil."); }
    setKLoad(false);
  };

  const lagreProsj = () => {
    const p={id:mkId(),name:nyNavn||"Nytt prosjekt",kommune:kVal||"",bra:parseFloat(totBRA.toFixed(1)),bya:parseFloat(totBYA.toFixed(1)),ugrad:ugrad?parseFloat(ugrad.toFixed(1)):0,status:"Utkast",dato:toDay()};
    setProsj(prev=>[p,...prev]); setVisNy(false); setNyNavn("");
  };

  const exportRep = () => {
    const c="BYGGKALK PRO\n"+"=".repeat(28)+"\nDato: "+toDay()+"\nKommune: "+(kVal||"-")+"\n\nBRA\nBRA-i: "+sI.n.toFixed(2)+"\nBRA-b: "+sB.n.toFixed(2)+"\nBRA-e: "+sE.n.toFixed(2)+"\nTotal: "+totBRA.toFixed(2)+" m\n\nBYA: "+totBYA.toFixed(2)+" m\n\nU-GRAD\nTomt: "+(tomte||"-")+" m\nU-grad: "+(ugrad?ugrad.toFixed(1)+"%":"-")+"\n\nBeregningene er veiledende.";
    const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([c],{type:"text/plain"})); a.download="byggkalk.txt"; a.click();
  };

  const go = id => { setTab(id); setMob(false); };

  // ── Room table ──────────────────────────────────────────
  function RoomTable({rows, setRows, types, col, label}) {
    const sm = sumR(rows);
    return (
      <div style={{background:WHITE,borderRadius:12,border:"1px solid "+BORDER,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",marginBottom:14,overflow:"hidden"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 18px",borderBottom:"1px solid "+BORDER,background:"#fafbfc"}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:10,height:10,borderRadius:"50%",background:col}}/>
            <span style={{fontSize:13,fontWeight:700,color:TEXT}}>{label}</span>
          </div>
          <div style={{fontSize:12,color:LIGHT}}>Netto <b style={{color:col}}>{sm.n.toFixed(2)}</b> &nbsp; Brutto <b style={{color:MUTED}}>{sm.b.toFixed(2)}</b></div>
        </div>
        {rows.length===0 ? (
          <div style={{textAlign:"center",padding:"28px",color:LIGHT,fontSize:13}}>
            <div style={{marginBottom:10}}>Ingen rom lagt til ennaa.</div>
            <Btn label="+ Legg til rom" onClick={()=>setRows(p=>[...p,mkRoom(types)])} small/>
          </div>
        ) : (
          <>
            <div style={{display:"grid",gridTemplateColumns:"140px 1fr 1fr 80px 70px 70px 28px",gap:5,padding:"6px 14px",background:"#f7f9fb",borderBottom:"1px solid "+BORDER}}>
              {["Type","L (m)","B (m)","Vegg mm","Netto","Brutto",""].map((h,i)=><div key={i} style={{fontSize:10,color:LIGHT,fontWeight:700,textTransform:"uppercase"}}>{h}</div>)}
            </div>
            {rows.map(r => {
              const {netto,brutto}=calcRoom(r);
              return (
                <div key={r.id} style={{display:"grid",gridTemplateColumns:"140px 1fr 1fr 80px 70px 70px 28px",gap:5,padding:"7px 14px",borderBottom:"1px solid "+BORDER,alignItems:"center"}}>
                  <select value={r.type} onChange={e=>updR(setRows,r.id,"type",e.target.value)} style={{padding:"4px 6px",border:"1px solid "+BORDER,borderRadius:6,fontSize:12,background:"#fafbfc",color:TEXT,width:"100%"}}>
                    {types.map(t=><option key={t}>{t}</option>)}
                  </select>
                  {["l","b","v"].map(f=>(
                    <input key={f} type="number" value={r[f]} onChange={e=>updR(setRows,r.id,f,e.target.value)} placeholder={f==="v"?"200":"0.00"} min="0" step="0.01"
                      style={{width:"100%",padding:"5px 7px",border:"1px solid "+BORDER,borderRadius:6,fontSize:12,textAlign:"right",background:"#fafbfc",color:TEXT}}/>
                  ))}
                  <div style={{textAlign:"right",fontSize:13,fontWeight:600,color:netto>0?col:LIGHT}}>{netto?netto.toFixed(2):"--"}</div>
                  <div style={{textAlign:"right",fontSize:12,color:brutto>0?MUTED:LIGHT}}>{brutto?brutto.toFixed(2):"--"}</div>
                  <button onClick={()=>delR(setRows,r.id)} style={{background:"none",border:"none",cursor:"pointer",color:LIGHT,fontSize:16,padding:0,lineHeight:1}}>x</button>
                </div>
              );
            })}
            <div style={{padding:"9px 14px"}}>
              <button onClick={()=>setRows(p=>[...p,mkRoom(types)])} style={{padding:"4px 12px",background:"none",border:"1px dashed "+col+"60",borderRadius:6,fontSize:12,color:col,cursor:"pointer",fontWeight:500}}>+ Legg til rom</button>
            </div>
          </>
        )}
      </div>
    );
  }

  // ── PAGES ───────────────────────────────────────────────

  function PageDash() {
    const steps=[
      {l:"Velg kommune",p:"kommune",done:!!kVal},
      {l:"Beregn BRA",p:"bra",done:totBRA>0},
      {l:"Beregn BYA",p:"bya",done:totBYA>0},
      {l:"Sjekk U-grad",p:"ugrad",done:ugrad!==null},
      {l:"Lagre prosjekt",p:"prosj",done:prosj.some(p=>p.bra>0)},
    ];
    return (
      <div>
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:22,flexWrap:"wrap",gap:10}}>
          <div>
            <div style={{fontSize:22,fontWeight:800,color:TEXT,letterSpacing:"-0.5px",marginBottom:4}}>God dag</div>
            <div style={{fontSize:13,color:MUTED}}>Her er oversikten over dine beregninger og prosjekter.</div>
          </div>
          <Btn label="+ Nytt prosjekt" onClick={()=>{setTab("prosj");setVisNy(true);}} primary small/>
        </div>

        {/* KPI row */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:14,marginBottom:20}}>
          <KPI label="Total BRA" value={totBRA.toFixed(1)+" m"} sub="Netto bruksareal" col={BLUE} data={[sI.n||5,sB.n||2,sE.n||2,totBRA||9]}/>
          <KPI label="Total BYA" value={totBYA.toFixed(1)+" m"} sub="Bebygd areal" col={AMBER} data={byaList.map(it=>calcBYA(it).bya).concat([totBYA])}/>
          <KPI label="U-grad" value={ugrad?ugrad.toFixed(1)+"%":"--"} sub={ugrad?"Utnyttelsesgrad":"Ikke beregnet"} col={ugCol}/>
          <KPI label="Prosjekter" value={prosj.length} sub={prosj.filter(p=>p.status==="Godkjent").length+" godkjent"} col={PURPLE}/>
        </div>

        {/* Middle row */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 300px",gap:14,marginBottom:20}}>
          <Card>
            <div style={{fontSize:13,fontWeight:700,color:TEXT,marginBottom:4}}>BRA fordeling</div>
            <div style={{fontSize:11,color:LIGHT,marginBottom:14}}>BRA-i, BRA-b, BRA-e</div>
            <Bars h={80} data={[{l:"BRA-i",v:sI.n||10},{l:"BRA-b",v:sB.n||4},{l:"BRA-e",v:sE.n||3}]} col={BLUE}/>
            <div style={{display:"flex",gap:12,marginTop:10}}>
              {[{l:"BRA-i",c:BLUE,v:sI.n},{l:"BRA-b",c:GREEN,v:sB.n},{l:"BRA-e",c:PURPLE,v:sE.n}].map(x=>(
                <div key={x.l} style={{display:"flex",alignItems:"center",gap:5}}>
                  <div style={{width:8,height:8,borderRadius:"50%",background:x.c}}/>
                  <span style={{fontSize:11,color:MUTED}}>{x.l}: <b style={{color:TEXT}}>{x.v.toFixed(1)}</b></span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div style={{fontSize:13,fontWeight:700,color:TEXT,marginBottom:4}}>Prosjektstatus</div>
            <div style={{fontSize:11,color:LIGHT,marginBottom:12}}>Fordeling</div>
            <div style={{display:"flex",alignItems:"center",gap:20}}>
              <Donut vals={[prosj.filter(p=>p.status==="Godkjent").length||1,prosj.filter(p=>p.status==="Sendt").length||1,prosj.filter(p=>p.status==="Utkast").length||1]} cols={[GREEN,AMBER,LIGHT]} sz={90}/>
              <div>
                {[{l:"Godkjent",c:GREEN,s:"Godkjent"},{l:"Sendt",c:AMBER,s:"Sendt"},{l:"Utkast",c:LIGHT,s:"Utkast"}].map(x=>(
                  <div key={x.l} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                    <div style={{width:9,height:9,borderRadius:"50%",background:x.c}}/>
                    <span style={{fontSize:12,color:MUTED}}>{x.l}</span>
                    <span style={{fontSize:12,fontWeight:700,color:TEXT,marginLeft:"auto",paddingLeft:12}}>{prosj.filter(p=>p.status===x.s).length}</span>
                  </div>
                ))}
                <div style={{fontSize:11,color:LIGHT,marginTop:4}}>Totalt {prosj.length}</div>
              </div>
            </div>
          </Card>

          <Card>
            <div style={{fontSize:13,fontWeight:700,color:TEXT,marginBottom:12}}>Hurtigstart</div>
            {steps.map((st,i) => (
              <div key={st.p} onClick={()=>go(st.p)} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:8,cursor:"pointer",marginBottom:4,background:st.done?"#f0fdf4":"#fafbfc",border:"1px solid "+(st.done?"#bbf7d0":BORDER),transition:"all .15s"}}>
                <div style={{width:22,height:22,borderRadius:"50%",border:"2px solid "+(st.done?GREEN:BORDER),background:st.done?GREEN:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  {st.done ? <span style={{color:WHITE,fontSize:11,fontWeight:700}}>✓</span> : <span style={{fontSize:11,color:LIGHT,fontWeight:600}}>{i+1}</span>}
                </div>
                <span style={{fontSize:13,fontWeight:500,color:st.done?GREEN:MUTED}}>{st.l}</span>
                <span style={{marginLeft:"auto",color:LIGHT,fontSize:12}}>→</span>
              </div>
            ))}
          </Card>
        </div>

        {/* Table */}
        <div style={{background:WHITE,borderRadius:12,border:"1px solid "+BORDER,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",overflow:"hidden"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"15px 20px",borderBottom:"1px solid "+BORDER}}>
            <div style={{fontSize:14,fontWeight:700,color:TEXT}}>Siste prosjekter</div>
            <button onClick={()=>go("prosj")} style={{fontSize:12,color:BLUE,background:"none",border:"none",cursor:"pointer",fontWeight:500}}>Se alle →</button>
          </div>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
              <thead><tr>{["Prosjekt","Kommune","BRA","BYA","U-grad","Status"].map(h=><th key={h} style={{padding:"9px 16px",textAlign:"left",fontSize:10,color:LIGHT,fontWeight:700,textTransform:"uppercase",background:"#f9fafb",borderBottom:"1px solid "+BORDER}}>{h}</th>)}</tr></thead>
              <tbody>
                {prosj.slice(0,4).map(p=>(
                  <tr key={p.id}>
                    <td style={{padding:"12px 16px",borderBottom:"1px solid "+BORDER}}>
                      <div style={{fontWeight:600,color:TEXT}}>{p.name}</div>
                      <div style={{fontSize:11,color:LIGHT,marginTop:2}}>{p.dato}</div>
                    </td>
                    <td style={{padding:"12px 16px",borderBottom:"1px solid "+BORDER,color:MUTED}}>{p.kommune||"--"}</td>
                    <td style={{padding:"12px 16px",borderBottom:"1px solid "+BORDER,fontWeight:700,color:BLUE}}>{p.bra} m</td>
                    <td style={{padding:"12px 16px",borderBottom:"1px solid "+BORDER,fontWeight:700,color:AMBER}}>{p.bya} m</td>
                    <td style={{padding:"12px 16px",borderBottom:"1px solid "+BORDER,fontWeight:700,color:p.ugrad<=30?GREEN:p.ugrad<=50?AMBER:RED}}>{p.ugrad?p.ugrad+"%":"--"}</td>
                    <td style={{padding:"12px 16px",borderBottom:"1px solid "+BORDER}}><Badge label={p.status} col={p.status==="Godkjent"?GREEN:p.status==="Sendt"?AMBER:LIGHT}/></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {prosj.length===0&&<div style={{padding:"32px",textAlign:"center",color:LIGHT,fontSize:13}}>Ingen prosjekter ennaa.</div>}
        </div>
      </div>
    );
  }

  function PageBRA() {
    return (
      <div>
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:TEXT,letterSpacing:"-0.4px",marginBottom:2}}>BRA — Bruksareal</div>
            <div style={{fontSize:13,color:MUTED}}>Lengde x bredde per rom. Veggtykkelse i mm. Netto og brutto beregnes automatisk.</div>
          </div>
          <Btn label="Neste: BYA →" onClick={()=>go("bya")} primary small/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12,marginBottom:20}}>
          <KPI label="Totalt BRA" value={totBRA.toFixed(2)} sub="m netto" col={BLUE}/>
          <KPI label="BRA-i" value={sI.n.toFixed(2)} sub="m internt" col="#1d4ed8"/>
          <KPI label="BRA-b" value={sB.n.toFixed(2)} sub="m balkong" col={GREEN}/>
          <KPI label="BRA-e" value={sE.n.toFixed(2)} sub="m eksternt" col={PURPLE}/>
          <KPI label="Brutto BRA" value={(sI.b+sB.b+sE.b).toFixed(2)} sub="m inkl. vegger" col={MUTED}/>
        </div>
        <RoomTable rows={rI} setRows={setRI} types={ROM_I} col="#1d4ed8" label="BRA-i  —  Internt bruksareal"/>
        <RoomTable rows={rB} setRows={setRB} types={ROM_B} col={GREEN} label="BRA-b  —  Innglasset balkong og terrasse"/>
        <RoomTable rows={rE} setRows={setRE} types={ROM_E} col={PURPLE} label="BRA-e  —  Eksternt bruksareal (bod, sportsbod)"/>
        <div style={{background:BLUE_L,border:"1px solid #bfdbfe",borderRadius:12,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
          <div>
            <div style={{fontSize:10,color:BLUE,textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BRA netto</div>
            <div style={{fontSize:34,fontWeight:800,color:TEXT,letterSpacing:"-2px",lineHeight:1}}>{totBRA.toFixed(2)} <span style={{fontSize:14,fontWeight:400,color:LIGHT}}>m</span></div>
          </div>
          <Btn label="Neste: BYA →" onClick={()=>go("bya")} primary small/>
        </div>
      </div>
    );
  }

  function PageBYA() {
    const updI=(id,f,v)=>setByaList(p=>p.map(r=>r.id===id?{...r,[f]:v}:r));
    const tot=byaList.reduce((s,it)=>s+calcBYA(it).bya,0);
    return (
      <div>
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:TEXT,letterSpacing:"-0.4px",marginBottom:2}}>BYA — Bebygd areal</div>
            <div style={{fontSize:13,color:MUTED}}>Utvendige mal per bygningsdel. Veggtykkelse (mm) for innvendige mal.</div>
          </div>
          <Btn label="Neste: U-grad →" onClick={()=>go("ugrad")} primary small/>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12,marginBottom:20}}>
          <KPI label="Totalt BYA" value={tot.toFixed(2)} sub="m bebygd" col={AMBER}/>
          <KPI label="Bygningsdeler" value={byaList.length} col={MUTED}/>
        </div>
        <div style={{background:WHITE,borderRadius:12,border:"1px solid "+BORDER,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",overflow:"hidden",marginBottom:14}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 18px",borderBottom:"1px solid "+BORDER,background:"#fafbfc"}}>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:10,height:10,borderRadius:"50%",background:AMBER}}/>
              <span style={{fontSize:13,fontWeight:700,color:TEXT}}>Bygningsdeler</span>
            </div>
            <span style={{fontSize:12,color:LIGHT}}>BYA: <b style={{color:AMBER}}>{tot.toFixed(2)} m</b></span>
          </div>
          {byaList.length===0 ? (
            <div style={{textAlign:"center",padding:"28px",color:LIGHT,fontSize:13}}>
              <div style={{marginBottom:10}}>Ingen bygningsdeler ennaa.</div>
              <Btn label="+ Legg til" onClick={()=>setByaList([mkBYA()])} small/>
            </div>
          ) : (
            <>
              <div style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"6px 14px",background:"#f7f9fb",borderBottom:"1px solid "+BORDER}}>
                {["Type","L (m)","B (m)","Vegg mm","Netto","BYA m",""].map((h,i)=><div key={i} style={{fontSize:10,color:LIGHT,fontWeight:700,textTransform:"uppercase"}}>{h}</div>)}
              </div>
              {byaList.map(it=>{const{netto,bya,f}=calcBYA(it);return(
                <div key={it.id} style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"7px 14px",borderBottom:"1px solid "+BORDER,alignItems:"center"}}>
                  <select value={it.type} onChange={e=>updI(it.id,"type",e.target.value)} style={{padding:"4px 6px",border:"1px solid "+BORDER,borderRadius:6,fontSize:12,background:"#fafbfc",color:TEXT,width:"100%"}}>
                    {BYA_T.map(t=><option key={t}>{t}</option>)}
                  </select>
                  {["l","b","v"].map(fi=>(
                    <input key={fi} type="number" value={it[fi]} onChange={e=>updI(it.id,fi,e.target.value)} placeholder={fi==="v"?"--":"0.00"} min="0" step="0.01"
                      style={{width:"100%",padding:"5px 7px",border:"1px solid "+BORDER,borderRadius:6,fontSize:12,textAlign:"right",background:"#fafbfc",color:TEXT}}/>
                  ))}
                  <div style={{textAlign:"right",fontSize:12,color:netto>0?MUTED:LIGHT}}>{netto?netto.toFixed(2):"--"}</div>
                  <div style={{textAlign:"right",fontSize:13,fontWeight:600,color:bya>0?AMBER:LIGHT}}>
                    {bya?bya.toFixed(2):"--"}
                    {f<1&&bya?<span style={{fontSize:10,color:LIGHT,display:"block"}}>50%</span>:null}
                  </div>
                  <button onClick={()=>setByaList(p=>p.filter(x=>x.id!==it.id))} style={{background:"none",border:"none",cursor:"pointer",color:LIGHT,fontSize:16,padding:0}}>x</button>
                </div>
              );})}
              <div style={{padding:"9px 14px"}}><button onClick={()=>setByaList(p=>[...p,mkBYA()])} style={{padding:"4px 12px",background:"none",border:"1px dashed "+AMBER+"60",borderRadius:6,fontSize:12,color:AMBER,cursor:"pointer",fontWeight:500}}>+ Legg til</button></div>
            </>
          )}
        </div>
        <div style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:12,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
          <div>
            <div style={{fontSize:10,color:"#92400e",textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BYA</div>
            <div style={{fontSize:34,fontWeight:800,color:TEXT,letterSpacing:"-2px",lineHeight:1}}>{tot.toFixed(2)} <span style={{fontSize:14,fontWeight:400,color:LIGHT}}>m</span></div>
            <div style={{fontSize:11,color:LIGHT,marginTop:4}}>Beregningene er veiledende.</div>
          </div>
          <Btn label="Neste: U-grad →" onClick={()=>go("ugrad")} primary small/>
        </div>
      </div>
    );
  }

  function PageUgrad() {
    return (
      <div>
        <div style={{marginBottom:20}}>
          <div style={{fontSize:20,fontWeight:800,color:TEXT,letterSpacing:"-0.4px",marginBottom:2}}>Utnyttelsesgrad</div>
          <div style={{fontSize:13,color:MUTED}}>U-grad = (areal / tomteareal) x 100</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 280px",gap:16,alignItems:"start"}}>
          <div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:16}}>
              <KPI label="Tomteareal" value={ugTomt?ugTomt+" m":"--"} col={MUTED}/>
              <KPI label="Arealgrunnlag" value={ugAreal?ugAreal.toFixed(1)+" m":"--"} col={MUTED}/>
              <KPI label="U-grad" value={ugrad?ugrad.toFixed(1)+"%":"--"} sub="Utnyttelsesgrad" col={ugCol}/>
            </div>
            <Card>
              <div style={{fontSize:13,fontWeight:700,color:TEXT,marginBottom:14,paddingBottom:12,borderBottom:"1px solid "+BORDER}}>Inndata</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
                <div>
                  <div style={{fontSize:12,color:MUTED,marginBottom:6,fontWeight:500}}>Tomteareal</div>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <Input val={tomte} set={setTomte} ph="600"/>
                    <span style={{fontSize:12,color:LIGHT,whiteSpace:"nowrap"}}>m</span>
                  </div>
                </div>
                <div>
                  <div style={{fontSize:12,color:MUTED,marginBottom:6,fontWeight:500}}>Arealgrunnlag</div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    {[{v:"bya",l:"BYA ("+totBYA.toFixed(1)+")"},{v:"bra",l:"BRA ("+totBRA.toFixed(1)+")"},{v:"manuelt",l:"Manuelt"}].map(o=>(
                      <button key={o.v} onClick={()=>setUgType(o.v)} style={{padding:"5px 10px",borderRadius:7,border:"1px solid "+(ugType===o.v?BLUE:BORDER),background:ugType===o.v?BLUE_L:"#fafbfc",color:ugType===o.v?BLUE:MUTED,fontSize:12,cursor:"pointer",fontWeight:ugType===o.v?600:400}}>{o.l}</button>
                    ))}
                  </div>
                  {ugType==="manuelt"&&<div style={{marginTop:8,display:"flex",gap:8,alignItems:"center"}}><Input val={ugMan} set={setUgMan} ph="Areal"/><span style={{fontSize:12,color:LIGHT}}>m</span></div>}
                </div>
              </div>
              {ugrad!==null && (
                <>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:LIGHT,marginBottom:5}}>
                    <span>0%</span><span>30%</span><span>50%</span><span>100%</span>
                  </div>
                  <div style={{background:"#f0f2f5",borderRadius:20,height:14,position:"relative",overflow:"hidden",marginBottom:14}}>
                    <div style={{position:"absolute",left:0,top:0,height:"100%",width:Math.min(ugrad,100)+"%",background:ugCol,borderRadius:20,transition:"width .5s"}}/>
                    {[30,50].map(m=><div key={m} style={{position:"absolute",left:m+"%",top:0,height:"100%",width:2,background:"rgba(0,0,0,.1)"}}/>)}
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:16,padding:"14px",background:"#fafbfc",borderRadius:10,border:"1px solid "+BORDER}}>
                    <svg width="86" height="86" viewBox="0 0 36 36" style={{flexShrink:0}}>
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#e5e7eb" strokeWidth="4"/>
                      <circle cx="18" cy="18" r="14" fill="none" stroke={ugCol} strokeWidth="4"
                        strokeDasharray={Math.min(ugrad/100*87.96,87.96).toFixed(1)+" 87.96"} strokeDashoffset="21.99" strokeLinecap="round"/>
                      <text x="18" y="16" textAnchor="middle" fontSize="5.5" fontWeight="700" fill={ugCol}>{ugrad.toFixed(0)}%</text>
                      <text x="18" y="22" textAnchor="middle" fontSize="3" fill={LIGHT}>U-grad</text>
                    </svg>
                    <div>
                      <div style={{fontSize:14,fontWeight:700,color:ugCol,marginBottom:4}}>{ugrad<=30?"Lav utnyttelsesgrad":ugrad<=50?"Moderat utnyttelsesgrad":"Høy utnyttelsesgrad"}</div>
                      <div style={{fontSize:12,color:MUTED,lineHeight:1.6}}>{ugrad<=30?""+((30-ugrad).toFixed(1))+" pp under 30%-grensen.":ugrad<=50?"Mellom 30% og 50%. Kontroller reguleringsplan.":"Overskrider 50%-grensen med "+((ugrad-50).toFixed(1))+" pp."}</div>
                    </div>
                  </div>
                </>
              )}
              {!ugTomt&&<div style={{padding:"10px 0",fontSize:13,color:LIGHT}}>Fyll inn tomteareal for a beregne U-grad.</div>}
            </Card>
            <div style={{marginTop:12,padding:"10px 14px",background:"#fffbeb",border:"1px solid #fde68a",borderRadius:8,fontSize:12,color:"#92400e"}}>Beregningen er veiledende og ma kontrolleres mot gjeldende reguleringsplan.</div>
          </div>
          <Card>
            <div style={{fontSize:12,fontWeight:700,color:TEXT,marginBottom:10}}>Spor Hamim</div>
            {["Er dette innenfor reguleringsplan?","Hva er maks U-grad?","Hva skjer ved overskridelse?"].map(q=>(
              <button key={q} onClick={()=>{setCi(q);go("chat");}} style={{display:"block",width:"100%",marginBottom:6,padding:"9px 12px",background:BLUE_L,border:"1px solid #bfdbfe",borderRadius:8,fontSize:12,color:BLUE,cursor:"pointer",textAlign:"left",fontWeight:500}}>{q}</button>
            ))}
          </Card>
        </div>
      </div>
    );
  }

  function PageKommune() {
    const grps=Object.entries(FYLKER).map(([f,ks])=>({f,ks:ks.filter(k=>!kq||k.toLowerCase().includes(kq.toLowerCase())||f.toLowerCase().includes(kq.toLowerCase()))})).filter(g=>g.ks.length>0);
    return (
      <div>
        <div style={{marginBottom:20}}>
          <div style={{fontSize:20,fontWeight:800,color:TEXT,letterSpacing:"-0.4px",marginBottom:2}}>Kommune</div>
          <div style={{fontSize:13,color:MUTED}}>Sok etter kommune for a se typiske reguleringsbestemmelser.</div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"260px 1fr",gap:16,alignItems:"start"}}>
          <div>
            <Card p="14px">
              <input value={kq} onChange={e=>setKq(e.target.value)} placeholder="Sok kommune eller fylke..." style={{width:"100%",padding:"8px 12px",border:"1px solid "+BORDER,borderRadius:8,fontSize:13,background:"#fafbfc",color:TEXT,outline:"none",boxSizing:"border-box",marginBottom:10}}/>
              <div style={{border:"1px solid "+BORDER,borderRadius:8,overflow:"hidden",maxHeight:360,overflowY:"auto"}}>
                {grps.map(({f,ks})=>(
                  <div key={f}>
                    <div style={{padding:"5px 12px",fontSize:10,fontWeight:700,color:LIGHT,background:"#f7f9fb",textTransform:"uppercase",letterSpacing:".05em",borderBottom:"1px solid "+BORDER,position:"sticky",top:0}}>{f}</div>
                    {ks.map(k=>(
                      <div key={k} onClick={()=>{setKVal(k);setKq(k);fetchK(k);}}
                        style={{padding:"8px 14px",fontSize:13,cursor:"pointer",borderBottom:"1px solid "+BORDER,background:kVal===k?BLUE_L:WHITE,color:kVal===k?BLUE:TEXT,fontWeight:kVal===k?600:400}}
                        onMouseEnter={e=>{if(kVal!==k)e.currentTarget.style.background="#f7f9fb";}}
                        onMouseLeave={e=>{if(kVal!==k)e.currentTarget.style.background=WHITE;}}>{k}</div>
                    ))}
                  </div>
                ))}
                {grps.length===0&&<div style={{padding:14,fontSize:12,color:LIGHT}}>Ingen treff</div>}
              </div>
            </Card>
            {kVal&&(
              <div style={{marginTop:12,padding:"12px 16px",background:BLUE_L,border:"1px solid #bfdbfe",borderRadius:10}}>
                <div style={{fontSize:13,fontWeight:700,color:BLUE,marginBottom:8}}>{kVal}</div>
                <a href="https://arealplaner.no" target="_blank" rel="noreferrer" style={{fontSize:12,color:BLUE,display:"block",marginBottom:10}}>Arealplaner.no →</a>
                <Btn label="Bruk i prosjekt" onClick={()=>go("prosj")} primary small/>
              </div>
            )}
          </div>
          <Card>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14,paddingBottom:12,borderBottom:"1px solid "+BORDER}}>
              <div style={{width:32,height:32,borderRadius:8,background:"linear-gradient(135deg,"+BLUE+","+PURPLE+")",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:WHITE,flexShrink:0}}>H</div>
              <div><div style={{fontSize:13,fontWeight:700,color:TEXT}}>Reguleringsinfo — Hamim</div><div style={{fontSize:11,color:LIGHT}}>Basert pa typiske bestemmelser</div></div>
            </div>
            {kLoad&&<div style={{fontSize:13,color:LIGHT,padding:"20px 0"}}>Henter info for {kVal}...</div>}
            {!kLoad&&kInfo&&<div style={{fontSize:13,color:MUTED,lineHeight:1.85,whiteSpace:"pre-wrap"}}>{kInfo}</div>}
            {!kLoad&&!kInfo&&<div style={{padding:"32px",textAlign:"center",color:LIGHT,fontSize:13}}>Velg en kommune for a se reguleringsbestemmelser.</div>}
          </Card>
        </div>
      </div>
    );
  }

  function PageRegler() {
    const kats=["Alle","BRA-i","BRA-b","BRA-e","BYA","U-grad","Avstand","TEK17"];
    const filtered=REGLER.filter(r=>(rkat==="Alle"||r.kat===rkat)&&(!rq||r.tittel.toLowerCase().includes(rq.toLowerCase())||r.tekst.toLowerCase().includes(rq.toLowerCase())));
    return (
      <div>
        <div style={{marginBottom:20}}>
          <div style={{fontSize:20,fontWeight:800,color:TEXT,letterSpacing:"-0.4px",marginBottom:2}}>Regelverk</div>
          <div style={{fontSize:13,color:MUTED}}>Sok i byggeregler og normer. Kilde: TEK17 og NS 3940:2023.</div>
        </div>
        <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
          <input value={rq} onChange={e=>setRq(e.target.value)} placeholder="Sok i regelverk..." style={{flex:1,minWidth:180,padding:"9px 14px",border:"1px solid "+BORDER,borderRadius:9,fontSize:13,background:"#fafbfc",color:TEXT,outline:"none",boxSizing:"border-box"}}/>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {kats.map(k=>(
              <button key={k} onClick={()=>setRkat(k)} style={{padding:"7px 13px",borderRadius:8,border:"1px solid "+(rkat===k?BLUE:BORDER),background:rkat===k?BLUE_L:WHITE,color:rkat===k?BLUE:MUTED,fontSize:12,cursor:"pointer",fontWeight:rkat===k?600:400}}>{k}</button>
            ))}
          </div>
        </div>
        {filtered.length===0?<div style={{textAlign:"center",padding:"40px",color:LIGHT,fontSize:13}}>Ingen resultater.</div>:(
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:12}}>
            {filtered.map(r=>(
              <div key={r.id} style={{background:WHITE,borderRadius:12,border:"1px solid "+BORDER,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",padding:"18px 18px 16px",borderLeft:"3px solid "+r.farge}}>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:10,marginBottom:8}}>
                  <div style={{fontSize:13,fontWeight:700,color:TEXT}}>{r.tittel}</div>
                  <Badge label={r.kat} col={r.farge}/>
                </div>
                <div style={{fontSize:13,color:MUTED,lineHeight:1.7}}>{r.tekst}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  function PageProsj() {
    return (
      <div>
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}>
          <div>
            <div style={{fontSize:20,fontWeight:800,color:TEXT,letterSpacing:"-0.4px",marginBottom:2}}>Prosjekter</div>
            <div style={{fontSize:13,color:MUTED}}>Opprett og folg opp dine beregningsprosjekter.</div>
          </div>
          <Btn label="+ Nytt prosjekt" onClick={()=>setVisNy(true)} primary small/>
        </div>
        {visNy&&(
          <div style={{background:BLUE_L,border:"2px solid "+BLUE,borderRadius:12,padding:20,marginBottom:20}}>
            <div style={{fontSize:13,fontWeight:700,color:TEXT,marginBottom:14}}>Lagre gjeldende beregning</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
              <div>
                <div style={{fontSize:12,color:MUTED,marginBottom:4}}>Prosjektnavn</div>
                <Input val={nyNavn} set={setNyNavn} ph="F.eks. Enebolig Solveien 12" num={false}/>
              </div>
              <div style={{padding:"10px 14px",background:WHITE,borderRadius:8,border:"1px solid "+BORDER,fontSize:12,color:MUTED,lineHeight:2}}>
                <div>BRA: <b style={{color:BLUE}}>{totBRA.toFixed(2)} m</b></div>
                <div>BYA: <b style={{color:AMBER}}>{totBYA.toFixed(2)} m</b></div>
                <div>U-grad: <b style={{color:ugrad?ugCol:LIGHT}}>{ugrad?ugrad.toFixed(1)+"%":"--"}</b></div>
                <div>Kommune: <b style={{color:"#0891b2"}}>{kVal||"Ikke valgt"}</b></div>
              </div>
            </div>
            <div style={{display:"flex",gap:8}}>
              <Btn label="Lagre prosjekt" onClick={lagreProsj} primary small/>
              <Btn label="Avbryt" onClick={()=>setVisNy(false)} small/>
            </div>
          </div>
        )}
        {prosj.length===0&&!visNy?(
          <div style={{textAlign:"center",padding:"60px 20px",color:LIGHT}}>
            <div style={{fontSize:32,opacity:.3,marginBottom:12}}>□</div>
            <div style={{fontSize:14,marginBottom:16}}>Ingen prosjekter ennaa.</div>
            <Btn label="+ Nytt prosjekt" onClick={()=>setVisNy(true)} primary small/>
          </div>
        ):(
          <div style={{background:WHITE,borderRadius:12,border:"1px solid "+BORDER,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",overflow:"hidden"}}>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
                <thead><tr>{["Prosjekt","Kommune","BRA","BYA","U-grad","Status",""].map(h=><th key={h} style={{padding:"10px 16px",textAlign:"left",fontSize:10,color:LIGHT,fontWeight:700,textTransform:"uppercase",background:"#f9fafb",borderBottom:"1px solid "+BORDER}}>{h}</th>)}</tr></thead>
                <tbody>
                  {prosj.map(p=>(
                    <tr key={p.id}>
                      <td style={{padding:"13px 16px",borderBottom:"1px solid "+BORDER}}>
                        <div style={{fontWeight:600,color:TEXT}}>{p.name}</div>
                        <div style={{fontSize:11,color:LIGHT,marginTop:2}}>{p.dato}</div>
                      </td>
                      <td style={{padding:"13px 16px",borderBottom:"1px solid "+BORDER,color:MUTED}}>{p.kommune||"--"}</td>
                      <td style={{padding:"13px 16px",borderBottom:"1px solid "+BORDER,fontWeight:700,color:BLUE}}>{p.bra} m</td>
                      <td style={{padding:"13px 16px",borderBottom:"1px solid "+BORDER,fontWeight:700,color:AMBER}}>{p.bya} m</td>
                      <td style={{padding:"13px 16px",borderBottom:"1px solid "+BORDER,fontWeight:700,color:p.ugrad<=30?GREEN:p.ugrad<=50?AMBER:RED}}>{p.ugrad?p.ugrad+"%":"--"}</td>
                      <td style={{padding:"13px 16px",borderBottom:"1px solid "+BORDER}}>
                        <select value={p.status} onChange={e=>setProsj(prev=>prev.map(x=>x.id===p.id?{...x,status:e.target.value}:x))} style={{padding:"4px 8px",border:"1px solid "+BORDER,borderRadius:6,fontSize:12,background:"#fafbfc",color:TEXT}}>
                          {["Utkast","Sendt","Godkjent"].map(st=><option key={st}>{st}</option>)}
                        </select>
                      </td>
                      <td style={{padding:"13px 10px",borderBottom:"1px solid "+BORDER,textAlign:"center"}}>
                        <button onClick={()=>setProsj(prev=>prev.filter(x=>x.id!==p.id))} style={{background:"none",border:"none",cursor:"pointer",color:LIGHT,fontSize:16,padding:0}}>x</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  function PageChat() {
    return (
      <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 130px)",minHeight:400}}>
        <div style={{marginBottom:16}}>
          <div style={{fontSize:20,fontWeight:800,color:TEXT,letterSpacing:"-0.4px",marginBottom:2}}>Hamim AI</div>
          <div style={{fontSize:13,color:MUTED}}>AI-assistent for byggbransjen. Spor om BRA, BYA, regelverk og prosjekter.</div>
        </div>
        <div style={{flex:1,display:"flex",flexDirection:"column",background:WHITE,borderRadius:12,border:"1px solid "+BORDER,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",overflow:"hidden"}}>
          <div style={{flex:1,overflowY:"auto",padding:20,display:"flex",flexDirection:"column",gap:14}}>
            {msgs.map((m,i)=>(
              <div key={i} style={{display:"flex",flexDirection:m.r==="u"?"row-reverse":"row",gap:10,alignItems:"flex-start"}}>
                {m.r==="a"&&<div style={{width:30,height:30,borderRadius:8,background:"linear-gradient(135deg,"+BLUE+","+PURPLE+")",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:WHITE}}>H</div>}
                <div style={{maxWidth:"76%",background:m.r==="u"?BLUE:"#f7f9fb",color:m.r==="u"?WHITE:TEXT,borderRadius:m.r==="u"?"12px 12px 2px 12px":"12px 12px 12px 2px",padding:"11px 15px",fontSize:13,lineHeight:1.75,border:m.r==="u"?"none":"1px solid "+BORDER,whiteSpace:"pre-wrap"}}>{m.t}</div>
              </div>
            ))}
            {cload&&(
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <div style={{width:30,height:30,borderRadius:8,background:"linear-gradient(135deg,"+BLUE+","+PURPLE+")",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:WHITE}}>H</div>
                <div style={{background:"#f7f9fb",border:"1px solid "+BORDER,borderRadius:"12px 12px 12px 2px",padding:"11px 15px",display:"flex",gap:5,alignItems:"center"}}>
                  {[0,1,2].map(i=><div key={i} style={{width:7,height:7,borderRadius:"50%",background:BLUE,animation:"dot 1.2s "+i*0.2+"s infinite ease-in-out"}}/>)}
                  <style>{"@keyframes dot{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1)}}"}</style>
                </div>
              </div>
            )}
            <div ref={chatEnd}/>
          </div>
          <div style={{padding:"8px 16px",borderTop:"1px solid "+BORDER,display:"flex",gap:6,overflowX:"auto",background:"#fafbfc"}}>
            {["Hva er BRA?","Forklar U-grad","Hva er maks BYA?","Analyser prosjektet mitt"].map(q=>(
              <button key={q} onClick={()=>setCi(q)} style={{whiteSpace:"nowrap",padding:"5px 12px",background:WHITE,border:"1px solid "+BORDER,borderRadius:20,fontSize:11,color:MUTED,cursor:"pointer",flexShrink:0}}>{q}</button>
            ))}
          </div>
          <div style={{padding:"12px 16px",borderTop:"1px solid "+BORDER,display:"flex",gap:10,background:WHITE}}>
            <input value={ci} onChange={e=>setCi(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&ci.trim()){const m=ci.trim();setCi("");askHamim(m);}}}
              placeholder="Still et sporsmal til Hamim..." style={{flex:1,padding:"10px 14px",border:"1px solid "+BORDER,borderRadius:8,fontSize:13,background:"#fafbfc",color:TEXT,outline:"none"}}/>
            <Btn label="Send" onClick={()=>{if(ci.trim()){const m=ci.trim();setCi("");askHamim(m);}}} disabled={!ci.trim()||cload} primary small/>
          </div>
        </div>
      </div>
    );
  }

  const PAGES = {dash:<PageDash/>,bra:<PageBRA/>,bya:<PageBYA/>,ugrad:<PageUgrad/>,kommune:<PageKommune/>,regler:<PageRegler/>,prosj:<PageProsj/>,chat:<PageChat/>};

  // ── Sidebar ─────────────────────────────────────────────
  function SideNav() {
    return (
      <div style={{display:"flex",flexDirection:"column",height:"100%",background:WHITE,borderRight:"1px solid "+BORDER}}>
        <div style={{padding:"20px 18px 16px",borderBottom:"1px solid "+BORDER}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:34,height:34,borderRadius:9,background:"linear-gradient(135deg,"+BLUE+",#1d4ed8)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,fontWeight:800,color:WHITE,flexShrink:0}}>B</div>
            <div><div style={{fontSize:13,fontWeight:700,color:TEXT}}>ByggKalk Pro</div></div>
          </div>
        </div>
        <nav style={{flex:1,padding:"12px 10px",overflowY:"auto"}}>
          <div style={{fontSize:10,color:LIGHT,fontWeight:600,textTransform:"uppercase",letterSpacing:".06em",padding:"4px 10px 8px"}}>Meny</div>
          {NAV.map(({id,label})=>{
            const active=tab===id;
            return (
              <button key={id} onClick={()=>go(id)} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"9px 12px",borderRadius:9,border:"none",cursor:"pointer",marginBottom:2,background:active?BLUE_L:"transparent",color:active?BLUE:MUTED,fontWeight:active?600:400,fontSize:13,textAlign:"left",transition:"all .15s"}}>
                {label}
                {active&&<div style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:BLUE}}/>}
              </button>
            );
          })}
        </nav>
        <div style={{padding:"14px 16px",borderTop:"1px solid "+BORDER}}>
          {kVal&&<div style={{padding:"8px 12px",background:BLUE_L,borderRadius:8,fontSize:12,color:BLUE,fontWeight:500,marginBottom:8}}>{kVal}</div>}
          <button onClick={exportRep} style={{width:"100%",padding:"8px",background:"#f8fafc",border:"1px solid "+BORDER,borderRadius:8,color:MUTED,fontSize:12,cursor:"pointer",fontWeight:500}}>
            Eksporter rapport
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{display:"flex",fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",background:BG,minHeight:"100vh"}}>
      <style>{"*{box-sizing:border-box;margin:0;padding:0;}input:focus,select:focus{outline:2px solid "+BLUE+"25;}input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;}input[type=number]{-moz-appearance:textfield;}::-webkit-scrollbar{width:5px;height:5px;}::-webkit-scrollbar-thumb{background:#e5e7eb;border-radius:4px;}@media(max-width:860px){.deskside{display:none!important;}.hamBtn{display:flex!important;}}"}</style>

      {/* Desktop sidebar */}
      <div className="deskside" style={{width:210,flexShrink:0,height:"100vh",position:"sticky",top:0}}>
        <SideNav/>
      </div>

      {/* Mobile overlay */}
      {mob&&(
        <div style={{position:"fixed",inset:0,zIndex:50,display:"flex"}}>
          <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,.3)"}} onClick={()=>setMob(false)}/>
          <div style={{position:"relative",zIndex:1,width:210,height:"100vh"}}><SideNav/></div>
        </div>
      )}

      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",minWidth:0}}>
        {/* Topbar */}
        <div style={{background:WHITE,borderBottom:"1px solid "+BORDER,padding:"13px 22px",display:"flex",alignItems:"center",gap:14,position:"sticky",top:0,zIndex:10,boxShadow:"0 1px 2px rgba(0,0,0,0.04)"}}>
          <button className="hamBtn" onClick={()=>setMob(!mob)} style={{display:"none",background:"none",border:"none",cursor:"pointer",color:MUTED,padding:4,fontSize:20}}>☰</button>
          <div style={{fontSize:16,fontWeight:700,color:TEXT,flexShrink:0}}>{NAV.find(n=>n.id===tab)?.label}</div>
          <div style={{flex:1,maxWidth:300,position:"relative"}}>
            <input placeholder="Sok..." style={{width:"100%",padding:"7px 12px 7px 32px",border:"1px solid "+BORDER,borderRadius:9,fontSize:13,background:"#fafbfc",color:TEXT,outline:"none",boxSizing:"border-box"}}/>
            <span style={{position:"absolute",left:9,top:"50%",transform:"translateY(-50%)",color:LIGHT,fontSize:13}}>⌕</span>
          </div>
          <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
            <div style={{display:"flex",gap:6}}>
              {totBRA>0&&<Badge label={"BRA "+totBRA.toFixed(1)+" m"} col={BLUE}/>}
              {totBYA>0&&<Badge label={"BYA "+totBYA.toFixed(1)+" m"} col={AMBER}/>}
              {ugrad!==null&&<Badge label={"U "+ugrad.toFixed(1)+"%"} col={ugCol}/>}
            </div>
            <Btn label="+ Nytt prosjekt" onClick={()=>{setTab("prosj");setVisNy(true);}} primary small/>
            <div style={{width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,"+BLUE+","+PURPLE+")",display:"flex",alignItems:"center",justifyContent:"center",color:WHITE,fontSize:13,fontWeight:700,flexShrink:0,cursor:"pointer"}}>B</div>
          </div>
        </div>

        <main style={{flex:1,padding:"24px",overflowY:"auto"}}>
          {PAGES[tab]||<PageDash/>}
        </main>

        <div style={{padding:"10px 22px",borderTop:"1px solid "+BORDER,background:WHITE,fontSize:11,color:LIGHT,display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:4}}>
          <span>ByggKalk Pro  NS 3940:2023  TEK17  DiBK</span>
          <span>Alle beregninger er veiledende</span>
        </div>
      </div>
    </div>
  );
}