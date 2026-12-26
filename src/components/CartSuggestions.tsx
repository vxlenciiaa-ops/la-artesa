import { useCart } from "../context/CartContext";
import { useState, useEffect } from "react";
import { getProducts } from "../lib/products";
import type { Product } from "../types/product";
import { limitOf } from "../lib/inventory";
import ProductCard from "./ProductCard";

export default function CartSuggestions() {
  const { items } = useCart();
  const [products,setProducts] = useState<Product[]>([]);
  useEffect(() => {
    let revision = 0;
    async function refresh() {
      const current = ++revision;
      const data = await getProducts().catch(() => []);
      if (revision === current) setProducts(data);
    }
    void refresh();
    window.addEventListener("focus",refresh);
    return () => { revision++; window.removeEventListener("focus",refresh); };
  },[]);
  const used = new Set(items.map(i => i.product.id));
  const picks = [];
  for (const product of products) {
    if (used.has(product.id)) continue;
    const variants = product.variants.filter(v => v.active && limitOf(v.stock) > 0);
    if (!variants.length) continue;
    picks.push({ ...product, variants });
    used.add(product.id);
    if (picks.length === 3) break;
  }
  if (!picks.length) return null;
  return <section className="cart-suggestions" aria-label="Recomendaciones">
    <h2>También te puede gustar</h2>
    <div>{picks.map(p => <ProductCard key={p.id} product={p} />)}</div>
  </section>;
}
