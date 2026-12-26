import { useState, type FormEvent } from "react";
import AdminLayout from "../components/AdminLayout";
import { usePageMeta } from "../hooks/usePageMeta";
import { useProducts } from "../hooks/useProducts";
import { bucket, usePhoto } from "../lib/content";
import { useRecipes, type Recipe } from "../lib/recipes";
import { supabase } from "../lib/supabase";

const empty: Recipe = { id:"", title:"", ingredients:"", steps:"", prep_minutes:null, cook_minutes:null,
  image_path:null, alt:"", product_ids:[], approved:false, published:false };

function Editor({ initial, done }: { initial: Recipe; done: (status:string)=>void }) {
  const [row,setRow] = useState(initial);
  const [file,setFile] = useState<File>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const { products,error:loadError } = useProducts();
  const photo = usePhoto(row.image_path);
  function patch(values: Partial<Recipe>) {
    setRow(old=>({...old,approved:false,...values}));
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const publish = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value")==="publish";
    const {id,title,ingredients,steps,prep_minutes,cook_minutes,product_ids,alt,approved} = row;
    let path = row.image_path;
    if (!title.trim()) return setError("Añade un título.");
    if (publish && (!approved || !ingredients.trim() || !steps.trim() || prep_minutes===null ||
        cook_minutes===null || ((file || path) && !alt.trim()))) {
      return setError("Completa los tiempos, los ingredientes, los pasos y la descripción de la foto si la hay. Confirma la validación del productor.");
    }
    if (!publish && initial.published && !window.confirm("¿Retirar esta receta de la tienda y guardarla como borrador?")) return;
    setBusy(true);
    setError("");
    try {
      if (file) {
        const ext = new Map([["image/jpeg","jpg"],["image/png","png"],["image/webp","webp"]]).get(file.type);
        if (!ext || file.size>5242880) throw new Error("Usa JPG, PNG o WebP de hasta 5 MB.");
        path = crypto.randomUUID()+"."+ext;
        const upload = await supabase.storage.from(bucket).upload(path,file);
        if (upload.error) throw new Error("No se pudo subir la foto.");
      }
      const values = {title:title.trim(),ingredients:ingredients.trim(),steps:steps.trim(),
        prep_minutes,cook_minutes,product_ids,image_path:path,alt:alt.trim(),approved,published:publish};
      const table = supabase.from("recipes");
      const result = await (id ? table.update(values).eq("id",id) : table.insert(values)).select("id").single();
      if (result.error) {
        if (file && path && result.status>=400 && result.status<500) await supabase.storage.from(bucket).remove([path]);
        throw new Error("No se pudo guardar la receta. Revisa los campos y los permisos.");
      }
      done(publish ? "Receta publicada." : "Borrador guardado.");
    } catch (err) { setError(err instanceof Error ? err.message : "Error al guardar."); }
    finally { setBusy(false); }
  }
  return <form className="bo-editor" onSubmit={save}>
    <h2>{row.id ? "Editar receta" : "Nueva receta"}</h2>
    <label>Título<input required maxLength={150} value={row.title} onChange={e=>patch({title:e.target.value})}/></label>
    <div className="bo-pair">
      <label>Preparación (min)<input type="number" min="1" max="10080" value={row.prep_minutes ?? ""}
        onChange={e=>patch({prep_minutes:e.target.value ? Number(e.target.value) : null})}/></label>
      <label>Cocción (min, 0 si no lleva)<input type="number" min="0" max="10080" value={row.cook_minutes ?? ""}
        onChange={e=>patch({cook_minutes:e.target.value ? Number(e.target.value) : null})}/></label>
    </div>
    <label>Ingredientes · uno por línea<textarea rows={5} maxLength={4000} value={row.ingredients} onChange={e=>patch({ingredients:e.target.value})}/></label>
    <label>Preparación · un paso por línea<textarea rows={7} maxLength={8000} value={row.steps} onChange={e=>patch({steps:e.target.value})}/></label>
    {photo && <img className="bo-preview" src={photo} alt={row.alt}/>}
    {row.image_path && <button className="button" type="button" onClick={()=>patch({image_path:null,alt:""})}>Quitar foto actual</button>}
    <label>Foto opcional · JPG, PNG o WebP hasta 5 MB<input type="file" accept="image/jpeg,image/png,image/webp"
      onChange={e=>{setFile(e.target.files?.[0]);patch({});}}/></label>
    <label>Descripción de la foto<input maxLength={200} value={row.alt} onChange={e=>patch({alt:e.target.value})}/></label>
    <fieldset className="bo-inventory"><legend>Productos vinculados</legend>
      {loadError && <p role="alert">{loadError}</p>}
      {products.map(p=><label key={p.id}><input type="checkbox" checked={row.product_ids.includes(p.id)}
        onChange={e=>patch({product_ids:e.target.checked ? [...row.product_ids,p.id] : row.product_ids.filter(v=>v!==p.id)})}/>{p.name}</label>)}
    </fieldset>
    <label><input type="checkbox" checked={row.approved} onChange={e=>patch({approved:e.target.checked})}/>El productor ha validado esta versión</label>
    {error && <p role="alert">{error}</p>}
    <div className="bo-actions">
      <button className="button" disabled={busy} value="draft">{initial.published ? "Retirar y guardar borrador" : "Guardar borrador"}</button>
      <button className="button button-dark" disabled={busy || !row.approved} value="publish">Publicar receta</button>
      <button className="button" type="button" disabled={busy} onClick={()=>done("")}>Cancelar</button>
    </div>
  </form>;
}

export default function AdminRecipesPage() {
  usePageMeta({title:"Recetas | Administración",description:"Gestionar recetas",permanentNoindex:true});
  const { rows,loading,error,reload } = useRecipes(true);
  const [edit,setEdit] = useState<Recipe>();
  const [status,setStatus] = useState("");
  function start(row:Recipe) { setStatus(""); setEdit(row); }
  return <AdminLayout title="Recetas"><section className="admin-card">
    {status && <p role="status">{status}</p>}
    {edit ? <Editor initial={edit} done={s=>{setEdit(undefined);setStatus(s);reload();}}/> :
      loading ? <p>Cargando…</p> : error ? <button className="button" onClick={reload}>Error al cargar. Reintentar</button> : <>
      <div className="bo-actions"><button className="button button-dark" onClick={()=>start(empty)}>+ Nueva receta</button></div>
      {rows.map(r=><article className="bo-entry" key={r.id}>
        <div><h3>{r.title}</h3><small>{r.published ? "Publicada" : "Borrador"}</small></div>
        <button className="button" onClick={()=>start(r)}>Editar</button>
      </article>)}
    </>}
  </section></AdminLayout>;
}
