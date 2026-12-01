import { useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../data/products";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article className="product-card">
      <Link to={`/producto/${product.slug}`} className="product-image-wrap">
        <img src={product.image} alt={product.name} loading="lazy" />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <span className="quick-view">Ver producto <span aria-hidden="true">↗</span></span>
      </Link>
      <div className="product-card-copy">
        <span className="product-category">{product.category} <span>·</span> {product.origin}</span>
        <Link to={`/producto/${product.slug}`} className="product-title">{product.name}</Link>
        <div className="product-card-bottom">
          <div><strong>{formatPrice(product.price)}</strong><small>{product.format}</small></div>
          <button className={`add-button ${added ? "added" : ""}`} onClick={handleAdd} aria-label={`Añadir ${product.name} a la cesta`}>
            {added ? "✓" : "+"}
          </button>
        </div>
      </div>
    </article>
  );
}
