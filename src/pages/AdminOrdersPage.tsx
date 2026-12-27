import { useStatusMail } from "../hooks/useStatusMail";
import { ORDER_STATUSES, PAYMENT_STATUSES, getStatusLabel } from "../utils/adminStatus";
import { usePageMeta } from "../hooks/usePageMeta";
import { useEffect, useMemo, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";

type OrderItem = {
  id: string;
  order_id: string;
  variant_id: string | null;
  product_name: string;
  variant_name: string;
  sku: string | null;
  quantity: number;
  unit_price: number;
  approx_weight_grams: number | null;
  line_total: number;
};

type OrderStatusHistory = {
  id: string;
  order_id: string;
  status: string;
  description: string | null;
  created_at: string;
};

type Order = {
  id: string;
  order_number: string;
  user_id: string | null;
  status: string;
  payment_status: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: unknown;
  subtotal: number;
  shipping_cost: number;
  total: number;
  currency: string;
  payment_reference: string | null;
  created_at: string;
  order_items: OrderItem[];
};

const ADDRESS_LABELS: Record<string, string> = {
  name: "Nombre",
  full_name: "Nombre completo",
  customer_name: "Nombre del cliente",
  first_name: "Nombre",
  last_name: "Apellidos",
  phone: "Teléfono",
  customer_phone: "Teléfono",
  email: "Correo electrónico",
  customer_email: "Correo electrónico",
  address: "Dirección",
  street: "Calle",
  street_address: "Dirección",
  address_line1: "Dirección",
  address_line2: "Complemento",
  number: "Número",
  postal_code: "Código postal",
  zip: "Código postal",
  city: "Localidad",
  town: "Localidad",
  province: "Provincia",
  state: "Provincia",
  country: "País",
  notes: "Notas de entrega",
  delivery_notes: "Notas de entrega",
};

function formatPrice(value: number, currency = "EUR") {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: currency || "EUR",
  }).format(Number(value) || 0);
}

function formatDate(value: string) {
  if (!value) return "Fecha desconocida";

  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatAddress(address: unknown): string[] {
  if (!address) return ["Dirección no disponible"];

  let data: unknown = address;

  if (typeof data === "string") {
    const originalAddress = data;

    try {
      data = JSON.parse(data);
    } catch {
      return [originalAddress];
    }
  }

  if (typeof data !== "object" || data === null) {
    return [String(data)];
  }

  if (Array.isArray(data)) {
    return data.map((value) => String(value));
  }

  return Object.entries(data as Record<string, unknown>)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .map(([key, value]) => {
      const label =
        ADDRESS_LABELS[key] ??
        key.replace(/_/g, " ").replace(/^./, (letter) => letter.toUpperCase());

      const text =
        typeof value === "object" ? JSON.stringify(value) : String(value);

      return `${label}: ${text}`;
    });
}

export default function AdminOrdersPage() {
  usePageMeta({ title: "Gestión de pedidos | La Artesa", description: "Área privada para gestionar los pedidos de La Artesa.", permanentNoindex: true });
  const { notice,sendStatus } = useStatusMail();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusHistory, setStatusHistory] = useState<OrderStatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  const statusFilter = params.get("estado") || "all";
  const paymentFilter = params.get("pago") || "all";
  const target = params.get("pedido");
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  }
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(target);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    void loadOrders();
  }, []);

  async function loadOrders() {
    setLoading(true);
    setError("");

    const { data, error: queryError } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        user_id,
        status,
        payment_status,
        customer_name,
        customer_email,
        customer_phone,
        shipping_address,
        subtotal,
        shipping_cost,
        total,
        currency,
        payment_reference,
        created_at,
        order_items (
          id,
          order_id,
          variant_id,
          product_name,
          variant_name,
          sku,
          quantity,
          unit_price,
          approx_weight_grams,
          line_total
        )
      `)
      .order("created_at", { ascending: false });

    if (queryError) {
      console.error("Error cargando pedidos:", queryError);
      setError(
        "No se pudieron cargar los pedidos. Comprueba tu conexión e inténtalo de nuevo."
      );
      setLoading(false);
      return;
    }

    setOrders((data ?? []) as unknown as Order[]);

    const { data: historyData, error: historyError } = await supabase
      .from("order_status_history")
      .select("id, order_id, status, description, created_at")
      .order("created_at", { ascending: true });

    if (historyError) {
      console.error("Error cargando historial de pedidos:", historyError);
      setStatusHistory([]);
    } else {
      setStatusHistory((historyData ?? []) as OrderStatusHistory[]);
    }

    setLoading(false);
  }

  async function updateOrder(
    orderId: string,
    field: "status" | "payment_status",
    value: string
  ) {
    const order = orders.find(item => item.id === orderId);
    if (!order || updatingId || order[field] === value) return;
    const payment = field === "payment_status";
    const choices = payment ? PAYMENT_STATUSES : ORDER_STATUSES;
    const message = `Pedido #${order.order_number} · ¿Cambiar el estado del ${payment ? "pago" : "pedido"} de «${getStatusLabel(order[field], choices)}» a «${getStatusLabel(value, choices)}»?`;
    if (!window.confirm(message + (payment ? " Esto solo modifica el registro. No cobra ni devuelve dinero." : ""))) return;
    setUpdatingId(orderId);
    setError("");

    let updateError: { message: string } | null = null;

    if (field === "status") {
      const { error } = await supabase.rpc("admin_update_order_status", {
        p_order_id: orderId,
        p_status: value,
        p_description: `Estado actualizado a: ${value}`,
      });

      updateError = error;
    } else {
      const { error } = await supabase
        .from("orders")
        .update({ payment_status: value })
        .eq("id", orderId);

      updateError = error;
    }

    if (updateError) {
      console.error("Error actualizando pedido:", updateError);
      setError(updateError.message.startsWith("Reserva sin unidades") || updateError.message.startsWith("Pasa primero")
        ? updateError.message : "No se pudo actualizar el pedido. Comprueba los permisos.");
      setUpdatingId(null);
      return;
    }

    if (!payment) void sendStatus(order,value);
    setOrders((current) =>
      current.map((order) =>
        order.id === orderId ? { ...order, [field]: value } : order
      )
    );

    setUpdatingId(null);
  }

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !term ||
        String(order.order_number ?? "").toLowerCase().includes(term) ||
        String(order.customer_name ?? "").toLowerCase().includes(term) ||
        String(order.customer_email ?? "").toLowerCase().includes(term) ||
        String(order.customer_phone ?? "").toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      return matchesSearch && matchesStatus && (!target || order.id === target) &&
        (paymentFilter === "all" || order.payment_status === paymentFilter);
    });
  }, [orders, search, statusFilter, paymentFilter, target]);

  // Estadísticas generales de los pedidos.
  const statistics = useMemo(() => {
    const pending = orders.filter(
      (order) => order.status === "pending"
    ).length;

    const preparing = orders.filter(
      (order) => order.status === "preparing"
    ).length;

    const shipped = orders.filter(
      (order) => order.status === "shipped"
    ).length;

    // Solo contamos como ventas los pedidos cuyo pago está confirmado.
    const paidSales = orders
      .filter(
        (order) =>
          order.payment_status === "paid" &&
          (order.currency || "EUR") === "EUR"
      )
      .reduce((total, order) => total + Number(order.total || 0), 0);

    return {
      pending,
      preparing,
      shipped,
      paidSales,
    };
  }, [orders]);

  return (
    <AdminLayout title="Pedidos">

      <section className="admin-card">
        <div className="section-heading">
          <div>
            <h2>Registro de pedidos</h2>
            {!loading && !error && <p aria-live="polite">
              {filteredOrders.length !== orders.length && `${filteredOrders.length} de `}
              {orders.length} {orders.length === 1 ? "pedido registrado" : "pedidos registrados"}
            </p>}
          </div>

          <button
            type="button"
            className="button button-dark"
            onClick={() => void loadOrders()}
            disabled={loading || !!updatingId}
          >
            {loading ? "Cargando..." : "Actualizar"}
          </button>
        </div>

        {notice && <p className="bo-alerts" role="status">{notice}</p>}
        {!loading && !error && <div className="orders-stats" aria-label="Todos los pedidos cargados">
          <div className="orders-stat-card">
            <span>Pedidos pendientes</span>
            <strong>{statistics.pending}</strong>
          </div>

          <div className="orders-stat-card">
            <span>En preparación</span>
            <strong>{statistics.preparing}</strong>
          </div>

          <div className="orders-stat-card">
            <span>Pedidos enviados</span>
            <strong>{statistics.shipped}</strong>
          </div>

          <div className="orders-stat-card">
            <span>Pagos marcados · EUR</span>
            <strong>{formatPrice(statistics.paidSales)}</strong>
            <small>Importes registrados como pagados</small>
          </div>
        </div>}

        <div className="orders-filters">
          <input
            type="search" aria-label="Buscar pedido"
            placeholder="N.º, cliente, correo o teléfono"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            aria-label="Filtrar por estado" value={statusFilter}
            onChange={(event) => filter("estado", event.target.value)}
          >
            <option value="all">Todos los estados</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          <select aria-label="Filtrar por pago" value={paymentFilter} onChange={event => filter("pago", event.target.value)}>
            <option value="all">Todos los pagos</option>
            {PAYMENT_STATUSES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          {(search || target || statusFilter !== "all" || paymentFilter !== "all") &&
            <button type="button" className="button" onClick={() => { setParams({}, { replace: true }); setSearch(""); }}>Ver todos</button>}
        </div>

        {error && <p role="alert" className="orders-error">{error}</p>}

        {loading ? (
          <p>Cargando pedidos...</p>
        ) : error && !orders.length ? null : filteredOrders.length === 0 ? (
          <div className="orders-empty">
            <h3>No hay pedidos</h3>
            <p>
              {orders.length === 0
                ? "Cuando un cliente realice un pedido, aparecerá aquí."
                : "No se han encontrado pedidos con esos filtros."}
            </p>
          </div>
        ) : (
          <div className="orders-list">
            {filteredOrders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              const items = order.order_items ?? [];

              return (
                <article className="order-card" key={order.id}>
                  <div className="bo-order-head">
                    <div className="order-main-info">
                      <h3>Pedido #{order.order_number}</h3>
                      <p>{order.customer_name || "Cliente sin nombre"}</p>
                      <span>{formatDate(order.created_at)}</span>
                    </div>

                    <div className="order-total">
                      <strong>
                        {formatPrice(order.total, order.currency)}
                      </strong>
                      <span>
                        {items.length} producto{items.length !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedOrderId(isExpanded ? null : order.id)
                      }
                    >
                      {isExpanded ? "Cerrar detalles" : "Ver detalles"}
                    </button>
                  </div>

                  <div className="order-status-controls">
                    <label>
                      Estado del pedido
                      <select
                        value={order.status}
                        disabled={!!updatingId}
                        onChange={(event) =>
                          void updateOrder(
                            order.id,
                            "status",
                            event.target.value
                          )
                        }
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Estado del pago
                      <select
                        value={order.payment_status}
                        disabled={!!updatingId}
                        onChange={(event) =>
                          void updateOrder(
                            order.id,
                            "payment_status",
                            event.target.value
                          )
                        }
                      >
                        {PAYMENT_STATUSES.map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    {updatingId === order.id && (
                      <span>Guardando cambios...</span>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="order-details">
                      <section className="order-status-history">
                        <h4>Historial del pedido</h4>

                        {statusHistory.filter((entry) => entry.order_id === order.id).length === 0 ? (
                          <p>Aún no hay cambios de estado registrados.</p>
                        ) : (
                          <div className="order-history-list">
                            {statusHistory
                              .filter((entry) => entry.order_id === order.id)
                              .map((entry) => (
                                <div className="order-history-item" key={entry.id}>
                                  <strong>
                                    {getStatusLabel(entry.status, ORDER_STATUSES)}
                                  </strong>
                                  <p>
                                    {entry.description ||
                                      `Estado actualizado a: ${getStatusLabel(entry.status, ORDER_STATUSES)}`}
                                  </p>
                                  <small>{formatDate(entry.created_at)}</small>
                                </div>
                              ))}
                          </div>
                        )}
                      </section>

                      <section>
                        <h4>Datos del cliente</h4>
                        <p>
                          <strong>Nombre:</strong>{" "}
                          {order.customer_name || "No indicado"}
                        </p>
                        <p>
                          <strong>Correo:</strong>{" "}
                          {order.customer_email || "No indicado"}
                        </p>
                        <p>
                          <strong>Teléfono:</strong>{" "}
                          {order.customer_phone || "No indicado"}
                        </p>
                      </section>

                      <section>
                        <h4>Dirección de envío</h4>
                        {formatAddress(order.shipping_address).map(
                          (line, index) => (
                            <p key={`${order.id}-address-${index}`}>{line}</p>
                          )
                        )}
                      </section>

                      <section>
                        <h4>Productos del pedido</h4>

                        {items.length === 0 ? (
                          <p>Este pedido no tiene productos registrados.</p>
                        ) : (
                          <div className="order-items">
                            {items.map((item) => (
                              <div className="order-item" key={item.id}>
                                <div>
                                  <strong>{item.product_name}</strong>
                                  <p>{item.variant_name}</p>
                                  {item.sku && <small>SKU: {item.sku}</small>}
                                  {item.approx_weight_grams && (
                                    <small>
                                      Peso aproximado:{" "}
                                      {item.approx_weight_grams} g
                                    </small>
                                  )}
                                </div>

                                <div className="order-item-prices">
                                  <span>
                                    {item.quantity} ×{" "}
                                    {formatPrice(
                                      item.unit_price,
                                      order.currency
                                    )}
                                  </span>
                                  <strong>
                                    {formatPrice(
                                      item.line_total,
                                      order.currency
                                    )}
                                  </strong>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      <section className="order-payment-details">
                        <h4>Resumen del pedido</h4>
                        <p>
                          <span>Subtotal</span>
                          <strong>
                            {formatPrice(order.subtotal, order.currency)}
                          </strong>
                        </p>
                        <p>
                          <span>Envío</span>
                          <strong>
                            {formatPrice(order.shipping_cost, order.currency)}
                          </strong>
                        </p>
                        <p className="order-grand-total">
                          <span>Total</span>
                          <strong>
                            {formatPrice(order.total, order.currency)}
                          </strong>
                        </p>

                        <p>
                          <span>Estado del pedido</span>
                          <strong>
                            {getStatusLabel(order.status, ORDER_STATUSES)}
                          </strong>
                        </p>
                        <p>
                          <span>Estado del pago</span>
                          <strong>
                            {getStatusLabel(
                              order.payment_status,
                              PAYMENT_STATUSES
                            )}
                          </strong>
                        </p>

                        {order.payment_reference && (
                          <p>
                            <span>Referencia de pago</span>
                            <strong>{order.payment_reference}</strong>
                          </p>
                        )}
                      </section>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}