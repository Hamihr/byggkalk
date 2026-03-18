import { useState, useRef, useEffect, useCallback, memo, useMemo } from "react";

// ─────────────────────────────────────────────────────────
// ALL COMPONENTS ARE DEFINED AT MODULE LEVEL
// so they are never re-created on parent render.
// ─────────────────────────────────────────────────────────

const API_URL = "https://api.anthropic.com/v1/messages";
const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;
const AI_SYS = "Du er Hamim, AI-assistent for byggbransjen i Norge. Svar pa norsk. Ingen emojis. Ingen overskrifter med ###. Hjelp med BRA, BYA, u-grad, TEK17, NS 3940 og reguleringsplaner.";

let _ctr = 1;
const stableId = () => "r" + (_ctr++);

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
  {id:2,kat:"BRA-i",tittel:"Rom som inngaar i BRA-i",tekst:"Stue, kjokken, soverom, bad, toalett, gang, vaskerom, kontor og hobbyrom innenfor boenheten.",farge:"#3b82f6"},
  {id:3,kat:"BRA-i",tittel:"Hva regnes ikke med i BRA-i",tekst:"Areal med takhøyde under 1,9 m, apne balkonger, terrasser og rom utenfor boenheten.",farge:"#3b82f6"},
  {id:4,kat:"BRA-b",tittel:"Hva er BRA-b?",tekst:"BRA-b er areal i innglassede balkonger og terrasser tilhørende boenheten. Krever permanent innglassing og takhøyde 1,9 m.",farge:"#10b981"},
  {id:5,kat:"BRA-b",tittel:"Krav til innglasset balkong",tekst:"Permanent innglasset, takhøyde 1,9 m og direkte tilknyttet boenheten. Apne balkonger regnes ikke med.",farge:"#10b981"},
  {id:6,kat:"BRA-e",tittel:"Hva er BRA-e?",tekst:"BRA-e er areal utenfor selve boenheten men som tilhorer den. Eksempler: boder og lagerrom i kjeller forbeholdt boenheten.",farge:"#7c3aed"},
  {id:7,kat:"BRA-e",tittel:"Krav for BRA-e",tekst:"Rommet ma vaere lasbart og eksklusivt tilgjengelig for boenheten. Fellesarealer regnes ikke som BRA-e.",farge:"#7c3aed"},
  {id:8,kat:"BYA",tittel:"Hva er BYA?",tekst:"BYA er det arealet bygningen opptar pa bakkeplan sett ovenfra. Grunnlag for utnyttelsesgrad.",farge:"#f59e0b"},
  {id:9,kat:"BYA",tittel:"Hva regnes med i BYA",tekst:"Bygningens fotavtrykk, garasje, carport, anneks, bod og skur. Biloppstillingsplasser: 18 m per plass. Takutstikk over 1,0 m regnes med.",farge:"#f59e0b"},
  {id:10,kat:"BYA",tittel:"50%-regelen",tekst:"Apent overbygget areal som pergola og carport uten vegger regnes med 50% av arealet i BYA.",farge:"#f59e0b"},
  {id:11,kat:"U-grad",tittel:"Hva er utnyttelsesgrad?",tekst:"%-BYA = (BYA / tomteareal) x 100. Viser andelen av tomten som er bebygd.",farge:"#0891b2"},
  {id:12,kat:"U-grad",tittel:"Typiske grenser",tekst:"Eneboligomrader: 20-30%. Tettbygde omrader: 40-60%. Sjekk alltid reguleringsplanen.",farge:"#0891b2"},
  {id:13,kat:"Avstand",tittel:"Avstand til nabogrense",tekst:"Bygning kan plasseres inntil 4,0 m fra nabogrense. Mindre bygninger under 15 m kan plasseres 1,0 m fra grense.",farge:"#ef4444"},
  {id:14,kat:"TEK17",tittel:"Takhøyde krav",tekst:"Rom for varig opphold: takhøyde minst 2,4 m. Ved skrat tak: minst halvparten av rommet ma ha 2,4 m.",farge:"#6366f1"},
];

// ── Pure math helpers ────────────────────────────────────
const pf = v => parseFloat(v) || 0;
const roomNetto  = (l,b)        => pf(l)*pf(b);
const roomBrutto = (l,b,v)      => (pf(l)+(pf(v)/1000)*2) * (pf(b)+(pf(v)/1000)*2);
const byaBYA     = (l,b,v,type) => {
  const br = roomBrutto(l,b,v);
  const f  = (type==="Overbygd terrasse"||type==="Takoverbygg") ? 0.5 : 1;
  return { bya: br*f, netto: pf(l)*pf(b), f };
};

// ── Design tokens ────────────────────────────────────────
const BG="#f5f7fa", W="#ffffff", BOR="#e5e7eb";
const BL="#3b82f6", BLL="#eff6ff";
const TX="#1f2937", MU="#6b7280", LI="#9ca3af";
const GR="#10b981", RE="#ef4444", AM="#f59e0b", PU="#7c3aed";

const iStyle = {
  padding:"7px 10px", border:"1px solid "+BOR, borderRadius:7,
  fontSize:13, background:W, color:TX,
  width:"100%", boxSizing:"border-box", outline:"none",
};

// ════════════════════════════════════════════════════════
// ROW COMPONENTS — module-level so identity never changes
// ════════════════════════════════════════════════════════

const RoomRow = memo(function RoomRow({ id, type:initType, l:initL, b:initB, v:initV, types, col, onCommit, onDelete, canDelete }) {
  const [type, setType] = useState(initType);
  const [l, setL] = useState(initL);
  const [b, setB] = useState(initB);
  const [v, setV] = useState(initV);

  const commit = () => onCommit(id, type, l, b, v);

  const netto  = roomNetto(l, b);
  const brutto = roomBrutto(l, b, v);

  return (
    <div style={{display:"grid",gridTemplateColumns:"140px 1fr 1fr 80px 70px 70px 28px",gap:5,padding:"7px 14px",borderBottom:"1px solid "+BOR,alignItems:"center"}}>
      <select value={type} onChange={e=>{setType(e.target.value);onCommit(id,e.target.value,l,b,v);}}
        style={{padding:"4px 6px",border:"1px solid "+BOR,borderRadius:6,fontSize:12,background:"#fafbfc",color:TX,width:"100%"}}>
        {types.map(t=><option key={t}>{t}</option>)}
      </select>
      <input type="number" value={l} onChange={e=>setL(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="number" value={b} onChange={e=>setB(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="number" value={v} onChange={e=>setV(e.target.value)} onBlur={commit} placeholder="200" style={iStyle}/>
      <div style={{textAlign:"right",fontSize:13,fontWeight:600,color:netto>0?col:LI}}>{netto?netto.toFixed(2):"--"}</div>
      <div style={{textAlign:"right",fontSize:12,color:brutto>0?MU:LI}}>{brutto?brutto.toFixed(2):"--"}</div>
      <button onClick={()=>onDelete(id)} disabled={!canDelete}
        style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?LI:"#ddd",fontSize:16,padding:0,lineHeight:1}}>×</button>
    </div>
  );
});

const BYARow = memo(function BYARow({ id, type:initType, l:initL, b:initB, v:initV, onCommit, onDelete, canDelete }) {
  const [type, setType] = useState(initType);
  const [l, setL] = useState(initL);
  const [b, setB] = useState(initB);
  const [v, setV] = useState(initV);

  const commit = () => onCommit(id, type, l, b, v);
  const { bya, netto, f } = byaBYA(l, b, v, type);

  return (
    <div style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"7px 14px",borderBottom:"1px solid "+BOR,alignItems:"center"}}>
      <select value={type} onChange={e=>{setType(e.target.value);onCommit(id,e.target.value,l,b,v);}}
        style={{padding:"4px 6px",border:"1px solid "+BOR,borderRadius:6,fontSize:12,background:"#fafbfc",color:TX,width:"100%"}}>
        {BYA_T.map(t=><option key={t}>{t}</option>)}
      </select>
      <input type="number" value={l} onChange={e=>setL(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="number" value={b} onChange={e=>setB(e.target.value)} onBlur={commit} placeholder="0.00" style={iStyle}/>
      <input type="number" value={v} onChange={e=>setV(e.target.value)} onBlur={commit} placeholder="--"  style={iStyle}/>
      <div style={{textAlign:"right",fontSize:12,color:netto>0?MU:LI}}>{netto?netto.toFixed(2):"--"}</div>
      <div style={{textAlign:"right",fontSize:13,fontWeight:600,color:bya>0?AM:LI}}>
        {bya?bya.toFixed(2):"--"}
        {f<1&&bya?<span style={{fontSize:10,color:LI,display:"block"}}>50%</span>:null}
      </div>
      <button onClick={()=>onDelete(id)} disabled={!canDelete}
        style={{background:"none",border:"none",cursor:canDelete?"pointer":"default",color:canDelete?LI:"#ddd",fontSize:16,padding:0,lineHeight:1}}>×</button>
    </div>
  );
});

// ── Shared UI ────────────────────────────────────────────
function Card({children, p, style}) {
  return (
    <div style={{background:W,borderRadius:12,border:"1px solid "+BOR,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",padding:p||20,...(style||{})}}>
      {children}
    </div>
  );
}
function Badge({label, col}) {
  return (
    <span style={{padding:"3px 10px",background:col+"22",color:col,borderRadius:20,fontSize:11,fontWeight:600,display:"inline-block"}}>
      {label}
    </span>
  );
}
function Btn({label, onClick, primary, small, disabled}) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{padding:small?"6px 14px":"9px 18px",background:primary?BL:W,color:primary?W:BL,border:primary?"none":"1px solid "+BOR,borderRadius:8,fontSize:small?12:13,fontWeight:600,cursor:disabled?"not-allowed":"pointer",opacity:disabled?0.6:1,display:"inline-flex",alignItems:"center",gap:6}}>
      {label}
    </button>
  );
}
function KPI({label, value, sub, col}) {
  return (
    <Card p="18px 20px">
      <div style={{fontSize:10,color:MU,marginBottom:8,fontWeight:600,textTransform:"uppercase",letterSpacing:".05em"}}>{label}</div>
      <div style={{fontSize:26,fontWeight:800,color:TX,letterSpacing:"-1px",lineHeight:1}}>{value}</div>
      {sub && <div style={{fontSize:11,color:LI,marginTop:4}}>{sub}</div>}
    </Card>
  );
}

const RoomTable = memo(function RoomTable({rows, onCommit, onDelete, onAdd, types, col, label}) {
  const sumN = rows.reduce((s,r) => s + roomNetto(r.l, r.b), 0);
  const sumB = rows.reduce((s,r) => s + roomBrutto(r.l, r.b, r.v), 0);
  return (
    <div style={{background:W,borderRadius:12,border:"1px solid "+BOR,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",marginBottom:14,overflow:"hidden"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 18px",borderBottom:"1px solid "+BOR,background:"#fafbfc"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:10,height:10,borderRadius:"50%",background:col}}/>
          <span style={{fontSize:13,fontWeight:700,color:TX}}>{label}</span>
        </div>
        <div style={{fontSize:12,color:LI}}>
          Netto <b style={{color:col}}>{sumN.toFixed(2)}</b> m
          {" "}&nbsp;{" "}
          Brutto <b style={{color:MU}}>{sumB.toFixed(2)}</b> m
        </div>
      </div>
      {rows.length === 0 ? (
        <div style={{textAlign:"center",padding:"28px",color:LI,fontSize:13}}>
          <div style={{marginBottom:10}}>Ingen rom lagt til ennaa.</div>
          <Btn label="+ Legg til rom" onClick={onAdd} small/>
        </div>
      ) : (
        <div>
          <div style={{display:"grid",gridTemplateColumns:"140px 1fr 1fr 80px 70px 70px 28px",gap:5,padding:"6px 14px",background:"#f7f9fb",borderBottom:"1px solid "+BOR}}>
            {["Type","L (m)","B (m)","Vegg mm","Netto","Brutto",""].map((h,i) => (
              <div key={i} style={{fontSize:10,color:LI,fontWeight:700,textTransform:"uppercase"}}>{h}</div>
            ))}
          </div>
          {rows.map(r => (
            <RoomRow key={r.id} id={r.id} type={r.type} l={r.l} b={r.b} v={r.v}
              types={types} col={col} onCommit={onCommit} onDelete={onDelete} canDelete={rows.length > 1}/>
          ))}
          <div style={{padding:"9px 14px"}}>
            <button onClick={onAdd} style={{padding:"4px 12px",background:"none",border:"1px dashed "+col+"60",borderRadius:6,fontSize:12,color:col,cursor:"pointer",fontWeight:500}}>
              + Legg til rom
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

const BYATable = memo(function BYATable({rows, onCommit, onDelete, onAdd}) {
  const tot = rows.reduce((s,r) => s + byaBYA(r.l, r.b, r.v, r.type).bya, 0);
  return (
    <div style={{background:W,borderRadius:12,border:"1px solid "+BOR,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",overflow:"hidden",marginBottom:14}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"13px 18px",borderBottom:"1px solid "+BOR,background:"#fafbfc"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:10,height:10,borderRadius:"50%",background:AM}}/>
          <span style={{fontSize:13,fontWeight:700,color:TX}}>Bygningsdeler</span>
        </div>
        <span style={{fontSize:12,color:LI}}>BYA: <b style={{color:AM}}>{tot.toFixed(2)} m</b></span>
      </div>
      {rows.length === 0 ? (
        <div style={{textAlign:"center",padding:"28px",color:LI,fontSize:13}}>
          <div style={{marginBottom:10}}>Ingen bygningsdeler ennaa.</div>
          <Btn label="+ Legg til" onClick={onAdd} small/>
        </div>
      ) : (
        <div>
          <div style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"6px 14px",background:"#f7f9fb",borderBottom:"1px solid "+BOR}}>
            {["Type","L (m)","B (m)","Vegg mm","Netto","BYA m",""].map((h,i) => (
              <div key={i} style={{fontSize:10,color:LI,fontWeight:700,textTransform:"uppercase"}}>{h}</div>
            ))}
          </div>
          {rows.map(r => (
            <BYARow key={r.id} id={r.id} type={r.type} l={r.l} b={r.b} v={r.v}
              onCommit={onCommit} onDelete={onDelete} canDelete={rows.length > 1}/>
          ))}
          <div style={{padding:"9px 14px"}}>
            <button onClick={onAdd} style={{padding:"4px 12px",background:"none",border:"1px dashed "+AM+"60",borderRadius:6,fontSize:12,color:AM,cursor:"pointer",fontWeight:500}}>
              + Legg til
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

const NAV=[{id:"dash",label:"Dashboard"},{id:"bra",label:"BRA"},{id:"bya",label:"BYA"},{id:"ugrad",label:"U-grad"},{id:"kommune",label:"Kommune"},{id:"regler",label:"Regelverk"},{id:"chat",label:"Hamim AI"}];

// ════════════════════════════════════════════════════════
// MODULE-LEVEL PAGE COMPONENTS
// Each owns its own local input state so parent re-renders
// never cause remount or focus loss.
// ════════════════════════════════════════════════════════

// ── Kommune Page ─────────────────────────────────────────
const PageKommune = memo(function PageKommune({ kVal, onSelectKommune, kInfo, kLoad }) {
  // Local search state — typing never leaves this component
  const [q, setQ] = useState("");
  const inputRef = useRef(null);

  const groups = useMemo(() => {
    return Object.entries(FYLKER).map(([f, ks]) => ({
      f,
      ks: ks.filter(k => !q || k.toLowerCase().includes(q.toLowerCase()) || f.toLowerCase().includes(q.toLowerCase()))
    })).filter(g => g.ks.length > 0);
  }, [q]);

  const handleSelect = useCallback((k) => {
    setQ(k);
    onSelectKommune(k);
  }, [onSelectKommune]);

  return (
    <div>
      <div style={{marginBottom:20}}>
        <div style={{fontSize:20,fontWeight:800,color:TX,letterSpacing:"-0.4px",marginBottom:2}}>Kommune</div>
        <div style={{fontSize:13,color:MU}}>Velg kommune for a se typiske reguleringsbestemmelser.</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"260px 1fr",gap:16,alignItems:"start"}}>
        <div>
          <Card p="14px">
            <input
              ref={inputRef}
              type="text"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Sok kommune eller fylke..."
              style={{width:"100%",padding:"8px 12px",border:"1px solid "+BOR,borderRadius:8,fontSize:13,background:W,color:TX,outline:"none",boxSizing:"border-box",marginBottom:10}}
            />
            <div style={{border:"1px solid "+BOR,borderRadius:8,overflow:"hidden",maxHeight:360,overflowY:"auto"}}>
              {groups.map(({f, ks}) => (
                <div key={f}>
                  <div style={{padding:"5px 12px",fontSize:10,fontWeight:700,color:LI,background:"#f7f9fb",textTransform:"uppercase",letterSpacing:".05em",borderBottom:"1px solid "+BOR,position:"sticky",top:0}}>{f}</div>
                  {ks.map(k => (
                    <div key={k}
                      onClick={() => handleSelect(k)}
                      style={{padding:"8px 14px",fontSize:13,cursor:"pointer",borderBottom:"1px solid "+BOR,background:kVal===k?BLL:W,color:kVal===k?BL:TX,fontWeight:kVal===k?600:400}}
                      onMouseEnter={e => { if (kVal!==k) e.currentTarget.style.background="#f7f9fb"; }}
                      onMouseLeave={e => { if (kVal!==k) e.currentTarget.style.background=W; }}>
                      {k}
                    </div>
                  ))}
                </div>
              ))}
              {groups.length === 0 && <div style={{padding:14,fontSize:12,color:LI}}>Ingen treff</div>}
            </div>
          </Card>
          {kVal && (
            <div style={{marginTop:12,padding:"12px 16px",background:BLL,border:"1px solid #bfdbfe",borderRadius:10}}>
              <div style={{fontSize:13,fontWeight:700,color:BL,marginBottom:8}}>{kVal} er valgt</div>
              <a href="https://arealplaner.no" target="_blank" rel="noreferrer" style={{fontSize:12,color:BL,display:"block"}}>Arealplaner.no</a>
            </div>
          )}
        </div>
        <Card>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14,paddingBottom:12,borderBottom:"1px solid "+BOR}}>
            <div style={{width:32,height:32,borderRadius:8,background:"linear-gradient(135deg,"+BL+","+PU+")",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:W,flexShrink:0}}>H</div>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:TX}}>Reguleringsinfo — Hamim</div>
              <div style={{fontSize:11,color:LI}}>Basert pa typiske bestemmelser</div>
            </div>
          </div>
          {kLoad && <div style={{fontSize:13,color:LI,padding:"20px 0"}}>Henter info for {kVal}...</div>}
          {!kLoad && kInfo && <div style={{fontSize:13,color:MU,lineHeight:1.85,whiteSpace:"pre-wrap"}}>{kInfo}</div>}
          {!kLoad && !kInfo && <div style={{padding:"32px",textAlign:"center",color:LI,fontSize:13}}>Velg en kommune for a se reguleringsbestemmelser.</div>}
        </Card>
      </div>
    </div>
  );
});

// ── Regelverk Page ───────────────────────────────────────
const PageRegler = memo(function PageRegler() {
  // Local search + filter state — completely isolated
  const [q, setQ] = useState("");
  const [kat, setKat] = useState("Alle");
  const inputRef = useRef(null);
  const kats = ["Alle","BRA-i","BRA-b","BRA-e","BYA","U-grad","Avstand","TEK17"];

  const filtered = useMemo(() => {
    return REGLER.filter(r =>
      (kat === "Alle" || r.kat === kat) &&
      (!q || r.tittel.toLowerCase().includes(q.toLowerCase()) || r.tekst.toLowerCase().includes(q.toLowerCase()))
    );
  }, [q, kat]);

  return (
    <div>
      <div style={{marginBottom:20}}>
        <div style={{fontSize:20,fontWeight:800,color:TX,letterSpacing:"-0.4px",marginBottom:2}}>Regelverk</div>
        <div style={{fontSize:13,color:MU}}>Sok i byggeregler og normer.</div>
      </div>
      <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap",alignItems:"center"}}>
        <input
          ref={inputRef}
          type="text"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Sok i regelverk..."
          style={{flex:1,minWidth:180,padding:"9px 14px",border:"1px solid "+BOR,borderRadius:9,fontSize:13,background:W,color:TX,outline:"none",boxSizing:"border-box"}}
        />
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {kats.map(k => (
            <button key={k} onClick={() => setKat(k)}
              style={{padding:"7px 13px",borderRadius:8,border:"1px solid "+(kat===k?BL:BOR),background:kat===k?BLL:W,color:kat===k?BL:MU,fontSize:12,cursor:"pointer",fontWeight:kat===k?600:400}}>
              {k}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0
        ? <div style={{textAlign:"center",padding:"40px",color:LI,fontSize:13}}>Ingen resultater.</div>
        : (
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:12}}>
            {filtered.map(r => (
              <div key={r.id} style={{background:W,borderRadius:12,border:"1px solid "+BOR,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",padding:"18px 18px 16px",borderLeft:"3px solid "+r.farge}}>
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:10,marginBottom:8}}>
                  <div style={{fontSize:13,fontWeight:700,color:TX}}>{r.tittel}</div>
                  <Badge label={r.kat} col={r.farge}/>
                </div>
                <div style={{fontSize:13,color:MU,lineHeight:1.7}}>{r.tekst}</div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
});

// ── Chat Messages List (memoized separately from input) ──
const ChatMessages = memo(function ChatMessages({ msgs, cload }) {
  const chatEnd = useRef(null);
  useEffect(() => { chatEnd.current?.scrollIntoView({behavior:"smooth"}); }, [msgs, cload]);

  return (
    <div style={{flex:1,overflowY:"auto",padding:20,display:"flex",flexDirection:"column",gap:14}}>
      {msgs.map((m, i) => (
        <div key={i} style={{display:"flex",flexDirection:m.r==="u"?"row-reverse":"row",gap:10,alignItems:"flex-start"}}>
          {m.r === "a" && (
            <div style={{width:32,height:32,borderRadius:9,background:"linear-gradient(135deg,"+BL+","+PU+")",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:W}}>H</div>
          )}
          <div style={{maxWidth:"76%",background:m.r==="u"?BL:"#f7f9fb",color:m.r==="u"?W:TX,borderRadius:m.r==="u"?"12px 12px 2px 12px":"12px 12px 12px 2px",padding:"11px 15px",fontSize:13,lineHeight:1.75,border:m.r==="u"?"none":"1px solid "+BOR,whiteSpace:"pre-wrap"}}>
            {m.t}
          </div>
        </div>
      ))}
      {cload && (
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <div style={{width:32,height:32,borderRadius:9,background:"linear-gradient(135deg,"+BL+","+PU+")",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:W}}>H</div>
          <div style={{background:"#f7f9fb",border:"1px solid "+BOR,borderRadius:"12px 12px 12px 2px",padding:"11px 15px",display:"flex",gap:5,alignItems:"center"}}>
            {[0,1,2].map(i => <div key={i} style={{width:7,height:7,borderRadius:"50%",background:BL,animation:"dot 1.2s "+i*0.2+"s infinite ease-in-out"}}/>)}
            <style>{"@keyframes dot{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1)}}"}</style>
          </div>
        </div>
      )}
      <div ref={chatEnd}/>
    </div>
  );
});

// ── Chat Input Bar (isolated from message list) ──────────
const ChatInputBar = memo(function ChatInputBar({ onSend, cload }) {
  // Local input state — typing never triggers parent re-render
  const [input, setInput] = useState("");
  const inputRef = useRef(null);

  const send = useCallback(() => {
    const txt = input.trim();
    if (!txt || cload) return;
    onSend(txt);
    setInput("");
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [input, cload, onSend]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }, [send]);

  const handleSuggestion = useCallback((q) => {
    setInput(q);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const suggestions = ["Hva betyr BRA-i?","Hvordan regnes BYA?","Hva er maks U-grad?","Hvordan leser jeg reguleringsplanen?"];

  return (
    <>
      <div style={{padding:"8px 16px",borderTop:"1px solid "+BOR,display:"flex",gap:6,overflowX:"auto",background:"#fafbfc"}}>
        {suggestions.map(q => (
          <button key={q} onClick={() => handleSuggestion(q)}
            style={{whiteSpace:"nowrap",padding:"5px 12px",background:W,border:"1px solid "+BOR,borderRadius:20,fontSize:11,color:MU,cursor:"pointer",flexShrink:0}}>
            {q}
          </button>
        ))}
      </div>
      <div style={{padding:"12px 16px",borderTop:"1px solid "+BOR,display:"flex",gap:10,background:W}}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Spor Hamim om BRA, BYA, U-grad eller reguleringsplan..."
          style={{flex:1,padding:"10px 14px",border:"1px solid "+BOR,borderRadius:8,fontSize:13,background:"#fafbfc",color:TX,outline:"none"}}
        />
        <Btn label="Send" onClick={send} disabled={!input.trim() || cload} primary small/>
      </div>
    </>
  );
});

// ── Chat Page (composes messages + input) ────────────────
const PageChat = memo(function PageChat({ msgs, onSend, cload }) {
  return (
    <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 130px)",minHeight:500}}>
      <div style={{marginBottom:16}}>
        <div style={{fontSize:20,fontWeight:800,color:TX,letterSpacing:"-0.4px",marginBottom:2}}>Hamim AI</div>
        <div style={{fontSize:13,color:MU}}>AI-assistent for byggbransjen.</div>
      </div>
      <div style={{flex:1,display:"flex",flexDirection:"column",background:W,borderRadius:12,border:"1px solid "+BOR,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",overflow:"hidden"}}>
        <ChatMessages msgs={msgs} cload={cload}/>
        <ChatInputBar onSend={onSend} cload={cload}/>
      </div>
    </div>
  );
});

// ── Dashboard Page ───────────────────────────────────────
const PageDash = memo(function PageDash({ totBRA, totBYA, ugrad, ugCol, ugOk, kVal, onGo }) {
  const shortcuts = [
    {id:"bra",label:"BRA Kalkulator",sub:"Beregn bruksareal",col:BL},
    {id:"bya",label:"BYA Kalkulator",sub:"Beregn bebygd areal",col:AM},
    {id:"ugrad",label:"U-grad",sub:"Kontroller utnyttelsesgrad",col:GR},
    {id:"kommune",label:"Kommune",sub:"Se reguleringsbestemmelser",col:PU},
    {id:"regler",label:"Regelverk",sub:"TEK17 og NS 3940",col:"#0891b2"},
    {id:"chat",label:"Hamim AI",sub:"Still sporsmal om bygg",col:"#6366f1"},
  ];
  return (
    <div>
      <div style={{marginBottom:24}}>
        <div style={{fontSize:22,fontWeight:800,color:TX,letterSpacing:"-0.5px",marginBottom:4}}>Dashboard</div>
        <div style={{fontSize:13,color:MU}}>Oversikt over dine beregninger og verktoy.</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:24}}>
        <KPI label="Total BRA" value={totBRA>0?totBRA.toFixed(1)+" m":"--"} sub="Netto bruksareal" col={BL}/>
        <KPI label="Total BYA" value={totBYA>0?totBYA.toFixed(1)+" m":"--"} sub="Bebygd areal" col={AM}/>
        <KPI label="U-grad" value={ugrad!==null?ugrad.toFixed(1)+"%":"--"} sub={ugOk===true?"Innenfor plan":ugOk===false?"Overskrider plan":"Ikke beregnet"} col={ugCol}/>
        <KPI label="Kommune" value={kVal||"--"} sub={kVal?"Valgt":"Ikke valgt"} col={PU}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:14}}>
        {shortcuts.map(s => (
          <div key={s.id} onClick={() => onGo(s.id)} style={{background:W,borderRadius:12,border:"1px solid "+BOR,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",padding:"18px 20px",cursor:"pointer",display:"flex",alignItems:"center",gap:14}}
            onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 12px rgba(0,0,0,0.1)"}
            onMouseLeave={e=>e.currentTarget.style.boxShadow="0 1px 3px rgba(0,0,0,0.05)"}>
            <div style={{width:40,height:40,borderRadius:10,background:s.col+"18",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><div style={{width:16,height:16,borderRadius:4,background:s.col}}/></div>
            <div><div style={{fontSize:14,fontWeight:700,color:TX,marginBottom:2}}>{s.label}</div><div style={{fontSize:12,color:MU}}>{s.sub}</div></div>
            <div style={{marginLeft:"auto",color:LI,fontSize:18}}>→</div>
          </div>
        ))}
      </div>
    </div>
  );
});

// ── BRA Page ─────────────────────────────────────────────
const PageBRA = memo(function PageBRA({ rI, rB, rE, totBRA, totBRAi, totBRAb, totBRAe, commitRI, commitRB, commitRE, deleteRI, deleteRB, deleteRE, addRI, addRB, addRE, onGo }) {
  return (
    <div>
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}>
        <div><div style={{fontSize:20,fontWeight:800,color:TX,letterSpacing:"-0.4px",marginBottom:2}}>BRA — Bruksareal</div><div style={{fontSize:13,color:MU}}>Lengde x bredde per rom. Veggtykkelse i mm. Beregnes ved utfylling av felt.</div></div>
        <Btn label="Neste: BYA" onClick={() => onGo("bya")} primary small/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12,marginBottom:20}}>
        <KPI label="Totalt BRA" value={totBRA.toFixed(2)+" m"} sub="netto" col={BL}/>
        <KPI label="BRA-i" value={totBRAi.toFixed(2)+" m"} sub="internt" col="#1d4ed8"/>
        <KPI label="BRA-b" value={totBRAb.toFixed(2)+" m"} sub="balkong" col={GR}/>
        <KPI label="BRA-e" value={totBRAe.toFixed(2)+" m"} sub="eksternt" col={PU}/>
      </div>
      <RoomTable rows={rI} onCommit={commitRI} onDelete={deleteRI} onAdd={addRI} types={ROM_I} col="#1d4ed8" label="BRA-i  —  Internt bruksareal"/>
      <RoomTable rows={rB} onCommit={commitRB} onDelete={deleteRB} onAdd={addRB} types={ROM_B} col={GR} label="BRA-b  —  Innglasset balkong og terrasse"/>
      <RoomTable rows={rE} onCommit={commitRE} onDelete={deleteRE} onAdd={addRE} types={ROM_E} col={PU} label="BRA-e  —  Eksternt bruksareal"/>
      <div style={{background:BLL,border:"1px solid #bfdbfe",borderRadius:12,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <div><div style={{fontSize:10,color:BL,textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BRA netto</div><div style={{fontSize:34,fontWeight:800,color:TX,letterSpacing:"-2px",lineHeight:1}}>{totBRA.toFixed(2)} <span style={{fontSize:14,fontWeight:400,color:LI}}>m</span></div></div>
        <Btn label="Neste: BYA" onClick={() => onGo("bya")} primary small/>
      </div>
    </div>
  );
});

// ── BYA Page ─────────────────────────────────────────────
const PageBYA = memo(function PageBYA({ bya, totBYA, commitBYA, deleteBYA, addBYA, onGo }) {
  return (
    <div>
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:20,flexWrap:"wrap",gap:10}}>
        <div><div style={{fontSize:20,fontWeight:800,color:TX,letterSpacing:"-0.4px",marginBottom:2}}>BYA — Bebygd areal</div><div style={{fontSize:13,color:MU}}>Utvendige mal per bygningsdel. Veggtykkelse (mm) for innvendige mal.</div></div>
        <Btn label="Neste: U-grad" onClick={() => onGo("ugrad")} primary small/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12,marginBottom:20}}>
        <KPI label="Totalt BYA" value={totBYA.toFixed(2)+" m"} sub="bebygd areal" col={AM}/>
        <KPI label="Bygningsdeler" value={bya.length} col={MU}/>
      </div>
      <BYATable rows={bya} onCommit={commitBYA} onDelete={deleteBYA} onAdd={addBYA}/>
      <div style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:12,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <div><div style={{fontSize:10,color:"#92400e",textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BYA</div><div style={{fontSize:34,fontWeight:800,color:TX,letterSpacing:"-2px",lineHeight:1}}>{totBYA.toFixed(2)} <span style={{fontSize:14,fontWeight:400,color:LI}}>m</span></div></div>
        <Btn label="Neste: U-grad" onClick={() => onGo("ugrad")} primary small/>
      </div>
    </div>
  );
});

// ── U-grad Page ──────────────────────────────────────────
const PageUgrad = memo(function PageUgrad({ tomte, setTomte, ugType, setUgType, ugMan, setUgMan, ugMaks, setUgMaks, totBYA, totBRA, ugrad, ugCol, ugOk, ugMaksN, ugAreal, ugTomt, onGo }) {
  return (
    <div>
      <div style={{marginBottom:20}}><div style={{fontSize:20,fontWeight:800,color:TX,letterSpacing:"-0.4px",marginBottom:2}}>Utnyttelsesgrad</div><div style={{fontSize:13,color:MU}}>U-grad = (arealgrunnlag / tomteareal) x 100</div></div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:16,alignItems:"start"}}>
        <div>
          <Card style={{marginBottom:14}}>
            <div style={{fontSize:13,fontWeight:700,color:TX,marginBottom:16,paddingBottom:12,borderBottom:"1px solid "+BOR}}>Inndata</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
              <div>
                <div style={{fontSize:12,color:MU,marginBottom:6,fontWeight:500}}>Tomteareal</div>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <input type="number" value={tomte} onChange={e => setTomte(e.target.value)} placeholder="600" style={{padding:"8px 12px",border:"1px solid "+BOR,borderRadius:8,fontSize:13,background:W,color:TX,width:"100%",boxSizing:"border-box",outline:"none"}}/>
                  <span style={{fontSize:12,color:LI,whiteSpace:"nowrap"}}>m</span>
                </div>
              </div>
              <div>
                <div style={{fontSize:12,color:MU,marginBottom:6,fontWeight:500}}>Maks tillatt U-grad (reguleringsplan)</div>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <input type="number" value={ugMaks} onChange={e => setUgMaks(e.target.value)} placeholder="30" style={{padding:"8px 12px",border:"1px solid "+BOR,borderRadius:8,fontSize:13,background:W,color:TX,width:"100%",boxSizing:"border-box",outline:"none"}}/>
                  <span style={{fontSize:12,color:LI,whiteSpace:"nowrap"}}>%</span>
                </div>
              </div>
            </div>
            <div style={{marginBottom:16}}>
              <div style={{fontSize:12,color:MU,marginBottom:6,fontWeight:500}}>Arealgrunnlag</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
                {[{v:"bya",l:"BYA ("+totBYA.toFixed(1)+" m)"},{v:"bra",l:"BRA ("+totBRA.toFixed(1)+" m)"},{v:"manuelt",l:"Manuelt"}].map(o => (
                  <button key={o.v} onClick={() => setUgType(o.v)} style={{padding:"6px 12px",borderRadius:7,border:"1px solid "+(ugType===o.v?BL:BOR),background:ugType===o.v?BLL:"#fafbfc",color:ugType===o.v?BL:MU,fontSize:12,cursor:"pointer",fontWeight:ugType===o.v?600:400}}>{o.l}</button>
                ))}
              </div>
              {ugType==="manuelt" && (
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <input type="number" value={ugMan} onChange={e => setUgMan(e.target.value)} placeholder="Skriv inn areal" style={{padding:"8px 12px",border:"1px solid "+BOR,borderRadius:8,fontSize:13,background:W,color:TX,width:"100%",boxSizing:"border-box",outline:"none"}}/>
                  <span style={{fontSize:12,color:LI}}>m</span>
                </div>
              )}
            </div>
            {ugrad!==null && (
              <>
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:16}}>
                  {[{l:"Tomteareal",v:ugTomt+" m"},{l:"Arealgrunnlag",v:ugAreal.toFixed(1)+" m"},{l:"Faktisk U-grad",v:ugrad.toFixed(1)+"%",c:ugCol,big:true}].map(({l,v,c,big}) => (
                    <div key={l} style={{padding:"12px",background:"#fafbfc",borderRadius:8,border:"1px solid "+BOR,textAlign:"center"}}>
                      <div style={{fontSize:10,color:LI,marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>{l}</div>
                      <div style={{fontSize:big?22:14,fontWeight:700,color:c||TX,letterSpacing:"-.5px"}}>{v}</div>
                    </div>
                  ))}
                </div>
                {ugMaksN>0 && (
                  <div style={{padding:"16px",borderRadius:10,border:"2px solid "+(ugOk?GR:RE),background:ugOk?"#f0fdf4":"#fef2f2",marginBottom:16}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
                      <div>
                        <div style={{fontSize:13,fontWeight:700,color:ugOk?GR:RE,marginBottom:4}}>{ugOk?"Innenfor reguleringsplan":"Overskrider reguleringsplan"}</div>
                        <div style={{fontSize:12,color:MU}}>{ugOk?"Faktisk U-grad "+ugrad.toFixed(1)+"% er under maks tillatt "+ugMaksN+"%.":"Faktisk U-grad "+ugrad.toFixed(1)+"% overskrider maks tillatt "+ugMaksN+"% med "+(ugrad-ugMaksN).toFixed(1)+" pp."}</div>
                      </div>
                      <div style={{fontSize:28,fontWeight:800,color:ugOk?GR:RE}}>{ugrad.toFixed(1)}%</div>
                    </div>
                  </div>
                )}
                <div style={{marginBottom:6,display:"flex",justifyContent:"space-between",fontSize:11,color:LI}}>
                  <span>0%</span>{ugMaksN>0 && <span style={{color:ugOk?GR:RE}}>Maks: {ugMaksN}%</span>}<span>100%</span>
                </div>
                <div style={{background:"#f0f2f5",borderRadius:20,height:16,position:"relative",overflow:"hidden",marginBottom:14}}>
                  <div style={{position:"absolute",left:0,top:0,height:"100%",width:Math.min(ugrad,100)+"%",background:ugCol,borderRadius:20,transition:"width .5s"}}/>
                  {ugMaksN>0 && <div style={{position:"absolute",left:Math.min(ugMaksN,100)+"%",top:0,height:"100%",width:3,background:ugOk?GR:RE,opacity:.8}}/>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:16,padding:"14px",background:"#fafbfc",borderRadius:10,border:"1px solid "+BOR}}>
                  <svg width="86" height="86" viewBox="0 0 36 36" style={{flexShrink:0}}>
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#e5e7eb" strokeWidth="4"/>
                    <circle cx="18" cy="18" r="14" fill="none" stroke={ugCol} strokeWidth="4" strokeDasharray={Math.min(ugrad/100*87.96,87.96).toFixed(1)+" 87.96"} strokeDashoffset="21.99" strokeLinecap="round"/>
                    <text x="18" y="16" textAnchor="middle" fontSize="5.5" fontWeight="700" fill={ugCol}>{ugrad.toFixed(0)}%</text>
                    <text x="18" y="22" textAnchor="middle" fontSize="3" fill={LI}>U-grad</text>
                  </svg>
                  <div>
                    <div style={{fontSize:14,fontWeight:700,color:ugCol,marginBottom:4}}>{ugOk===true?"Innenfor reguleringsplan":ugOk===false?"Overskrider reguleringsplan":ugrad<=30?"Lav":ugrad<=50?"Moderat":"Hoy utnyttelsesgrad"}</div>
                    {ugMaksN===0 && <div style={{fontSize:12,color:MU}}>Legg inn maks tillatt U-grad for a kontrollere mot reguleringsplan.</div>}
                  </div>
                </div>
              </>
            )}
            {!ugTomt && <div style={{padding:"10px 0",fontSize:13,color:LI}}>Fyll inn tomteareal for a beregne U-grad.</div>}
          </Card>
          <div style={{padding:"10px 14px",background:"#fffbeb",border:"1px solid #fde68a",borderRadius:8,fontSize:12,color:"#92400e"}}>Beregningen er veiledende og ma kontrolleres mot gjeldende reguleringsplan.</div>
        </div>
        <Card>
          <div style={{fontSize:12,fontWeight:700,color:TX,marginBottom:10}}>Spor Hamim</div>
          {["Er dette innenfor reguleringsplan?","Hva er maks U-grad?","Hva skjer ved overskridelse?"].map(q => (
            <button key={q} onClick={() => onGo("chat")} style={{display:"block",width:"100%",marginBottom:6,padding:"9px 12px",background:BLL,border:"1px solid #bfdbfe",borderRadius:8,fontSize:12,color:BL,cursor:"pointer",textAlign:"left",fontWeight:500}}>{q}</button>
          ))}
        </Card>
      </div>
    </div>
  );
});

// ════════════════════════════════════════════════════════
// APP — thin orchestrator, no page components defined here
// ════════════════════════════════════════════════════════
export default function App(){
  const [tab,setTab]=useState("dash");
  const [mob,setMob]=useState(false);

  const [rI,setRI]=useState([]);
  const [rB,setRB]=useState([]);
  const [rE,setRE]=useState([]);
  const [bya,setBya]=useState([]);

  const [tomte,setTomte]=useState("");
  const [ugType,setUgType]=useState("bya");
  const [ugMan,setUgMan]=useState("");
  const [ugMaks,setUgMaks]=useState("");

  const [kVal,setKVal]=useState(null);
  const [kInfo,setKInfo]=useState(null);
  const [kLoad,setKLoad]=useState(false);

  const [msgs,setMsgs]=useState([{r:"a",t:"Hei, jeg er Hamim. Jeg hjelper deg med BRA, BYA, u-grad og byggeregler. Hva lurer du pa?"}]);
  const [cload,setCload]=useState(false);

  // Derived totals
  const totBRAi = rI.reduce((s,r)=>s+roomNetto(r.l,r.b),0);
  const totBRAb = rB.reduce((s,r)=>s+roomNetto(r.l,r.b),0);
  const totBRAe = rE.reduce((s,r)=>s+roomNetto(r.l,r.b),0);
  const totBRA  = totBRAi+totBRAb+totBRAe;
  const totBYA  = bya.reduce((s,r)=>s+byaBYA(r.l,r.b,r.v,r.type).bya,0);

  const ugAreal  = ugType==="bya"?totBYA:ugType==="bra"?totBRA:(pf(ugMan));
  const ugTomt   = pf(tomte);
  const ugrad    = ugTomt>0?(ugAreal/ugTomt)*100:null;
  const ugMaksN  = pf(ugMaks);
  const ugOk     = ugrad!==null&&ugMaksN>0?ugrad<=ugMaksN:null;
  const ugCol    = ugrad===null?LI:ugOk===true?GR:ugOk===false?RE:ugrad<=30?GR:ugrad<=50?AM:RE;

  // Stable callbacks
  const commitRI  = useCallback((id,type,l,b,v)=>setRI(p=>p.map(r=>r.id===id?{...r,type,l,b,v}:r)),[]);
  const commitRB  = useCallback((id,type,l,b,v)=>setRB(p=>p.map(r=>r.id===id?{...r,type,l,b,v}:r)),[]);
  const commitRE  = useCallback((id,type,l,b,v)=>setRE(p=>p.map(r=>r.id===id?{...r,type,l,b,v}:r)),[]);
  const commitBYA = useCallback((id,type,l,b,v)=>setBya(p=>p.map(r=>r.id===id?{...r,type,l,b,v}:r)),[]);
  const deleteRI  = useCallback((id)=>setRI(p=>p.filter(r=>r.id!==id)),[]);
  const deleteRB  = useCallback((id)=>setRB(p=>p.filter(r=>r.id!==id)),[]);
  const deleteRE  = useCallback((id)=>setRE(p=>p.filter(r=>r.id!==id)),[]);
  const deleteBYA = useCallback((id)=>setBya(p=>p.filter(r=>r.id!==id)),[]);
  const addRI  = useCallback(()=>setRI(p=>[...p,{id:stableId(),type:ROM_I[0],l:"",b:"",v:""}]),[]);
  const addRB  = useCallback(()=>setRB(p=>[...p,{id:stableId(),type:ROM_B[0],l:"",b:"",v:""}]),[]);
  const addRE  = useCallback(()=>setRE(p=>[...p,{id:stableId(),type:ROM_E[0],l:"",b:"",v:""}]),[]);
  const addBYA = useCallback(()=>setBya(p=>[...p,{id:stableId(),type:BYA_T[0],l:"",b:"",v:""}]),[]);

  const go = useCallback((id) => { setTab(id); setMob(false); }, []);

  // Kommune fetch
  const fetchK = useCallback(async (k) => {
    setKLoad(true); setKInfo(null);
    try {
      const res = await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":API_KEY,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({model:"claude-opus-4-6",max_tokens:600,system:"Ekspert pa norsk plan- og bygningsrett. Norsk. Ingen emojis. Ingen ### overskrifter.",
          messages:[{role:"user",content:"Gi kortfattet oversikt over typiske reguleringsbestemmelser for "+k+" kommune: tillatt BYA, u-grad, gesims, avstandskrav. Konkret med tall."}]})});
      const d = await res.json();
      setKInfo(d.content?.find(b=>b.type==="text")?.text||"Ingen info.");
    } catch { setKInfo("Feil ved henting."); }
    setKLoad(false);
  }, []);

  const onSelectKommune = useCallback((k) => {
    setKVal(k);
    fetchK(k);
  }, [fetchK]);

  // Chat send
  const askHamim = useCallback(async (msg) => {
    if (!msg.trim()) return;
    setCload(true);
    setMsgs(prev => {
      const newMsgs = [...prev, {r:"u",t:msg}];
      // Fire API call with the new messages
      const ctx = "Kommune:"+(kVal||"?")+" BRA:"+totBRA.toFixed(1)+" BYA:"+totBYA.toFixed(1)+" U-grad:"+(ugrad?ugrad.toFixed(1)+"%":"?");
      fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":API_KEY,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({model:"claude-opus-4-6",max_tokens:800,system:AI_SYS+" Kontekst:"+ctx,
          messages:newMsgs.map(m=>({role:m.r==="u"?"user":"assistant",content:m.t}))})})
        .then(r=>r.json())
        .then(d=>{
          const rep = d.content?.find(b=>b.type==="text")?.text||"Beklager, ingen svar.";
          setMsgs(p=>[...p,{r:"a",t:rep}]);
          setCload(false);
        })
        .catch(()=>{
          setMsgs(p=>[...p,{r:"a",t:"Feil ved tilkobling. Sjekk API-nokkel."}]);
          setCload(false);
        });
      return newMsgs;
    });
  }, [kVal, totBRA, totBYA, ugrad]);

  const exportRep = useCallback(() => {
    const c = "BYGGKALK PRO\n"+"=".repeat(28)+"\nBRA-i:"+totBRAi.toFixed(2)+"\nBRA-b:"+totBRAb.toFixed(2)+"\nBRA-e:"+totBRAe.toFixed(2)+"\nTotal BRA:"+totBRA.toFixed(2)+" m\nBYA:"+totBYA.toFixed(2)+" m\nU-grad:"+(ugrad?ugrad.toFixed(1)+"%":"-")+"\nMaks:"+(ugMaks?ugMaks+"%":"-")+"\nStatus:"+(ugOk===true?"Innenfor":ugOk===false?"Overskrider":"-")+"\nKommune:"+(kVal||"-")+"\n\nVeiledende.";
    const a = document.createElement("a"); a.href=URL.createObjectURL(new Blob([c],{type:"text/plain"})); a.download="byggkalk.txt"; a.click();
  }, [totBRAi, totBRAb, totBRAe, totBRA, totBYA, ugrad, ugMaks, ugOk, kVal]);

  // ── Render current page via stable module-level components ──
  const renderPage = () => {
    switch (tab) {
      case "dash":
        return <PageDash totBRA={totBRA} totBYA={totBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} kVal={kVal} onGo={go}/>;
      case "bra":
        return <PageBRA rI={rI} rB={rB} rE={rE} totBRA={totBRA} totBRAi={totBRAi} totBRAb={totBRAb} totBRAe={totBRAe} commitRI={commitRI} commitRB={commitRB} commitRE={commitRE} deleteRI={deleteRI} deleteRB={deleteRB} deleteRE={deleteRE} addRI={addRI} addRB={addRB} addRE={addRE} onGo={go}/>;
      case "bya":
        return <PageBYA bya={bya} totBYA={totBYA} commitBYA={commitBYA} deleteBYA={deleteBYA} addBYA={addBYA} onGo={go}/>;
      case "ugrad":
        return <PageUgrad tomte={tomte} setTomte={setTomte} ugType={ugType} setUgType={setUgType} ugMan={ugMan} setUgMan={setUgMan} ugMaks={ugMaks} setUgMaks={setUgMaks} totBYA={totBYA} totBRA={totBRA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} ugMaksN={ugMaksN} ugAreal={ugAreal} ugTomt={ugTomt} onGo={go}/>;
      case "kommune":
        return <PageKommune kVal={kVal} onSelectKommune={onSelectKommune} kInfo={kInfo} kLoad={kLoad}/>;
      case "regler":
        return <PageRegler/>;
      case "chat":
        return <PageChat msgs={msgs} onSend={askHamim} cload={cload}/>;
      default:
        return <PageDash totBRA={totBRA} totBYA={totBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} kVal={kVal} onGo={go}/>;
    }
  };

  function SideNav(){
    return(
      <div style={{display:"flex",flexDirection:"column",height:"100%",background:W,borderRight:"1px solid "+BOR}}>
        <div style={{padding:"20px 18px 16px",borderBottom:"1px solid "+BOR}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:34,height:34,borderRadius:9,background:"linear-gradient(135deg,"+BL+",#1d4ed8)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,fontWeight:800,color:W,flexShrink:0}}>B</div>
            <div style={{fontSize:13,fontWeight:700,color:TX}}>ByggKalk Pro</div>
          </div>
        </div>
        <nav style={{flex:1,padding:"12px 10px",overflowY:"auto"}}>
          <div style={{fontSize:10,color:LI,fontWeight:600,textTransform:"uppercase",letterSpacing:".06em",padding:"4px 10px 8px"}}>Meny</div>
          {NAV.map(({id, label}) => {
            const active = tab === id;
            return (
              <button key={id} onClick={() => go(id)}
                style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"9px 12px",borderRadius:9,border:"none",cursor:"pointer",marginBottom:2,background:active?BLL:"transparent",color:active?BL:MU,fontWeight:active?600:400,fontSize:13,textAlign:"left",transition:"all .15s"}}>
                {label}
                {active && <div style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:BL}}/>}
              </button>
            );
          })}
        </nav>
        <div style={{padding:"14px 16px",borderTop:"1px solid "+BOR}}>
          {kVal && <div style={{padding:"8px 12px",background:BLL,borderRadius:8,fontSize:12,color:BL,fontWeight:500,marginBottom:8}}>{kVal}</div>}
          <button onClick={exportRep} style={{width:"100%",padding:"8px",background:"#f8fafc",border:"1px solid "+BOR,borderRadius:8,color:MU,fontSize:12,cursor:"pointer",fontWeight:500}}>Eksporter rapport</button>
        </div>
      </div>
    );
  }

  return(
    <div style={{display:"flex",fontFamily:"-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",background:BG,minHeight:"100vh"}}>
      <style>{"*{box-sizing:border-box;margin:0;padding:0;}input:focus,select:focus{outline:none;border-color:"+BL+"!important;}input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;}input[type=number]{-moz-appearance:textfield;}::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-thumb{background:#e5e7eb;border-radius:4px;}@media(max-width:860px){.deskside{display:none!important;}.hamBtn{display:flex!important;}.topbadges{display:none!important;}}"}</style>

      <div className="deskside" style={{width:210,flexShrink:0,height:"100vh",position:"sticky",top:0}}><SideNav/></div>

      {mob && (
        <div style={{position:"fixed",inset:0,zIndex:50,display:"flex"}}>
          <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,.3)"}} onClick={()=>setMob(false)}/>
          <div style={{position:"relative",zIndex:1,width:210,height:"100vh"}}><SideNav/></div>
        </div>
      )}

      <div style={{flex:1,display:"flex",flexDirection:"column",minWidth:0}}>
        <div style={{background:W,borderBottom:"1px solid "+BOR,padding:"13px 22px",display:"flex",alignItems:"center",gap:14,position:"sticky",top:0,zIndex:10,boxShadow:"0 1px 2px rgba(0,0,0,0.04)"}}>
          <button className="hamBtn" onClick={()=>setMob(!mob)} style={{display:"none",background:"none",border:"none",cursor:"pointer",color:MU,padding:4,fontSize:20}}>☰</button>
          <div style={{fontSize:16,fontWeight:700,color:TX,flexShrink:0}}>{NAV.find(n=>n.id===tab)?.label}</div>
          <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8}}>
            <div className="topbadges" style={{display:"flex",gap:6}}>
              {totBRA>0 && <Badge label={"BRA "+totBRA.toFixed(1)+" m"} col={BL}/>}
              {totBYA>0 && <Badge label={"BYA "+totBYA.toFixed(1)+" m"} col={AM}/>}
              {ugrad!==null && <Badge label={"U "+ugrad.toFixed(1)+"%"} col={ugCol}/>}
            </div>
            <div style={{width:32,height:32,borderRadius:"50%",background:"linear-gradient(135deg,"+BL+","+PU+")",display:"flex",alignItems:"center",justifyContent:"center",color:W,fontSize:13,fontWeight:700,flexShrink:0,cursor:"pointer"}}>B</div>
          </div>
        </div>
        <main style={{flex:1,padding:"24px",overflowY:"auto"}}>{renderPage()}</main>
        <div style={{padding:"10px 22px",borderTop:"1px solid "+BOR,background:W,fontSize:11,color:LI,display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:4}}>
          <span>ByggKalk Pro  NS 3940:2023  TEK17  DiBK</span><span>Alle beregninger er veiledende</span>
        </div>
      </div>
    </div>
  );
}
