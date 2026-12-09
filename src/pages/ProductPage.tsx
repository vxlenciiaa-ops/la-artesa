import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageIntro from "../components/PageIntro";
import ProductCard from "../components/ProductCard";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";
import { useProducts } from "../hooks/useProducts";

export default function ProductPage() {
  const { slug } = useParams();
  const { products, loading, error } = useProducts();
  const { addItem } = useCart();

  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  if (loading) {
    return <main className="not-found"><p>Cargando producto...</p></main>;
  }

  if (error) {
    return <main className="not-found"><p>{error}</p></main>;
  }

  const product = products.find((item) => item.slug === slug);

  if (!product) {
    return (
      <main className="not-found">
        <PageIntro
          title="Producto no disponible"
          text="Este producto todavía no está publicado."
        />
        <Link className="button button-dark" to="/catalogo">
          Volver a la tienda
        </Link>
      </main>
    );
  }

  const variant =
    product.variants.find((item) => item.id === selectedVariantId) ??
    product.variants[0];

  const related = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 3);

  const handleAdd = () => {
    if (!variant) return;

    addItem(product, variant, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <main className="product-page">
      <div className="breadcrumbs">
        <Link to="/">Inicio</Link>
        <span>/</span>
        <Link to="/catalogo">La despensa</Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <div className="product-detail">
        <div className="product-detail-image">
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} />
          ) : (
            <div className="product-image-placeholder">
              <span>LA ARTESA</span>
            </div>
          )}
          {product.badge && (
            <span className="product-badge">{product.badge}</span>
          )}
        </div>

        <div className="product-detail-copy">
          <span className="eyebrow">{product.category}</span>
          <h1>{product.name}</h1>

          <p className="detail-description">
            {product.description || "Más información próximamente."}
          </p>

          {product.variants.length > 0 ? (
            <>
              <label className="form-field">
                <span>Elige tu formato</span>
                <select
                  value={variant?.id ?? ""}
                  onChange={(event) => setSelectedVariantId(event.target.value)}
                >
                  {product.variants.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {formatPrice(item.price)}
                    </option>
                  ))}
                </select>
              </label>

              {variant && (
                <strong className="detail-price">
                  {formatPrice(variant.price)}
                </strong>
              )}

              <div className="detail-purchase">
                <div className="quantity-control">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    aria-label="Restar una unidad"
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    aria-label="Añadir una unidad"
                  >
                    +
                  </button>
                </div>

                <button
                  className="button button-dark add-to-cart"
                  onClick={handleAdd}
                  disabled={!variant}
                >
                  {added
                    ? "Añadido a la cesta ✓"
                    : `Añadir a la cesta · ${formatPrice(
                        (variant?.price ?? 0) * quantity
                      )}`}
                </button>
              </div>
            </>
          ) : (
            <p>Formatos y precios próximamente.</p>
          )}

          <p className="detail-delivery">
            Envío previsto a toda España
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section related-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PARA ACOMPAÑAR</span>
              <h2>También te puede gustar</h2>
            </div>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
