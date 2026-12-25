import { useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useProducts } from "../hooks/useProducts";
import { searchProducts } from "../utils/productSearch";
import { formatPrice } from "../data/products";

export default function ProductSearch({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const { products, loading, error } = useProducts();
  const matches = searchProducts(products, query);
  const navigate = useNavigate();

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    input.current?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className="pantry-search" aria-labelledby="search-title"
      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); close(); } }}
      onCancel={close} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div>
        <div className="search-heading">
          <h2 id="search-title">Busca en la despensa</h2>
          <button type="button" aria-label="Cerrar búsqueda" onClick={close}>×</button>
        </div>
        <form role="search" onSubmit={event => {
          event.preventDefault();
          close();
          navigate(query.trim() ? "/catalogo?buscar=" + encodeURIComponent(query.trim()) : "/catalogo");
        }}>
          <input ref={input} type="search" value={query} aria-label="Nombre o especialidad"
            placeholder="Nombre o especialidad" onChange={event => setQuery(event.target.value)} />
          <p role="status">{loading ? "Cargando…" : error || (matches.length
            ? query.trim() ? `${matches.length} ${matches.length === 1 ? "resultado" : "resultados"}` : "Productos de la casa"
            : "Sin resultados. Prueba otra palabra.")}</p>
          {matches.slice(0, 5).map(product => {
            const prices = product.variants.map(item => item.price);
            return (
              <Link key={product.id} className="pantry-match" to={`/producto/${product.slug}`} onClick={close}>
                {product.image_url ? <img src={product.image_url} alt="" /> : <span aria-hidden="true">LA</span>}
                <span><small>{product.category}</small>{product.name}</span>
                <b>{prices.length ? (prices.length > 1 ? "Desde " : "") + formatPrice(Math.min(...prices)) : "Próximamente"}</b>
              </Link>
            );
          })}
          <button className="button button-primary" type="submit">
            {query.trim() ? "Ver resultados en el catálogo" : "Ver todo el catálogo"}
          </button>
        </form>
      </div>
    </dialog>
  );
}
