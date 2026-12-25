import { toggleFavorite, useFavorites } from "../hooks/useFavorites";
import type { Product } from "../types/product";

export function Heart({ filled }: { filled: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"
      fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
      <path d="M12 21 3.9 13C-2 6.7 6.4-1.6 12 5.2 17.6-1.6 26 6.7 20.1 13Z" />
    </svg>
  );
}

export default function FavoriteButton({ product }: { product: Product }) {
  const saved = useFavorites().includes(product.id);
  return (
    <button type="button" className="save-product" aria-pressed={saved}
      aria-label={`Favorito · ${product.name}`} onClick={() => toggleFavorite(product.id)}>
      <Heart filled={saved} />
    </button>
  );
}
