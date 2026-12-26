import { enabled, useContent, usePhoto } from "../lib/content";
import Embers from "../components/Embers";
import { cardTilt } from "../utils/cardTilt";
import { useReveal } from "../hooks/useReveal";
import { usePageMeta } from "../hooks/usePageMeta";

import { Link } from "react-router-dom";
import { useProducts } from "../hooks/useProducts";
import { CATEGORIES } from "../data/categories";

export default function HomePage() {
  usePageMeta({ title: "Inicio | La Artesa", description: "Conoce La Artesa y explora la presentación de su tienda de embutidos." });
  const { products, loading, error } = useProducts();

  const categoryHeading = useReveal<HTMLDivElement>();
  const categoriesRef = useReveal<HTMLDivElement>();
  const content = useContent();
  const story = content.rows.find(row=>row.kind==="historia");
  const photo = usePhoto(story?.image_path);
  const showStory = !enabled || !!story;
  const storyRef = useReveal<HTMLElement>();
  const closingRef = useReveal<HTMLElement>();
  const selection = CATEGORIES.map(category => ({
    category,
    product: products.find(item => item.category === category),
  }));

  return (
    <>
      <section className="hero">
        {/* Fotografía ilustrativa provisional; sustituir por fotografía real de la fábrica. */}
        <img
          className="hero-photo"
          src="/images/hero-embutidos-la-artesa.jpg"
          alt="Embutidos artesanales de La Artesa sobre madera oscura (imagen ilustrativa)"
          fetchPriority="high"
        />
        <div className="hero-overlay" aria-hidden="true" />
        <Embers />
        <div className="hero-content">
          <span className="eyebrow light-eyebrow">FÁBRICA DE EMBUTIDOS CASEROS</span>
          <h1>El <em>sabor</em> de lo que nunca debería perderse.</h1>
          <div className="hero-actions">
            <Link to="/catalogo" className="button button-primary">
              Ver catálogo <span aria-hidden="true">→</span>
            </Link>
            <Link to={showStory ? "/#origen" : "/quienes-somos"} className="button button-gold-outline">
              Nuestra historia <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="hero-points">
            <li>Recetas tradicionales</li>
            <li>Elaboración propia</li>
            <li>Hecho en nuestra fábrica</li>
          </ul>
        </div>
      </section>

      <div className="specialty-marquee">
        <div className="specialty-track">
          {[0, 1].map(copy => (
            <div className="specialty-copy" key={copy} aria-hidden={copy === 1}>
              {["MORCILLA", "TASAJO DE VENADO", "CHORIZO", "SALCHICHÓN"].map(name => (
                <span key={name}>{name} <b aria-hidden="true">✦</b></span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="trust-strip" aria-label="Ventajas de La Artesa">
        <div><span className="trust-icon" aria-hidden="true">✦</span><strong>Elaboración artesanal</strong><small>Desde nuestra fábrica</small></div>
        <div><span className="trust-icon" aria-hidden="true">◈</span><strong>Nuestras especialidades</strong><small>Morcilla, tasajo de venado, chorizo y salchichón</small></div>
        <div><span className="trust-icon" aria-hidden="true">✓</span><strong>Compra como invitado</strong><small>Sin registrarte</small></div>
        <div><span className="trust-icon" aria-hidden="true">⌖</span><strong>Seguimiento de pedido</strong><small>Con tu código privado</small></div>
      </section>

      <section className="section category-section">
        <div ref={categoryHeading} className="section-heading reveal">
          <div>
            <span className="eyebrow">NUESTRA SELECCIÓN</span>
            <h2>Nuestras especialidades</h2>
          </div>
          <Link className="button button-outline" to="/catalogo">
            Ver todo el catálogo <span>→</span>
          </Link>
        </div>

        <div ref={categoriesRef} className="category-grid">
          {selection.map(({ category, product: categoryProduct }, index) => {
            const upcoming = !loading && !error && !categoryProduct;
            const label = upcoming ? "Próximamente" : "Ver productos";
            return (
              <Link
                to={`/catalogo?categoria=${encodeURIComponent(category)}`}
                className={`category-tile reveal category-tile-${index + 1}`}
                key={category}
                data-number={String(index + 1).padStart(2, "0")}
                aria-label={`${category} · ${label}`}
                {...cardTilt}
              >
                {categoryProduct?.image_url ? (
                  <img src={categoryProduct.image_url} alt="" loading="lazy" />
                ) : (
                  <div className="product-image-placeholder">
                    <span>LA ARTESA</span>
                  </div>
                )}
                <span className="category-shade" />
                <span className="category-tile-copy">
                  <small>Especialidad de la casa</small>
                  <strong>{category}</strong>
                  <i>{label} <b aria-hidden="true">↗</b></i>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <div id="origen">
      {showStory ? <section ref={storyRef} className="story-banner reveal">
        {/* Fotografía ilustrativa de la portada. */}
        <div className="story-image">
          <img
            src={photo || "/images/hero-embutidos-la-artesa.jpg"}
            alt={photo ? story?.alt : ""}
            loading="lazy"
          />
        </div>
        <div className="story-copy">
          <span className="eyebrow">DE DÓNDE VENIMOS</span>
          <h2>{story?.title || <>Las cosas buenas<br />llevan su tiempo.</>}</h2>
          <p>{story?.body || "Somos una empresa familiar dedicada a elaborar embutidos con el cuidado y la tradición de siempre."}</p>
          <Link className="text-link" to="/quienes-somos">
            Conoce nuestra historia <span>→</span>
          </Link>
          <span className="story-seal">DESDE<br /><b>SIEMPRE</b></span>
        </div>
      </section> : !content.loading && <Link className="story-alternative text-link" to="/quienes-somos">Quiénes somos →</Link>}
      </div>

      <section ref={closingRef} className="closing-note reveal">
        <span className="closing-mark">❧</span>
        <p>Una buena mesa no necesita mucho.<br /><em>Solo algo que merezca la pena compartir.</em></p>
        <Link to="/catalogo" className="button button-primary">
          Encuentra tu favorito <span>→</span>
        </Link>
      </section>
    </>
  );
}
