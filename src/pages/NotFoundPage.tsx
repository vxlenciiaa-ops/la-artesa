import { Link } from "react-router-dom";
import { usePageMeta } from "../hooks/usePageMeta";

export default function NotFoundPage() {
  usePageMeta({
    title: "Página no encontrada | La Artesa",
    description: "La página que buscas no existe o ya no está disponible.",
    permanentNoindex: true,
  });

  return (
    <main className="not-found">
      <span className="eyebrow">404 · LA ARTESA</span>
      <h1>Esta página no está en la despensa.</h1>
      <p>Es posible que la dirección haya cambiado o que ya no exista.</p>
      <div className="not-found-actions">
        <Link className="button button-primary" to="/">Volver al inicio</Link>
        <Link className="button button-gold-outline" to="/catalogo">Ver catálogo</Link>
      </div>
    </main>
  );
}
