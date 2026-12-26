import { recipesEnabled } from "../lib/recipes";
import { enabled } from "../lib/content";
import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "../admin.css";

const sections = [
  ["panel", "Resumen", "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"],
  ["productos", "Productos", "M12 2 2 7v10l10 5 10-5V7z M2 7l10 5 10-5 M12 12v10 M7 4.5l10 5"],
  ["pedidos", "Pedidos", "M5 3h14v19l-3.5-2-3.5 2-3.5-2L5 22z M9 8h6 M9 12h6 M9 16h3"],
  ...(enabled ? [
    ["contenido","Contenido","M4 20h4L21 7l-4-4L4 16z M14 6l4 4 M12 20h9"],
    ["mensajes","Mensajes","M2 5h20v14H2z M2 5l10 8L22 5"],
  ] : []),
  ...(recipesEnabled ? [["recetas","Recetas","M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"]] : []),
];

export default function AdminLayout({ title, children }: { title: string; children: ReactNode }) {
  const navigate = useNavigate();
  async function logout() {
    await supabase.auth.signOut();
    navigate("/admin", { replace: true });
  }
  return (
    <div className="backoffice">
      <aside className="bo-side">
        <Link to="/admin/panel"><img src="/logo-la-artesa-oscuro.webp" alt="La Artesa" /></Link>
        <span className="bo-label">Administración</span>
        <nav aria-label="Administración">
          {sections.map(([path, label, icon]) => (
            <NavLink key={path} to={`/admin/${path}`}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d={icon} />
              </svg>{label}
            </NavLink>
          ))}
        </nav>
        <button type="button" onClick={logout}>Cerrar sesión</button>
      </aside>
      <main className="admin-panel">
        <header className="admin-header">
          <h1>{title}</h1>
          <Link to="/" target="_blank" rel="noopener">Ver tienda ↗</Link>
        </header>
        {children}
      </main>
    </div>
  );
}
