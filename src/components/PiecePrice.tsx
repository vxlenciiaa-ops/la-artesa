import { inventoryEnabled, inventoryLabel } from "../lib/inventory";
import { formatPrice } from "../data/products";
import type { ProductVariant } from "../types/product";

export default function PiecePrice({ variant }: { variant: ProductVariant }) {
  const grams = variant.approx_weight_grams;
  return (
    <div className="price-line" aria-live="polite">
      <strong className="detail-price">{formatPrice(variant.price)}</strong>
      <small>por pieza</small>
      {grams != null && grams > 0 && (
        <small className="piece-weight">
          {grams.toLocaleString("es-ES")} g aprox. · {formatPrice(variant.price * 1000 / grams)} / kg aprox.
        </small>
      )}
      {inventoryEnabled && <span className="stock-note" data-low={(variant.stock?.available ?? 0) <= 10}>{inventoryLabel(variant.stock)}</span>}
    </div>
  );
}
