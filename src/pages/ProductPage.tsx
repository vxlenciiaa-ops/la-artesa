import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageIntro from "../components/PageIntro";
import ProductCard from "../components/ProductCard";
import { formatPrice, products } from "../data/products";
import { useCart } from "../context/CartContext";

export default function ProductPage() {
  const { slug } = useParams();
  const product = products.find((item) => item.slug === slug);
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product) {
    return <main className="not-found"><PageIntro title="No encontramos este producto" text="Quizá se ha ido a dar una vuelta por la despensa." /><Link className="button button-dark" to="/catalogo">Volver a la tienda</Link></main>;
  }

  const related = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 3);

  const handleAdd = () => {
    addItem(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <main className="product-page">
      <div className="breadcrumbs"><Link to="/">Inicio</Link><span>/</span><Link to="/catalogo">La despensa</Link><span>/</span><span>{product.name}</span></div>
      <div className="product-detail">
        <div className="product-detail-image"><img src={product.image} alt={product.name} />{product.badge && <span className="product-badge">{product.badge}</span>}</div>
        <div className="product-detail-copy">
          <span className="eyebrow">{product.category} · {product.origin}</span>
          <h1>{product.name}</h1>
          <span className="detail-format">{product.format}</span>
          <strong className="detail-price">{formatPrice(product.price)}</strong>
          <span className="detail-demo">Producto y precio ficticios · Catálogo de demostración</span>
          <p className="detail-description">{product.description}</p>
          <div className="detail-origin"><span>✳</span><p><strong>Con origen y apellido</strong><br />Seleccionado en {product.origin}, de manos que conocen bien su oficio.</p></div>
          <div className="detail-purchase">
            <div className="quantity-control" aria-label="Cantidad">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Restar una unidad">−</button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} aria-label="Añadir una unidad">+</button>
            </div>
            <button className="button button-dark add-to-cart" onClick={handleAdd}>{added ? "Añadido a la cesta ✓" : "Añadir a la cesta · " + formatPrice(product.price * quantity)}</button>
          </div>
          <p className="detail-delivery">Envío a toda España · Preparado con cuidado para ti</p>
        </div>
      </div>
      <section className="product-story">
        <span className="eyebrow">EL SABOR DE LO AUTÉNTICO</span>
        <h2>Hecho sin prisas.<br />Disfrutado como siempre.</h2>
        <p>En La Artesa creemos que detrás de cada buen embutido hay una historia que merece llegar a tu mesa. Por eso escogemos productos elaborados con respeto por la tradición y el sabor de nuestra tierra.</p>
      </section>
      {related.length > 0 && <section className="section related-section"><div className="section-heading"><div><span className="eyebrow">PARA ACOMPAÑAR</span><h2>También te puede gustar</h2></div></div><div className="product-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>}
    </main>
  );
}
