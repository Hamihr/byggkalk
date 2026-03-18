import { useState, useRef, useEffect, useCallback, memo, useMemo } from "react";

// ─────────────────────────────────────────────────────────
// ALL COMPONENTS ARE DEFINED AT MODULE LEVEL
// so they are never re-created on parent render.
// ─────────────────────────────────────────────────────────

let _ctr = 1;
const stableId = () => "r" + (_ctr++);

const BYA_T = ["Hovedbygg","Garasje","Carport","Bod","Overbygd terrasse","Takoverbygg","Anneks","Annet"];
const ROM_I = ["Stue","Kjokken","Soverom","Bad","Gang","Vaskerom","Kontor","Hobbyrom","WC","Annet"];
const ROM_B = ["Innglasset balkong","Innglasset terrasse","Annet"];
const ROM_E = ["Bod","Sportsbod","Sykkelbod","Lagerrom","Annet"];

const REGLER = [
  {id:1,kat:"BRA-i",tittel:"Hva er BRA-i?",tekst:"BRA-i er arealet innenfor omsluttende vegger i boenheten, malt fra innside av yttervegg. Kun areal med takhøyde 1,9 m eller mer regnes med.",farge:"#3b82f6"},
  {id:2,kat:"BRA-i",tittel:"Rom som inngaar i BRA-i",tekst:"Stue, kjokken, soverom, bad, toalett, gang, vaskerom, kontor og hobbyrom innenfor boenheten.",farge:"#3b82f6"},
  {id:3,kat:"BRA-i",tittel:"Hva regnes ikke med i BRA-i",tekst:"Areal med takhøyde under 1,9 m, apne balkonger, terrasser og rom utenfor boenheten.",farge:"#3b82f6"},
  {id:4,kat:"BRA-b",tittel:"Hva er BRA-b?",tekst:"BRA-b er areal i innglassede balkonger og terrasser tilhorende boenheten. Krever permanent innglassing og takhøyde 1,9 m.",farge:"#10b981"},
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
// ROW COMPONENTS — module-level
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
          Netto <b style={{color:col}}>{sumN.toFixed(2)}</b> m&sup2;
          {" "}&nbsp;{" "}
          Brutto <b style={{color:MU}}>{sumB.toFixed(2)}</b> m&sup2;
        </div>
      </div>
      {rows.length === 0 ? (
        <div style={{textAlign:"center",padding:"28px",color:LI,fontSize:13}}>
          <div style={{marginBottom:10}}>Ingen rom lagt til enna.</div>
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
        <span style={{fontSize:12,color:LI}}>BYA: <b style={{color:AM}}>{tot.toFixed(2)} m&sup2;</b></span>
      </div>
      {rows.length === 0 ? (
        <div style={{textAlign:"center",padding:"28px",color:LI,fontSize:13}}>
          <div style={{marginBottom:10}}>Ingen bygningsdeler enna.</div>
          <Btn label="+ Legg til" onClick={onAdd} small/>
        </div>
      ) : (
        <div>
          <div style={{display:"grid",gridTemplateColumns:"155px 1fr 1fr 80px 70px 80px 28px",gap:5,padding:"6px 14px",background:"#f7f9fb",borderBottom:"1px solid "+BOR}}>
            {["Type","L (m)","B (m)","Vegg mm","Netto","BYA m\u00B2",""].map((h,i) => (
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

// Updated nav — no Kommune or Chat
const NAV=[
  {id:"dash",label:"Dashboard"},
  {id:"bra",label:"BRA"},
  {id:"bya",label:"BYA"},
  {id:"ugrad",label:"U-grad"},
  {id:"regler",label:"Regelverk"},
  {id:"rapport",label:"Last ned rapport"},
];

// ════════════════════════════════════════════════════════
// MODULE-LEVEL PAGE COMPONENTS
// ════════════════════════════════════════════════════════

// ── Regelverk Page ───────────────────────────────────────
const PageRegler = memo(function PageRegler() {
  const [q, setQ] = useState("");
  const [kat, setKat] = useState("Alle");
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

// ── Dashboard Page ───────────────────────────────────────
const PageDash = memo(function PageDash({ totBRA, totBYA, ugrad, ugCol, ugOk, onGo }) {
  const shortcuts = [
    {id:"bra",label:"BRA Kalkulator",sub:"Beregn bruksareal",col:BL},
    {id:"bya",label:"BYA Kalkulator",sub:"Beregn bebygd areal",col:AM},
    {id:"ugrad",label:"U-grad",sub:"Kontroller utnyttelsesgrad",col:GR},
    {id:"regler",label:"Regelverk",sub:"TEK17 og NS 3940",col:"#0891b2"},
    {id:"rapport",label:"Last ned rapport",sub:"Generer PDF-rapport",col:PU},
  ];
  return (
    <div>
      <div style={{marginBottom:24}}>
        <div style={{fontSize:22,fontWeight:800,color:TX,letterSpacing:"-0.5px",marginBottom:4}}>Dashboard</div>
        <div style={{fontSize:13,color:MU}}>Oversikt over dine beregninger og verktoy.</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:24}}>
        <KPI label="Total BRA" value={totBRA>0?totBRA.toFixed(1)+" m\u00B2":"--"} sub="Netto bruksareal" col={BL}/>
        <KPI label="Total BYA" value={totBYA>0?totBYA.toFixed(1)+" m\u00B2":"--"} sub="Bebygd areal" col={AM}/>
        <KPI label="U-grad" value={ugrad!==null?ugrad.toFixed(1)+"%":"--"} sub={ugOk===true?"Innenfor plan":ugOk===false?"Overskrider plan":"Ikke beregnet"} col={ugCol}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:14}}>
        {shortcuts.map(s => (
          <div key={s.id} onClick={() => onGo(s.id)} style={{background:W,borderRadius:12,border:"1px solid "+BOR,boxShadow:"0 1px 3px rgba(0,0,0,0.05)",padding:"18px 20px",cursor:"pointer",display:"flex",alignItems:"center",gap:14}}
            onMouseEnter={e=>e.currentTarget.style.boxShadow="0 4px 12px rgba(0,0,0,0.1)"}
            onMouseLeave={e=>e.currentTarget.style.boxShadow="0 1px 3px rgba(0,0,0,0.05)"}>
            <div style={{width:40,height:40,borderRadius:10,background:s.col+"18",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><div style={{width:16,height:16,borderRadius:4,background:s.col}}/></div>
            <div><div style={{fontSize:14,fontWeight:700,color:TX,marginBottom:2}}>{s.label}</div><div style={{fontSize:12,color:MU}}>{s.sub}</div></div>
            <div style={{marginLeft:"auto",color:LI,fontSize:18}}>{"→"}</div>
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
        <KPI label="Totalt BRA" value={totBRA.toFixed(2)+" m\u00B2"} sub="netto" col={BL}/>
        <KPI label="BRA-i" value={totBRAi.toFixed(2)+" m\u00B2"} sub="internt" col="#1d4ed8"/>
        <KPI label="BRA-b" value={totBRAb.toFixed(2)+" m\u00B2"} sub="balkong" col={GR}/>
        <KPI label="BRA-e" value={totBRAe.toFixed(2)+" m\u00B2"} sub="eksternt" col={PU}/>
      </div>
      <RoomTable rows={rI} onCommit={commitRI} onDelete={deleteRI} onAdd={addRI} types={ROM_I} col="#1d4ed8" label="BRA-i"/>
      <RoomTable rows={rB} onCommit={commitRB} onDelete={deleteRB} onAdd={addRB} types={ROM_B} col={GR} label="BRA-b"/>
      <RoomTable rows={rE} onCommit={commitRE} onDelete={deleteRE} onAdd={addRE} types={ROM_E} col={PU} label="BRA-e"/>
      <div style={{background:BLL,border:"1px solid #bfdbfe",borderRadius:12,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <div><div style={{fontSize:10,color:BL,textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BRA netto</div><div style={{fontSize:34,fontWeight:800,color:TX,letterSpacing:"-2px",lineHeight:1}}>{totBRA.toFixed(2)} <span style={{fontSize:14,fontWeight:400,color:LI}}>m&sup2;</span></div></div>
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
        <KPI label="Totalt BYA" value={totBYA.toFixed(2)+" m\u00B2"} sub="bebygd areal" col={AM}/>
        <KPI label="Bygningsdeler" value={bya.length} col={MU}/>
      </div>
      <BYATable rows={bya} onCommit={commitBYA} onDelete={deleteBYA} onAdd={addBYA}/>
      <div style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:12,padding:"18px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
        <div><div style={{fontSize:10,color:"#92400e",textTransform:"uppercase",letterSpacing:".05em",fontWeight:600,marginBottom:4}}>Totalt BYA</div><div style={{fontSize:34,fontWeight:800,color:TX,letterSpacing:"-2px",lineHeight:1}}>{totBYA.toFixed(2)} <span style={{fontSize:14,fontWeight:400,color:LI}}>m&sup2;</span></div></div>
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
                  <span style={{fontSize:12,color:LI,whiteSpace:"nowrap"}}>m&sup2;</span>
                </div>
              </div>
              <div>
                <div style={{fontSize:12,color:MU,marginBottom:6,fontWeight:500}}>Maks tillatt U-grad</div>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <input type="number" value={ugMaks} onChange={e => setUgMaks(e.target.value)} placeholder="30" style={{padding:"8px 12px",border:"1px solid "+BOR,borderRadius:8,fontSize:13,background:W,color:TX,width:"100%",boxSizing:"border-box",outline:"none"}}/>
                  <span style={{fontSize:12,color:LI,whiteSpace:"nowrap"}}>%</span>
                </div>
              </div>
            </div>
            <div style={{marginBottom:16}}>
              <div style={{fontSize:12,color:MU,marginBottom:6,fontWeight:500}}>Arealgrunnlag</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:8}}>
                {[{v:"bya",l:"BYA ("+totBYA.toFixed(1)+" m\u00B2)"},{v:"bra",l:"BRA ("+totBRA.toFixed(1)+" m\u00B2)"},{v:"manuelt",l:"Manuelt"}].map(o => (
                  <button key={o.v} onClick={() => setUgType(o.v)} style={{padding:"6px 12px",borderRadius:7,border:"1px solid "+(ugType===o.v?BL:BOR),background:ugType===o.v?BLL:"#fafbfc",color:ugType===o.v?BL:MU,fontSize:12,cursor:"pointer",fontWeight:ugType===o.v?600:400}}>{o.l}</button>
                ))}
              </div>
              {ugType==="manuelt" && (
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <input type="number" value={ugMan} onChange={e => setUgMan(e.target.value)} placeholder="Skriv inn areal" style={{padding:"8px 12px",border:"1px solid "+BOR,borderRadius:8,fontSize:13,background:W,color:TX,width:"100%",boxSizing:"border-box",outline:"none"}}/>
                  <span style={{fontSize:12,color:LI}}>m&sup2;</span>
                </div>
              )}
            </div>
            {ugrad!==null && (
              <>
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:16}}>
                  {[{l:"Tomteareal",v:ugTomt+" m\u00B2"},{l:"Arealgrunnlag",v:ugAreal.toFixed(1)+" m\u00B2"},{l:"Faktisk U-grad",v:ugrad.toFixed(1)+"%",c:ugCol,big:true}].map(({l,v,c,big}) => (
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
          <div style={{padding:"10px 14px",background:"#fffbeb",border:"1px solid #fde68a",borderRadius:8,fontSize:12,color:"#92400e",marginTop:14}}>Beregningen er veiledende og ma kontrolleres mot gjeldende reguleringsplan.</div>
        </div>
        <Card>
          <div style={{fontSize:12,fontWeight:700,color:TX,marginBottom:10}}>Hurtiglenker</div>
          {[{l:"BRA Kalkulator",id:"bra"},{l:"BYA Kalkulator",id:"bya"},{l:"Last ned rapport",id:"rapport"}].map(q => (
            <button key={q.id} onClick={() => onGo(q.id)} style={{display:"block",width:"100%",marginBottom:6,padding:"9px 12px",background:BLL,border:"1px solid #bfdbfe",borderRadius:8,fontSize:12,color:BL,cursor:"pointer",textAlign:"left",fontWeight:500}}>{q.l}</button>
          ))}
        </Card>
      </div>
    </div>
  );
});

// ── Rapport Page (NEW) ───────────────────────────────────
const PageRapport = memo(function PageRapport({ totBRA, totBRAi, totBRAb, totBRAe, totBYA, ugrad, ugOk, ugMaksN, ugCol, rI, rB, rE, byaRows }) {
  const [generating, setGenerating] = useState(false);
  const today = new Date();
  const datoStr = today.toLocaleDateString("nb-NO", { day:"numeric", month:"long", year:"numeric" });

  const hasData = totBRA > 0 || totBYA > 0;

  const generatePDF = useCallback(async () => {
    setGenerating(true);
    try {
      // Dynamically load jsPDF
      const { default: jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation:"portrait", unit:"mm", format:"a4" });
      const pw = 210;
      const margin = 20;
      const cw = pw - margin * 2;
      let y = 20;

      // Helper functions
      const addLine = (x1, y1, x2, y2, color, width) => {
        doc.setDrawColor(color[0], color[1], color[2]);
        doc.setLineWidth(width || 0.3);
        doc.line(x1, y1, x2, y2);
      };

      const checkPage = (needed) => {
        if (y + needed > 275) { doc.addPage(); y = 20; }
      };

      // ── Header ──
      doc.setFillColor(59, 130, 246);
      doc.rect(0, 0, pw, 36, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(255, 255, 255);
      doc.text("ByggKalk Pro", margin, 16);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("Arealberegning og utnyttelsesgrad", margin, 24);
      doc.text("Rapport generert: " + datoStr, margin, 31);
      y = 46;

      // ── Summary box ──
      doc.setFillColor(239, 246, 255);
      doc.roundedRect(margin, y, cw, 28, 3, 3, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(59, 130, 246);
      doc.text("OPPSUMMERING", margin + 6, y + 7);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(31, 41, 55);

      const summaryText = "Prosjektet har et beregnet bruksareal (BRA) pa " + totBRA.toFixed(2) + " m2, bebygd areal (BYA) pa " + totBYA.toFixed(2) + " m2" + (ugrad !== null ? ", og en utnyttelsesgrad pa " + ugrad.toFixed(1) + "%" : "") + ". Beregningene er veiledende og ma kontrolleres mot gjeldende regelverk.";
      const splitSummary = doc.splitTextToSize(summaryText, cw - 12);
      doc.text(splitSummary, margin + 6, y + 14);
      y += 36;

      // ── KPI boxes ──
      const kpiW = (cw - 8) / 3;
      const kpis = [
        { label: "TOTAL BRA", value: totBRA.toFixed(2) + " m2", color: [59, 130, 246] },
        { label: "TOTAL BYA", value: totBYA.toFixed(2) + " m2", color: [245, 158, 11] },
        { label: "U-GRAD", value: ugrad !== null ? ugrad.toFixed(1) + "%" : "Ikke beregnet", color: ugrad !== null ? (ugOk === true ? [16, 185, 129] : ugOk === false ? [239, 68, 68] : [107, 114, 128]) : [107, 114, 128] },
      ];
      kpis.forEach((kpi, i) => {
        const x = margin + i * (kpiW + 4);
        doc.setFillColor(250, 251, 252);
        doc.roundedRect(x, y, kpiW, 22, 2, 2, "F");
        doc.setDrawColor(229, 231, 235);
        doc.roundedRect(x, y, kpiW, 22, 2, 2, "S");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
        doc.text(kpi.label, x + kpiW / 2, y + 7, { align: "center" });
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(31, 41, 55);
        doc.text(kpi.value, x + kpiW / 2, y + 17, { align: "center" });
      });
      y += 30;

      // ── BRA Detail section ──
      if (totBRA > 0) {
        checkPage(50);
        addLine(margin, y, margin + cw, y, [59, 130, 246], 0.8);
        y += 6;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(31, 41, 55);
        doc.text("BRA - Bruksareal", margin, y);
        y += 8;

        // BRA breakdown
        const braItems = [
          { label: "BRA-i (Internt bruksareal)", value: totBRAi.toFixed(2) + " m2", color: [29, 78, 216] },
          { label: "BRA-b (Innglasset balkong/terrasse)", value: totBRAb.toFixed(2) + " m2", color: [16, 185, 129] },
          { label: "BRA-e (Eksternt bruksareal)", value: totBRAe.toFixed(2) + " m2", color: [124, 58, 237] },
        ];
        braItems.forEach(item => {
          doc.setFillColor(250, 251, 252);
          doc.roundedRect(margin, y, cw, 9, 1.5, 1.5, "F");
          doc.setFont("helvetica", "normal");
          doc.setFontSize(10);
          doc.setTextColor(107, 114, 128);
          doc.text(item.label, margin + 4, y + 6);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(item.color[0], item.color[1], item.color[2]);
          doc.text(item.value, margin + cw - 4, y + 6, { align: "right" });
          y += 11;
        });

        // Total BRA
        doc.setFillColor(239, 246, 255);
        doc.roundedRect(margin, y, cw, 10, 1.5, 1.5, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(59, 130, 246);
        doc.text("Totalt BRA", margin + 4, y + 7);
        doc.text(totBRA.toFixed(2) + " m2", margin + cw - 4, y + 7, { align: "right" });
        y += 16;

        // Room detail tables
        const drawRoomTable = (title, rows, color) => {
          if (rows.length === 0) return;
          checkPage(20 + rows.length * 8);
          doc.setFont("helvetica", "bold");
          doc.setFontSize(9);
          doc.setTextColor(color[0], color[1], color[2]);
          doc.text(title, margin, y);
          y += 5;

          // Header
          doc.setFillColor(247, 249, 251);
          doc.rect(margin, y, cw, 7, "F");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          doc.setTextColor(156, 163, 175);
          const cols = [margin + 2, margin + 40, margin + 65, margin + 90, margin + 115, margin + 145];
          ["TYPE", "LENGDE", "BREDDE", "VEGG", "NETTO", "BRUTTO"].forEach((h, i) => doc.text(h, cols[i], y + 5));
          y += 8;

          // Rows
          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(31, 41, 55);
          rows.forEach(r => {
            const n = roomNetto(r.l, r.b);
            const b = roomBrutto(r.l, r.b, r.v);
            if (n > 0 || pf(r.l) > 0 || pf(r.b) > 0) {
              doc.text(r.type, cols[0], y + 4);
              doc.text(pf(r.l) > 0 ? pf(r.l).toFixed(2) + " m" : "-", cols[1], y + 4);
              doc.text(pf(r.b) > 0 ? pf(r.b).toFixed(2) + " m" : "-", cols[2], y + 4);
              doc.text(pf(r.v) > 0 ? pf(r.v).toFixed(0) + " mm" : "-", cols[3], y + 4);
              doc.text(n > 0 ? n.toFixed(2) + " m2" : "-", cols[4], y + 4);
              doc.text(b > 0 ? b.toFixed(2) + " m2" : "-", cols[5], y + 4);
              addLine(margin, y + 6, margin + cw, y + 6, [229, 231, 235], 0.2);
              y += 8;
            }
          });
          y += 4;
        };

        drawRoomTable("BRA-i - Internt bruksareal", rI, [29, 78, 216]);
        drawRoomTable("BRA-b - Innglasset balkong/terrasse", rB, [16, 185, 129]);
        drawRoomTable("BRA-e - Eksternt bruksareal", rE, [124, 58, 237]);
      }

      // ── BYA Detail section ──
      if (totBYA > 0) {
        checkPage(40);
        addLine(margin, y, margin + cw, y, [245, 158, 11], 0.8);
        y += 6;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(31, 41, 55);
        doc.text("BYA - Bebygd areal", margin, y);
        y += 8;

        if (byaRows.length > 0) {
          // Header
          doc.setFillColor(247, 249, 251);
          doc.rect(margin, y, cw, 7, "F");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          doc.setTextColor(156, 163, 175);
          const cols = [margin + 2, margin + 45, margin + 70, margin + 95, margin + 125];
          ["TYPE", "LENGDE", "BREDDE", "NETTO", "BYA"].forEach((h, i) => doc.text(h, cols[i], y + 5));
          y += 8;

          doc.setFont("helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(31, 41, 55);
          byaRows.forEach(r => {
            const { bya: byaVal, netto } = byaBYA(r.l, r.b, r.v, r.type);
            if (byaVal > 0) {
              checkPage(10);
              doc.text(r.type, cols[0], y + 4);
              doc.text(pf(r.l).toFixed(2) + " m", cols[1], y + 4);
              doc.text(pf(r.b).toFixed(2) + " m", cols[2], y + 4);
              doc.text(netto.toFixed(2) + " m2", cols[3], y + 4);
              doc.setFont("helvetica", "bold");
              doc.setTextColor(245, 158, 11);
              doc.text(byaVal.toFixed(2) + " m2", cols[4], y + 4);
              doc.setFont("helvetica", "normal");
              doc.setTextColor(31, 41, 55);
              addLine(margin, y + 6, margin + cw, y + 6, [229, 231, 235], 0.2);
              y += 8;
            }
          });
        }

        // Total BYA
        doc.setFillColor(255, 251, 235);
        doc.roundedRect(margin, y, cw, 10, 1.5, 1.5, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(146, 64, 14);
        doc.text("Totalt BYA", margin + 4, y + 7);
        doc.text(totBYA.toFixed(2) + " m2", margin + cw - 4, y + 7, { align: "right" });
        y += 16;
      }

      // ── U-grad section ──
      if (ugrad !== null) {
        checkPage(30);
        addLine(margin, y, margin + cw, y, [8, 145, 178], 0.8);
        y += 6;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(31, 41, 55);
        doc.text("Utnyttelsesgrad", margin, y);
        y += 10;

        doc.setFontSize(24);
        const ugradColor = ugOk === true ? [16, 185, 129] : ugOk === false ? [239, 68, 68] : [107, 114, 128];
        doc.setTextColor(ugradColor[0], ugradColor[1], ugradColor[2]);
        doc.text(ugrad.toFixed(1) + "%", margin, y);
        y += 4;

        if (ugMaksN > 0) {
          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(107, 114, 128);
          doc.text("Maks tillatt: " + ugMaksN + "%  |  Status: " + (ugOk ? "Innenfor reguleringsplan" : "Overskrider reguleringsplan"), margin, y + 4);
          y += 10;
        }
        y += 6;
      }

      // ── Footer ──
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addLine(margin, 282, margin + cw, 282, [229, 231, 235], 0.3);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(156, 163, 175);
        doc.text("ByggKalk Pro  |  NS 3940:2023  |  TEK17  |  Alle beregninger er veiledende", margin, 287);
        doc.text("Side " + i + " av " + totalPages, margin + cw, 287, { align: "right" });
      }

      doc.save("byggkalk-rapport-" + today.toISOString().slice(0, 10) + ".pdf");
    } catch (err) {
      console.error("PDF generation error:", err);
      alert("Feil ved generering av PDF. Sjekk konsollen for detaljer.");
    }
    setGenerating(false);
  }, [totBRA, totBRAi, totBRAb, totBRAe, totBYA, ugrad, ugOk, ugMaksN, rI, rB, rE, byaRows, datoStr, today]);

  return (
    <div>
      <div style={{marginBottom:20}}>
        <div style={{fontSize:20,fontWeight:800,color:TX,letterSpacing:"-0.4px",marginBottom:2}}>Last ned rapport</div>
        <div style={{fontSize:13,color:MU}}>Generer en PDF-rapport basert pa beregningene dine.</div>
      </div>

      {!hasData ? (
        <Card>
          <div style={{textAlign:"center",padding:"40px 20px"}}>
            <div style={{width:56,height:56,borderRadius:14,background:BLL,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px"}}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={BL} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>
              </svg>
            </div>
            <div style={{fontSize:15,fontWeight:700,color:TX,marginBottom:6}}>Ingen beregninger enna</div>
            <div style={{fontSize:13,color:MU,maxWidth:360,margin:"0 auto"}}>Legg inn data i BRA- og BYA-kalkulatorene for a generere en rapport.</div>
          </div>
        </Card>
      ) : (
        <div style={{display:"grid",gridTemplateColumns:"1fr 320px",gap:16,alignItems:"start"}}>
          {/* Main card */}
          <Card>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20,paddingBottom:14,borderBottom:"1px solid "+BOR}}>
              <div>
                <div style={{fontSize:15,fontWeight:700,color:TX}}>Arealrapport</div>
                <div style={{fontSize:12,color:LI}}>{datoStr}</div>
              </div>
              <Badge label="PDF" col={BL}/>
            </div>

            {/* KPI grid */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:20}}>
              <div style={{padding:"16px",background:BLL,borderRadius:10,textAlign:"center"}}>
                <div style={{fontSize:9,color:BL,fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",marginBottom:6}}>Total BRA</div>
                <div style={{fontSize:22,fontWeight:800,color:TX,letterSpacing:"-1px"}}>{totBRA.toFixed(2)}</div>
                <div style={{fontSize:11,color:LI}}>m&sup2;</div>
              </div>
              <div style={{padding:"16px",background:"#fffbeb",borderRadius:10,textAlign:"center"}}>
                <div style={{fontSize:9,color:AM,fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",marginBottom:6}}>Total BYA</div>
                <div style={{fontSize:22,fontWeight:800,color:TX,letterSpacing:"-1px"}}>{totBYA.toFixed(2)}</div>
                <div style={{fontSize:11,color:LI}}>m&sup2;</div>
              </div>
              <div style={{padding:"16px",background:ugrad!==null?(ugOk===true?"#f0fdf4":ugOk===false?"#fef2f2":"#f8fafc"):"#f8fafc",borderRadius:10,textAlign:"center"}}>
                <div style={{fontSize:9,color:ugCol,fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",marginBottom:6}}>U-grad</div>
                <div style={{fontSize:22,fontWeight:800,color:TX,letterSpacing:"-1px"}}>{ugrad!==null?ugrad.toFixed(1):"\u2014"}</div>
                <div style={{fontSize:11,color:LI}}>{ugrad!==null?"%":"Ikke beregnet"}</div>
              </div>
            </div>

            {/* BRA breakdown */}
            <div style={{marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:600,color:MU,textTransform:"uppercase",letterSpacing:".05em",marginBottom:8}}>BRA-oppdeling</div>
              {[
                {label:"BRA-i (Internt)",value:totBRAi.toFixed(2)+" m\u00B2",col:"#1d4ed8"},
                {label:"BRA-b (Balkong)",value:totBRAb.toFixed(2)+" m\u00B2",col:GR},
                {label:"BRA-e (Eksternt)",value:totBRAe.toFixed(2)+" m\u00B2",col:PU},
              ].map(item => (
                <div key={item.label} style={{display:"flex",justifyContent:"space-between",padding:"8px 12px",background:"#fafbfc",borderRadius:8,marginBottom:4,border:"1px solid "+BOR}}>
                  <span style={{fontSize:13,color:MU}}>{item.label}</span>
                  <span style={{fontSize:13,fontWeight:600,color:item.col}}>{item.value}</span>
                </div>
              ))}
            </div>

            {/* Summary text */}
            <div style={{padding:"14px 16px",background:"#f8fafc",borderRadius:10,border:"1px solid "+BOR,marginBottom:20}}>
              <div style={{fontSize:13,color:MU,lineHeight:1.7}}>
                Prosjektet har et beregnet bruksareal (BRA) pa {totBRA.toFixed(2)} m&sup2;, bebygd areal (BYA) pa {totBYA.toFixed(2)} m&sup2;{ugrad!==null && <>, og en utnyttelsesgrad pa {ugrad.toFixed(1)}%</>}. Beregningene er veiledende og ma kontrolleres mot gjeldende regelverk.
              </div>
            </div>

            {/* Download button */}
            <button
              onClick={generatePDF}
              disabled={generating}
              style={{
                width:"100%",padding:"14px 24px",
                background:generating?"#93c5fd":"linear-gradient(135deg,"+BL+",#1d4ed8)",
                color:W,border:"none",borderRadius:10,fontSize:14,fontWeight:700,
                cursor:generating?"wait":"pointer",
                display:"flex",alignItems:"center",justifyContent:"center",gap:10,
                boxShadow:"0 4px 14px rgba(59,130,246,0.3)",
                transition:"all .2s",
              }}
              onMouseEnter={e=>{if(!generating)e.currentTarget.style.boxShadow="0 6px 20px rgba(59,130,246,0.4)";}}
              onMouseLeave={e=>{e.currentTarget.style.boxShadow="0 4px 14px rgba(59,130,246,0.3)";}}
            >
              {generating ? (
                <>
                  <div style={{width:18,height:18,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:W,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>
                  Genererer PDF...
                </>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  Last ned PDF
                </>
              )}
            </button>
            <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
          </Card>

          {/* Side info card */}
          <div>
            <Card>
              <div style={{fontSize:12,fontWeight:700,color:TX,marginBottom:12}}>Rapporten inneholder</div>
              {[
                "Oppsummering av beregninger",
                "BRA med oppdeling (i, b, e)",
                "BYA per bygningsdel",
                "Utnyttelsesgrad",
                "Detaljerte romtabeller",
                "Dato for generering",
              ].map((item, i) => (
                <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                  <div style={{width:18,height:18,borderRadius:5,background:GR+"22",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={GR} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <span style={{fontSize:12,color:MU}}>{item}</span>
                </div>
              ))}
            </Card>
            <div style={{padding:"12px 16px",background:"#fffbeb",border:"1px solid #fde68a",borderRadius:10,marginTop:12,fontSize:12,color:"#92400e",lineHeight:1.6}}>
              Rapporten er veiledende og ma kontrolleres mot gjeldende reguleringsplan og regelverk.
            </div>
          </div>
        </div>
      )}
    </div>
  );
});


// ════════════════════════════════════════════════════════
// APP — thin orchestrator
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

  // ── Render current page ──
  const renderPage = () => {
    switch (tab) {
      case "dash":
        return <PageDash totBRA={totBRA} totBYA={totBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} onGo={go}/>;
      case "bra":
        return <PageBRA rI={rI} rB={rB} rE={rE} totBRA={totBRA} totBRAi={totBRAi} totBRAb={totBRAb} totBRAe={totBRAe} commitRI={commitRI} commitRB={commitRB} commitRE={commitRE} deleteRI={deleteRI} deleteRB={deleteRB} deleteRE={deleteRE} addRI={addRI} addRB={addRB} addRE={addRE} onGo={go}/>;
      case "bya":
        return <PageBYA bya={bya} totBYA={totBYA} commitBYA={commitBYA} deleteBYA={deleteBYA} addBYA={addBYA} onGo={go}/>;
      case "ugrad":
        return <PageUgrad tomte={tomte} setTomte={setTomte} ugType={ugType} setUgType={setUgType} ugMan={ugMan} setUgMan={setUgMan} ugMaks={ugMaks} setUgMaks={setUgMaks} totBYA={totBYA} totBRA={totBRA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} ugMaksN={ugMaksN} ugAreal={ugAreal} ugTomt={ugTomt} onGo={go}/>;
      case "regler":
        return <PageRegler/>;
      case "rapport":
        return <PageRapport totBRA={totBRA} totBRAi={totBRAi} totBRAb={totBRAb} totBRAe={totBRAe} totBYA={totBYA} ugrad={ugrad} ugOk={ugOk} ugMaksN={ugMaksN} ugCol={ugCol} rI={rI} rB={rB} rE={rE} byaRows={bya}/>;
      default:
        return <PageDash totBRA={totBRA} totBYA={totBYA} ugrad={ugrad} ugCol={ugCol} ugOk={ugOk} onGo={go}/>;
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
          <div style={{fontSize:10,color:LI,marginBottom:6}}>NS 3940:2023 | TEK17</div>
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
          <button className="hamBtn" onClick={()=>setMob(!mob)} style={{display:"none",background:"none",border:"none",cursor:"pointer",color:MU,padding:4,fontSize:20}}>{"\u2630"}</button>
          <div style={{fontSize:16,fontWeight:700,color:TX,flexShrink:0}}>{NAV.find(n=>n.id===tab)?.label}</div>
          <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:8}}>
            <div className="topbadges" style={{display:"flex",gap:6}}>
              {totBRA>0 && <Badge label={"BRA "+totBRA.toFixed(1)+" m\u00B2"} col={BL}/>}
              {totBYA>0 && <Badge label={"BYA "+totBYA.toFixed(1)+" m\u00B2"} col={AM}/>}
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
