import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useCart } from "../context/CartContext";
import Brand from "./Brand";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const updateHeader = () => setIsCompact(window.scrollY > 24);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    return () => window.removeEventListener("scroll", updateHeader);
  }, []);

  const { itemCount } = useCart();
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="announcement">
        Selección artesana, de nuestra mesa a la tuya · Envíos a toda España
      </div>

      <header className={`site-header${isCompact ? " is-compact" : ""}`}>
        <div className="header-inner">
          <button
            className="icon-button mobile-menu-button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span className="hamburger">
              <i />
              <i />
              <i />
            </span>
          </button>

          <Brand />

          <nav
            className={`main-nav ${menuOpen ? "is-open" : ""}`}
            aria-label="Navegación principal"
          >
            <NavLink to="/catalogo" onClick={closeMenu}>
              Tienda
            </NavLink>

            <Link to="/#origen" onClick={closeMenu}>
              Nuestra historia
            </Link>

            <NavLink to="/envios" onClick={closeMenu}>
              Envíos
            </NavLink>

            <NavLink to="/seguimiento-pedido" onClick={closeMenu}>
              Seguimiento
            </NavLink>

            <NavLink to="/contacto" onClick={closeMenu}>
              Contacto
            </NavLink>
          </nav>

          <div className="header-actions">
            <Link
              className="icon-button search-trigger"
              aria-label="Buscar productos"
              to="/catalogo?buscar="
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>
            </Link>

            <Link
              className="cart-link"
              to="/carrito"
              aria-label={`Carrito, ${itemCount} productos`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.4a2 2 0 0 0 1.9-1.4L21 9H6" />
                <circle cx="10" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
              <span className="cart-label">Cesta</span>
              <span className="cart-count">{itemCount}</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
