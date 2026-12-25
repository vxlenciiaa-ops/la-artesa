import { usePageMeta } from "../hooks/usePageMeta";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import PageIntro from "../components/PageIntro";
import ProductCard from "../components/ProductCard";
import { useProducts } from "../hooks/useProducts";
import { CATEGORIES } from "../data/categories";

export default function CatalogPage() {
  usePageMeta({ title: "Catálogo | La Artesa", description: "Consulta el catálogo y las categorías de productos de La Artesa." });
  const { products, loading, error } = useProducts();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("buscar") || "");
  const [sort, setSort] = useState("featured");

  const location = useLocation();
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (loading || error || !searchParams.has("buscar")) return;
    const frame = requestAnimationFrame(() => {
      searchInput.current?.focus({ preventScroll: true });
      searchInput.current?.scrollIntoView({ block: "center", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.key, loading, error, searchParams]);

  const selectedCategory = searchParams.get("categoria") || "Todos";

  const categories = ["Todos", ...CATEGORIES];

  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => {
      const matchesCategory =
        selectedCategory === "Todos" ||
        product.category === selectedCategory;

      const query = search.trim().toLocaleLowerCase("es");

      const matchesSearch =
        !query ||
        `${product.name} ${product.category} ${product.origin || ""}`
          .toLocaleLowerCase("es")
          .includes(query);

      return matchesCategory && matchesSearch;
    });

    return [...result].sort((a, b) => {
      const priceA = a.variants[0]?.price ?? 0;
      const priceB = b.variants[0]?.price ?? 0;

      if (sort === "price-low") return priceA - priceB;
      if (sort === "price-high") return priceB - priceA;
      if (sort === "name") return a.name.localeCompare(b.name, "es");

      return Number(b.featured) - Number(a.featured);
    });
  }, [products, selectedCategory, search, sort]);

  const selectCategory = (category: string) => {
    const next = new URLSearchParams(searchParams);
    if (next.get("buscar") === "") next.delete("buscar");

    if (category === "Todos") {
      next.delete("categoria");
    } else {
      next.set("categoria", category);
    }

    setSearchParams(next);
  };

  return (
    <main className="catalog-page">
      <PageIntro
        eyebrow="LA DESPENSA"
        title="Nuestras especialidades"
        text="Morcilla, tasajo de venado, chorizo y salchichón, elaborados en nuestra fábrica."
      />

      {loading ? (
        <div className="empty-results">
          <h2>Cargando nuestra despensa...</h2>
        </div>
      ) : error ? (
        <div className="empty-results">
          <h2>No hemos podido cargar la tienda</h2>
          <p>Inténtalo de nuevo más tarde.</p>
        </div>
      ) : (
        <>
          <div className="catalog-tools">
            <div className="category-filters" aria-label="Filtrar por categoría">
              {categories.map((category) => (
                <button
                  className={
                    selectedCategory === category
                      ? "filter-chip active"
                      : "filter-chip"
                  }
                  key={category}
                  onClick={() => selectCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="catalog-search-sort">
              <label className="catalog-search">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <input
                  ref={searchInput}
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar en la despensa"
                  aria-label="Buscar productos"
                />
              </label>

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                aria-label="Ordenar productos"
              >
                <option value="featured">Destacados</option>
                <option value="price-low">Precio: menor a mayor</option>
                <option value="price-high">Precio: mayor a menor</option>
                <option value="name">Nombre</option>
              </select>
            </div>
          </div>

          <div className="catalog-result-line">
            <span>
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "producto" : "productos"}
            </span>
          </div>

          {!filteredProducts.length && !search.trim() && CATEGORIES.some(name => name === selectedCategory) ? (
            <div className="empty-results">
              <h2>{selectedCategory} · Próximamente</h2>
              <p>Estamos preparando esta especialidad.</p>
              <Link className="button button-outline" to="/catalogo">Ver todo el catálogo</Link>
            </div>
          ) : products.length === 0 ? (
            <div className="empty-results">
              <span>♧</span>
              <h2>Próximamente en La Artesa</h2>
              <p>
                Estamos preparando nuestra despensa para que puedas descubrir
                nuestros embutidos.
              </p>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="product-grid catalog-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <span>⌕</span>
              <h2>No encontramos ese sabor</h2>
              <p>Prueba otra palabra o categoría.</p>
              <button
                className="text-link"
                onClick={() => {
                  setSearch("");
                  selectCategory("Todos");
                }}
              >
                Limpiar búsqueda →
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}

