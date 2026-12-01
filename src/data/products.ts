export type Category = "Chorizos" | "Salchichones" | "Morcillas" | "Lotes";

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: Category;
  format: string;
  price: number;
  description: string;
  origin: string;
  image: string;
  featured?: boolean;
  badge?: string;
};

export const products: Product[] = [
  {
    id: "chorizo-iberico",
    slug: "chorizo-iberico-de-bellota",
    name: "Chorizo ibérico de bellota",
    category: "Chorizos",
    format: "Pieza · 400 g aprox.",
    price: 12.9,
    description: "Curado lentamente en la sierra, con pimentón de la Vera y el equilibrio perfecto entre magro y grasa infiltrada.",
    origin: "Guijuelo, Salamanca",
    image: "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1000&q=85",
    featured: true,
    badge: "Más vendido",
  },
  {
    id: "salchichon-iberico",
    slug: "salchichon-iberico",
    name: "Salchichón ibérico",
    category: "Salchichones",
    format: "Pieza · 450 g aprox.",
    price: 14.5,
    description: "Una receta de siempre: pimienta recién molida, carne ibérica y un tiempo de curación que no entiende de prisas.",
    origin: "Jabugo, Huelva",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=85",
    featured: true,
  },
  {
    id: "morcilla-arroz",
    slug: "morcilla-de-arroz",
    name: "Morcilla de arroz",
    category: "Morcillas",
    format: "Pack de 2 · 500 g",
    price: 8.75,
    description: "Suave, sabrosa y hecha como manda la tradición burgalesa. Ideal a la plancha o para compartir en una buena mesa.",
    origin: "Burgos",
    image: "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=1000&q=85",
    featured: true,
    badge: "Receta tradicional",
  },
  {
    id: "chorizo-picante",
    slug: "chorizo-picante-de-la-abuela",
    name: "Chorizo picante de la abuela",
    category: "Chorizos",
    format: "Pieza · 350 g aprox.",
    price: 9.8,
    description: "Un punto alegre de cayena y pimentón ahumado para quienes disfrutan de los sabores con carácter.",
    origin: "La Rioja",
    image: "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1000&q=85&sat=-12",
  },
  {
    id: "salchichon-trufa",
    slug: "salchichon-iberico-con-trufa",
    name: "Salchichón con trufa",
    category: "Salchichones",
    format: "Pieza · 400 g aprox.",
    price: 17.2,
    description: "La delicadeza de la trufa negra se encuentra con un salchichón ibérico de curación natural.",
    origin: "Extremadura",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=85&sat=-10",
    badge: "Edición especial",
  },
  {
    id: "morcilla-cebolla",
    slug: "morcilla-de-cebolla",
    name: "Morcilla de cebolla",
    category: "Morcillas",
    format: "Pack de 2 · 450 g",
    price: 7.9,
    description: "Cebolla pochada despacio, especias naturales y una textura melosa que sabe a cocina de hogar.",
    origin: "León",
    image: "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?auto=format&fit=crop&w=1000&q=85&sat=-18",
  },
  {
    id: "lote-dehesa",
    slug: "lote-sabores-de-la-dehesa",
    name: "Lote Sabores de la Dehesa",
    category: "Lotes",
    format: "3 piezas · 1,2 kg aprox.",
    price: 34.9,
    description: "Chorizo, salchichón y lomo curado: una selección de la dehesa para celebrar alrededor de la mesa.",
    origin: "Selección La Artesa",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85",
    featured: true,
    badge: "Ahorra un 10%",
  },
  {
    id: "lote-regalo",
    slug: "caja-regalo-la-artesa",
    name: "Caja regalo La Artesa",
    category: "Lotes",
    format: "4 piezas · presentación especial",
    price: 48.5,
    description: "Una caja para regalar sin equivocarse: cuatro imprescindibles artesanos, listos para compartir.",
    origin: "Selección La Artesa",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85&sat=-15",
    badge: "Para regalar",
  },
];

export const categories: Array<Category | "Todos"> = [
  "Todos",
  "Chorizos",
  "Salchichones",
  "Morcillas",
  "Lotes",
];

export const formatPrice = (price: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(price);
