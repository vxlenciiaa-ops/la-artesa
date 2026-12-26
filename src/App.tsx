import { recipesEnabled } from "./lib/recipes";
import AdminRecipesPage from "./pages/AdminRecipesPage";
import RecipesPage from "./pages/RecipesPage";
import { enabled } from "./lib/content";
import AdminContentPage from "./pages/AdminContentPage";
import AdminInboxPage from "./pages/AdminInboxPage";
import type { ReactNode } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import HomePage from "./pages/HomePage";
import CatalogPage from "./pages/CatalogPage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import TrackOrderPage from "./pages/TrackOrderPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminPanelPage from "./pages/AdminPanelPage";
import RequireAdmin from "./components/RequireAdmin";
import AdminProductsPage from "./pages/AdminProductsPage";
import AdminOrdersPage from "./pages/AdminOrdersPage";
import NotFoundPage from "./pages/NotFoundPage";
import {
  AboutPage,
  ContactPage,
  FaqPage,
  ShippingPage,
} from "./pages/InfoPages";


function PageTransition({ path, children }: { path?: string; children: ReactNode }) {
  return !path ? children : (
    <div key={path} className="page-transition">{children}</div>
  );
}

export default function App() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <>
      <ScrollToTop />

      {!isAdminRoute && <Header />}

      <PageTransition path={isAdminRoute ? undefined : location.pathname}>
        <Routes>
          {/* Tienda pública */}
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/producto/:slug" element={<ProductPage />} />
          <Route path="/carrito" element={<CartPage />} />
          <Route path="/seguimiento-pedido" element={<TrackOrderPage />} />
          <Route path="/quienes-somos" element={<AboutPage />} />
          <Route path="/envios" element={<ShippingPage />} />
          <Route path="/preguntas-frecuentes" element={<FaqPage />} />
          <Route path="/contacto" element={<ContactPage />} />

          {recipesEnabled && <Route path="/recetas" element={<RecipesPage />} />}
          {recipesEnabled && <Route path="/admin/recetas" element={<RequireAdmin><AdminRecipesPage /></RequireAdmin>} />}
          {/* Administración */}
          <Route path="/admin" element={<AdminLoginPage />} />
          <Route
            path="/admin/panel"
            element={
              <RequireAdmin>
                <AdminPanelPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/productos"
            element={
              <RequireAdmin>
                <AdminProductsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/pedidos"
            element={
              <RequireAdmin>
                <AdminOrdersPage />
              </RequireAdmin>
            }
          />

          {enabled && <Route path="/admin/contenido" element={<RequireAdmin><AdminContentPage /></RequireAdmin>} />}
          {enabled && <Route path="/admin/mensajes" element={<RequireAdmin><AdminInboxPage /></RequireAdmin>} />}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </PageTransition>

      {!isAdminRoute && <Footer />}
    </>
  );
}
