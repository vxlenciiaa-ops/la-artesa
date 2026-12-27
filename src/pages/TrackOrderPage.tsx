import { usePageMeta } from "../hooks/usePageMeta";
import { recoveryTest } from "../lib/trackingAccess";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabase";

import OrderReview, { type ReviewProduct } from "../components/OrderReview";

type OrderHistory = {
  status: string;
  description: string | null;
  created_at: string;
};

type TrackingResult = {
  order_number: string;
  status: string;
  created_at: string;
  history: OrderHistory[];
  review_session?: string;
  review_products?: ReviewProduct[];
};

const statusLabels: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  preparing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

export default function TrackOrderPage() {
  usePageMeta({ title: "Seguimiento de pedido | La Artesa", description: "Consulta el estado de un pedido de La Artesa.", permanentNoindex: true });
  const [orderNumber, setOrderNumber] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [order, setOrder] = useState<TrackingResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [access,setAccess] = useState(() => recoveryTest && window.location.hash.startsWith("#acceso=")
    ? window.location.hash.slice(8) || "invalid" : "");
  const [email,setEmail] = useState("");
  const [recover,setRecover] = useState(false);
  const [sent,setSent] = useState(false);
  const resultRef = useRef<HTMLElement>(null);

  useEffect(()=>{
    if (access) window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);
  },[access]);
  useEffect(()=>{ if (order) resultRef.current?.focus(); },[order]);

  function switchMode() {
    setError(""); setSent(false); setOrder(null); setTrackingCode("");
    setAccess(""); setRecover(!recover);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(loading) return;
    setError(""); setOrder(null); setLoading(true);
    const number=orderNumber.trim().toUpperCase();
    const code=trackingCode.trim().toLowerCase();
    try {
      const body=access ? {action:"redeem",token:access} :
        recover ? {action:"request",order_number:number,email:email.trim()} :
        {action:"code",order_number:number,token:code};
      const {data,error:failure}=recoveryTest
        ? await supabase.functions.invoke("tracking-access",{body})
        : await supabase.functions.invoke("track-order",{body:{order_number:number,tracking_code:code}});
      if(failure) {
        setError(failure.context?.status===429 ? "Demasiados intentos. Espera 15 minutos." :
          "No se pudo completar la consulta. Inténtalo de nuevo.");
        return;
      }
      if(recover && data?.received) {
        setSent(true); setEmail(""); return;
      }
      if(!data?.success || !data.order) {
        setError(access ? "Este enlace ya se usó, ha caducado o no es válido. Solicita otro." :
          "Revisa el número de pedido y el código de seguimiento.");
        return;
      }
      setOrder(data.order); setAccess(""); setTrackingCode("");
    } catch { setError("No se pudo completar la consulta. Inténtalo de nuevo."); }
    finally { setLoading(false); }
  }

  return (
    <main className="tracking-page">
      <section className="tracking-hero">
        <div className="tracking-hero-inner">
          <div className="tracking-intro">
            <span className="tracking-eyebrow">
              <span className="tracking-eyebrow-line" />
              LA ARTESA · ATENCIÓN AL CLIENTE
            </span>

            <h1>
              Cada pedido
              <br />
              tiene su <em>historia.</em>
            </h1>

            <p className="tracking-lead">
              Queremos que disfrutes de la experiencia desde el
              primer momento. Consulta aquí dónde está tu pedido
              y sigue cada paso hasta recibirlo en casa.
            </p>

            <div className="tracking-promise">
              <span className="tracking-promise-mark">LA</span>
              <div>
                <strong>Hecho con historia.</strong>
                <span>Preparado con cuidado, enviado hasta tu puerta.</span>
              </div>
            </div>
          </div>

          <div className="tracking-card">
            <div className="tracking-card-top">
              <div>
                <span className="tracking-card-kicker">
                  TU PEDIDO, AL DÍA
                </span>
                <h2>{access ? "Acceso privado" : recover ? "Recuperar acceso" : "Consulta tu envío"}</h2>
              </div>

              <span className="tracking-card-symbol" aria-hidden="true">
                ↗
              </span>
            </div>

            <p className="tracking-card-description">
              {access ? "Pulsa el botón para consultar el pedido una sola vez. Tu código original seguirá funcionando." :
                recover ? "Introduce el número de pedido y el correo que usaste al comprar." :
                "Introduce los datos que recibiste al realizar tu compra."}
            </p>

            {sent ? <p className="tracking-sent" role="status">Si los datos coinciden, recibirás un enlace de un solo uso. Caduca en 15 minutos. Revisa también la carpeta de spam.</p> :
              <form className="tracking-form" onSubmit={handleSubmit}>
                {!access && <>
                  <div className="tracking-field">
                    <label htmlFor="orderNumber">Número de pedido</label>
                    <input id="orderNumber" value={orderNumber} onChange={event=>setOrderNumber(event.target.value)}
                      placeholder="LA-123456-ABCDEF" autoComplete="off" maxLength={80} required />
                  </div>
                  {recover ? <div className="tracking-field">
                    <label htmlFor="accessEmail">Correo del pedido</label>
                    <input id="accessEmail" type="email" autoComplete="email" maxLength={254} required
                      value={email} onChange={event=>setEmail(event.target.value)}/>
                  </div> : <div className="tracking-field">
                    <label htmlFor="trackingCode">Código de seguimiento</label>
                    <input id="trackingCode" type="text" value={trackingCode}
                      onChange={event=>setTrackingCode(event.target.value)} placeholder="Introduce tu código"
                      minLength={64} maxLength={64} autoComplete="off" required />
                    <span className="tracking-field-help">Encontrarás ambos datos en la confirmación de tu pedido.</span>
                  </div>}
                </>}
                <button className="tracking-submit" type="submit" disabled={loading}>
                  <span>{loading ? "Un momento…" : access ? "Ver mi pedido" : recover ? "Enviar enlace" : "Consultar mi pedido"}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </form>}
            {recoveryTest && <button className="tracking-switch" type="button" disabled={loading} onClick={switchMode}>
              {access ? "Solicitar otro enlace" : recover ? "Volver al código de seguimiento" : "He perdido mi código"}
            </button>}

            {error && (
              <p className="tracking-error" role="alert">
                {error}
              </p>
            )}

            <div className="tracking-card-footer">
              <span className="tracking-lock" aria-hidden="true">◇</span>
              Consulta privada mediante tu código de seguimiento.
            </div>
          </div>
        </div>

        <div className="tracking-bottom-note">
          <span>TRADICIÓN · CALIDAD · CONFIANZA</span>
          <span>EMBUTIDOS CON HISTORIA</span>
        </div>
      </section>

      {order && (
        <section ref={resultRef} tabIndex={-1} aria-label="Resultado del seguimiento" className="tracking-result-section">
          <div className="tracking-result" data-status={order.status}>
            <div className="tracking-result-heading">
              <span className="tracking-eyebrow">
                ESTADO DE TU COMPRA
              </span>
              <span className="tracking-order-number">
                {order.order_number}
              </span>
            </div>

            <h2>
              {statusLabels[order.status] || order.status}
            </h2>

            <p className="tracking-result-date">
              Pedido realizado el{" "}
              {new Date(order.created_at).toLocaleDateString("es-ES")}
            </p>

            <div className="tracking-history-heading">
              <h3>El recorrido de tu pedido</h3>
              <span>HISTORIAL</span>
            </div>

            {order.history.length === 0 ? (
              <p>Todavía no hay movimientos registrados.</p>
            ) : (
              <div className="tracking-history">
                {order.history.map((item, index) => (
                  <div
                    className="tracking-history-item"
                    data-status={item.status}
                    key={`${item.created_at}-${index}`}
                  >
                    <span className="tracking-history-dot" />
                    <div>
                      <strong>
                        {statusLabels[item.status] || item.status}
                      </strong>
                      <p>
                        {item.description || "Estado actualizado"}
                      </p>
                      <small>
                        {new Date(item.created_at).toLocaleString("es-ES")}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {recoveryTest && order.status === "delivered" && order.review_session && order.review_products?.length ? (
              <section className="order-reviews" aria-label="Valoraciones de tu compra">
                <h3>Valora tu compra</h3>
                <p>Una valoración por producto. En pruebas, tu opinión se guarda en privado.</p>
                {order.review_products.map(product => (
                  <OrderReview key={product.id} product={product} session={order.review_session!} />
                ))}
              </section>
            ) : null}
          </div>
        </section>
      )}
    </main>
  );
}
