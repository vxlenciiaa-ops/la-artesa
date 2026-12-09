import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { formatPrice } from "../data/products";

type Category = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  image_url: string | null;
  categories: { name: string }[] | null;
  product_variants: {
    id: string;
    name: string;
    price: number;
    active: boolean;
  }[];
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  const [categoryName, setCategoryName] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [variantName, setVariantName] = useState("");
  const [price, setPrice] = useState("");
  const [weight, setWeight] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  async function loadData() {
    setLoading(true);
    setError("");

    const [productsResult, categoriesResult] = await Promise.all([
      supabase
        .from("products")
        .select(`
          id,
          name,
          slug,
          active,
          image_url,
          categories ( name ),
          product_variants ( id, name, price, active )
        `)
        .order("created_at", { ascending: false }),

      supabase
        .from("categories")
        .select("id, name, slug, active")
        .order("sort_order", { ascending: true }),
    ]);

    if (productsResult.error || categoriesResult.error) {
      setError(
        productsResult.error?.message ??
        categoriesResult.error?.message ??
        "No se pudieron cargar los datos."
      );
    } else {
      setProducts((productsResult.data ?? []) as Product[]);
      setCategories(categoriesResult.data ?? []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function createSlug(value: string) {
    return value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleCreateCategory(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const { error } = await supabase.from("categories").insert({
      name: categoryName.trim(),
      slug: createSlug(categoryName),
      description: categoryDescription.trim() || null,
      active: true,
    });

    if (error) {
      setError("No se pudo crear la categoría: " + error.message);
      return;
    }

    setCategoryName("");
    setCategoryDescription("");
    setShowCategoryForm(false);
    setSuccess("Categoría creada correctamente.");
    await loadData();
  }

  async function handleToggleCategory(category: Category) {
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("categories")
      .update({ active: !category.active })
      .eq("id", category.id);

    if (error) {
      setError("No se pudo actualizar la categoría: " + error.message);
      return;
    }

    setSuccess("Categoría actualizada.");
    await loadData();
  }

  async function handleCreateProduct(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    let uploadedPath: string | null = null;
    let imageUrl: string | null = null;

    // Subir la fotografía a Supabase Storage.
    if (imageFile) {
      const safeFileName = imageFile.name.replace(/[^a-zA-Z0-9.-]/g, "-");
      uploadedPath = `${crypto.randomUUID()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(uploadedPath, imageFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        setError("No se pudo subir la imagen: " + uploadError.message);
        setSaving(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("product-images")
        .getPublicUrl(uploadedPath);

      imageUrl = publicUrlData.publicUrl;
    }

    // Crear el producto.
    const { data: product, error: productError } = await supabase
      .from("products")
      .insert({
        name: name.trim(),
        slug: createSlug(name),
        category_id: categoryId,
        description: description.trim() || null,
        image_url: imageUrl,
        active: true,
      })
      .select("id")
      .single();

    if (productError || !product) {
      if (uploadedPath) {
        await supabase.storage
          .from("product-images")
          .remove([uploadedPath]);
      }

      setError(productError?.message ?? "No se pudo crear el producto.");
      setSaving(false);
      return;
    }

    // Crear el primer formato y su precio.
    const { error: variantError } = await supabase
      .from("product_variants")
      .insert({
        product_id: product.id,
        name: variantName.trim(),
        price: Number(price),
        approx_weight_grams: weight ? Number(weight) : null,
        active: true,
      });

    if (variantError) {
      await supabase.from("products").delete().eq("id", product.id);

      if (uploadedPath) {
        await supabase.storage
          .from("product-images")
          .remove([uploadedPath]);
      }

      setError("No se pudo crear el formato: " + variantError.message);
      setSaving(false);
      return;
    }

    setSuccess("Producto creado correctamente.");
    setName("");
    setCategoryId("");
    setDescription("");
    setVariantName("");
    setPrice("");
    setWeight("");
    setImageFile(null);
    setShowForm(false);
    setSaving(false);

    await loadData();
  }

  async function handleToggleProduct(product: Product) {
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("products")
      .update({ active: !product.active })
      .eq("id", product.id);

    if (error) {
      setError("No se pudo actualizar el producto: " + error.message);
      return;
    }

    setSuccess("Producto actualizado.");
    await loadData();
  }

  return (
    <main className="admin-panel">
      <header className="admin-header">
        <div>
          <span className="eyebrow">LA ARTESA · ADMINISTRACIÓN</span>
          <h1>Productos</h1>
          <p>Gestiona las categorías y los embutidos de tu tienda.</p>
        </div>

        <Link className="button button-dark" to="/admin/panel">
          Volver al panel
        </Link>
      </header>

      {success && <p role="status">{success}</p>}
      {error && <p role="alert">{error}</p>}

      <section className="admin-card">
        <div className="section-heading">
          <div>
            <h2>Categorías</h2>
            <p>{categories.length} categorías registradas</p>
          </div>

          <button
            className="button button-dark"
            onClick={() => setShowCategoryForm(!showCategoryForm)}
          >
            {showCategoryForm ? "Cancelar" : "+ Nueva categoría"}
          </button>
        </div>

        {showCategoryForm && (
          <form
            onSubmit={handleCreateCategory}
            className="admin-login-form"
          >
            <h3>Nueva categoría</h3>

            <label className="form-field">
              <span>Nombre</span>
              <input
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Ej. Chorizos"
                required
              />
            </label>

            <label className="form-field">
              <span>Descripción (opcional)</span>
              <textarea
                value={categoryDescription}
                onChange={(e) => setCategoryDescription(e.target.value)}
              />
            </label>

            <button className="button button-dark" type="submit">
              Crear categoría
            </button>
          </form>
        )}

        {loading ? (
          <p>Cargando categorías...</p>
        ) : categories.length === 0 ? (
          <p>Todavía no hay categorías. Crea la primera.</p>
        ) : (
          <div className="admin-product-list">
            {categories.map((category) => (
              <article key={category.id} className="admin-product-row">
                <div>
                  <strong>{category.name}</strong>
                  <p>{category.active ? "Activa" : "Inactiva"}</p>
                </div>

                <button
                  className="button"
                  onClick={() => handleToggleCategory(category)}
                >
                  {category.active ? "Desactivar" : "Activar"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-card">
        <div className="section-heading">
          <div>
            <h2>Catálogo</h2>
            <p>{products.length} productos registrados</p>
          </div>

          <button
            className="button button-dark"
            onClick={() => setShowForm(!showForm)}
            disabled={categories.filter((item) => item.active).length === 0}
          >
            {showForm ? "Cancelar" : "+ Nuevo producto"}
          </button>
        </div>

        {categories.filter((item) => item.active).length === 0 && (
          <p>Primero debes crear una categoría activa.</p>
        )}

        {showForm && (
          <form onSubmit={handleCreateProduct} className="admin-login-form">
            <h2>Nuevo producto</h2>

            <label className="form-field">
              <span>Nombre del embutido</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Categoría</span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
              >
                <option value="">Selecciona una categoría</option>
                {categories
                  .filter((category) => category.active)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </select>
            </label>

            <label className="form-field">
              <span>Descripción</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label className="form-field">
              <span>Fotografía del producto</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  setImageFile(e.target.files?.[0] ?? null)
                }
              />
              <small>JPG, PNG o WebP. Máximo 5 MB.</small>
              {imageFile && <small>Seleccionada: {imageFile.name}</small>}
            </label>

            <h3>Primer formato y precio</h3>

            <label className="form-field">
              <span>Nombre del formato</span>
              <input
                placeholder="Ej. Pieza de 500 g"
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Precio (€)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Peso aproximado en gramos</span>
              <input
                type="number"
                min="1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </label>

            <button
              className="button button-dark"
              type="submit"
              disabled={saving}
            >
              {saving ? "Guardando producto..." : "Guardar producto"}
            </button>
          </form>
        )}

        {loading ? (
          <p>Cargando productos...</p>
        ) : products.length === 0 ? (
          <p>Todavía no hay productos registrados.</p>
        ) : (
          <div className="admin-product-list">
            {products.map((product) => (
              <article key={product.id} className="admin-product-row">
                <div>
                  {product.image_url && (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      width="80"
                      height="80"
                      style={{ objectFit: "cover", borderRadius: "8px" }}
                    />
                  )}

                  <strong>{product.name}</strong>
                  <p>{product.categories?.[0]?.name ?? "Sin categoría"}</p>

                  {product.product_variants
                    .filter((variant) => variant.active)
                    .map((variant) => (
                      <small key={variant.id}>
                        {variant.name} · {formatPrice(variant.price)}
                      </small>
                    ))}

                  <p>{product.active ? "Publicado" : "Desactivado"}</p>
                </div>

                <button
                  className="button"
                  onClick={() => handleToggleProduct(product)}
                >
                  {product.active ? "Desactivar" : "Activar"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
