import { cardTilt } from "../utils/cardTilt";
import type { MouseEvent } from "react";
import { flyToCart } from "../utils/flyToCart";
import { useReveal } from "../hooks/useReveal";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../types/product";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const cardRef = useReveal<HTMLElement>();
  const variant = product.variants[0];

  const handleAdd = (event: MouseEvent<HTMLButtonElement>) => {
    if (!variant) return;

    addItem(product, variant);
    flyToCart(event.currentTarget);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article ref={cardRef} {...cardTilt} className="product-card reveal">
      <Link to={`/producto/${product.slug}`} className="product-image-wrap">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} loading="lazy" />
        ) : (
          <div className="product-image-placeholder">
            <span>LA ARTESA</span>
          </div>
        )}

        {product.badge && (
          <span className="product-badge">{product.badge}</span>
        )}

        <span className="quick-view">
          Ver producto <span aria-hidden="true">↗</span>
        </span>
      </Link>

      <div className="product-card-copy">
        <span className="product-category">{product.category}</span>

        <Link to={`/producto/${product.slug}`} className="product-title">
          {product.name}
        </Link>

        <div className="product-card-bottom">
          <div>
            {variant ? (
              <>
                <strong>{formatPrice(variant.price)}</strong>
                <small>{variant.name}</small>
              </>
            ) : (
              <span>Sin formato disponible</span>
            )}
          </div>

          <button
            className={`add-button ${added ? "added" : ""}`}
            onClick={handleAdd}
            disabled={!variant}
            aria-live="polite"
          >
            {!variant ? "Próximamente" : added ? "Añadido ✓" : "Añadir al carrito"}
            <span className="sr-only"> · {product.name}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
