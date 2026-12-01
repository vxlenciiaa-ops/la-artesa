import { Route, Routes } from "react-router-dom";
import Header from "./components/Header";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import HomePage from "./pages/HomePage";
import CatalogPage from "./pages/CatalogPage";
import ProductPage from "./pages/ProductPage";
import CartPage from "./pages/CartPage";
import { AboutPage, ContactPage, FaqPage, ShippingPage } from "./pages/InfoPages";

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="/producto/:slug" element={<ProductPage />} />
        <Route path="/carrito" element={<CartPage />} />
        <Route path="/quienes-somos" element={<AboutPage />} />
        <Route path="/envios" element={<ShippingPage />} />
        <Route path="/preguntas-frecuentes" element={<FaqPage />} />
        <Route path="/contacto" element={<ContactPage />} />
        <Route path="*" element={<main className="not-found"><span className="eyebrow">404 · LA ARTESA</span><h1>Esta página no está en la despensa.</h1><a className="button button-dark" href="/">Volver al inicio</a></main>} />
      </Routes>
      <Footer />
    </>
  );
}
