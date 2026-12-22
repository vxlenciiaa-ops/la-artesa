import { usePageMeta } from "../hooks/usePageMeta";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

export default function AdminPanelPage() {
  usePageMeta({ title: "Panel de administración | La Artesa", description: "Panel privado de gestión de La Artesa.", permanentNoindex: true });
  const navigate = useNavigate();

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/admin");
  }

  return (
    <main className="admin-panel">
      <header className="admin-header">
        <div>
          <span className="eyebrow">LA ARTESA · ADMINISTRACIÓN</span>
          <h1>Panel de control</h1>
          <p>Gestiona tu tienda desde aquí.</p>
        </div>

        <button className="button button-dark" onClick={handleLogout}>
          Cerrar sesión
        </button>
      </header>

      <section className="admin-grid">
        <article className="admin-card">
          <span>01</span>
          <h2>Productos</h2>
          <p>Añade, modifica y gestiona los embutidos de la tienda.</p>
          <button onClick={() => navigate("/admin/productos")}>
            Gestionar productos →
          </button>
        </article>

        <article className="admin-card">
          <span>02</span>
          <h2>Ofertas</h2>
          <p>Gestiona descuentos y promociones.</p>
          <button disabled>Próximamente</button>
        </article>

        <article className="admin-card">
          <span>03</span>
          <h2>Pedidos</h2>
          <p>Consulta y gestiona los pedidos de tus clientes.</p>
          <button onClick={() => navigate("/admin/pedidos")}>
            Gestionar pedidos →
          </button>
        </article>

        <article className="admin-card">
          <span>04</span>
          <h2>Estadísticas</h2>
          <p>Consulta las ventas y el rendimiento de la tienda.</p>
          <button disabled>Próximamente</button>
        </article>
      </section>
    </main>
  );
}
