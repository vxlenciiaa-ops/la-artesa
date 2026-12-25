import { supabase } from "./supabase";

// Activar solo tras revisar el esquema y el flujo de pedidos en pruebas.
export const inventoryEnabled = import.meta.env.VITE_INVENTARIO === "1";
export type Availability = { variant_id: string; available: number; soon: boolean };
export type Inventory = {
  variant_id: string; physical: number; reserved: number; soon: boolean; revision: number;
  history: { id: number; at_time: string; reason: string; delta: number; balance: number; soon: boolean }[];
};
export function statusOf(stock?: Pick<Availability, "soon" | "available">) {
  if (!stock) return "Sin inventario";
  if (stock.soon) return "Próximamente";
  if (stock.available <= 0) return "Agotado";
  return stock.available <= 10 ? "Últimas unidades" : "Disponible";
}
export async function availability(ids: string[]) {
  const result = new Map<string, Availability>();
  if (inventoryEnabled && ids.length) {
    const { data, error } = await supabase.rpc("artesa_available", { ids });
    if (error) throw error;
    for (const row of data as Availability[]) result.set(row.variant_id, row);
  }
  return result;
}
export function limitOf(stock?: Availability) {
  if (!inventoryEnabled) return Infinity;
  return !stock || stock.soon ? 0 : stock.available;
}
export function inventoryLabel(stock?: Availability) {
  return stock ? statusOf(stock) : "No disponible";
}
