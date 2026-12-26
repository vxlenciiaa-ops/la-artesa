import { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { usePageMeta } from "../hooks/usePageMeta";
import { supabase } from "../lib/supabase";

const states = {nuevo:"Nuevo", leido:"Leído", archivado:"Archivado"};
type Message = {
  id:string; created_at:string; sender:string; email:string;
  topic:string; message:string; state:keyof typeof states;
};
export default function AdminInboxPage() {
  usePageMeta({title:"Mensajes | La Artesa",description:"Bandeja privada.",permanentNoindex:true});
  const [rows,setRows] = useState<Message[]>([]);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(true);
  const [filter,setFilter] = useState("");
  const [refresh,setRefresh] = useState(0);
  const [page,setPage] = useState(0);
  const [total,setTotal] = useState(0);
  useEffect(()=>{
    let current=true;
    async function read() {
      setBusy(true);setError("");setRows([]);
      let query=supabase.from("contact_messages").select("*",{count:"exact"}).order("created_at",{ascending:false}).order("id");
      if(filter) query=query.eq("state",filter);
      const result=await query.range(page*20,page*20+19);
      if(!current)return;
      if(result.error)setError("No se pudo consultar la bandeja. Pulsa Actualizar.");
      setRows(result.data ?? []);setTotal(result.count ?? 0);setBusy(false);
    }
    void read();
    return ()=>{current=false;};
  },[filter,page,refresh]);
  async function change(id:string,state:Message["state"]) {
    setBusy(true);setError("");
    const result=await supabase.from("contact_messages").update({state}).eq("id",id).select("id").single();
    if(result.error)setError("No se pudo cambiar el estado.");
    else if(filter && filter!==state) {
      if(rows.length===1 && page)setPage(page-1);
      else setRefresh(n=>n+1);
    } else setRows(rows.map(m=>m.id===id?{...m,state}:m));
    setBusy(false);
  }
  return <AdminLayout title="Mensajes">
    <section className="admin-card">
      <div className="bo-actions">
        <select aria-label="Filtrar mensajes" disabled={busy} value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}>
          <option value="">Todos los mensajes</option>
          {Object.entries(states).map(([v,label])=><option key={v} value={v}>{label}</option>)}
        </select>
        <button className="button" disabled={busy} onClick={()=>setRefresh(n=>n+1)}>Actualizar</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!rows.length && !error && <p>{busy?"Cargando…":"No hay mensajes en esta vista."}</p>}
      {rows.map(m=><details className="bo-letter" key={m.id}>
        <summary><span className="bo-tag" data-active={m.state==="nuevo"}>{states[m.state]}</span> {m.topic} · {m.sender}
          <small>{new Date(m.created_at).toLocaleString("es-ES")}</small></summary>
        <strong>{m.email}</strong><p>{m.message}</p>
        <div className="bo-actions">
          <button className="button" disabled={busy} onClick={()=>change(m.id,m.state==="leido"?"nuevo":"leido")}>{m.state==="leido"?"Marcar como nuevo":"Marcar como leído"}</button>
          <button className="button" disabled={busy} onClick={()=>change(m.id,m.state==="archivado"?"nuevo":"archivado")}>{m.state==="archivado"?"Recuperar":"Archivar"}</button>
        </div>
      </details>)}
      <div className="bo-actions">
        {page>0 && <button className="button" disabled={busy} onClick={()=>setPage(page-1)}>Anterior</button>}
        {total>(page+1)*20 && <button className="button" disabled={busy} onClick={()=>setPage(page+1)}>Siguiente</button>}
      </div>
    </section>
  </AdminLayout>;
}
