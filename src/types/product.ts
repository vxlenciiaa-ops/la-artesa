export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type ProductVariant = {
  id: string;
  product_id: string;
  name: string;
  stock?: import("../lib/inventory").Availability;
  sku: string | null;
  price: number;
  approx_weight_grams: number | null;
  active: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string | null;
  origin: string | null;
  image_url: string | null;
  featured: boolean;
  badge: string | null;
  variants: ProductVariant[];
};
