import { limitOf, inventoryLabel } from "../lib/inventory";
import { cardTilt } from "../utils/cardTilt";
import type { MouseEvent } from "react";
import { flyToCart } from "../utils/flyToCart";
import { useReveal } from "../hooks/useReveal";
import { useState } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../types/product";
import FavoriteButton from "./FavoriteButton";
import PiecePrice from "./PiecePrice";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }: { product: Product }) {
  const { addItem, items } = useCart();
  const [added, setAdded] = useState(false);

  const cardRef = useReveal<HTMLElement>();
  const [selected, setSelected] = useState("");
  const variant = product.variants.find(item => item.id === selected) ?? product.variants[0];
  const detail = `/producto/${product.slug}` + (selected ? "?formato=" + encodeURIComponent(selected) : "");

  const limit = limitOf(variant?.stock);
  const remaining = limit - (items.find(line => line.variant.id === variant?.id)?.quantity ?? 0);
  const unavailable = !limit ? inventoryLabel(variant?.stock) : "Límite en la cesta";
  const blocked = !variant || remaining < 1;
  const handleAdd = (event: MouseEvent<HTMLButtonElement>) => {
    if (!variant || blocked) return;

    addItem(product, variant);
    flyToCart(event.currentTarget);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article ref={cardRef} {...cardTilt} className="product-card reveal">
      <FavoriteButton product={product} />
      <Link to={detail} className="product-image-wrap">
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

        <Link to={detail} className="product-title">
          {product.name}
        </Link>

        <div className="product-card-bottom">
          {variant ? (
            <>
              {product.variants.length > 1 ? (
                <select className="card-format" aria-label={`Formato de ${product.name}`}
                  value={variant.id} onChange={event => {
                    setSelected(event.target.value);
                    setAdded(false);
                  }}>
                  {product.variants.map(item => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              ) : <span className="single-format">{variant.name}</span>}
              <PiecePrice variant={variant} />
            </>
          ) : <span>Sin formato disponible</span>}

          <button
            className={`add-button ${added ? "added" : ""}`}
            onClick={handleAdd}
            disabled={blocked}
            aria-live="polite"
          >
            {!variant ? "Próximamente" : added ? "Añadido ✓" : blocked ? unavailable : "Añadir al carrito"}
            <span className="sr-only"> · {product.name}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
