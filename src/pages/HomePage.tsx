import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useProducts } from "../hooks/useProducts";

export default function HomePage() {
  const { products, loading, error } = useProducts();

  const featured = products.filter((product) => product.featured);

  const categoryTiles = products
    .filter(
      (product, index, array) =>
        array.findIndex((item) => item.category === product.category) === index
    )
    .slice(0, 3);

  return (
    <>
      <section className="hero">
        <img
          className="hero-photo"
          src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=2200&q=90"
          alt="Mesa de campo preparada para compartir productos artesanos"
        />
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="eyebrow light-eyebrow">EL SABOR DE LO AUTÉNTICO</span>
          <h1>Lo bueno<br />se comparte.</h1>
          <p>Embutidos de nuestra tierra, escogidos con calma y preparados para llegar a tu mesa.</p>
          <Link to="/catalogo" className="button button-cream">
            Descubre la tienda <span>→</span>
          </Link>
          <span className="hero-note">Una empresa familiar · El sabor de nuestra tierra</span>
        </div>
        <div className="hero-index"><span>01</span> / 03</div>
      </section>

      <section className="trust-strip" aria-label="Ventajas de La Artesa">
        <div><span className="trust-icon">✳</span><strong>Elaboración propia</strong><small>Tradición y cuidado</small></div>
        <div><span className="trust-icon">⌁</span><strong>Calidad artesanal</strong><small>El sabor de siempre</small></div>
        <div><span className="trust-icon">♡</span><strong>Hecho para compartir</strong><small>Como las cosas de antes</small></div>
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

        {loading ? (
          <p>Cargando categorías...</p>
        ) : categoryTiles.length > 0 ? (
          <div className="category-grid">
            {categoryTiles.map((product, index) => (
              <Link
                to={`/catalogo?categoria=${encodeURIComponent(product.category)}`}
                className={`category-tile category-tile-${index + 1}`}
                key={product.category}
              >
                {product.image_url ? (
                  <img src={product.image_url} alt="" loading="lazy" />
                ) : (
                  <div className="product-image-placeholder">
                    <span>LA ARTESA</span>
                  </div>
                )}
                <span className="category-shade" />
                <span className="category-tile-copy">
                  <small>Descubre nuestros productos</small>
                  <strong>{product.category}</strong>
                  <i>Explorar <b>↗</b></i>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p>Estamos preparando nuestras categorías. ¡Próximamente!</p>
        )}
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
