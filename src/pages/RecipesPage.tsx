import { Link } from "react-router-dom";
import PageIntro from "../components/PageIntro";
import { usePageMeta } from "../hooks/usePageMeta";
import { useProducts } from "../hooks/useProducts";
import { usePhoto } from "../lib/content";
import { useRecipes, type Recipe } from "../lib/recipes";
import type { Product } from "../types/product";

function lines(text:string) {
  return text.split("\n").map(line=>line.trim()).filter(Boolean).map((line,i)=><li key={i}>{line}</li>);
}

function RecipeCard({row,products}:{row:Recipe;products:Product[]}) {
  const photo = usePhoto(row.image_path);
  const links = products.filter(p=>row.product_ids.includes(p.id));
  return <article className="recipe-sheet">
    {photo && <img loading="lazy" src={photo} alt={row.alt}/>}
    <header>
      <h2>{row.title}</h2>
      <p>Preparación · {row.prep_minutes} min &nbsp; / &nbsp; {row.cook_minutes ? "Cocción · "+row.cook_minutes+" min" : "Sin cocción"}</p>
    </header>
    <div><h3>Ingredientes</h3><ul>{lines(row.ingredients)}</ul></div>
    <div><h3>Preparación</h3><ol>{lines(row.steps)}</ol></div>
    {links.length>0 && <footer><h3>En nuestra tienda</h3>
      {links.map(p=><Link className="text-link" key={p.id} to={"/producto/"+p.slug}>{p.name} ↗</Link>)}
    </footer>}
  </article>;
}

export default function RecipesPage() {
  usePageMeta({title:"Recetas | La Artesa",description:"Recetas con las especialidades de La Artesa."});
  const {rows,error,loading,reload} = useRecipes();
  const {products} = useProducts();
  return <main className="recipe-book">
    <PageIntro eyebrow="LA ARTESA" title="Recetas de la casa"/>
    {loading ? <p>Cargando…</p> : error ? <button className="button" onClick={reload}>Error al cargar. Reintentar</button> :
      rows.length ? rows.map(row=><RecipeCard key={row.id} row={row} products={products}/>) :
      <p>Aún no hay recetas publicadas. <Link className="text-link" to="/catalogo">Ver catálogo ↗</Link></p>}
  </main>;
}
