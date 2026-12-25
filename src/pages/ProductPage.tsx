import { limitOf, inventoryLabel } from "../lib/inventory";
import { createPortal } from "react-dom";
import FavoriteButton from "../components/FavoriteButton";
import PiecePrice from "../components/PiecePrice";
import type { MouseEvent } from "react";
import { flyToCart } from "../utils/flyToCart";
import { CATEGORIES } from "../data/categories";
import { usePageMeta } from "../hooks/usePageMeta";
import NotFoundPage from "./NotFoundPage";
import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";
import { useProducts } from "../hooks/useProducts";
import { supabase } from "../lib/supabase";

type GalleryImage = {
  id: string;
  image_url: string;
  alt_text: string | null;
};

type NutritionInfo = {
  energy_kcal?: number | null;
  energy_kj?: number | null;
  fat?: number | null;
  saturated_fat?: number | null;
  carbohydrates?: number | null;
  sugars?: number | null;
  protein?: number | null;
  salt?: number | null;
};

type ProductDetails = {
  ingredients: string | null;
  allergens: string[] | null;
  origin: string | null;
  conservation_instructions: string | null;
  nutritional_info: NutritionInfo | null;
  features: string[] | null;
};

const EMPTY_DETAILS: ProductDetails = {
  ingredients: null,
  allergens: [],
  origin: null,
  conservation_instructions: null,
  nutritional_info: {},
  features: [],
};

const NUTRITION_ROWS: {
  key: keyof NutritionInfo;
  label: string;
  unit: string;
}[] = [
  { key: "energy_kcal", label: "Energía", unit: "kcal" },
  { key: "energy_kj", label: "Energía", unit: "kJ" },
  { key: "fat", label: "Grasas", unit: "g" },
  { key: "saturated_fat", label: "de las cuales saturadas", unit: "g" },
  { key: "carbohydrates", label: "Hidratos de carbono", unit: "g" },
  { key: "sugars", label: "de los cuales azúcares", unit: "g" },
  { key: "protein", label: "Proteínas", unit: "g" },
  { key: "salt", label: "Sal", unit: "g" },
];

export default function ProductPage() {
  const { slug } = useParams();
  const { products, loading, error } = useProducts();
  const { addItem, items } = useCart();

  const product = products.find((item) => item.slug === slug);
  usePageMeta({
    title: product
      ? `${product.name} | La Artesa`
      : !loading && !error
        ? "Página no encontrada | La Artesa"
        : "Producto | La Artesa",
    description: product?.description ??
      (!loading && !error
        ? "La página de producto que buscas no existe o ya no está disponible."
        : "Se está comprobando la disponibilidad de esta ficha de producto."),
    permanentNoindex: !product,
  });

  const [params, setParams] = useSearchParams();
  const selectedVariantId = params.get("formato");
  const purchase = useRef<HTMLDivElement>(null);
  const [pastPurchase, setPastPurchase] = useState(false);

  useEffect(() => {
    const element = purchase.current;
    if (!element) return;
    const mobile = window.matchMedia("(max-width: 760px)");
    const update = () => {
      setPastPurchase(mobile.matches && element.getBoundingClientRect().bottom <= 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer.disconnect();
    };
  }, [product]);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [selectedImage, setSelectedImage] = useState("");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [details, setDetails] = useState<ProductDetails>(EMPTY_DETAILS);

  useEffect(() => {
    let cancelled = false;

    async function loadProductMediaAndDetails() {
      if (!product) {
        setGallery([]);
        setSelectedImage("");
        setVideoUrl(null);
        setDetails(EMPTY_DETAILS);
        return;
      }

      const [galleryResult, productResult] = await Promise.all([
        supabase
          .from("product_images")
          .select("id, image_url, alt_text")
          .eq("product_id", product.id)
          .order("sort_order", { ascending: true }),
        supabase
          .from("products")
          .select(
            "video_url, ingredients, allergens, origin, conservation_instructions, nutritional_info, features"
          )
          .eq("id", product.id)
          .maybeSingle(),
      ]);

      if (cancelled) return;

      const additionalImages = galleryResult.error
        ? []
        : galleryResult.data ?? [];

      const allImages: GalleryImage[] = [];

      if (product.image_url) {
        allImages.push({
          id: "main-image",
          image_url: product.image_url,
          alt_text: product.name,
        });
      }

      for (const image of additionalImages) {
        if (
          !allImages.some(
            (existing) => existing.image_url === image.image_url
          )
        ) {
          allImages.push(image);
        }
      }

      setGallery(allImages);
      setSelectedImage(allImages[0]?.image_url ?? "");

      if (productResult.error || !productResult.data) {
        setVideoUrl(null);
        setDetails(EMPTY_DETAILS);
      } else {
        const data = productResult.data;
        setVideoUrl(data.video_url ?? null);
        setDetails({
          ingredients: data.ingredients ?? null,
          allergens: data.allergens ?? [],
          origin: data.origin ?? null,
          conservation_instructions: data.conservation_instructions ?? null,
          nutritional_info: data.nutritional_info ?? {},
          features: data.features ?? [],
        });
      }
    }

    loadProductMediaAndDetails();

    return () => {
      cancelled = true;
    };
  }, [product?.id, product?.image_url, product?.name]);

  if (loading) {
    return <main className="not-found"><p>Cargando producto...</p></main>;
  }

  if (error) {
    return <main className="not-found"><p>{error}</p></main>;
  }

  if (!product) {
    return <NotFoundPage />;
  }

  const variant =
    product.variants.find((item) => item.id === selectedVariantId) ??
    product.variants[0];

  const sameCategory = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 3);

  const related = sameCategory.length ? sameCategory : CATEGORIES
    .filter(category => category !== product.category)
    .flatMap(category => {
      const first = products.find(item => item.category === category);
      return first ? [first] : [];
    });

  const nutrition = details.nutritional_info ?? {};
  const visibleNutrition = NUTRITION_ROWS.filter(
    (row) => nutrition[row.key] !== null && nutrition[row.key] !== undefined
  );

  const limit = limitOf(variant?.stock);
  const remaining = limit - (items.find(line => line.variant.id === variant?.id)?.quantity ?? 0);
  const unavailable = !limit ? inventoryLabel(variant?.stock) : "Límite en la cesta";
  const blocked = !variant || remaining < quantity;
  const handleAdd = (event: MouseEvent<HTMLButtonElement>) => {
    if (!variant || blocked) return;

    addItem(product, variant, quantity);
    setQuantity(1);
    flyToCart(event.currentTarget);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <main className="product-page">
      <div className="breadcrumbs">
        <Link to="/">Inicio</Link>
        <span>/</span>
        <Link to="/catalogo">La despensa</Link>
        <span>/</span>
        <span>{product.name}</span>
      </div>

      <div className="product-detail">
        <div className="product-detail-image">
          {selectedImage ? (
            <img src={selectedImage} alt={product.name} />
          ) : (
            <div className="product-image-placeholder">
              <span>LA ARTESA</span>
            </div>
          )}

          {product.badge && (
            <span className="product-badge">{product.badge}</span>
          )}

          {gallery.length > 1 && (
            <div
              className="product-gallery-thumbnails"
              aria-label="Fotografías del producto"
            >
              {gallery.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  className={
                    selectedImage === image.image_url
                      ? "product-gallery-thumbnail active"
                      : "product-gallery-thumbnail"
                  }
                  onClick={() => setSelectedImage(image.image_url)}
                  aria-label={`Ver fotografía ${index + 1}`}
                  aria-pressed={selectedImage === image.image_url}
                >
                  <img
                    src={image.image_url}
                    alt={image.alt_text ?? `${product.name}, fotografía ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          )}

          {gallery.length > 1 && (
            <small className="product-gallery-count">
              {gallery.findIndex((image) => image.image_url === selectedImage) + 1}
              {" / "}
              {gallery.length} fotografías
            </small>
          )}
        </div>

        <div className="product-detail-copy">
          <div className="detail-heading">
            <span className="eyebrow">{product.category}</span>
            <FavoriteButton product={product} />
          </div>
          <h1>{product.name}</h1>

          <p className="detail-description">
            {product.description || "Más información próximamente."}
          </p>

          {product.variants.length > 0 ? (
            <>
              <fieldset className="format-options">
                <legend>Elige tu formato</legend>
                {product.variants.map(item => (
                  <label key={item.id}>
                    <input
                      type="radio"
                      name="variant"
                      value={item.id}
                      checked={variant?.id === item.id}
                      onChange={() => {
                        const next = new URLSearchParams(params);
                        next.set("formato", item.id);
                        setQuantity(1);
                        setParams(next, { replace: true, preventScrollReset: true });
                        setAdded(false);
                      }}
                    />
                    <span>{item.name} · {formatPrice(item.price)}</span>
                  </label>
                ))}
              </fieldset>

              {variant && <PiecePrice variant={variant} />}

              {variant && pastPurchase && createPortal(
                <div className="mobile-purchase">
                  <div>
                    <strong>{product.name}</strong>
                    <small>{quantity} × {variant.name}</small>
                  </div>
                  <button type="button" className={`button add-to-cart${added ? " added" : ""}`}
                    disabled={blocked} onClick={handleAdd} aria-live="polite">
                    {added ? "Añadido ✓" : blocked ? unavailable : `Añadir · ${formatPrice(variant.price * quantity)}`}
                  </button>
                </div>, document.body
              )}

              <div className="detail-purchase" ref={purchase}>
                <div className="quantity-control">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    aria-label="Restar una unidad"
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    disabled={quantity >= remaining}
                    onClick={() => setQuantity(quantity + 1)}
                    aria-label="Añadir una unidad"
                  >
                    +
                  </button>
                </div>

                <button
                  className={`button add-to-cart${added ? " added" : ""}`}
                  aria-live="polite"
                  onClick={handleAdd}
                  disabled={blocked}
                >
                  {added
                    ? "Añadido a la cesta ✓"
                    : blocked ? unavailable : `Añadir a la cesta · ${formatPrice(
                        (variant?.price ?? 0) * quantity
                      )}`}
                </button>
              </div>
            </>
          ) : (
            <p>Formatos y precios próximamente.</p>
          )}

          <p className="detail-delivery">
            Información de envío disponible en la <Link to="/envios">página de envíos</Link>
          </p>
        </div>

        {videoUrl && (
          <section className="product-detail-video">
            <h2>Conoce el producto</h2>
            <video
              controls
              playsInline
              preload="metadata"
              poster={product.image_url || undefined}
            >
              <source src={videoUrl} type="video/mp4" />
              Tu navegador no puede reproducir este vídeo.
            </video>
          </section>
        )}
      </div>

      {(details.features?.length ||
        details.ingredients ||
        details.allergens?.length ||
        details.origin ||
        details.conservation_instructions ||
        visibleNutrition.length > 0) ? (
        <section className="section product-information">
          <div className="section-heading">
            <div>
              <span className="eyebrow">INFORMACIÓN DEL PRODUCTO</span>
              <h2>Todo lo que necesitas saber</h2>
            </div>
          </div>

          {details.features && details.features.length > 0 && (
            <div
              className="product-feature-list"
              aria-label="Características del producto"
            >
              {details.features.map((feature) => (
                <span
                  key={feature}
                  className="product-feature"
                >
                  <b aria-hidden="true">✓</b> {feature}
                </span>
              ))}
            </div>
          )}

          <div
            className="product-information-grid"
          >
            {details.ingredients && (
              <article className="product-information-card">
                <h3>Ingredientes</h3>
                <p>{details.ingredients}</p>
              </article>
            )}

            {details.allergens && details.allergens.length > 0 && (
              <article className="product-information-card">
                <h3>Alérgenos</h3>
                <p>{details.allergens.join(", ")}</p>
              </article>
            )}

            {details.origin && (
              <article className="product-information-card">
                <h3>Origen</h3>
                <p>{details.origin}</p>
              </article>
            )}

            {details.conservation_instructions && (
              <article className="product-information-card">
                <h3>Conservación</h3>
                <p>{details.conservation_instructions}</p>
              </article>
            )}

            {visibleNutrition.length > 0 && (
              <article
                className="product-information-card product-nutrition"
              >
                <h3>Información nutricional</h3>
                <div>
                  <table>
                    <caption>Valores por cada 100 g</caption>
                    <tbody>
                      {visibleNutrition.map((row) => (
                        <tr key={row.key}>
                          <th scope="row">
                            {row.label}
                          </th>
                          <td>
                            {nutrition[row.key]} {row.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            )}
          </div>
        </section>
      ) : null}

      {related.length > 0 && (
        <section className="section related-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">PARA ACOMPAÑAR</span>
              <h2>{sameCategory.length ? "También te puede gustar" : "Otras especialidades"}</h2>
            </div>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
