import { usePageMeta } from "../hooks/usePageMeta";

import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useProducts } from "../hooks/useProducts";
import { CATEGORIES } from "../data/categories";

export default function HomePage() {
  usePageMeta({ title: "Inicio | La Artesa", description: "Conoce La Artesa y explora la presentación de su tienda de embutidos." });
  const { products, loading, error } = useProducts();

  const featured = products.filter((product) => product.featured);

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
        <div className="hero-content">
          <span className="eyebrow light-eyebrow">FÁBRICA DE EMBUTIDOS CASEROS</span>
          <h1>El <em>sabor</em> de lo que nunca debería perderse.</h1>
          <p>Morcilla, tasajo de venado, chorizo y salchichón elaborados en nuestra fábrica como siempre: recetas de familia y el tiempo que merece lo bien hecho.</p>
          <div className="hero-actions">
            <Link to="/catalogo" className="button button-primary">
              Ver catálogo <span aria-hidden="true">→</span>
            </Link>
            <Link to="/#origen" className="button button-gold-outline">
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

      <section className="trust-strip" aria-label="Ventajas de La Artesa">
        <div><span className="trust-icon" aria-hidden="true">✦</span><strong>Elaboración artesanal</strong><small>Desde nuestra fábrica</small></div>
        <div><span className="trust-icon" aria-hidden="true">◈</span><strong>Cuatro especialidades</strong><small>Morcilla, venado, chorizo y salchichón</small></div>
        <div><span className="trust-icon" aria-hidden="true">✓</span><strong>Compra como invitado</strong><small>Sin registrarte</small></div>
        <div><span className="trust-icon" aria-hidden="true">⌖</span><strong>Seguimiento de pedido</strong><small>Con tu código privado</small></div>
      </section>

      <section className="section category-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">DE LA DESPENSA</span>
            <h2>Un sabor para cada momento</h2>
          </div>
          <Link className="text-link" to="/catalogo">
            Ver toda la tienda <span>→</span>
          </Link>
        </div>

        <div className="category-grid">
          {CATEGORIES.map((category, index) => {
            const categoryProduct = products.find(
              (product) => product.category === category
            );

            return (
              <Link
                to={`/catalogo?categoria=${encodeURIComponent(category)}`}
                className={`category-tile category-tile-${index + 1}`}
                key={category}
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
                  <small>Descubre nuestros productos</small>
                  <strong>{category}</strong>
                  <i>Explorar <b>↗</b></i>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section featured-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SELECCIÓN DE LA CASA</span>
            <h2>Para poner en el centro</h2>
          </div>
          <p>Los sabores de La Artesa, directamente a tu mesa.</p>
        </div>

        {loading ? (
          <p>Cargando productos...</p>
        ) : error ? (
          <p>No hemos podido cargar los productos.</p>
        ) : featured.length > 0 ? (
          <>
            <div className="product-grid">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div className="center-action">
              <Link to="/catalogo" className="button button-outline">
                Ver todos los productos <span>→</span>
              </Link>
            </div>
          </>
        ) : (
          <div className="empty-results">
            <h2>Próximamente en La Artesa</h2>
            <p>Estamos preparando nuestros productos para que puedas comprarlos desde aquí.</p>
            <Link to="/catalogo" className="text-link">
              Visitar la tienda →
            </Link>
          </div>
        )}
      </section>

      <section className="story-banner" id="origen">
        <div className="story-image">
          <img
            src="https://images.unsplash.com/photo-1516594798947-e65505dbb29d?auto=format&fit=crop&w=1200&q=85"
            alt="Paisaje de campo al atardecer"
            loading="lazy"
          />
        </div>
        <div className="story-copy">
          <span className="eyebrow">DE DÓNDE VENIMOS</span>
          <h2>Las cosas buenas<br />llevan su tiempo.</h2>
          <p>Somos una empresa familiar dedicada a elaborar embutidos con el cuidado y la tradición de siempre.</p>
          <Link className="text-link" to="/quienes-somos">
            Conoce nuestra historia <span>→</span>
          </Link>
          <span className="story-seal">DESDE<br /><b>SIEMPRE</b></span>
        </div>
      </section>

      <section className="closing-note">
        <span className="closing-mark">❧</span>
        <p>Una buena mesa no necesita mucho.<br /><em>Solo algo que merezca la pena compartir.</em></p>
        <Link to="/catalogo" className="text-link">
          Encuentra tu favorito <span>→</span>
        </Link>
      </section>
    </>
  );
}
