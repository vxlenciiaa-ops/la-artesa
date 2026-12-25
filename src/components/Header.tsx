import ProductSearch from "./ProductSearch";
import { Heart } from "./FavoriteButton";
import { useFavorites } from "../hooks/useFavorites";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import Brand from "./Brand";

export default function Header() {
  const favorites = useFavorites();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  const location = useLocation();
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.key]);

  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  useEffect(() => {
    const updateHeader = () => {
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
      header.current?.style.setProperty("--scroll-progress", String(progress));
      setIsCompact(window.scrollY > 24);
    };
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    window.addEventListener("resize", updateHeader);
    const observer = new ResizeObserver(updateHeader);
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateHeader);
      window.removeEventListener("scroll", updateHeader);
    };
  }, []);

  const { itemCount } = useCart();
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="announcement">
        Selección artesana, de nuestra mesa a la tuya
      </div>

      <header ref={header} className={`site-header${isCompact ? " is-compact" : ""}`}>
        <div className="header-inner">
          <button
            className="icon-button mobile-menu-button"
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            ref={menuButton}
            aria-controls="primary-navigation"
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
            id="primary-navigation"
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
            <button type="button"
              className="icon-button search-trigger"
              onClick={() => { closeMenu(); setSearchOpen(true); }}
              aria-label="Buscar productos"
              aria-haspopup="dialog"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 4.5 4.5" />
              </svg>
            </button>
            <Link className="icon-button favorites-link" to="/catalogo?favoritos=1"
              aria-label="Mis favoritos" onClick={closeMenu}>
              <Heart filled={favorites.length > 0} />
            </Link>

            <Link
              className="cart-link"
              data-cart-link=""
              onClick={closeMenu}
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
        <div className="scroll-progress" aria-hidden="true" />
      </header>
      {searchOpen && <ProductSearch close={() => setSearchOpen(false)} />}
    </>
  );
}
