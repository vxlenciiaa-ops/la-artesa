import { Link } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { products } from "../data/products";

const categoryTiles = [
  { title: "Chorizos", note: "Con pimentón de la Vera", image: products[0].image, href: "/catalogo?categoria=Chorizos" },
  { title: "Salchichones", note: "Curados con tiempo", image: products[1].image, href: "/catalogo?categoria=Salchichones" },
  { title: "Morcillas", note: "Recetas de nuestra tierra", image: products[2].image, href: "/catalogo?categoria=Morcillas" },
];

export default function HomePage() {
  const featured = products.filter((product) => product.featured);

  return (
    <>
      <section className="hero">
        <img className="hero-photo" src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=2200&q=90" alt="Mesa de campo preparada para compartir productos artesanos" />
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="eyebrow light-eyebrow">EL SABOR DE LO AUTÉNTICO</span>
          <h1>Lo bueno<br />se comparte.</h1>
          <p>Embutidos de nuestra tierra, escogidos con calma y preparados para llegar a tu mesa.</p>
          <Link to="/catalogo" className="button button-cream">Descubre la tienda <span>→</span></Link>
          <span className="hero-note">Pequeños productores · Grandes historias</span>
        </div>
        <div className="hero-index"><span>01</span> / 03</div>
      </section>

      <section className="trust-strip" aria-label="Ventajas de La Artesa">
        <div><span className="trust-icon">✳</span><strong>Origen seleccionado</strong><small>Productores de nuestra tierra</small></div>
        <div><span className="trust-icon">⌁</span><strong>Curación natural</strong><small>El tiempo es el ingrediente</small></div>
        <div><span className="trust-icon">♡</span><strong>Hecho para compartir</strong><small>Como las cosas de antes</small></div>
      </section>

      <section className="section category-section">
        <div className="section-heading">
          <div><span className="eyebrow">DE LA DESPENSA</span><h2>Un sabor para cada momento</h2></div>
          <Link className="text-link" to="/catalogo">Ver toda la tienda <span>→</span></Link>
        </div>
        <div className="category-grid">
          {categoryTiles.map((category, index) => (
            <Link to={category.href} className={`category-tile category-tile-${index + 1}`} key={category.title}>
              <img src={category.image} alt="" loading="lazy" />
              <span className="category-shade" />
              <span className="category-tile-copy"><small>{category.note}</small><strong>{category.title}</strong><i>Explorar <b>↗</b></i></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section featured-section">
        <div className="section-heading">
          <div><span className="eyebrow">PRODUCTOS Y PRECIOS DE DEMOSTRACIÓN</span><h2>Para poner en el centro</h2></div>
          <p>Una selección ficticia de los sabores que más nos gusta compartir.</p>
        </div>
        <div className="product-grid">
          {featured.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
        <div className="center-action"><Link to="/catalogo" className="button button-outline">Ver todos los productos <span>→</span></Link></div>
      </section>

      <section className="story-banner" id="origen">
        <div className="story-image"><img src="https://images.unsplash.com/photo-1516594798947-e65505dbb29d?auto=format&fit=crop&w=1200&q=85" alt="Paisaje de dehesa española al atardecer" loading="lazy" /></div>
        <div className="story-copy">
          <span className="eyebrow">DE DÓNDE VENIMOS</span>
          <h2>Las cosas buenas<br />llevan su tiempo.</h2>
          <p>Creemos en el saber de los pequeños productores, en las recetas que pasan de mano en mano y en sentarse a la mesa sin mirar el reloj.</p>
          <Link className="text-link" to="/quienes-somos">Conoce nuestra historia <span>→</span></Link>
          <span className="story-seal">DESDE<br /><b>SIEMPRE</b></span>
        </div>
      </section>

      <section className="closing-note">
        <span className="closing-mark">❧</span>
        <p>Una buena mesa no necesita mucho.<br /><em>Solo algo que merezca la pena compartir.</em></p>
        <Link to="/catalogo" className="text-link">Encuentra tu favorito <span>→</span></Link>
      </section>
    </>
  );
}
