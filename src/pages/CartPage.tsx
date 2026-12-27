import CartSuggestions from "../components/CartSuggestions";
import { recipesEnabled } from "../lib/recipes";
import { availability, inventoryEnabled, limitOf, type Availability } from "../lib/inventory";
import { usePageMeta } from "../hooks/usePageMeta";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PageIntro from "../components/PageIntro";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";
import { supabase } from "../lib/supabase";

const SHIPPING = 5.9;

function CopyValue({value,label}:{value:string;label:string}) {
  const [result,setResult]=useState("");
  return <button className="tracking-switch" type="button" onClick={async()=>{
    try { await navigator.clipboard.writeText(value); setResult("Copiado"); }
    catch { setResult("Selecciona el texto y cópialo manualmente"); }
  }}>{label}<span aria-live="polite">{result && " · "+result}</span></button>;
}

export default function CartPage() {
  usePageMeta({ title: "Carrito y compra | La Artesa", description: "Revisa los artículos del carrito y el proceso de compra.", permanentNoindex: true });
  const {
    items,
    subtotal,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [step, setStep] = useState(1);
  const attempt = useRef<{ cart: string; id: string } | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [trackingCode, setTrackingCode] = useState("");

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

  const [stock, setStock] = useState<Map<string, Availability>>();
  const [stockError, setStockError] = useState(false);
  useEffect(() => {
    if (!inventoryEnabled || !items.length) return;
    let current = true;
    function refresh() {
      availability(items.map(i => i.variant.id)).then(result => {
        if (current) { setStock(result); setStockError(false); }
      }).catch(() => { if (current) setStockError(true); });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => { current = false; window.removeEventListener("focus", refresh); };
  }, [items]);
  const invalidStock = stockError || items.some(i => i.quantity > limitOf(stock?.get(i.variant.id)));

  const shipping = subtotal === 0 || subtotal >= 60 ? 0 : SHIPPING;
  const total = subtotal + shipping;

  const setField = (field: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  async function handleSubmitOrder() {
    if (submitting || items.length === 0) return;

    setSubmitting(true);
    setSubmitError("");

    try {
      if (inventoryEnabled) {
        const fresh = await availability(items.map(i => i.variant.id));
        setStock(fresh);
        if (items.some(i => i.quantity > limitOf(fresh.get(i.variant.id)))) {
          setStep(1);
          return;
        }
      }
      // No almacenar datos del cliente ni el código de seguimiento en el navegador.
      const cart = JSON.stringify(items.map(i => [i.variant.id, i.quantity, i.variant.price]).sort());
      const storageKey = "artesa-checkout-attempt";
      if (!attempt.current) {
        try {
          const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
          if (saved?.cart === cart && typeof saved.id === "string") attempt.current = saved;
        } catch { /* Si el almacenamiento está bloqueado, se usa la referencia local. */ }
      }
      if (!attempt.current || attempt.current.cart !== cart) {
        attempt.current = { cart, id: crypto.randomUUID() };
        try { sessionStorage.setItem(storageKey, JSON.stringify(attempt.current)); } catch { /* Solo memoria. */ }
      }
      const { data, error } = await supabase.functions.invoke(
        "create-order",
        {
          body: {
            request_id: attempt.current.id,
            customer: form,
            items: items.map(({ variant, quantity }) => ({
              variant_id: variant.id,
              expected_price: variant.price,
              quantity,
            })),
          },
        }
      );

      if (error) {
        const result = error.context instanceof Response
          ? await error.context.json().catch(() => null) : null;
        if (result?.reason === "stock" || result?.reason === "price") {
          setStep(1);
          if (inventoryEnabled) setStock(await availability(items.map(i => i.variant.id)));
        }
        throw new Error(result?.error || "No se pudo confirmar el pedido. Comprueba si se registró antes de repetirlo.");
      }

      if (!data?.success || !data?.order_number || !data?.tracking_code) {
        throw new Error(data?.error || "No se pudo confirmar el pedido.");
      }

      attempt.current = null;
      try { sessionStorage.removeItem(storageKey); } catch { /* Solo memoria. */ }
      setOrderNumber(data.order_number);
      setTrackingCode(data.tracking_code);
      clearCart();
      setSubmitted(true);
    } catch (error) {
      console.error("Error al crear el pedido:", error);
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Ha ocurrido un error al crear el pedido."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <main className="checkout-confirmation">
        <span className="confirmation-icon">✓</span>
        <span className="eyebrow">PEDIDO REGISTRADO</span>
        <h1>¡Gracias por tu compra!</h1>
        <p>
          Tu pedido se ha registrado correctamente en La Artesa.
        </p>
        <p>
          Número de pedido: <strong>{orderNumber}</strong>
        </p>
        <CopyValue value={orderNumber} label="Copiar número de pedido"/>
        <div className="tracking-code-confirmation">
          <p>
            <strong>Tu código privado de seguimiento</strong>
          </p>
          <strong className="tracking-code-value">{trackingCode}</strong>
          <CopyValue value={trackingCode} label="Copiar código privado"/>
          <p>
            Guarda este código. Lo necesitarás junto con el número de pedido
            para consultar su estado. Por seguridad, no podremos volver a
            mostrarte este código.
          </p>
        </div>
        <p>
          Tu pedido está pendiente de pago. Todavía no se ha realizado ningún
          cobro.
        </p>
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
        title={
          step === 1
            ? "Tu cesta"
            : step === 2
              ? "¿Dónde lo llevamos?"
              : "Repasa tu compra"
        }
        text="Una buena elección merece llegar bien a la mesa."
      />

      <div className="demo-notice">
        <span>i</span>
        <p>
          <strong>Pago todavía no disponible.</strong> Podrás registrar tu
          pedido, pero no se realizará ningún cobro online.
        </p>
      </div>

      <div className="checkout-steps">
        {["Tu cesta", "Tus datos", "Confirmación"].map((label, index) => (
          <div
            className={`checkout-step${step > index + 1 ? " completed" : step === index + 1 ? " active" : ""}`}
            aria-current={step === index + 1 ? "step" : undefined}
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
            {step === 1 && submitError && <p className="checkout-error" role="alert">{submitError}</p>}
            {inventoryEnabled && !stock && !stockError ? <p role="status">Comprobando existencias…</p> : invalidStock && <p className="checkout-error" role="alert">
              {stockError ? "No se pudo consultar la disponibilidad. Recarga para reintentar." : "Revisa la disponibilidad y las cantidades de la cesta."}
              {step !== 1 && <button className="text-link" onClick={() => setStep(1)}>Revisar cesta</button>}
            </p>}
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
                      <span className="product-category">
                        {product.category}
                      </span>
                      <Link
                        to={`/producto/${product.slug}`}
                        className="cart-item-title"
                      >
                        {product.name}
                      </Link>
                      <small>{variant.name}</small>
                      {stock && !stockError && quantity > limitOf(stock.get(variant.id)) && <small className="cart-stock">Disponibles · {limitOf(stock?.get(variant.id))}</small>}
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
                          onClick={() =>
                            updateQuantity(variant.id, quantity - 1)
                          }
                          aria-label={`Restar ${product.name}`}
                        >
                          −
                        </button>
                        <span>{quantity}</span>
                        <button
                          onClick={() =>
                            updateQuantity(variant.id, quantity + 1)
                          }
                          disabled={quantity >= limitOf(stock?.get(variant.id))}
                          aria-label={`Añadir ${product.name}`}
                        >
                          +
                        </button>
                      </div>
                      <strong>
                        {formatPrice(variant.price * quantity)}
                      </strong>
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
                  <span>01</span>
                  <h2>Datos de contacto</h2>
                </div>

                <div className="form-grid">
                  <label className="form-field full">
                    <span>Nombre y apellidos *</span>
                    <input
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => setField("name", e.target.value)}
                    />
                  </label>

                  <label className="form-field">
                    <span>Correo electrónico *</span>
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => setField("email", e.target.value)}
                    />
                  </label>

                  <label className="form-field">
                    <span>Teléfono *</span>
                    <input
                      required
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => setField("phone", e.target.value)}
                    />
                  </label>
                </div>

                <div className="form-section-title address-title">
                  <span>02</span>
                  <h2>Dirección de entrega</h2>
                </div>

                <div className="form-grid">
                  <label className="form-field full">
                    <span>Dirección *</span>
                    <input
                      required
                      autoComplete="street-address"
                      value={form.address}
                      onChange={(e) => setField("address", e.target.value)}
                    />
                  </label>

                  <label className="form-field">
                    <span>Código postal *</span>
                    <input
                      required
                      autoComplete="postal-code"
                      inputMode="numeric"
                      value={form.postalCode}
                      onChange={(e) => setField("postalCode", e.target.value)}
                    />
                  </label>

                  <label className="form-field">
                    <span>Localidad *</span>
                    <input
                      required
                      autoComplete="address-level2"
                      value={form.city}
                      onChange={(e) => setField("city", e.target.value)}
                    />
                  </label>

                  <label className="form-field full">
                    <span>Provincia *</span>
                    <input
                      required
                      autoComplete="address-level1"
                      value={form.province}
                      onChange={(e) => setField("province", e.target.value)}
                    />
                  </label>

                  <label className="form-field full">
                    <span>Nota para la entrega (opcional)</span>
                    <textarea
                      rows={3}
                      value={form.notes}
                      onChange={(e) => setField("notes", e.target.value)}
                    />
                  </label>
                </div>

                <button
                  className="text-link form-back"
                  type="button"
                  onClick={() => setStep(1)}
                >
                  ← Volver a la cesta
                </button>

                <button
                  className="button button-dark checkout-continue"
                  type="submit"
                >
                  Revisar compra <span>→</span>
                </button>
              </form>
            )}

            {step === 3 && (
              <div className="review-panel">
                <div className="form-section-title">
                  <span>01</span>
                  <h2>Datos de entrega</h2>
                  <button className="text-link" onClick={() => setStep(2)}>
                    Editar
                  </button>
                </div>

                <p>
                  {form.name}
                  <br />
                  {form.address}
                  <br />
                  {form.postalCode} {form.city}, {form.province}
                  <br />
                  {form.email} · {form.phone}
                </p>

                {form.notes && (
                  <p>
                    <strong>Nota:</strong> {form.notes}
                  </p>
                )}

                <div className="form-section-title review-items-title">
                  <span>02</span>
                  <h2>Tu selección</h2>
                  <button className="text-link" onClick={() => setStep(1)}>
                    Editar
                  </button>
                </div>

                {items.map(({ product, variant, quantity }) => (
                  <div className="review-item" key={variant.id}>
                    <span>
                      {quantity} × {product.name} ({variant.name})
                    </span>
                    <strong>
                      {formatPrice(variant.price * quantity)}
                    </strong>
                  </div>
                ))}

                <button
                  className="text-link form-back"
                  onClick={() => setStep(2)}
                >
                  ← Volver a los datos
                </button>

                {submitError && (
                  <p role="alert" className="checkout-error">
                    {submitError}
                  </p>
                )}

                <button
                  className="button button-dark checkout-continue"
                  onClick={handleSubmitOrder}
                  disabled={submitting || invalidStock}
                >
                  {submitting ? "Registrando pedido..." : "Confirmar pedido"}
                  {!submitting && <span> →</span>}
                </button>

                <p className="no-payment-note">
                  El pedido quedará registrado pendiente de pago. No se
                  realizará ningún cobro.
                </p>
              </div>
            )}
          </section>

          <aside className="order-summary">
            <h2>Resumen</h2>

            <div className="summary-row">
              <span>
                Productos ·{" "}
                {items.reduce((count, item) => count + item.quantity, 0)}
              </span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            <div className="summary-row">
              <span>Envío</span>
              <strong>
                {shipping === 0
                  ? subtotal >= 60
                    ? "Gratis"
                    : "—"
                  : formatPrice(shipping)}
              </strong>
            </div>

            {subtotal > 0 && subtotal < 60 && (
              <div className="shipping-progress">
                <div>
                  <span
                    className="shipping-progress-fill"
                    style={{
                      width: `${Math.min((subtotal / 60) * 100, 100)}%`,
                    }}
                  />
                </div>
                <small>
                  Te faltan {formatPrice(60 - subtotal)} para el envío gratis
                </small>
              </div>
            )}

            <div className="summary-total">
              <span>Total</span>
              <strong>{formatPrice(total)}</strong>
            </div>

            <small className="tax-note">
              IVA incluido · Envío previsto a toda España
            </small>

            {step === 1 && (
              <button
                className="button button-dark summary-button"
                disabled={!items.length || invalidStock}
                onClick={() => { setSubmitError(""); setStep(2); }}
              >
                Continuar con la compra <span>→</span>
              </button>
            )}

            <div className="summary-safe">
              <span>♧</span> Pedido pendiente de pago
            </div>
          </aside>
        </div>
      )}
      {step === 1 && items.length > 0 && recipesEnabled && inventoryEnabled && <CartSuggestions />}
    </main>
  );
}
