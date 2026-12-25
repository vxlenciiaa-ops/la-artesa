import { availability } from "./inventory";
import { supabase } from "./supabase";
import type { Product } from "../types/product";

export async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      slug,
      description,
      origin,
      image_url,
      featured,
      badge,
      categories (
        id,
        name,
        slug
      ),
      product_variants (
        id,
        product_id,
        name,
        sku,
        price,
        approx_weight_grams,
        active
      )
    `)
    .eq("active", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error cargando productos:", error.message);
    throw error;
  }

  const stocks = await availability((data ?? []).flatMap(p => p.product_variants.map(v => v.id)));
  return (data ?? []).map((product: any) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    origin: product.origin,
    image_url: product.image_url,
    featured: product.featured,
    badge: product.badge,
    category: product.categories?.name ?? "Otros",
    variants: (product.product_variants ?? []).filter(
      (variant: any) => variant.active
    ).map((v: Product["variants"][number]) => ({ ...v, stock: stocks.get(v.id) })),
  }));
}
