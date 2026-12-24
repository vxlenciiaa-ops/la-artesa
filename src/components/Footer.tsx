import { CATEGORIES } from "../data/categories";
import { useState } from "react";
import { Link } from "react-router-dom";
import Brand from "./Brand";

export default function Footer() {
  const [subscribed, setSubscribed] = useState(false);

  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Brand />
          <p>
            Sabores de nuestra tierra, escogidos con el cariño de quien sabe
            que las mejores cosas se hacen despacio.
          </p>
        </div>

        <div className="footer-column">
          <h3>La tienda</h3>
          <Link to="/catalogo">Todos los productos</Link>
          {CATEGORIES.map(category => (
            <Link key={category} to={`/catalogo?categoria=${encodeURIComponent(category)}`}>
              {category}
            </Link>
          ))}
        </div>

        <div className="footer-column">
          <h3>Te ayudamos</h3>
          <Link to="/seguimiento-pedido">Seguimiento de pedido</Link>
          <Link to="/envios">Envíos y devoluciones</Link>
          <Link to="/preguntas-frecuentes">Preguntas frecuentes</Link>
          <Link to="/contacto">Contacto</Link>
          <Link to="/quienes-somos">Quiénes somos</Link>
        </div>

        <div className="footer-newsletter">
          <h3>De nuestra despensa</h3>
          <p>Novedades, historias y alguna receta para compartir.</p>

          {subscribed ? (
            <small role="status">
              Gracias por tu interés. Esta suscripción es solo una demostración.
            </small>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setSubscribed(true);
              }}
              className="newsletter-form"
            >
              <label className="sr-only" htmlFor="newsletter-email">
                Tu correo electrónico
              </label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="Tu correo electrónico"
                required
              />
              <button type="submit" aria-label="Suscribirme">
                →
              </button>
            </form>
          )}

          {!subscribed && (
            <small>
              Suscripción de demostración: no se enviarán correos.
            </small>
          )}
        </div>
      </div>

      <div className="footer-signature" aria-hidden="true">LA ARTESA</div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} La Artesa · Tienda de demostración</span>
        <span>Hecho con mimo y un poquito de pimentón.</span>
      </div>
    </footer>
  );
}

