import { useState, type FormEvent } from "react";
import AdminLayout from "../components/AdminLayout";
import { usePageMeta } from "../hooks/usePageMeta";
import { supabase } from "../lib/supabase";
import { bucket, labels, profile, social, useContent, usePhoto, type Entry, type Kind } from "../lib/content";

function blank(kind: Kind): Entry {
  return { kind, id:"", body:"", title:"", topic:"", alt:"", position:0, published:false, image_path:null };
}

function Editor({ initial, done }: { initial: Entry; done: (message: string) => void }) {
  const [row,setRow] = useState(initial);
  const [image,setImage] = useState<File>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const photo = usePhoto(row.image_path);
  const faq = row.kind === "faq";
  const network = social.some(k => k === row.kind);
  function patch(changes: Partial<Entry>) { setRow(prev => ({...prev,...changes})); }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    let uploaded = "";
    try {
      const { id, ...values } = row;
      values.title = row.title.trim();
      values.topic = row.topic.trim();
      values.body = row.body.trim();
      values.alt = row.alt.trim();
      if (network && values.body) {
        values.body = profile(row.kind,values.body);
        if (!values.body) throw new Error("Introduce la URL HTTPS del perfil oficial de " + labels[row.kind] + ".");
      }
      if (values.published && (!values.body || (!network && !values.title) || (faq && !values.topic) ||
          ((image || values.image_path) && !values.alt))) throw new Error("Completa los campos antes de publicar.");
      if (image) {
        const ext = new Map([["image/jpeg","jpg"],["image/png","png"],["image/webp","webp"]]).get(image.type);
        if (!ext || image.size > 5242880) throw new Error("Elige un JPG, PNG o WebP de hasta 5 MB.");
        const path = crypto.randomUUID() + "." + ext;
        const result = await supabase.storage.from(bucket).upload(path,image);
        if (result.error) throw new Error("No se pudo subir la foto. Comprueba los permisos.");
        uploaded = path;
        values.image_path = path;
      }
      const table = supabase.from("site_content");
      const result = await (id ? table.update(values).eq("id",id) : table.insert(values)).select("id").single();
      if (result.error) {
        if (uploaded && result.status >= 400 && result.status < 500) await supabase.storage.from(bucket).remove([uploaded]);
        throw new Error("No se pudo guardar. Revisa los campos y vuelve a intentarlo.");
      }
      done(values.published ? "Contenido publicado." : "Guardado como borrador. Ya no aparece en la tienda.");
    } catch (e) { setError(e instanceof Error ? e.message : "Error al guardar."); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!window.confirm("¿Eliminar esta pregunta y su respuesta?")) return;
    setBusy(true);
    const result = await supabase.from("site_content").delete().eq("id",row.id).select("id").single();
    setBusy(false);
    if (result.error) setError("No se pudo eliminar la pregunta.");
    else done("Pregunta eliminada.");
  }
  return <form className="bo-editor" onSubmit={save}>
    <h3>{faq ? (row.id ? "Editar pregunta" : "Nueva pregunta") : labels[row.kind]}</h3>
    {faq && <div className="bo-pair">
      <label>Tema<input maxLength={64} value={row.topic} onChange={e=>patch({topic:e.target.value})} /></label>
      <label>Orden<input type="number" min="0" max="9999" value={row.position} onChange={e=>patch({position:Number(e.target.value)})} /></label>
    </div>}
    {!network && <label>{faq ? "Pregunta" : "Titular"}<input maxLength={180} value={row.title} onChange={e=>patch({title:e.target.value})} /></label>}
    {network ? <label>Enlace oficial<input type="url" maxLength={300} value={row.body} onChange={e=>patch({body:e.target.value})} /></label> :
      <label>{faq ? "Respuesta" : "Texto"}<textarea rows={5} maxLength={5000} value={row.body} onChange={e=>patch({body:e.target.value})} /></label>}
    {!network && !faq && <>
      {row.kind === "historia" && <small>Este texto y la imagen también aparecen en la portada.</small>}
      {photo && <img className="bo-preview" src={photo} alt={row.alt} />}
      {row.image_path && <button type="button" className="button" onClick={()=>patch({image_path:null,alt:""})}>Quitar foto de la sección</button>}
      <label>Fotografía · JPG, PNG o WebP hasta 5 MB<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setImage(e.target.files?.[0])} /></label>
      {(image || row.image_path) && <label>Descripción de la foto<input maxLength={200} required={row.published} value={row.alt} onChange={e=>patch({alt:e.target.value})} /></label>}
    </>}
    <label><input type="checkbox" checked={row.published} onChange={e=>patch({published:e.target.checked})} /> Visible en la tienda al guardar</label>
    {error && <p role="alert">{error}</p>}
    <div className="bo-actions">
      <button className="button button-dark" disabled={busy}>{busy ? "Guardando…" : row.published ? "Guardar y publicar" : "Guardar borrador"}</button>
      <button className="button" type="button" disabled={busy} onClick={()=>done("")}>Cancelar</button>
      {faq && row.id && <button className="button" type="button" disabled={busy} onClick={remove}>Eliminar</button>}
    </div>
  </form>;
}

export default function AdminContentPage() {
  usePageMeta({title:"Contenido | La Artesa",description:"Edición de la tienda.",permanentNoindex:true});
  const { rows,loading,error,reload } = useContent(true);
  const [tab,setTab] = useState("La casa");
  const [edit,setEdit] = useState<Entry>();
  const [status,setStatus] = useState("");
  const faq = tab === "Preguntas frecuentes";
  const kinds: Kind[] = faq ? ["faq"] : tab === "Redes" ? [...social] : ["historia","equipo","obrador"];
  const list = faq ? rows.filter(r=>r.kind==="faq") : kinds.map(k=>rows.find(r=>r.kind===k) ?? blank(k));
  function start(item: Entry) { setEdit(item); setStatus(""); }
  return <AdminLayout title="Contenido">
    <section className="admin-card">
      <div className="bo-actions">{["La casa","Preguntas frecuentes","Redes"].map(t=>
        <button key={t} className="button" aria-pressed={tab===t} disabled={!!edit} onClick={()=>{setStatus("");setTab(t);}}>{t}</button>)}</div>
      {status && <p role="status">{status}</p>}
      {loading ? <p>Cargando…</p> : error ? <p role="alert">No se pudo cargar el contenido. <button className="button" onClick={reload}>Reintentar</button></p> :
      edit ? <Editor initial={edit} done={msg=>{setEdit(undefined);setStatus(msg);if(msg)reload();}} /> : <>
        {faq && <button className="button button-dark" onClick={()=>start(blank("faq"))}>+ Nueva pregunta</button>}
        {tab==="Redes" && <p>Publica solo perfiles oficiales. WhatsApp permanece desactivado.</p>}
        {list.map(r=><article className="bo-entry" key={r.id || r.kind}>
          <div><small>{r.published ? "Publicado" : "Borrador"} · {r.topic || labels[r.kind]}</small>
          <strong>{r.title || r.body || labels[r.kind]}</strong></div>
          <button className="button" onClick={()=>start(r)}>Editar</button>
        </article>)}
      </>}
    </section>
  </AdminLayout>;
}
