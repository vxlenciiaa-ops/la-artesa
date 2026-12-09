import { useState } from "react";
import { Link } from "react-router-dom";
import PageIntro from "../components/PageIntro";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";

const SHIPPING = 5.9;

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    postalCode: "",
    city: "",
    province: "",
    notes: "",
  });

  const shipping = subtotal === 0 || subtotal >= 60 ? 0 : SHIPPING;
  const total = subtotal + shipping;

  const setField = (field: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  if (submitted) {
    return (
      <main className="checkout-confirmation">
        <span className="confirmation-icon">✓</span>
        <span className="eyebrow">DEMO COMPLETADA</span>
        <h1>Así de bien<br />podría empezar.</h1>
        <p>No se ha enviado ningún pedido ni se ha realizado ningún pago.</p>
        <Link className="button button-dark" to="/catalogo">
          Volver a la tienda
        </Link>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <PageIntro
        eyebrow="TU DESPENSA"
        title={step === 1 ? "Tu cesta" : step === 2 ? "¿Dónde lo llevamos?" : "Repasa tu compra"}
        text="Una buena elección merece llegar bien a la mesa."
      />

      <div className="demo-notice">
        <span>i</span>
        <p><strong>Modo demostración.</strong> Todavía no se recogen pedidos ni se realizan pagos.</p>
      </div>

      <div className="checkout-steps">
        {["Tu cesta", "Tus datos", "Confirmación"].map((label, index) => (
          <div
            className={step >= index + 1 ? "checkout-step active" : "checkout-step"}
            key={label}
          >
            <span>{step > index + 1 ? "✓" : `0${index + 1}`}</span>
            <small>{label}</small>
          </div>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="empty-cart">
          <span className="empty-cart-icon">♧</span>
          <h2>Tu cesta aún está esperando</h2>
          <p>Hay sabores que merecen un sitio en tu mesa.</p>
          <Link className="button button-dark" to="/catalogo">
            Descubrir la despensa
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-main">
            {step === 1 && (
              <div className="cart-items">
                {items.map(({ product, variant, quantity }) => (
                  <article className="cart-item" key={variant.id}>
                    <Link
                      to={`/producto/${product.slug}`}
                      className="cart-item-image"
                    >
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} />
                      ) : (
                        <span>LA ARTESA</span>
                      )}
                    </Link>

                    <div className="cart-item-info">
                      <span className="product-category">{product.category}</span>
                      <Link
                        to={`/producto/${product.slug}`}
                        className="cart-item-title"
                      >
                        {product.name}
                      </Link>
                      <small>{variant.name}</small>
                      <button
                        className="remove-item"
                        onClick={() => removeItem(variant.id)}
                      >
                        Eliminar
                      </button>
                    </div>

                    <div className="cart-item-controls">
                      <div className="quantity-control">
                        <button
                          onClick={() => updateQuantity(variant.id, quantity - 1)}
                          aria-label={`Restar ${product.name}`}
                        >
                          −
                        </button>
                        <span>{quantity}</span>
                        <button
                          onClick={() => updateQuantity(variant.id, quantity + 1)}
                          aria-label={`Añadir ${product.name}`}
                        >
                          +
                        </button>
                      </div>
                      <strong>{formatPrice(variant.price * quantity)}</strong>
                    </div>
                  </article>
                ))}

                <Link to="/catalogo" className="text-link back-to-shop">
                  ← Seguir mirando
                </Link>
              </div>
            )}

            {step === 2 && (
              <form
                className="checkout-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  setStep(3);
                }}
              >
                <div className="form-section-title">
                  <span>01</span><h2>Datos de contacto</h2>
                </div>

                <div className="form-grid">
                  <label className="form-field full">
                    <span>Nombre y apellidos *</span>
                    <input required autoComplete="name" value={form.name} onChange={(e) => setField("name", e.target.value)} />
                  </label>
                  <label className="form-field">
                    <span>Correo electrónico *</span>
                    <input required type="email" autoComplete="email" value={form.email} onChange={(e) => setField("email", e.target.value)} />
                  </label>
                  <label className="form-field">
                    <span>Teléfono *</span>
                    <input required type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setField("phone", e.target.value)} />
                  </label>
                </div>

                <div className="form-section-title address-title">
                  <span>02</span><h2>Dirección de entrega</h2>
                </div>

                <div className="form-grid">
                  <label className="form-field full">
                    <span>Dirección *</span>
                    <input required autoComplete="street-address" value={form.address} onChange={(e) => setField("address", e.target.value)} />
                  </label>
                  <label className="form-field">
                    <span>Código postal *</span>
                    <input required autoComplete="postal-code" inputMode="numeric" value={form.postalCode} onChange={(e) => setField("postalCode", e.target.value)} />
                  </label>
                  <label className="form-field">
                    <span>Localidad *</span>
                    <input required autoComplete="address-level2" value={form.city} onChange={(e) => setField("city", e.target.value)} />
                  </label>
                  <label className="form-field full">
                    <span>Provincia *</span>
                    <input required autoComplete="address-level1" value={form.province} onChange={(e) => setField("province", e.target.value)} />
                  </label>
                  <label className="form-field full">
                    <span>Nota para la entrega (opcional)</span>
                    <textarea rows={3} value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
                  </label>
                </div>

                <button className="text-link form-back" type="button" onClick={() => setStep(1)}>
                  ← Volver a la cesta
                </button>
                <button className="button button-dark checkout-continue" type="submit">
                  Revisar compra <span>→</span>
                </button>
              </form>
            )}

            {step === 3 && (
              <div className="review-panel">
                <div className="form-section-title">
                  <span>01</span><h2>Datos de entrega</h2>
                  <button className="text-link" onClick={() => setStep(2)}>Editar</button>
                </div>

                <p>
                  {form.name}<br />
                  {form.address}<br />
                  {form.postalCode} {form.city}, {form.province}<br />
                  {form.email} · {form.phone}
                </p>

                {form.notes && <p><strong>Nota:</strong> {form.notes}</p>}

                <div className="form-section-title review-items-title">
                  <span>02</span><h2>Tu selección</h2>
                  <button className="text-link" onClick={() => setStep(1)}>Editar</button>
                </div>

                {items.map(({ product, variant, quantity }) => (
                  <div className="review-item" key={variant.id}>
                    <span>{quantity} × {product.name} ({variant.name})</span>
                    <strong>{formatPrice(variant.price * quantity)}</strong>
                  </div>
                ))}

                <button className="text-link form-back" onClick={() => setStep(2)}>
                  ← Volver a los datos
                </button>
                <button className="button button-dark checkout-continue" onClick={() => setSubmitted(true)}>
                  Finalizar demostración <span>→</span>
                </button>
                <p className="no-payment-note">
                  Esto es solo una vista previa. No se creará un pedido ni se procesará ningún pago.
                </p>
              </div>
            )}
          </section>

          <aside className="order-summary">
            <h2>Resumen</h2>
            <div className="summary-row">
              <span>Productos · {items.reduce((count, item) => count + item.quantity, 0)}</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div className="summary-row">
              <span>Envío</span>
              <strong>{shipping === 0 ? (subtotal >= 60 ? "Gratis" : "—") : formatPrice(shipping)}</strong>
            </div>

            {subtotal > 0 && subtotal < 60 && (
              <div className="shipping-progress">
                <div>
                  <span
                    className="shipping-progress-fill"
                    style={{ width: `${Math.min((subtotal / 60) * 100, 100)}%` }}
                  />
                </div>
                <small>Te faltan {formatPrice(60 - subtotal)} para el envío gratis</small>
              </div>
            )}

            <div className="summary-total">
              <span>Total</span><strong>{formatPrice(total)}</strong>
            </div>
            <small className="tax-note">IVA incluido · Envío previsto a toda España</small>

            {step === 1 && (
              <button
                className="button button-dark summary-button"
                disabled={!items.length}
                onClick={() => setStep(2)}
              >
                Continuar con la compra <span>→</span>
              </button>
            )}

            <div className="summary-safe">
              <span>♧</span> Compra de demostración, sin cobros reales
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
