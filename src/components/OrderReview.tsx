import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

export type ReviewProduct = { id: string; name: string; reviewed: boolean };

type Props = { product: ReviewProduct; session: string };

export default function OrderReview({ product, session }: Props) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(product.reviewed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || submitted || !stars) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: failure } = await supabase.functions.invoke("tracking-access", {
        body: { action: "review", session, product: product.id, stars, comment: comment.trim() },
      });
      if (failure?.context?.status === 429) {
        setError("Demasiados intentos. Espera 15 minutos.");
      } else if (data?.result === "unavailable") {
        setError("Este acceso ya no permite valorar. Vuelve a consultar tu pedido.");
      } else if (data?.result === "saved" || data?.result === "duplicate") {
        setSubmitted(true);
        setComment("");
      } else {
        setError("No pudimos confirmar la valoración. Inténtalo de nuevo.");
      }
    } catch {
      setError("Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="order-review">
      <span>✓ Compra verificada</span>
      <h4>{product.name}</h4>
      {submitted ? (
        <p role="status">Valoración recibida. Gracias por compartir tu experiencia.</p>
      ) : (
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend>¿Qué te ha parecido?</legend>
            <div className="review-stars">
              {[1, 2, 3, 4, 5].map(value => (
                <label key={value}>
                  <input type="radio" name="stars" required checked={stars === value}
                    value={value} onChange={() => setStars(value)}
                    aria-label={value === 1 ? "1 estrella" : value + " estrellas"} />
                  <span aria-hidden="true" className={value <= stars ? "selected" : ""}>
                    {value <= stars ? "★" : "☆"}
                  </span>
                </label>
              ))}
            </div>
            <label>Comentario (opcional)
              <textarea rows={3} maxLength={1000} value={comment}
                onChange={event => setComment(event.target.value)}
                placeholder="Cuéntanos qué te ha parecido el producto." />
            </label>
            <small>Evita incluir datos personales. {comment.length}/1000</small>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <button type="submit" disabled={busy || !stars}>{busy ? "Enviando…" : "Enviar valoración"}</button>
        </form>
      )}
    </article>
  );
}
