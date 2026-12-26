import { useRecipes } from "../lib/recipes";
import { CATEGORIES } from "../data/categories";
import { useContent, social, labels, profile } from "../lib/content";
import { Link } from "react-router-dom";
import Brand from "./Brand";

export default function Footer() {
  const { rows: recipes } = useRecipes(false,true);
  const { rows } = useContent();
  const links = social.map(kind => ({kind,url:profile(kind,rows.find(r=>r.kind===kind)?.body ?? "")})).filter(l=>l.url);
  const paths = {
    instagram: "M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 7h1",
    facebook: "M14 22v-9h3l.5-4H14V7q0-2 2-2h2V2h-3q-5 0-5 5v2H7v4h3v9z",
    tiktok: "M10 10a6 6 0 1 0 6 6V9q2 2 5 2V7q-5-1-5-5h-4v14a2 2 0 1 1-2-2z",
  };

  return (
    <footer className="site-footer">
      <div className={links.length ? "footer-main" : "footer-main no-social"}>
        <div className="footer-brand">
          <Brand />
          <p>
            Sabores de nuestra tierra, escogidos con el cariño de quien sabe
            que las mejores cosas se hacen despacio.
          </p>
        </div>

        <div className="footer-column">
          <h3>La tienda</h3>
          <Link to="/catalogo">Todos los productos</Link>
          {recipes.length > 0 && <Link to="/recetas">Recetas</Link>}
          {CATEGORIES.map(category => (
            <Link key={category} to={`/catalogo?categoria=${encodeURIComponent(category)}`}>
              {category}
            </Link>
          ))}
        </div>

        <div className="footer-column">
          <h3>Te ayudamos</h3>
          <Link to="/seguimiento-pedido">Seguimiento de pedido</Link>
          <Link to="/envios">Envíos y devoluciones</Link>
          <Link to="/preguntas-frecuentes">Preguntas frecuentes</Link>
          <Link to="/contacto">Contacto</Link>
          <Link to="/quienes-somos">Quiénes somos</Link>
        </div>

        {!!links.length && <div className="footer-column footer-social">
          <h3>Redes sociales</h3>
          {links.map(({kind,url})=><a key={kind} href={url} target="_blank" rel="noopener noreferrer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={paths[kind]}/></svg>
            {labels[kind]}</a>)}
        </div>}
      </div>

      <div className="footer-signature" aria-hidden="true">LA ARTESA</div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} La Artesa · Tienda de demostración</span>
        <span>Hecho con mimo y un poquito de pimentón.</span>
      </div>
    </footer>
  );
}

