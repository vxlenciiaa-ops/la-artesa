import { usePageMeta } from "../hooks/usePageMeta";
import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "../lib/supabase";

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setOrder(null);
    setLoading(true);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("track-order", {
          body: {
            order_number: orderNumber.trim().toUpperCase(),
            tracking_code: trackingCode.trim().toLowerCase(),
          },
        });

      if (functionError) {
        throw functionError;
      }

      if (!data?.success || !data?.order) {
        throw new Error(
          data?.error || "No se pudo encontrar el pedido."
        );
      }

      setOrder(data.order);
    } catch (err) {
      console.error("Error consultando pedido:", err);

      setError(
        err instanceof Error
          ? err.message
          : "No se pudo consultar el pedido."
      );
    } finally {
      setLoading(false);
    }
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
                <h2>Consulta tu envío</h2>
              </div>

              <span className="tracking-card-symbol" aria-hidden="true">
                ↗
              </span>
            </div>

            <p className="tracking-card-description">
              Introduce los datos que recibiste al realizar tu compra.
            </p>

            <form className="tracking-form" onSubmit={handleSubmit}>
              <div className="tracking-field">
                <label htmlFor="orderNumber">
                  Número de pedido
                </label>
                <input
                  id="orderNumber"
                  type="text"
                  value={orderNumber}
                  onChange={(event) => setOrderNumber(event.target.value)}
                  placeholder="LA-123456-ABCDEF"
                  autoComplete="off"
                  required
                />
              </div>

              <div className="tracking-field">
                <label htmlFor="trackingCode">
                  Código de seguimiento
                </label>
                <input
                  id="trackingCode"
                  type="text"
                  value={trackingCode}
                  onChange={(event) => setTrackingCode(event.target.value)}
                  placeholder="Introduce tu código"
                  minLength={64}
                  maxLength={64}
                  autoComplete="off"
                  required
                />
                <span className="tracking-field-help">
                  Encontrarás ambos datos en la confirmación de tu pedido.
                </span>
              </div>

              <button
                className="tracking-submit"
                type="submit"
                disabled={loading}
              >
                <span>{loading ? "Consultando pedido..." : "Consultar mi pedido"}</span>
                <span aria-hidden="true">→</span>
              </button>
            </form>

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
        <section className="tracking-result-section">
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
          </div>
        </section>
      )}
    </main>
  );
}
