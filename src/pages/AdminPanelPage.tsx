import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import { usePageMeta } from "../hooks/usePageMeta";
import { supabase } from "../lib/supabase";
import { ORDER_STATUSES, PAYMENT_STATUSES, getStatusLabel } from "../utils/adminStatus";

async function overview() {
  const [products, pending, paid, latest] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("active", true),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "paid"),
    supabase.from("orders").select("id, order_number, created_at, status, payment_status")
      .order("created_at", { ascending: false }).limit(5),
  ]);
  if (latest.error || products.error || paid.error || pending.error) throw new Error("Resumen no disponible");
  return { products: products.count, pending: pending.count, paid: paid.count, latest: latest.data };
}

export default function AdminPanelPage() {
  usePageMeta({ title: "Panel de administración | La Artesa", description: "Panel privado de gestión de La Artesa.", permanentNoindex: true });
  const [data, setData] = useState<Awaited<ReturnType<typeof overview>>>();
  const [failed, setFailed] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    setData(undefined);
    overview().then(result => { if (current) setData(result); })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [refresh]);

  return (
    <AdminLayout title="Panel de control">
      <section className="bo-quick">
        <span className="bo-label">Accesos rápidos</span>
        <h2>Gestiona tu tienda</h2>
        <div>
          <Link className="button button-dark" to="/admin/productos?nuevo=1">+ Nuevo producto</Link>
          <Link className="button" to="/admin/pedidos">Ver pedidos →</Link>
        </div>
      </section>
      <div className="bo-heading">
        <h2>Actividad de la tienda</h2>
        <button type="button" disabled={!data && !failed} onClick={() => setRefresh(n => n + 1)}>Actualizar ↻</button>
      </div>
      {failed ? <p role="alert">No se pudo cargar el resumen. Pulsa Actualizar para reintentar.</p>
        : !data ? <p role="status">Consultando actividad…</p> : (
        <>
          <div className="bo-metrics">
            <Link to="/admin/productos?estado=activos">Productos activos<strong>{data.products ?? "—"}</strong></Link>
            <Link to="/admin/pedidos?estado=pending">Pedidos pendientes<strong>{data.pending ?? "—"}</strong></Link>
            <Link to="/admin/pedidos?pago=paid">Pedidos con pago marcado<strong>{data.paid ?? "—"}</strong></Link>
          </div>
          <section className="admin-card">
            <h2>Últimos pedidos</h2>
            <p>El estado del pedido y el del pago son independientes. Marcar un pago no realiza un cobro.</p>
            {data.latest.length === 0 ? <p>Aún no hay pedidos registrados.</p> :
              data.latest.map(order => (
                <Link className="bo-recent" key={order.id} to={`/admin/pedidos?pedido=${encodeURIComponent(order.id)}`}>
                  <strong>#{order.order_number}</strong>
                  <time dateTime={order.created_at}>{new Date(order.created_at).toLocaleDateString("es-ES")}</time>
                  <span>{getStatusLabel(order.status, ORDER_STATUSES)}</span>
                  <span className="bo-tag" data-active={order.payment_status === "paid"}>Pago · {getStatusLabel(order.payment_status, PAYMENT_STATUSES)}</span>
                </Link>
              ))}
          </section>
        </>
      )}
    </AdminLayout>
  );
}
