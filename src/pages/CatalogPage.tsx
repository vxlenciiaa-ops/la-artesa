import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageIntro from "../components/PageIntro";
import ProductCard from "../components/ProductCard";
import { categories, products, type Category } from "../data/products";

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("categoria") || "Todos";
  const [search, setSearch] = useState(searchParams.get("buscar") || "");
  const [sort, setSort] = useState("featured");

  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => {
      const matchesCategory = selectedCategory === "Todos" || product.category === selectedCategory;
      const query = search.trim().toLocaleLowerCase("es");
      const matchesSearch = !query || `${product.name} ${product.category} ${product.origin}`.toLocaleLowerCase("es").includes(query);
      return matchesCategory && matchesSearch;
    });
    return [...result].sort((a, b) => {
      if (sort === "price-low") return a.price - b.price;
      if (sort === "price-high") return b.price - a.price;
      if (sort === "name") return a.name.localeCompare(b.name, "es");
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [selectedCategory, search, sort]);

  const selectCategory = (category: string) => {
    const next = new URLSearchParams(searchParams);
    if (category === "Todos") next.delete("categoria");
    else next.set("categoria", category);
    setSearchParams(next);
  };

  return (
    <main className="catalog-page">
      <PageIntro eyebrow="LA DESPENSA · CATÁLOGO DE DEMOSTRACIÓN" title="Nuestros embutidos" text="Productos, formatos y precios ficticios para esta demostración de tienda." />
      <div className="catalog-tools">
        <div className="category-filters" aria-label="Filtrar por categoría">
          {categories.map((category) => (
            <button className={selectedCategory === category ? "filter-chip active" : "filter-chip"} key={category} onClick={() => selectCategory(category as Category | "Todos")}>
              {category}
            </button>
          ))}
        </div>
        <div className="catalog-search-sort">
          <label className="catalog-search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar en la despensa" aria-label="Buscar productos" />
          </label>
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Ordenar productos">
            <option value="featured">Destacados</option><option value="price-low">Precio: menor a mayor</option><option value="price-high">Precio: mayor a menor</option><option value="name">Nombre</option>
          </select>
        </div>
      </div>
      <div className="catalog-result-line"><span>{filteredProducts.length} {filteredProducts.length === 1 ? "producto" : "productos"}</span><span>Datos y precios ficticios</span></div>
      {filteredProducts.length ? (
        <div className="product-grid catalog-grid">{filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      ) : (
        <div className="empty-results"><span>⌕</span><h2>No encontramos ese sabor</h2><p>Prueba otra palabra o categoría.</p><button className="text-link" onClick={() => { setSearch(""); selectCategory("Todos"); }}>Limpiar búsqueda <span>→</span></button></div>
      )}
    </main>
  );
}
