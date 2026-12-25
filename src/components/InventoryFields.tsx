import { statusOf, type Inventory } from "../lib/inventory";

export type StockInput = { units: string; soon: boolean; reason: string };
export const emptyStock = { units: "", soon: false, reason: "" };

export function stockPayload(input: StockInput, original?: Inventory) {
  return { physical: Number(input.units), soon: input.soon, reason: input.reason.trim(), revision: original?.revision ?? 0 };
}
export default function InventoryFields({ value, original, onChange }: {
  value: StockInput; original?: Inventory; onChange: (value: StockInput) => void;
}) {
  const reserved = original?.reserved ?? 0;
  const available = Number(value.units) - reserved;
  const changed = original && (original.physical !== Number(value.units) || original.soon !== value.soon);
  return (
    <fieldset className="bo-inventory">
      <legend>Inventario por pieza</legend>
      <label className="form-field">
        <span>Unidades físicas</span>
        <input type="number" min={reserved} max={2147483647} step="1" required
          value={value.units} onChange={e => onChange({ ...value, units: e.target.value })} />
      </label>
      <label><input type="checkbox" checked={value.soon}
        onChange={e => onChange({ ...value, soon: e.target.checked })} /> Próximamente</label>
      <small>Reservadas · {reserved}</small>
      <strong aria-live="polite">
        {!value.units ? "Introduce las existencias" : available < 0 || !Number.isInteger(available) ?
          "Revisa las unidades" : statusOf({ available, soon: value.soon }) + (value.soon ? "" : ` · ${available} a la venta`)}
      </strong>
      {changed && <label className="form-field"><span>Motivo del ajuste</span>
        <input required pattern=".*\S.*" maxLength={180} value={value.reason}
          onChange={e => onChange({ ...value, reason: e.target.value })} />
      </label>}
      {!!original?.history?.length && <details>
        <summary>Últimos movimientos</summary>
        {original.history.map(m => <p key={m.id}>{new Date(m.at_time).toLocaleString("es-ES")} · {m.reason} · {m.delta > 0 ? "+" : ""}{m.delta} · Saldo {m.balance}{m.soon && " · Próximamente"}</p>)}
      </details>}
    </fieldset>
  );
}
