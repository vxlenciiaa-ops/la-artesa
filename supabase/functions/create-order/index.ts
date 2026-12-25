import { createClient } from "jsr:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

async function hash(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return response({ error: "Método no permitido" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("Configuración incompleta");
    const supabase = createClient(url, key);
    const ip = req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") || "unknown";
    const limit = await supabase.rpc("consume_rate_limit", {
      p_key: await hash(`create-order:${ip}`), p_limit: 5, p_window_seconds: 900,
    });
    if (limit.error) throw limit.error;
    if (!limit.data) return response({ error: "Demasiados intentos. Espera unos minutos." }, 429);

    const body = await req.json().catch(() => null);
    const { customer, items, request_id } = body ?? {};
    if (["name","email","phone","address","postalCode","city","province"].some(k =>
      typeof customer?.[k] !== "string" || !customer[k].trim()))
      return response({ error: "Faltan datos del cliente" }, 400);
    if (!Array.isArray(items) || !items.length || items.length > 50 ||
        items.some(i => typeof i?.variant_id !== "string" || !uuid.test(i.variant_id) ||
          !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99 ||
          (i.expected_price !== undefined && !Number.isFinite(i.expected_price))) ||
        new Set(items.map(i => i.variant_id.toLowerCase())).size !== items.length ||
        (request_id !== undefined && (typeof request_id !== "string" || !uuid.test(request_id))))
      return response({ error: "El carrito no es válido" }, 400);

    const code = hex(crypto.getRandomValues(new Uint8Array(32)));
    const { data, error } = await supabase.rpc("artesa_create_order", {
      p_request: request_id ?? crypto.randomUUID(),
      p_number: `LA-${Date.now()}-${crypto.randomUUID().slice(0,6).toUpperCase()}`,
      p_hash: await hash(code),
      p_customer: customer,
      p_items: items.map(({ variant_id, quantity, expected_price }) => ({ variant_id, quantity, expected_price })),
    });
    if (error) {
      if (error.code === "LA400") return response({ error: "Revisa los datos del pedido." }, 400);
      if (error.code === "LA409") return response({ error: "Este pedido ya se registró. No lo repitas.", reason: "duplicate" }, 409);
      if (error.code === "LA410") return response({ error: "Ya no hay suficientes unidades. Revisa la cesta.", reason: "stock" }, 409);
      if (error.code === "LA412") return response({ error: "Ha cambiado un precio. Retira el producto y vuelve a añadirlo desde el catálogo.", reason: "price" }, 409);
      throw error;
    }
    return response({ success: true, order_number: data, tracking_code: code, message: "Pedido creado correctamente" });
  } catch {
    return response({ error: "No se pudo confirmar el pedido. Comprueba si se registró antes de repetirlo." }, 500);
  }
});
